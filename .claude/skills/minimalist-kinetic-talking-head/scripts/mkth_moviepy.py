#!/usr/bin/env python3
"""
mkth_moviepy.py - standalone, fully local minimalist talking-head editor.

Raw (vertical or horizontal) video in -> 1080x1920 H.264/AAC video out.

  * MoviePy (1.x or 2.x) decodes, cuts and encodes. No ffmpeg commands to manage:
    MoviePy uses the system ffmpeg or the one bundled in `imageio-ffmpeg`.
  * Silence removal is done in NumPy on the audio track (no extra tools).
  * Whisper (openai-whisper, or faster-whisper as fallback) gives word timestamps.
    Audio is handed over as an in-memory array, so no temp wav and no ffmpeg call
    from Whisper. Whisper runs on this machine; only the first run of a given model
    downloads its weights (use --model /path/to/model to stay 100% offline).
  * One compositor function draws every output frame in NumPy/Pillow: black canvas,
    rounded 1020px frame (SDF mask, anti-aliased), slit reveal, dual-font captions
    with soft shadow, fade-out. There are no per-caption clips, so memory stays flat.
  * Heavy temporaries (MoviePy's temp audio) live in a TemporaryDirectory that is
    deleted on exit. Only small JSON caches (words / captions) are kept, next to
    the output, so re-runs skip transcription.

Install:   pip install moviepy numpy pillow openai-whisper      # or: faster-whisper
Run:       python mkth_moviepy.py input.mp4 -o output.mp4
Re-render: python mkth_moviepy.py input.mp4 -o output.mp4 --captions output.captions.json
"""
from __future__ import annotations

import argparse
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

try:                                            # MoviePy 2.x
    from moviepy import (AudioFileClip, CompositeAudioClip, VideoClip, VideoFileClip,
                         concatenate_videoclips)
except ImportError:                             # MoviePy 1.x
    from moviepy.editor import (AudioFileClip, CompositeAudioClip, VideoClip,  # type: ignore
                                VideoFileClip, concatenate_videoclips)
try:
    from moviepy.config import FFMPEG_BINARY    # ffmpeg MoviePy itself uses
except ImportError:
    FFMPEG_BINARY = "ffmpeg"

SR = 16_000                                     # analysis / whisper sample rate


# --------------------------------------------------------------------------- #
#  Style spec                                                                 #
# --------------------------------------------------------------------------- #
@dataclass
class Style:
    W: int = 1080
    H: int = 1920
    bg: tuple = (0, 0, 0)
    frame_w: int = 1020
    frame_h: int = 1020                  # or 1150
    radius: int = 48
    fps: int = 30
    # reveal
    reveal_dur: float = 0.8
    slit_h: int = 220
    slit_hold: float = 0.2
    eye_line: float | None = None
    # silence
    silence_min: float = 0.18
    silence_pad: float = 0.04
    noise_db: float = -35.0
    # captions
    text_rgb: tuple = (255, 255, 255)
    shadow_a: float = 0.45
    shadow_blur: float = 6.0             # CSS-style blur radius
    shadow_off: tuple = (0, 2)
    std_size: int = 36
    std_track: float = 1.0
    std_condense: float | None = None
    anc_size: int = 96
    anc_track: float = -2.0
    anc_span: tuple = (0.65, 0.75)
    anc_limits: tuple = (72, 230)
    line_gap: int = 6
    max_words: int = 4
    pop: float = 0.08
    # outro
    fade: float = 0.5
    hold: float = 0.3
    key_fade: float = 0.25
    crf: int = 18


def log(msg: str) -> None:
    print(f"[mkth] {msg}", file=sys.stderr, flush=True)


# --------------------------------------------------------------------------- #
#  MoviePy 1.x / 2.x compatibility                                            #
# --------------------------------------------------------------------------- #
def _m(obj, new: str, old: str):
    return getattr(obj, new, None) or getattr(obj, old)


def subclip(c, s, e):      return _m(c, "subclipped", "subclip")(s, e)
def resized(c, size):      return _m(c, "resized", "resize")(size)
def with_audio(c, a):      return _m(c, "with_audio", "set_audio")(a)
def with_duration(c, d):   return _m(c, "with_duration", "set_duration")(d)


def cropped(c, x1, y1, x2, y2):
    return _m(c, "cropped", "crop")(x1=x1, y1=y1, x2=x2, y2=y2)


def audio_fadeout(a, d):
    if hasattr(a, "with_effects"):
        from moviepy import afx
        return a.with_effects([afx.AudioFadeOut(d)])
    return a.audio_fadeout(d)


def detect_hdr(src: Path) -> bool:
    """True for HLG / PQ sources (typical iPhone 'HDR video')."""
    r = subprocess.run([FFMPEG_BINARY, "-hide_banner", "-i", str(src)],
                       capture_output=True, text=True)
    return bool(re.search(r"arib-std-b67|smpte2084", r.stderr))


def make_sdr(src: Path, dst: Path, w: int, h: int) -> bool:
    """HDR (BT.2020 HLG/PQ) -> neutral SDR BT.709, scaled to w x h. A faithful conversion,
    not a grade. Without it, MoviePy shows HDR footage with shifted, hazy colours."""
    vf = ("zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=2,"
          f"zscale=t=bt709:m=bt709:r=tv,format=yuv420p,scale={w}:{h}:flags=lanczos")
    r = subprocess.run([FFMPEG_BINARY, "-y", "-v", "error", "-i", str(src), "-map", "0:v:0", "-an",
                        "-vf", vf, "-c:v", "libx264", "-crf", "12", "-preset", "veryfast",
                        "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
                        "-color_trc", "bt709", str(dst)], capture_output=True, text=True)
    if r.returncode:
        log("tone-map failed (ffmpeg needs the zscale filter): " + r.stderr.strip()[-200:])
    return r.returncode == 0 and dst.exists()


def extract_audio(src: Path, wav: Path) -> bool:
    """Decode the FIRST audio stream to wav. Phone clips often carry a second,
    undecodable spatial-audio track that MoviePy's reader would pick by default."""
    r = subprocess.run([FFMPEG_BINARY, "-y", "-v", "error", "-i", str(src), "-map", "0:a:0",
                        "-vn", "-acodec", "pcm_s16le", "-ar", "48000", str(wav)],
                       capture_output=True, text=True)
    return r.returncode == 0 and wav.exists() and wav.stat().st_size > 1024


def mono_audio(clip, fps: int = SR) -> np.ndarray:
    """Mono float32 at `fps`. Reads at the clip's native rate (asking MoviePy for another
    rate can return garbage with some versions) and resamples here."""
    arr = clip.audio.to_soundarray()
    mono = (arr.mean(axis=1) if arr.ndim == 2 else arr).astype(np.float32)
    native = int(clip.audio.fps)
    if native % fps == 0:                                    # e.g. 48000 -> 16000: box filter
        k = native // fps
        return mono[: len(mono) // k * k].reshape(-1, k).mean(axis=1)
    n = int(len(mono) * fps / native)
    return np.interp(np.linspace(0, len(mono) - 1, n), np.arange(len(mono)), mono).astype(np.float32)


# --------------------------------------------------------------------------- #
#  1. Silence detection + jump cuts (NumPy)                                   #
# --------------------------------------------------------------------------- #
def find_silences(audio: np.ndarray, st: Style) -> list[tuple[float, float]]:
    hop = SR // 100                                         # 10 ms windows
    n = len(audio) // hop
    if n == 0:
        return []
    rms = np.sqrt(np.mean(audio[: n * hop].reshape(n, hop) ** 2, axis=1))
    quiet = 20 * np.log10(rms + 1e-9) < st.noise_db
    edges = np.flatnonzero(np.diff(np.r_[0, quiet.astype(np.int8), 0]))
    return [(s * 0.01, e * 0.01) for s, e in zip(edges[::2], edges[1::2])
            if (e - s) * 0.01 >= st.silence_min]


def keep_segments(silences, duration: float, st: Style) -> list[tuple[float, float]]:
    cuts = []
    for s, e in silences:
        cs = 0.0 if s <= 0.001 else s + st.silence_pad       # no pad at t=0 / EOF
        ce = duration if e >= duration - 0.011 else e - st.silence_pad
        if ce - cs > 1 / st.fps:
            cuts.append((cs, ce))
    keeps, cur = [], 0.0
    for cs, ce in cuts:
        if cs > cur:
            keeps.append((cur, cs))
        cur = max(cur, ce)
    if cur < duration:
        keeps.append((cur, duration))
    snap = lambda t: round(t * st.fps) / st.fps               # frame-grid snap = no A/V drift
    out: list[tuple[float, float]] = []
    for s, e in keeps:
        s, e = snap(s), snap(e)
        if e - s >= 2 / st.fps:
            if out and s <= out[-1][1]:
                out[-1] = (out[-1][0], e)
            else:
                out.append((s, e))
    return out or [(0.0, snap(duration))]


# --------------------------------------------------------------------------- #
#  2. Whisper word timestamps (local)                                         #
# --------------------------------------------------------------------------- #
def transcribe(audio: np.ndarray, model_name: str, language: str | None) -> list[dict]:
    words: list[dict] = []
    try:
        import whisper                                        # openai-whisper
        log(f"whisper '{model_name}' (local) ...")
        model = whisper.load_model(model_name)
        res = model.transcribe(audio, word_timestamps=True, language=language, fp16=False,
                               condition_on_previous_text=False)
        for seg in res["segments"]:
            for w in seg.get("words", []):
                words.append({"word": w["word"].strip(), "start": float(w["start"]),
                              "end": float(w["end"])})
    except ImportError:
        try:
            from faster_whisper import WhisperModel
        except ImportError:
            sys.exit("[mkth] install a local ASR: pip install openai-whisper  "
                     "(or faster-whisper), or pass --words words.json")
        log(f"faster-whisper '{model_name}' (local) ...")
        model = WhisperModel(model_name, device="auto", compute_type="auto")
        segs, _ = model.transcribe(audio, word_timestamps=True, language=language,
                                   condition_on_previous_text=False)
        for seg in segs:
            for w in seg.words or []:
                words.append({"word": w.word.strip(), "start": float(w.start),
                              "end": float(w.end)})
    return [w for w in words if w["word"]]


# --------------------------------------------------------------------------- #
#  3. Chunking + power-word detection                                         #
# --------------------------------------------------------------------------- #
STOP = set("""a an the and or but nor so yet for of to in on at by with from up down out over
under into onto off about as than then that this these those there here it its it's i i'm
i've i'll i'd me my mine we we're we've our ours you you're you've your yours he him his she
her hers they they're them their theirs is am are was were be been being do does did doing
have has had having will would shall should can could may might must just not no yes very
really too also only even still if when while because since until what which who whom whose
why how all any some each every both either neither more most much many such own same other
another again ever once like get got gonna wanna let let's okay ok um uh yeah well oh right
actually basically literally thing things stuff kind sort lot don't doesn't didn't isn't
aren't wasn't weren't won't can't couldn't shouldn't wouldn't one two go going went way make
made say said know think see look want need""".split())

EMOTION = set("""love hate fear afraid scared angry anger happy sad pain hurt broke broken free
freedom rich poor money cash wealth secret secrets truth lie lies never always everything
nothing everyone nobody insane crazy wild shocking brutal honest honestly failure failed fail
win winning won lose losing lost success successful dream dreams quit stop start change life
death die dead kill best worst biggest huge massive simple easy hard impossible mistake
mistakes regret proud alone lonely stress anxiety peace power powerful weak strong strength
discipline focus growth grow build built future forever mindset confidence respect trust
obsessed obsession hustle grind real fake""".split())

PUNCT_END = re.compile(r"[.!?;:,\u2026]+[\"')\]]*$")
core = lambda w: re.sub(r"[^\w'\-]", "", w.lower()).strip("'-")
clean = lambda w: re.sub(r"[^\w'\-&%$#@]", "", w).strip()


def build_chunks(words: list[dict], st: Style, threshold: int, gap: int,
                 forced: set[str]) -> list[dict]:
    if not words:
        return []
    cores = [core(w["word"]) for w in words]
    freq = Counter(c for c in cores if c and c not in STOP)
    scores = []
    for i, c in enumerate(cores):
        if c in forced:
            scores.append(99)
        elif not c or c in STOP:
            scores.append(0)
        else:
            scores.append(1 + (len(c) >= 6) + 2 * (freq[c] >= 2) + 3 * (c in EMOTION)
                          + bool(PUNCT_END.search(words[i]["word"])))
    is_anchor, last = [], -10
    for i, s in enumerate(scores):
        a = s >= 99 or (s >= threshold and i - last > gap)
        is_anchor.append(a)
        last = i if a else last

    groups, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        nxt = words[i + 1] if i + 1 < len(words) else None
        if (is_anchor[i] or len(cur) >= st.max_words or PUNCT_END.search(w["word"])
                or nxt is None or nxt["start"] - w["end"] > 0.30
                or w["end"] - words[cur[0]]["start"] > 1.2
                or (is_anchor[i + 1] and len(cur) >= st.max_words - 1)):
            groups.append(cur)
            cur = []

    chunks = []
    for g in groups:
        anchor = clean(words[g[-1]]["word"]).lower() if is_anchor[g[-1]] else None
        ids = g[:-1] if anchor else g
        small = " ".join(clean(words[j]["word"]) for j in ids).upper().strip() or None
        chunks.append({"start": round(words[g[0]]["start"], 3),
                       "words_end": round(words[g[-1]]["end"], 3),
                       "small": small, "anchor": anchor})
    for k, c in enumerate(chunks):
        nxt = chunks[k + 1]["start"] if k + 1 < len(chunks) else None
        c["end"] = round(min(nxt, c["words_end"] + 0.4) if nxt is not None
                         else c["words_end"] + 0.2, 3)
    if not chunks[-1]["anchor"]:                              # outro needs a keyword
        g = groups[-1]
        best = max(g, key=lambda j: (scores[j], len(cores[j])))
        chunks[-1]["anchor"] = clean(words[best]["word"]).lower()
        chunks[-1]["small"] = " ".join(clean(words[j]["word"]) for j in g if j != best
                                       ).upper() or None
    return chunks


# --------------------------------------------------------------------------- #
#  4. Fonts, text, masks                                                      #
# --------------------------------------------------------------------------- #
ANCHOR_FONTS = [("Inter", "Black Italic"), ("Inter Display", "Black Italic"),
                ("Helvetica Neue", "Bold Italic"), ("Inter", "Bold Italic"),
                ("Arial", "Bold Italic"), ("Liberation Sans", "Bold Italic"),
                ("DejaVu Sans", "Bold Oblique")]
STD_FONTS = [("Bebas Neue", "Regular"), ("Oswald", "Regular"), ("Barlow Condensed", "Regular"),
             ("Roboto Condensed", "Regular"), ("Arial Narrow", "Regular"),
             ("Liberation Sans Narrow", "Regular"), ("Permanent Marker", "Regular"),
             ("Inter", "Medium"), ("Inter", "Regular"), ("Liberation Sans", "Regular"),
             ("DejaVu Sans", "Book")]
NARROW = re.compile(r"condensed|narrow|compressed|bebas|oswald|marker|anton", re.I)


FONT_DIR = Path(__file__).resolve().parent.parent / "fonts"
# preset -> (power-word font, connector font); files live in ../fonts (SIL Open Font License)
FONT_PRESETS = {
    "editorial": ("playfair-display-900-italic.ttf", "bebas-neue-400-normal.ttf"),
    "marker":    ("permanent-marker-400-normal.ttf", "bebas-neue-400-normal.ttf"),
    "syne":      ("syne-800-normal.ttf", "oswald-500-normal.ttf"),
    "serif":     ("instrument-serif-400-italic.ttf", "bebas-neue-400-normal.ttf"),
}


def resolve_fonts(preset: str, anchor: str | None, standard: str | None) -> tuple[str, str]:
    af = standard_f = None
    if preset in FONT_PRESETS:
        a_, s_ = (FONT_DIR / n for n in FONT_PRESETS[preset])
        if a_.exists() and s_.exists():
            af, standard_f = str(a_), str(s_)
        else:
            log(f"preset '{preset}' fonts not found in {FONT_DIR}; using system fonts")
    return (find_font(ANCHOR_FONTS, anchor) if anchor or not af else af,
            find_font(STD_FONTS, standard) if standard or not standard_f else standard_f)


def find_font(cands, explicit: str | None) -> str:
    if explicit:
        if not Path(explicit).exists():
            sys.exit(f"[mkth] font not found: {explicit}")
        return explicit
    rows = []
    if shutil.which("fc-list"):
        out = subprocess.run(["fc-list", "--format", "%{file}|%{family}|%{style}\n"],
                             capture_output=True, text=True).stdout
        for line in out.splitlines():
            p = line.split("|")
            if len(p) == 3:
                rows.append((p[0], [f.strip().lower() for f in p[1].split(",")],
                             p[2].lower().replace(",", " ").split()))
    for fam, style in cands:
        want = style.lower().split()
        for path, fams, toks in rows:
            slanted = "italic" in toks or "oblique" in toks
            if (("italic" in want or "oblique" in want) == slanted
                    and fam.lower() in fams and all(t in toks for t in want)):
                return path
    for p in ("/System/Library/Fonts/Helvetica.ttc", "/Library/Fonts/Arial.ttf",
              "C:/Windows/Fonts/arialbi.ttf", "C:/Windows/Fonts/arial.ttf"):
        if Path(p).exists():
            return p
    sys.exit("[mkth] no font found; pass --font-anchor / --font-standard")


def text_mask(text: str, font_path: str, size: float, track: float, condense=1.0) -> Image.Image:
    font = ImageFont.truetype(font_path, max(1, round(size)))
    asc, desc = font.getmetrics()
    pad = int(size * 0.35) + 4                                # italic overhang room
    img = Image.new("L", (int(font.getlength(text) + track * len(text)) + 2 * pad,
                          asc + desc + 2 * pad), 0)
    d = ImageDraw.Draw(img)
    for i, ch in enumerate(text):
        d.text((pad + font.getlength(text[:i]) + track * i, pad), ch, font=font, fill=255)
    box = img.getbbox()
    if not box:
        return Image.new("L", (1, 1), 0)
    img = img.crop(box)
    if abs(condense - 1) > 1e-3:
        img = img.resize((max(1, int(img.width * condense)), img.height), Image.LANCZOS)
    return img


class Captions:
    def __init__(self, st: Style, anchor_font: str, std_font: str):
        self.st, self.af, self.sf = st, anchor_font, std_font
        self.condense = st.std_condense if st.std_condense is not None else (
            1.0 if NARROW.search(Path(std_font).name) else 0.82)
        self.cache: dict = {}

    def _anchor(self, word: str) -> Image.Image:
        st = self.st
        m = text_mask(word, self.af, st.anc_size, st.anc_track)
        lo, hi = (f * st.frame_w for f in st.anc_span)
        size = st.anc_size * min(max(m.width, lo), hi) / max(1, m.width)
        size = min(max(size, st.anc_limits[0]), st.anc_limits[1])
        m = text_mask(word, self.af, size, st.anc_track * size / st.anc_size)
        cap = int(st.frame_w * 0.92)
        if m.width > cap:
            m = m.resize((cap, max(1, m.height * cap // m.width)), Image.LANCZOS)
        return m

    def _small(self, text: str) -> Image.Image:
        st = self.st
        m = text_mask(text, self.sf, st.std_size, st.std_track, self.condense)
        cap = int(st.frame_w * 0.9)
        if m.width > cap:
            m = m.resize((cap, max(1, m.height * cap // m.width)), Image.LANCZOS)
        return m

    def render(self, small: str | None, anchor: str | None, max_h: int | None = None):
        """Premultiplied float32 RGBA block (white text + soft dark shadow)."""
        key = (small, anchor, max_h)
        if key in self.cache:
            return self.cache[key]
        st = self.st
        lines = ([self._small(small)] if small else []) + ([self._anchor(anchor)] if anchor else [])
        if not lines:
            return np.zeros((1, 1, 4), np.float32)
        w = max(l.width for l in lines)
        h = sum(l.height for l in lines) + st.line_gap * (len(lines) - 1)
        block, y = Image.new("L", (w, h), 0), 0
        for l in lines:
            block.paste(l, ((w - l.width) // 2, y))
            y += l.height + st.line_gap
        if max_h and h > max_h:
            block = block.resize((max(1, block.width * max_h // h), max_h), Image.LANCZOS)
        sigma = st.shadow_blur / 2
        m = int(sigma * 3) + max(map(abs, st.shadow_off)) + 2
        size = (block.width + 2 * m, block.height + 2 * m)
        text, shadow = Image.new("L", size, 0), Image.new("L", size, 0)
        text.paste(block, (m, m))
        shadow.paste(block, (m + st.shadow_off[0], m + st.shadow_off[1]))
        ta = np.asarray(text, np.float32) / 255
        sa = np.asarray(shadow.filter(ImageFilter.GaussianBlur(sigma)), np.float32) / 255 * st.shadow_a
        rgb = ta[..., None] * np.array(st.text_rgb, np.float32)    # shadow colour is black
        out = np.dstack([rgb, (ta + sa * (1 - ta)) * 255]).astype(np.float32)
        self.cache[key] = out
        return out


def rounded_mask(w: int, h: int, r: float) -> np.ndarray:
    """Anti-aliased rounded-rectangle alpha (H,W,1) from a signed distance field."""
    r = max(0.0, min(r, w / 2, h / 2))
    ys = np.arange(h, dtype=np.float32)[:, None] + 0.5
    xs = np.arange(w, dtype=np.float32)[None, :] + 0.5
    qx, qy = np.abs(xs - w / 2) - (w / 2 - r), np.abs(ys - h / 2) - (h / 2 - r)
    dist = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0)
    return np.clip(0.5 - (dist - r), 0, 1).astype(np.float32)[..., None]


def ease_out(x: float) -> float:
    return 1 - (1 - min(max(x, 0.0), 1.0)) ** 3


def blit(canvas: np.ndarray, rgba: np.ndarray, cx: float, cy: float,
         opacity: float = 1.0, scale: float = 1.0) -> None:
    if opacity <= 0.001:
        return
    if abs(scale - 1) > 1e-3:
        h, w = rgba.shape[:2]
        size = (max(1, int(w * scale)), max(1, int(h * scale)))
        rgba = np.dstack([np.asarray(Image.fromarray(np.clip(rgba[..., c], 0, 255).astype(np.uint8))
                                     .resize(size, Image.BILINEAR), np.float32) for c in range(4)])
    h, w = rgba.shape[:2]
    x0, y0 = round(cx - w / 2), round(cy - h / 2)
    X0, Y0 = max(x0, 0), max(y0, 0)
    X1, Y1 = min(x0 + w, canvas.shape[1]), min(y0 + h, canvas.shape[0])
    if X1 <= X0 or Y1 <= Y0:
        return
    src = rgba[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
    a = src[..., 3:4] / 255 * opacity
    dst = canvas[Y0:Y1, X0:X1].astype(np.float32)
    canvas[Y0:Y1, X0:X1] = np.clip(src[..., :3] * opacity + dst * (1 - a), 0, 255).astype(np.uint8)


def auto_eye_line(clip, default: float = 0.40) -> float:
    try:
        import cv2
    except ImportError:
        return default
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    ys = []
    for t in (0.3, 1.0, 2.0):
        if t >= clip.duration:
            continue
        frame = clip.get_frame(t)
        faces = det.detectMultiScale(cv2.cvtColor(frame, cv2.COLOR_RGB2GRAY), 1.1, 5,
                                     minSize=(80, 80))
        if len(faces):
            _, y, _, h = max(faces, key=lambda f: f[2] * f[3])
            ys.append((y + 0.40 * h) / frame.shape[0])
    return float(np.median(ys)) if ys else default


# --------------------------------------------------------------------------- #
#  5. Compositor: one make_frame(t) for the whole video                       #
# --------------------------------------------------------------------------- #
def build_final_clip(cut, chunks: list[dict], hook: dict | None, st: Style,
                     anchor_font: str, std_font: str):
    W, H, FW, FH = st.W, st.H, st.frame_w, st.frame_h
    fx0, fy0 = (W - FW) // 2, (H - FH) // 2
    D = cut.duration
    total = D + st.hold + st.key_fade
    full_mask = rounded_mask(FW, FH, st.radius)
    eye = st.eye_line if st.eye_line is not None else auto_eye_line(cut)
    slit_cy = min(max(eye * FH, st.slit_h / 2), FH - st.slit_h / 2)
    log(f"eye line {eye:.2f}")
    caps = Captions(st, anchor_font, std_font)
    final = dict(chunks[-1], end=D + st.hold) if chunks else None
    mask_cache: dict[int, np.ndarray] = {}
    state = {"ci": 0}

    def make_frame(t: float) -> np.ndarray:
        video = cut.get_frame(min(t, max(0.0, D - 1 / st.fps))).astype(np.float32)
        vfade = 1.0 if t < D - st.fade else max(0.0, (D - t) / st.fade)
        canvas = np.empty((H, W, 3), np.uint8)
        canvas[:] = st.bg

        if t < st.reveal_dur:                                         # slit -> frame
            p = ease_out((t - st.slit_hold) / (st.reveal_dur - st.slit_hold))
            hh = int(round(st.slit_h + (FH - st.slit_h) * p))
            cy = slit_cy + (FH / 2 - slit_cy) * p
            top = int(round(min(max(cy - hh / 2, 0), FH - hh)))
            m = mask_cache.setdefault(hh, rounded_mask(FW, hh, st.radius))
            canvas[fy0 + top:fy0 + top + hh, fx0:fx0 + FW] = np.clip(
                video[top:top + hh] * m * vfade, 0, 255).astype(np.uint8)
            if hook:
                blit(canvas, caps.render(hook.get("small"), hook.get("anchor"),
                                         max_h=max(st.slit_h, hh) - 24),
                     W / 2, fy0 + top + hh / 2)
            return canvas

        if vfade > 0:
            canvas[fy0:fy0 + FH, fx0:fx0 + FW] = np.clip(video * full_mask * vfade,
                                                         0, 255).astype(np.uint8)
        ci = state["ci"]
        while ci < len(chunks) and chunks[ci]["end"] <= t:
            ci += 1
        state["ci"] = ci
        if final and t >= final["start"]:
            active = final
        elif ci < len(chunks) and chunks[ci]["start"] <= t:
            active = chunks[ci]
        else:
            active = None
        if active is not None:
            is_final = active is final
            small, anchor = active.get("small"), active.get("anchor")
            if is_final and t >= active.get("words_end", active["start"]):
                small = None                                          # hold the keyword only
            opacity = (max(0.0, 1 - (t - active["end"]) / st.key_fade)
                       if is_final and t > active["end"] else 1.0)
            age = t - max(active["start"], st.reveal_dur)
            scale = 0.9 + 0.1 * ease_out(age / st.pop) if 0 < st.pop and age < st.pop else 1.0
            blit(canvas, caps.render(small, anchor), W / 2, H / 2, opacity, scale)
        return canvas

    return VideoClip(make_frame, duration=total)


# --------------------------------------------------------------------------- #
#  CLI / pipeline                                                             #
# --------------------------------------------------------------------------- #
def main() -> None:
    ap = argparse.ArgumentParser(description="Standalone local minimalist talking-head editor")
    ap.add_argument("input")
    ap.add_argument("-o", "--output", default=None)
    ap.add_argument("--hook", default=None, help="slit text; 'SMALL TEXT|anchor' for two lines "
                    "(default: first caption chunk)")
    ap.add_argument("--frame-h", type=int, default=1020, choices=[1020, 1150])
    ap.add_argument("--eye-line", type=float, default=None, help="0..1 of frame height")
    ap.add_argument("--focus-x", type=float, default=0.5)
    ap.add_argument("--focus-y", type=float, default=0.5)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--no-silence-cut", action="store_true")
    ap.add_argument("--silence-min", type=float, default=0.18)
    ap.add_argument("--silence-pad", type=float, default=0.04)
    ap.add_argument("--noise-db", type=float, default=-35.0)
    ap.add_argument("--model", default="small", help="whisper model name or local path")
    ap.add_argument("--language", default=None)
    ap.add_argument("--words", default=None, help="skip ASR: [{word,start,end}] timed on the CUT video")
    ap.add_argument("--captions", default=None, help="skip chunking: edited captions JSON")
    ap.add_argument("--anchors", default="", help="comma list of forced power words")
    ap.add_argument("--anchor-threshold", type=int, default=3)
    ap.add_argument("--min-anchor-gap", type=int, default=2)
    ap.add_argument("--font-preset", default="editorial",
                    choices=list(FONT_PRESETS) + ["classic"],
                    help="bundled font pairing; 'classic' = Inter Black Italic + system narrow sans")
    ap.add_argument("--hdr", default="auto", choices=["auto", "tonemap", "none"],
                    help="HDR (HLG/PQ) handling: auto converts HDR sources to neutral SDR")
    ap.add_argument("--font-anchor", default=None)
    ap.add_argument("--font-standard", default=None)
    ap.add_argument("--condense", type=float, default=None)
    ap.add_argument("--no-pop", action="store_true")
    ap.add_argument("--crf", type=int, default=18)
    ap.add_argument("--preset", default="medium")
    ap.add_argument("--threads", type=int, default=0)
    ap.add_argument("--dry-run", action="store_true", help="write words/captions JSON and stop")
    ap.add_argument("--keep-temp", action="store_true", help="keep MoviePy temp audio")
    a = ap.parse_args()

    src = Path(a.input).resolve()
    out = Path(a.output).resolve() if a.output else src.with_name(src.stem + "_mkth.mp4")
    words_json = out.with_suffix(".words.json")
    caps_json = out.with_suffix(".captions.json")
    st = Style(frame_h=a.frame_h, fps=a.fps, eye_line=a.eye_line, silence_min=a.silence_min,
               silence_pad=a.silence_pad, noise_db=a.noise_db, std_condense=a.condense,
               pop=0 if a.no_pop else Style.pop, crf=a.crf)

    tmp = Path(tempfile.mkdtemp(prefix="mkth_"))
    # probe size, then let ffmpeg (inside MoviePy's reader) do the cover-scale: much faster than
    # resizing 4K frames in Python. target_resolution is (width, height).
    probe = VideoFileClip(str(src), audio=False)
    w, h = probe.size
    probe.close()
    scale = max(st.frame_w / w, st.frame_h / h)
    nw, nh = math.ceil(w * scale), math.ceil(h * scale)
    if a.hdr == "tonemap" or (a.hdr == "auto" and detect_hdr(src)):
        log("HDR source: converting to neutral SDR (no grade applied)")
        sdr = tmp / "sdr.mp4"
        ok = make_sdr(src, sdr, nw, nh)
        source = VideoFileClip(str(sdr), audio=False) if ok else VideoFileClip(
            str(src), audio=False, target_resolution=(nw, nh))
    else:
        source = VideoFileClip(str(src), audio=False, target_resolution=(nw, nh))
    audio_src = AudioFileClip(str(tmp / "audio.wav"), fps=48000) if extract_audio(src, tmp / "audio.wav") else None
    try:
        x1, y1 = int((nw - st.frame_w) * a.focus_x), int((nh - st.frame_h) * a.focus_y)
        base = cropped(source, x1, y1, x1 + st.frame_w, y1 + st.frame_h)
        if audio_src is not None:
            base = with_audio(base, audio_src)

        # --- 1. jump cuts
        has_audio = audio_src is not None
        full16 = mono_audio(base) if has_audio else None
        if has_audio and not a.no_silence_cut:
            segs = keep_segments(find_silences(full16, st), source.duration, st)
        else:
            segs = [(0.0, round(source.duration * st.fps) / st.fps)]
        cut = concatenate_videoclips([subclip(base, s, e) for s, e in segs], method="chain")
        log(f"silence cut: {len(segs)} segments, {source.duration:.2f}s -> {cut.duration:.2f}s")

        # --- 2/3. words -> caption chunks (cached as small JSON)
        if a.captions:
            chunks = json.loads(Path(a.captions).read_text())
        else:
            if a.words:
                words = json.loads(Path(a.words).read_text())
            elif has_audio:
                cut16 = np.concatenate([full16[int(s_ * SR):int(e_ * SR)] for s_, e_ in segs])
                words = transcribe(cut16, a.model, a.language)
            else:
                words = []
            words_json.write_text(json.dumps(words, indent=1))
            forced = {core(x) for x in a.anchors.split(",") if x.strip()}
            chunks = build_chunks(words, st, a.anchor_threshold, a.min_anchor_gap, forced)
            caps_json.write_text(json.dumps(chunks, indent=1))
            log(f"{len(chunks)} chunks -> {caps_json}")
        if a.dry_run:
            return
        if not chunks:
            sys.exit("[mkth] no captions to render (no speech found?)")

        hook = None
        if a.hook:
            small, _, anchor = a.hook.partition("|") if "|" in a.hook else ("", "", a.hook)
            hook = {"small": small.strip().upper() or None, "anchor": anchor.strip().lower() or None}
        else:
            hook = {"small": chunks[0].get("small"), "anchor": chunks[0].get("anchor")}

        # --- 4. composite + 5. encode
        af, sf = resolve_fonts(a.font_preset, a.font_anchor, a.font_standard)
        log(f"fonts: {Path(af).name} / {Path(sf).name}")
        final = build_final_clip(cut, chunks, hook, st, af, sf)
        if has_audio:
            audio = audio_fadeout(cut.audio, 0.12)
            audio = CompositeAudioClip([audio])                  # pads silence for the hold
            final = with_audio(final, with_duration(audio, final.duration))
        final.write_videofile(
            str(out), fps=st.fps, codec="libx264", audio_codec="aac", audio_bitrate="192k",
            preset=a.preset, threads=a.threads or None,
            ffmpeg_params=["-crf", str(st.crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart"],
            temp_audiofile=str(tmp / "audio.m4a"), logger="bar" if sys.stderr.isatty() else None)
        log(f"done -> {out}  ({st.W}x{st.H})")
    finally:
        source.close()
        if audio_src is not None:
            audio_src.close()
        if not a.keep_temp:
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
