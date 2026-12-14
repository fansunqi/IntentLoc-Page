# IntentLoc Project Page

Project page for **Reframing GUI Grounding as Intent-Level Object Detection** (IntentLoc).

- Code: https://github.com/fansunqi/IntentLoc
- Jittor implementation: https://github.com/fansunqi/IntentLoc-Jittor
- Model checkpoint: https://huggingface.co/fansunqi/IntentLoc-GUI-7B
- Embodied model checkpoint: https://huggingface.co/fansunqi/IntentLoc-Embodied-3B
- Benchmark: https://huggingface.co/datasets/fansunqi/Atypical-GUI-Bench
- Training data: https://huggingface.co/datasets/fansunqi/IntentLoc-Grounding-Data

## Structure

```
index.html            # the page
static/css/style.css
static/js/main.js
static/images/        # figures exported from the paper
vercel.json
```

Plain static HTML, no build step. Preview locally with `python3 -m http.server` and open http://localhost:8000.

## Deploy (Vercel)

Import this repository on https://vercel.com/new with Framework Preset **Other**, empty Build Command, and Output Directory `.` (the repo root). Every push to `main` redeploys automatically.

## TODO

- Fill in authors / affiliations / venue (`#authors`, `#affiliations`, `#venue` in `index.html`)
- Set the Paper PDF and arXiv button links (remove the `disabled` class)
- Complete the BibTeX entry
