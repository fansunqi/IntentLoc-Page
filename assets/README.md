# Promo video assets

- `IntentLoc_promo.mp4` — 108 s, 1920×1080, 30 fps, with soundtrack (H.264 + AAC)
- `poster.jpg` — cover frame
- `src/` — the animated source (plain HTML/CSS/JS, deterministic timeline)
  - `promo.html` / `promo.css` / `promo.js` — scenes and animation engine (open in a browser for an interactive preview with a scrubber)
  - `fonts/`, `qr.png` — local fonts and project-page QR code
  - `make_audio.py` — synthesizes the music + SFX to `../audio.wav`
  - `build_video.py` — steps the timeline through headless Edge (CDP) and pipes frames to ffmpeg

## Fill in the paper links

Edit `LINKS` at the top of `src/promo.js`:

```js
const LINKS = {
  arxiv: "arxiv.org/abs/....",      // shown on the outro slide
  hfPaper: "huggingface.co/papers/...",
};
```

While a value is empty, the outro shows a "to be added" placeholder.

## Rebuild

```bash
python3 -m venv /tmp/videnv && /tmp/videnv/bin/pip install playwright imageio-ffmpeg numpy
/tmp/videnv/bin/python src/make_audio.py audio.wav
# headless Edge must be reachable on CDP port 9222 (build_video.py starts it if needed)
/tmp/videnv/bin/python src/build_video.py --fps 30
```
