---
name: minimalist-kinetic-talking-head
description: Edit a raw talking-head video (vertical or horizontal) into a minimalist, high-retention 1080x1920 short. Black canvas, 1020px rounded-corner frame, a 0.8s slit-to-frame opening reveal, jump cuts that remove silences, dual-font centre-screen kinetic captions (small ALL-CAPS connectors plus large lowercase bold-italic power words), and a 0.5s fade-to-black outro. Use when the user says "Edit this video using the minimalist-kinetic-talking-head skill", or asks for this minimalist / kinetic-caption / rounded-frame talking-head style for Reels, TikTok or Shorts.
---

# Minimalist Kinetic Talking-Head

Turns one raw talking-head clip into a finished 9:16 social video in a single command.
All rendering lives in `scripts/mkth.py`. This file explains how to run it and what the style is.

## Trigger

> "Edit this video using the minimalist-kinetic-talking-head skill."

Optional extras the user may give: a hook line, a taller frame (1150), words to emphasise, a language.

---

## Workflow

### 1. Locate the input and check dependencies
```bash
ffmpeg -version | head -1 && ffprobe -version | head -1
python3 -c "import numpy, PIL; print('ok')"
python3 -c "import faster_whisper" 2>/dev/null || pip install faster-whisper
# optional extras:
#   pip install opencv-python-headless      # finds the eye line for the slit automatically
#   pip install spacy && python -m spacy download en_core_web_sm   # better power-word picks
```
`SKILL_DIR` is the folder this file is in (for example `.claude/skills/minimalist-kinetic-talking-head`).

### 2. Run a first pass and review the captions
```bash
python3 "$SKILL_DIR/scripts/mkth.py" input.mp4 -o output.mp4 --dry-run
```
This removes silences, transcribes the audio and writes these files to `output_work/`:
- `segments.json`: the parts of the source that are kept
- `cut.mkv`: the jump-cut clip, already cropped to the frame size
- `words.json`: word-level timestamps, timed against the cut clip
- `captions.json`: caption chunks in the form `{start, end, words_end, small, anchor}`

Read `captions.json`. Fix transcription errors, and move words between `small` (connector) and `anchor` (power word) where the emphasis is wrong.
**Rule of thumb:** each chunk has at most one anchor, and a run of 2+ anchors in a row reads like shouting.

### 3. Render
```bash
python3 "$SKILL_DIR/scripts/mkth.py" input.mp4 -o output.mp4 \
    --captions output_work/captions.json          # skip --captions to use auto chunks
    # --hook "NOBODY TELLS YOU|this"              # small line | anchor word in the slit
    # --frame-h 1150                              # 1020x1150 instead of 1020x1020
    # --anchors "discipline,money"                # always show these as power words
    # --eye-line 0.38                             # manual slit position (0..1 of frame)
    # --focus-x 0.5 --focus-y 0.4                 # where to crop wide or tall sources
```

### 4. Verify and deliver
```bash
ffprobe -v error -show_entries stream=width,height,codec_name:format=duration -of compact output.mp4
for t in 0.1 0.5 2 ; do ffmpeg -y -loglevel error -ss $t -i output.mp4 -frames:v 1 check_$t.png; done
```
Look at the stills: the slit at 0.1s, mid-expansion at 0.5s and a body caption at 2s.
Then hand over `output.mp4` and say how many seconds the jump cuts removed.

---

## Style spec (encoded in the `Style` dataclass in `mkth.py`)

| Element | Rule |
|---|---|
| Canvas | 1080×1920, solid `#000000` |
| Video frame | 1020×1020 (or 1020×1150) centred, corner radius 48px, anti-aliased; the source is scaled to fill and cropped |
| Opening reveal | 0.0–0.8s. A 1020×220 slit, centred on the eye line, holds for 0.2s, then grows vertically (ease-out cubic) into the full rounded frame while its centre moves to the frame centre. The hook text sits in the slit. |
| Jump cuts | Cut silences longer than 0.18s (threshold −35 dB), keeping 0.04s of padding at each edge. Cut points snap to the frame grid so audio and video stay in sync. |
| Caption placement | Dead centre of the canvas (x=540, y=960), over the face. Pure `#FFFFFF`. |
| Shadow | `rgba(0,0,0,0.45)`, 6px blur (Gaussian σ=3), 2px offset downward |
| Chunking | 1–4 words, synced to word timestamps. A chunk ends on a power word, punctuation, a gap over 0.3s or a span over 1.2s. It stays on screen until the next chunk, so there is no flicker. |
| Connector style | 36px, ALL CAPS, narrow sans, regular weight, tracking +1px. Fonts tried in order: Bebas Neue, Oswald, Barlow/Roboto Condensed, Arial Narrow. If none is installed, a regular sans is squeezed horizontally to 82%. |
| Power-word style | Base 96px, all lowercase, heavy bold italic (Inter Black Italic, then Helvetica Neue Bold Italic), tracking −2px. Scaled so the word spans 65–75% of the frame width, with font size kept between 72 and 230px. |
| Layout | The connector line is stacked above the power word, and both are centred as one block |
| Pop | Each new chunk scales from 0.9 to 1.0 over 0.08s (`--no-pop` turns this off) |
| Outro | The video layer fades to black over its last 0.5s. The final keyword stays at full opacity for 0.3s after the video ends, then fades out over 0.25s. Audio gets a 0.12s fade at the end to avoid a click. |

### How power words (anchors) are picked
Each word gets a score; a word becomes an anchor when the score is ≥ `--anchor-threshold` (3) and it is more than `--min-anchor-gap` (2) words after the previous anchor:
- stop and filler words → 0
- +1 for any content word, +1 if it has 6 or more letters, +2 if it is repeated in the script, +3 if it is in the emotion list (money, secret, fear, discipline, …), +1 if it ends a clause
- with spaCy installed: +1 for a noun, verb or adjective, −1 for any other part of speech
- words passed in `--anchors` are always anchors
- the last chunk always gets an anchor, so the outro has a keyword to hold

---

## Custom fonts
Put files in `$SKILL_DIR/fonts/` named `anchor*.ttf|otf` and `standard*.ttf|otf`, or pass
`--font-anchor /path/HelveticaNeue-BoldItalic.otf --font-standard /path/BebasNeue-Regular.ttf`.
If you use a narrow font, pass `--condense 1.0` so it is not squeezed a second time.
(Fonts whose file name contains "Condensed", "Narrow", "Bebas" or "Oswald" are detected automatically.)

## Standalone MoviePy + Whisper version
`scripts/mkth_moviepy.py` is a single file that produces the same look using MoviePy (1.x or 2.x) and
openai-whisper (faster-whisper is used if openai-whisper is not installed). Everything runs locally:
silence detection is NumPy, Whisper gets the audio as an in-memory array, and one frame function draws the
rounded frame, slit reveal and captions. MoviePy's temp audio goes in a temporary folder that is deleted
on exit; only small `<output>.words.json` / `<output>.captions.json` caches are kept so re-runs skip
transcription. The first run of a Whisper model downloads its weights once; pass `--model /path/to/model`
to avoid any download.
```bash
pip install moviepy numpy pillow openai-whisper
python3 "$SKILL_DIR/scripts/mkth_moviepy.py" input.mp4 -o output.mp4            # same flags as mkth.py
python3 "$SKILL_DIR/scripts/mkth_moviepy.py" input.mp4 -o output.mp4 --captions output.captions.json
```
Extra options in this version:
- `--font-preset editorial|marker|syne|serif|classic` (default `editorial`: Playfair Display Black Italic power
  words + Bebas Neue connectors). The fonts are bundled in `fonts/` under the SIL Open Font License
  (licences in `fonts/licenses/`). `classic` is the original Inter Black Italic look.
- `--hdr auto|tonemap|none` (default `auto`): HDR phone clips (HLG/PQ) are converted to neutral SDR so
  colours match the phone. No grade is applied. `none` skips this and gives the older, hazy look.

It reads the first audio track only, because iPhone clips can carry a second spatial-audio track that
MoviePy cannot decode.

## Troubleshooting
| Symptom | Fix |
|---|---|
| Too many or too few cuts | Change `--noise-db` (−30 for noisy rooms, −40 for quiet ones) or `--silence-min` |
| Breaths left in | `--noise-db -30` |
| Wrong words | Edit `captions.json`, then re-run with `--captions` (no new transcription) |
| Slit misses the eyes | `--eye-line 0.35` (or install OpenCV for detection) |
| Head cut off in a horizontal source | `--focus-x 0.4` (and/or `--focus-y`) |
| Slow transcription | `--model base`, or `tiny` for drafts |
| Non-English audio | `--language es` (power-word heuristics are English-only; use `--anchors`) |

## Files
```
minimalist-kinetic-talking-head/
├── SKILL.md            ← this file
├── scripts/mkth.py     ← full pipeline on ffmpeg + Pillow + faster-whisper
├── scripts/mkth_moviepy.py ← same style, standalone, on MoviePy + Whisper (see below)
└── fonts/              ← optional: anchor*.otf / standard*.otf overrides
```
