#!/usr/bin/env python3
"""
minimalist-kinetic-talking-head  (mkth.py)

Turns a raw talking-head clip (vertical or horizontal) into a 1080x1920
minimalist, high-retention short:

  1. Jump-cut silence removal      (ffmpeg silencedetect, >0.18s, 0.04s padding)
  2. Word-level transcription      (faster-whisper, falls back to openai-whisper)
  3. Caption chunking              (1-4 words, connector vs. anchor/power words)
  4. Frame compositing             (black canvas, 1020x1020 rounded frame r=48,
                                    0.8s slit reveal, dual-font centre captions,
                                    0.5s fade-to-black + 0.3s keyword hold)
  5. Encode                        (H.264 / AAC, yuv420p, faststart)

Dependencies: ffmpeg + ffprobe on PATH, Python 3.9+, numpy, Pillow,
faster-whisper (or openai-whisper). Optional: opencv-python (auto eye-line),
spaCy + en_core_web_sm (better noun/verb detection for anchor words).

Usage:
  python mkth.py input.mp4 -o output.mp4
  python mkth.py input.mp4 -o output.mp4 --hook "nobody tells you this" --frame-h 1150
  # edit <workdir>/captions.json, then re-render without re-transcribing:
  python mkth.py input.mp4 -o output.mp4 --captions work/captions.json
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
from collections import Counter
from dataclasses import dataclass, field, asdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SKILL_DIR = Path(__file__).resolve().parent.parent

# --------------------------------------------------------------------------- #
#  Style spec (single source of truth - mirrors SKILL.md)                     #
# --------------------------------------------------------------------------- #
@dataclass
class Style:
    canvas_w: int = 1080
    canvas_h: int = 1920
    bg: tuple = (0, 0, 0)                 # #000000
    frame_w: int = 1020
    frame_h: int = 1020                   # or 1150
    radius: int = 48
    fps: int = 30

    # opening reveal
    reveal_dur: float = 0.8
    slit_h: int = 220
    slit_hold: float = 0.2                # slit sits still before expanding
    eye_line: float | None = None         # 0..1 of frame height; None = auto

    # silence removal
    silence_min: float = 0.18
    silence_pad: float = 0.04
    noise_db: float = -35.0

    # captions
    text_color: tuple = (255, 255, 255)   # #FFFFFF
    shadow_rgba: tuple = (0, 0, 0, 0.45)
    shadow_blur_px: float = 6.0           # CSS blur radius
    shadow_offset: tuple = (0, 2)
    std_size: int = 36
    std_tracking: float = 1.0
    std_condense: float | None = None     # None = auto (faux-condense if font is not narrow)
    anchor_size: int = 96
    anchor_tracking: float = -2.0
    anchor_span: tuple = (0.65, 0.75)     # fraction of frame width
    anchor_size_limits: tuple = (72, 230)
    line_gap: int = 6
    max_words: int = 4
    pop_dur: float = 0.08                 # subtle scale-in on each new chunk (0 = off)

    # outro
    fade_dur: float = 0.5
    keyword_hold: float = 0.3
    keyword_fade: float = 0.25

    # encode
    crf: int = 18
    preset: str = "medium"


# --------------------------------------------------------------------------- #
#  Shell helpers                                                              #
# --------------------------------------------------------------------------- #
def log(msg: str) -> None:
    print(f"[mkth] {msg}", file=sys.stderr, flush=True)


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, check=True, **kw)


def probe(path: str) -> dict:
    out = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path],
              capture_output=True, text=True).stdout
    return json.loads(out)


def media_duration(path: str) -> float:
    return float(probe(path)["format"]["duration"])


def has_audio(path: str) -> bool:
    return any(s.get("codec_type") == "audio" for s in probe(path)["streams"])


# --------------------------------------------------------------------------- #
#  1. Silence removal                                                         #
# --------------------------------------------------------------------------- #
def detect_silences(path: str, st: Style) -> list[tuple[float, float]]:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn",
         "-af", f"silencedetect=noise={st.noise_db}dB:d={st.silence_min}", "-f", "null", "-"],
        capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r"silence_start:\s*(-?[\d.]+)", proc.stderr)]
    ends = [float(x) for x in re.findall(r"silence_end:\s*([\d.]+)", proc.stderr)]
    dur = media_duration(path)
    if len(ends) < len(starts):          # trailing silence runs to EOF
        ends.append(dur)
    return [(max(0.0, s), e) for s, e in zip(starts, ends)]


def keep_segments(silences, duration: float, st: Style) -> list[tuple[float, float]]:
    """Complement of (silence shrunk by padding), snapped to the frame grid so
    audio and video segment lengths match exactly (no A/V drift)."""
    cuts = []
    for s, e in silences:
        if e - s <= st.silence_min:
            continue
        cs = 0.0 if s <= 0.001 else s + st.silence_pad          # no lead-in pad at t=0
        ce = duration if e >= duration - 0.001 else e - st.silence_pad
        if ce - cs > 1.0 / st.fps:
            cuts.append((cs, ce))
    keeps, cur = [], 0.0
    for cs, ce in cuts:
        if cs > cur:
            keeps.append((cur, cs))
        cur = max(cur, ce)
    if cur < duration:
        keeps.append((cur, duration))
    snap = lambda t: round(t * st.fps) / st.fps
    out = []
    for s, e in keeps:
        s, e = snap(s), snap(e)
        if e - s >= 2.0 / st.fps:
            if out and s <= out[-1][1]:
                out[-1] = (out[-1][0], e)
            else:
                out.append((s, e))
    return out or [(0.0, snap(duration))]


def cut_and_normalize(src: str, dst: str, segments, st: Style, focus_x: float, focus_y: float,
                      with_audio: bool) -> None:
    """One ffmpeg pass: jump-cut + CFR + scale/crop to the inner frame size."""
    W, H, n = st.frame_w, st.frame_h, len(segments)
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,"
          f"crop={W}:{H}:(iw-{W})*{focus_x}:(ih-{H})*{focus_y},setsar=1")
    parts = [f"[0:v]fps={st.fps},split={n}" + "".join(f"[vs{i}]" for i in range(n))]
    if with_audio:
        parts.append(f"[0:a]aresample=48000,asplit={n}" + "".join(f"[as{i}]" for i in range(n)))
    cat_in = ""
    for i, (s, e) in enumerate(segments):
        parts.append(f"[vs{i}]trim=start={s:.4f}:end={e:.4f},setpts=PTS-STARTPTS[v{i}]")
        if with_audio:
            parts.append(f"[as{i}]atrim=start={s:.4f}:end={e:.4f},asetpts=PTS-STARTPTS[a{i}]")
            cat_in += f"[v{i}][a{i}]"
        else:
            cat_in += f"[v{i}]"
    a = 1 if with_audio else 0
    parts.append(f"{cat_in}concat=n={n}:v=1:a={a}[vc]" + ("[aout]" if with_audio else ""))
    parts.append(f"[vc]{vf}[vout]")
    graph = ";\n".join(parts)

    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src]
    if len(graph) > 100_000:
        gpath = Path(dst).with_suffix(".filtergraph.txt")
        gpath.write_text(graph)
        cmd += ["-filter_complex_script", str(gpath)]
    else:
        cmd += ["-filter_complex", graph]
    cmd += ["-map", "[vout]"]
    if with_audio:
        cmd += ["-map", "[aout]", "-c:a", "pcm_s16le"]
    cmd += ["-c:v", "libx264", "-crf", "12", "-preset", "veryfast", "-pix_fmt", "yuv420p", dst]
    run(cmd)


# --------------------------------------------------------------------------- #
#  2. Transcription (word-level)                                              #
# --------------------------------------------------------------------------- #
def transcribe(media: str, workdir: Path, model_name: str, language: str | None) -> list[dict]:
    wav = workdir / "audio16k.wav"
    run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", media,
         "-vn", "-ac", "1", "-ar", "16000", str(wav)])
    words: list[dict] = []
    try:
        from faster_whisper import WhisperModel  # type: ignore
        log(f"transcribing with faster-whisper ({model_name}) ...")
        model = WhisperModel(model_name, device="auto", compute_type="auto")
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-f", "f32le", "-ac", "1",
                              "-ar", "16000", "-"], capture_output=True, check=True).stdout
        audio = np.frombuffer(pcm, np.float32)      # array input: no PyAV decode needed
        segs, _ = model.transcribe(audio, word_timestamps=True, language=language,
                                   vad_filter=False, condition_on_previous_text=False)
        for seg in segs:
            for w in seg.words or []:
                words.append({"word": w.word.strip(), "start": float(w.start), "end": float(w.end)})
    except ImportError:
        try:
            import whisper  # type: ignore
        except ImportError:
            sys.exit("[mkth] install faster-whisper (pip install faster-whisper) "
                     "or openai-whisper, or pass --words words.json")
        log(f"transcribing with openai-whisper ({model_name}) ...")
        model = whisper.load_model(model_name)
        res = model.transcribe(str(wav), word_timestamps=True, language=language)
        for seg in res["segments"]:
            for w in seg.get("words", []):
                words.append({"word": w["word"].strip(), "start": float(w["start"]),
                              "end": float(w["end"])})
    return [w for w in words if w["word"]]


# --------------------------------------------------------------------------- #
#  3. Chunking + anchor (power-word) detection                                #
# --------------------------------------------------------------------------- #
STOPWORDS = set("""
a an the and or but nor so yet for of to in on at by with from up down out over under
into onto off about as than then that this these those there here it its it's i i'm i've
i'll i'd me my mine we we're we've our ours you you're you've your yours he him his she
her hers they they're them their theirs is am are was were be been being do does did
doing have has had having will would shall should can could may might must just not no
yes very really too also only even still if when while because since until what which
who whom whose why how all any some each every both either neither more most much many
such own same other another again ever once like get got gonna wanna let let's okay ok
um uh yeah well oh right actually basically literally thing things stuff kind sort lot
don't doesn't didn't isn't aren't wasn't weren't won't can't couldn't shouldn't wouldn't
one two go going went way make made say said know think see look want need
""".split())

EMOTION_WORDS = set("""
love hate fear afraid scared angry anger happy happiness sad pain hurt broke broken free
freedom rich poor money cash wealth secret secrets truth lie lies lying never always
everything nothing everyone nobody insane crazy wild shocking shocked brutal honest
honestly failure failed fail win winning won lose losing lost success successful dream
dreams quit stop start change changed life death die dead kill killing best worst
biggest huge massive tiny simple easy hard impossible mistake mistakes regret proud
alone lonely stress stressed anxiety anxious peace power powerful weak strong strength
discipline focus growth grow build built future past forever mindset confidence
confident respect trust betray betrayed obsessed obsession hustle grind real fake
""".split())

PUNCT_END = re.compile(r"[.!?;:,\u2026]+[\"')\]]*$")


def _core(w: str) -> str:
    return re.sub(r"[^\w'\-]", "", w.lower()).strip("'-")


def _clean(w: str) -> str:
    return re.sub(r"[^\w'\-&%$#@]", "", w).strip()


def _pos_tags(words: list[dict]) -> list[str] | None:
    try:
        import spacy  # type: ignore
        nlp = spacy.load("en_core_web_sm")
    except Exception:
        return None
    doc = nlp(spacy.tokens.Doc(nlp.vocab, words=[_clean(w["word"]) or "_" for w in words]))
    for _, proc in nlp.pipeline:
        doc = proc(doc)
    return [t.pos_ for t in doc]


def score_words(words: list[dict], forced: set[str]) -> list[int]:
    cores = [_core(w["word"]) for w in words]
    counts = Counter(c for c in cores if c and c not in STOPWORDS)
    pos = _pos_tags(words)
    scores = []
    for i, c in enumerate(cores):
        if not c:
            scores.append(0); continue
        if c in forced:
            scores.append(99); continue
        if c in STOPWORDS:
            scores.append(0); continue
        s = 1
        s += 1 if len(c) >= 6 else 0
        s += 2 if counts[c] >= 2 else 0
        s += 3 if c in EMOTION_WORDS else 0
        s += 1 if PUNCT_END.search(words[i]["word"]) else 0
        if pos is not None:
            s += 1 if pos[i] in ("NOUN", "PROPN", "VERB", "ADJ") else -1
        scores.append(s)
    return scores


def build_chunks(words: list[dict], st: Style, anchor_threshold: int, min_anchor_gap: int,
                 forced: set[str]) -> list[dict]:
    if not words:
        return []
    scores = score_words(words, forced)
    is_anchor, last = [], -10
    for i, s in enumerate(scores):
        a = s >= 99 or (s >= anchor_threshold and i - last > min_anchor_gap)
        is_anchor.append(a)
        if a:
            last = i

    groups, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        nxt = words[i + 1] if i + 1 < len(words) else None
        close = (
            is_anchor[i]
            or len(cur) >= st.max_words
            or bool(PUNCT_END.search(w["word"]))
            or nxt is None
            or nxt["start"] - w["end"] > 0.30
            or w["end"] - words[cur[0]]["start"] > 1.2
            or (nxt is not None and is_anchor[i + 1] and len(cur) >= st.max_words - 1)
        )
        if close:
            groups.append(cur); cur = []

    chunks = []
    for g in groups:
        anchor = _clean(words[g[-1]]["word"]).lower() if is_anchor[g[-1]] else None
        small_ids = g[:-1] if anchor else g
        small = " ".join(_clean(words[j]["word"]) for j in small_ids).upper().strip() or None
        chunks.append({"start": round(words[g[0]]["start"], 3),
                       "words_end": round(words[g[-1]]["end"], 3),
                       "small": small, "anchor": anchor})
    for k, c in enumerate(chunks):                # hold until next chunk (no flicker)
        nxt = chunks[k + 1]["start"] if k + 1 < len(chunks) else None
        c["end"] = round(min(nxt, c["words_end"] + 0.4) if nxt is not None else c["words_end"] + 0.2, 3)

    last = chunks[-1]                              # outro needs an emphasised keyword
    if not last["anchor"]:
        g = groups[-1]
        best = max(g, key=lambda j: (scores[j], len(_core(words[j]["word"]))))
        last["anchor"] = _clean(words[best]["word"]).lower()
        rest = [_clean(words[j]["word"]) for j in g if j != best]
        last["small"] = " ".join(rest).upper() or None
    return chunks


# --------------------------------------------------------------------------- #
#  4a. Fonts + text rendering                                                 #
# --------------------------------------------------------------------------- #
ANCHOR_FONT_CANDIDATES = [
    ("Inter", "Black Italic"), ("Inter Display", "Black Italic"),
    ("Helvetica Neue", "Bold Italic"), ("Inter", "ExtraBold Italic"),
    ("Inter", "Bold Italic"), ("Arial", "Bold Italic"),
    ("Liberation Sans", "Bold Italic"), ("DejaVu Sans", "Bold Oblique"),
]
STD_FONT_CANDIDATES = [
    ("Bebas Neue", "Regular"), ("Oswald", "Regular"), ("Barlow Condensed", "Regular"),
    ("Roboto Condensed", "Regular"), ("Archivo Narrow", "Regular"),
    ("Helvetica Neue", "Condensed"), ("Arial Narrow", "Regular"),
    ("Liberation Sans Narrow", "Regular"), ("Permanent Marker", "Regular"),
    ("Inter", "Medium"), ("Inter", "Regular"), ("Liberation Sans", "Regular"),
    ("DejaVu Sans", "Book"),
]
NARROW_HINT = re.compile(r"condensed|narrow|compressed|bebas|oswald|marker|league gothic|anton",
                         re.I)


def _fc_index() -> list[tuple[str, list[str], str]]:
    if not shutil.which("fc-list"):
        return []
    out = subprocess.run(["fc-list", "--format", "%{file}|%{family}|%{style}\n"],
                         capture_output=True, text=True).stdout
    rows = []
    for line in out.splitlines():
        parts = line.split("|")
        if len(parts) == 3:
            rows.append((parts[0], [f.strip().lower() for f in parts[1].split(",")],
                         parts[2].lower()))
    return rows


def find_font(candidates, explicit: str | None, bundled_glob: str) -> str:
    if explicit:
        if not Path(explicit).exists():
            sys.exit(f"[mkth] font not found: {explicit}")
        return explicit
    for p in sorted((SKILL_DIR / "fonts").glob(bundled_glob)):
        return str(p)
    idx = _fc_index()
    for fam, style in candidates:
        want = style.lower().split()
        for path, fams, sty in idx:
            toks = sty.replace(",", " ").split()
            slanted = "italic" in toks or "oblique" in toks
            if ("italic" in want or "oblique" in want) != slanted:
                continue
            if fam.lower() in fams and all(t in toks for t in want):
                return path
    for p in ["/System/Library/Fonts/Helvetica.ttc", "/Library/Fonts/Arial.ttf",
              "C:/Windows/Fonts/arialbi.ttf", "C:/Windows/Fonts/arial.ttf"]:
        if Path(p).exists():
            return p
    sys.exit("[mkth] no usable font found; pass --font-anchor / --font-standard")


def _text_mask(text: str, font_path: str, size: float, tracking: float, condense: float = 1.0
               ) -> Image.Image:
    """White-on-black 'L' mask of text with letter-spacing (kerning preserved)."""
    font = ImageFont.truetype(font_path, max(1, int(round(size))))
    asc, desc = font.getmetrics()
    total = font.getlength(text) + tracking * max(0, len(text) - 1)
    pad = int(size * 0.35) + 4                     # room for italic overhang
    img = Image.new("L", (int(math.ceil(total)) + 2 * pad, asc + desc + 2 * pad), 0)
    d = ImageDraw.Draw(img)
    for i, ch in enumerate(text):
        x = pad + font.getlength(text[:i]) + tracking * i
        d.text((x, pad), ch, font=font, fill=255)
    bbox = img.getbbox()
    if not bbox:
        return Image.new("L", (1, 1), 0)
    img = img.crop(bbox)
    if abs(condense - 1.0) > 1e-3:
        img = img.resize((max(1, int(img.width * condense)), img.height), Image.LANCZOS)
    return img


class CaptionRenderer:
    def __init__(self, st: Style, anchor_font: str, std_font: str):
        self.st, self.anchor_font, self.std_font = st, anchor_font, std_font
        self.condense = st.std_condense if st.std_condense is not None else (
            1.0 if NARROW_HINT.search(Path(std_font).name) else 0.82)
        self.cache: dict = {}

    def anchor_mask(self, word: str, max_w: int | None = None) -> Image.Image:
        st = self.st
        probe_m = _text_mask(word, self.anchor_font, st.anchor_size, st.anchor_tracking)
        lo, hi = st.anchor_span[0] * st.frame_w, st.anchor_span[1] * st.frame_w
        target = min(max(probe_m.width, lo), hi)
        size = st.anchor_size * target / max(1, probe_m.width)
        size = min(max(size, st.anchor_size_limits[0]), st.anchor_size_limits[1])
        m = _text_mask(word, self.anchor_font, size, st.anchor_tracking * size / st.anchor_size)
        if max_w and m.width > max_w:
            m = m.resize((max_w, max(1, int(m.height * max_w / m.width))), Image.LANCZOS)
        return m

    def small_mask(self, text: str) -> Image.Image:
        st = self.st
        m = _text_mask(text, self.std_font, st.std_size, st.std_tracking, self.condense)
        limit = int(st.frame_w * 0.9)
        if m.width > limit:
            m = m.resize((limit, max(1, int(m.height * limit / m.width))), Image.LANCZOS)
        return m

    def render(self, small: str | None, anchor: str | None, max_h: int | None = None) -> np.ndarray:
        """RGBA (premultiplied float32) caption block incl. drop shadow."""
        key = (small, anchor, max_h)
        if key in self.cache:
            return self.cache[key]
        st = self.st
        lines = []
        if small:
            lines.append(self.small_mask(small))
        if anchor:
            lines.append(self.anchor_mask(anchor, max_w=int(st.frame_w * 0.92)))
        if not lines:
            return np.zeros((1, 1, 4), np.float32)
        w = max(l.width for l in lines)
        h = sum(l.height for l in lines) + st.line_gap * (len(lines) - 1)
        block = Image.new("L", (w, h), 0)
        y = 0
        for l in lines:
            block.paste(l, ((w - l.width) // 2, y)); y += l.height + st.line_gap
        if max_h and block.height > max_h:
            s = max_h / block.height
            block = block.resize((max(1, int(block.width * s)), max_h), Image.LANCZOS)

        sigma = st.shadow_blur_px / 2.0                  # CSS blur radius -> gaussian sigma
        m = int(math.ceil(sigma * 3)) + max(abs(v) for v in st.shadow_offset) + 2
        W, H = block.width + 2 * m, block.height + 2 * m
        text = Image.new("L", (W, H), 0); text.paste(block, (m, m))
        shadow = Image.new("L", (W, H), 0)
        shadow.paste(block, (m + st.shadow_offset[0], m + st.shadow_offset[1]))
        shadow = shadow.filter(ImageFilter.GaussianBlur(sigma))

        ta = np.asarray(text, np.float32) / 255.0
        sa = np.asarray(shadow, np.float32) / 255.0 * st.shadow_rgba[3]
        alpha = ta + sa * (1 - ta)
        rgb = np.empty((H, W, 3), np.float32)
        col = np.array(st.text_color, np.float32)
        shadow_col = np.array(st.shadow_rgba[:3], np.float32)
        rgb[:] = ta[..., None] * col + (sa * (1 - ta))[..., None] * shadow_col   # premultiplied
        out = np.dstack([rgb, alpha * 255.0]).astype(np.float32)
        self.cache[key] = out
        return out


# --------------------------------------------------------------------------- #
#  4b. Geometry helpers                                                       #
# --------------------------------------------------------------------------- #
def rounded_mask(w: int, h: int, r: float) -> np.ndarray:
    """Anti-aliased rounded-rect alpha (float32 0..1) via signed distance field."""
    r = max(0.0, min(r, w / 2, h / 2))
    ys = np.arange(h, dtype=np.float32)[:, None] + 0.5
    xs = np.arange(w, dtype=np.float32)[None, :] + 0.5
    qx = np.abs(xs - w / 2) - (w / 2 - r)
    qy = np.abs(ys - h / 2) - (h / 2 - r)
    outside = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2)
    inside = np.minimum(np.maximum(qx, qy), 0)
    return np.clip(0.5 - (outside + inside - r), 0, 1).astype(np.float32)


def ease_out_cubic(x: float) -> float:
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


def blit(canvas: np.ndarray, rgba: np.ndarray, cx: float, cy: float, opacity: float = 1.0,
         scale: float = 1.0) -> None:
    if opacity <= 0.001:
        return
    if abs(scale - 1.0) > 1e-3:
        h, w = rgba.shape[:2]
        nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
        rgba = np.dstack([np.asarray(Image.fromarray(np.clip(rgba[..., c], 0, 255).astype(np.uint8))
                                     .resize((nw, nh), Image.BILINEAR), np.float32)
                          for c in range(4)])
    h, w = rgba.shape[:2]
    x0, y0 = int(round(cx - w / 2)), int(round(cy - h / 2))
    X0, Y0 = max(x0, 0), max(y0, 0)
    X1, Y1 = min(x0 + w, canvas.shape[1]), min(y0 + h, canvas.shape[0])
    if X1 <= X0 or Y1 <= Y0:
        return
    src = rgba[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
    a = src[..., 3:4] / 255.0 * opacity
    dst = canvas[Y0:Y1, X0:X1].astype(np.float32)
    canvas[Y0:Y1, X0:X1] = np.clip(src[..., :3] * opacity + dst * (1 - a), 0, 255).astype(np.uint8)


def detect_eye_line(video: str, st: Style) -> float:
    """Return eye height as a fraction of frame height (OpenCV if present, else 0.40)."""
    try:
        import cv2  # type: ignore
    except ImportError:
        return 0.40
    cap = cv2.VideoCapture(video)
    ys = []
    for t in (0.3, 1.0, 2.0):
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, frame = cap.read()
        if not ok:
            continue
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        faces = det.detectMultiScale(gray, 1.1, 5, minSize=(80, 80))
        if len(faces):
            x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
            ys.append((y + 0.40 * h) / frame.shape[0])
    cap.release()
    return float(np.median(ys)) if ys else 0.40


# --------------------------------------------------------------------------- #
#  4c. Frame compositor                                                       #
# --------------------------------------------------------------------------- #
def render(cut_video: str, out_path: str, chunks: list[dict], hook: dict | None,
           st: Style, anchor_font: str, std_font: str, with_audio: bool) -> None:
    W, H, FW, FH = st.canvas_w, st.canvas_h, st.frame_w, st.frame_h
    fx0, fy0 = (W - FW) // 2, (H - FH) // 2
    frame_cx, frame_cy = W / 2, H / 2
    D = media_duration(cut_video)
    total = D + st.keyword_hold + st.keyword_fade
    n_frames = int(math.ceil(total * st.fps))
    full_mask = rounded_mask(FW, FH, st.radius)[..., None]

    eye = st.eye_line if st.eye_line is not None else detect_eye_line(cut_video, st)
    slit_cy0 = min(max(eye * FH, st.slit_h / 2), FH - st.slit_h / 2)   # frame coords
    log(f"eye line {eye:.2f} -> slit centre y={slit_cy0:.0f}px in frame")

    cr = CaptionRenderer(st, anchor_font, std_font)
    final = chunks[-1] if chunks else None
    if final:
        final = dict(final, end=D + st.keyword_hold)

    reader = subprocess.Popen(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", cut_video,
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(st.fps), "-i", "-"]
    if with_audio:
        enc += ["-i", cut_video, "-map", "0:v", "-map", "1:a",
                "-af", f"afade=t=out:st={max(0, D - 0.12):.3f}:d=0.12,apad",
                "-c:a", "aac", "-b:a", "192k"]
    enc += ["-t", f"{total:.3f}", "-c:v", "libx264", "-crf", str(st.crf), "-preset", st.preset,
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path]
    writer = subprocess.Popen(enc, stdin=subprocess.PIPE)

    frame_bytes = FW * FH * 3
    last_frame = np.zeros((FH, FW, 3), np.uint8)
    ci = 0
    for n in range(n_frames):
        t = n / st.fps
        raw = reader.stdout.read(frame_bytes) if t < D else b""
        if len(raw) == frame_bytes:
            last_frame = np.frombuffer(raw, np.uint8).reshape(FH, FW, 3)
        video = last_frame.astype(np.float32)

        # outro fade on the video layer only
        vfade = 1.0 if t < D - st.fade_dur else max(0.0, (D - t) / st.fade_dur)

        canvas = np.zeros((H, W, 3), np.uint8)
        canvas[:] = st.bg

        # ---- opening slit reveal --------------------------------------------
        if t < st.reveal_dur:
            p = ease_out_cubic((t - st.slit_hold) / max(1e-6, st.reveal_dur - st.slit_hold))
            wh = st.slit_h + (FH - st.slit_h) * p
            wcy = slit_cy0 + (FH / 2 - slit_cy0) * p
            top = int(round(min(max(wcy - wh / 2, 0), FH - wh)))
            hh = int(round(wh))
            m = rounded_mask(FW, hh, st.radius)[..., None]
            region = video[top:top + hh] * m * vfade
            canvas[fy0 + top:fy0 + top + hh, fx0:fx0 + FW] = np.clip(
                region + canvas[fy0 + top:fy0 + top + hh, fx0:fx0 + FW] * (1 - m), 0, 255
            ).astype(np.uint8)
            if hook:
                img = cr.render(hook.get("small"), hook.get("anchor"),
                                max_h=int(max(st.slit_h, hh) - 24))
                blit(canvas, img, frame_cx, fy0 + top + hh / 2)
            writer.stdin.write(canvas.tobytes())
            continue

        # ---- main body ---------------------------------------------------------
        if vfade > 0:
            canvas[fy0:fy0 + FH, fx0:fx0 + FW] = np.clip(
                video * full_mask * vfade, 0, 255).astype(np.uint8)

        while ci < len(chunks) and chunks[ci]["end"] <= t:
            ci += 1
        active = None
        if final and t >= final["start"]:
            active = final
        elif ci < len(chunks) and chunks[ci]["start"] <= t:
            active = chunks[ci]
        if active is not None:
            is_final = active is final
            small, anchor = active.get("small"), active.get("anchor")
            if is_final and t >= active.get("words_end", active["start"]):
                small = None                                   # hold only the keyword
            opacity = 1.0
            if is_final and t > active["end"]:
                opacity = max(0.0, 1 - (t - active["end"]) / st.keyword_fade)
            age = t - max(active["start"], st.reveal_dur)
            scale = 0.9 + 0.1 * ease_out_cubic(age / st.pop_dur) if st.pop_dur > 0 and age < st.pop_dur else 1.0
            blit(canvas, cr.render(small, anchor), frame_cx, frame_cy, opacity, scale)
        writer.stdin.write(canvas.tobytes())
        if n % (st.fps * 5) == 0:
            log(f"render {t:5.1f}s / {total:.1f}s")

    reader.stdout.close(); reader.wait()
    writer.stdin.close(); writer.wait()
    if writer.returncode:
        sys.exit("[mkth] encoder failed")


# --------------------------------------------------------------------------- #
#  CLI                                                                        #
# --------------------------------------------------------------------------- #
def main() -> None:
    ap = argparse.ArgumentParser(description="Minimalist kinetic talking-head editor")
    ap.add_argument("input")
    ap.add_argument("-o", "--output", default=None)
    ap.add_argument("--workdir", default=None, help="intermediate files (default: <output>_work)")
    ap.add_argument("--hook", default=None, help="opening hook text shown in the slit "
                    "(default: first caption chunk). Use 'SMALL TEXT|anchor' to set both lines")
    ap.add_argument("--frame-h", type=int, default=1020, choices=[1020, 1150])
    ap.add_argument("--eye-line", type=float, default=None, help="0..1, eye height in frame")
    ap.add_argument("--focus-x", type=float, default=0.5, help="horizontal crop focus 0..1")
    ap.add_argument("--focus-y", type=float, default=0.5, help="vertical crop focus 0..1")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--no-silence-cut", action="store_true")
    ap.add_argument("--silence-min", type=float, default=0.18)
    ap.add_argument("--silence-pad", type=float, default=0.04)
    ap.add_argument("--noise-db", type=float, default=-35.0)
    ap.add_argument("--model", default="small", help="whisper model (tiny/base/small/medium/large-v3)")
    ap.add_argument("--language", default=None)
    ap.add_argument("--words", default=None, help="skip ASR: words.json [{word,start,end}] "
                    "timed against the CUT video")
    ap.add_argument("--captions", default=None, help="skip chunking: edited captions.json")
    ap.add_argument("--anchors", default="", help="comma list of words forced to anchor style")
    ap.add_argument("--anchor-threshold", type=int, default=3)
    ap.add_argument("--min-anchor-gap", type=int, default=2)
    ap.add_argument("--font-anchor", default=None)
    ap.add_argument("--font-standard", default=None)
    ap.add_argument("--condense", type=float, default=None,
                    help="horizontal squeeze for standard font (auto 0.82 if not narrow)")
    ap.add_argument("--no-pop", action="store_true")
    ap.add_argument("--crf", type=int, default=18)
    ap.add_argument("--dry-run", action="store_true", help="stop after captions.json")
    a = ap.parse_args()

    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"[mkth] {tool} not found on PATH")

    src = str(Path(a.input).resolve())
    out = a.output or str(Path(src).with_name(Path(src).stem + "_mkth.mp4"))
    work = Path(a.workdir or (str(Path(out).with_suffix("")) + "_work"))
    work.mkdir(parents=True, exist_ok=True)

    st = Style(frame_h=a.frame_h, fps=a.fps, eye_line=a.eye_line, silence_min=a.silence_min,
               silence_pad=a.silence_pad, noise_db=a.noise_db, std_condense=a.condense,
               pop_dur=0 if a.no_pop else Style.pop_dur, crf=a.crf)
    audio = has_audio(src)

    # 1. jump cuts -------------------------------------------------------------
    dur = media_duration(src)
    if a.no_silence_cut or not audio:
        segs = [(0.0, round(dur * st.fps) / st.fps)]
    else:
        segs = keep_segments(detect_silences(src, st), dur, st)
    kept = sum(e - s for s, e in segs)
    log(f"silence cut: {len(segs)} segments, {dur:.2f}s -> {kept:.2f}s")
    (work / "segments.json").write_text(json.dumps(segs, indent=1))
    cut = str(work / "cut.mkv")
    cut_and_normalize(src, cut, segs, st, a.focus_x, a.focus_y, audio)

    # 2-3. words + chunks ----------------------------------------------------------
    if a.captions:
        chunks = json.loads(Path(a.captions).read_text())
    else:
        if a.words:
            words = json.loads(Path(a.words).read_text())
        elif audio:
            words = transcribe(cut, work, a.model, a.language)
        else:
            words = []
        (work / "words.json").write_text(json.dumps(words, indent=1))
        forced = {_core(x) for x in a.anchors.split(",") if x.strip()}
        chunks = build_chunks(words, st, a.anchor_threshold, a.min_anchor_gap, forced)
        (work / "captions.json").write_text(json.dumps(chunks, indent=1))
    log(f"{len(chunks)} caption chunks -> {work / 'captions.json'}")
    if a.dry_run:
        return

    hook = None
    if a.hook:
        small, _, anchor = a.hook.partition("|") if "|" in a.hook else ("", "", a.hook)
        hook = {"small": small.strip().upper() or None, "anchor": anchor.strip().lower() or None}
    elif chunks:
        hook = {"small": chunks[0].get("small"), "anchor": chunks[0].get("anchor")}

    # 4-5. composite + encode -------------------------------------------------
    anchor_font = find_font(ANCHOR_FONT_CANDIDATES, a.font_anchor, "anchor*.[ot]tf")
    std_font = find_font(STD_FONT_CANDIDATES, a.font_standard, "standard*.[ot]tf")
    log(f"fonts: anchor={Path(anchor_font).name}  standard={Path(std_font).name}")
    render(cut, out, chunks, hook, st, anchor_font, std_font, audio)
    log(f"done -> {out}")


if __name__ == "__main__":
    main()
