"""Render assets/src/promo.html to an MP4 by stepping the timeline frame by frame
through headless Edge (CDP) and piping JPEG frames into ffmpeg.

Usage:
  python build_video.py [--fps 30] [--out ../IntentLoc_promo.mp4] [--audio ../audio.wav]
"""
import argparse, os, subprocess, sys, time, urllib.request

from playwright.sync_api import sync_playwright
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
EDGE_CANDIDATES = [
    "/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/mnt/c/Program Files/Microsoft/Edge/Application/msedge.exe",
]
CDP_URL = "http://localhost:9222"
TOTAL = 108.0


def ensure_edge():
    try:
        urllib.request.urlopen(CDP_URL + "/json/version", timeout=2).read()
        return None
    except Exception:
        pass
    edge = next((p for p in EDGE_CANDIDATES if os.path.exists(p)), None)
    if not edge:
        sys.exit("Edge not found and no CDP endpoint on :9222")
    proc = subprocess.Popen(
        [edge, "--headless=new", "--disable-gpu", "--hide-scrollbars",
         "--remote-debugging-port=9222", "--user-data-dir=C:\\Temp\\edge-video",
         "--remote-allow-origins=*", "--window-size=1920,1080", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for _ in range(30):
        try:
            urllib.request.urlopen(CDP_URL + "/json/version", timeout=2).read()
            return proc
        except Exception:
            time.sleep(0.5)
    sys.exit("Edge did not open the CDP port")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--out", default=os.path.join(HERE, "..", "IntentLoc_promo.mp4"))
    ap.add_argument("--audio", default=os.path.join(HERE, "..", "audio.wav"))
    ap.add_argument("--poster", default=os.path.join(HERE, "..", "poster.jpg"))
    args = ap.parse_args()

    out = os.path.abspath(args.out)
    audio = os.path.abspath(args.audio)
    poster = os.path.abspath(args.poster)
    def to_win_path(p):
        p = os.path.abspath(p).replace("\\", "/")
        if p.startswith("/mnt/") and len(p) > 6 and p[6] == "/":
            return p[5].upper() + ":" + p[6:]
        return p

    html_url = "file:///" + to_win_path(os.path.join(HERE, "promo.html")) + "?capture=1"

    edge_proc = ensure_edge()
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    nframes = int(round(TOTAL * args.fps))

    cmd = [
        ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(args.fps), "-i", "-",
        "-i", audio,
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
        out,
    ]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    with sync_playwright() as p:
        b = p.chromium.connect_over_cdp(CDP_URL)
        ctx = b.contexts[0]
        page = ctx.new_page()
        page.set_viewport_size({"width": 1920, "height": 1080})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(html_url, wait_until="load")
        page.wait_for_timeout(600)
        page.evaluate("""async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].map(img => img.complete ? 1 : new Promise(r => { img.onload = img.onerror = r; })));
        }""")
        page.wait_for_timeout(200)

        t0 = time.time()
        for i in range(nframes):
            t = i / args.fps
            page.evaluate("(t) => window.renderAt(t)", t)
            data = page.screenshot(type="jpeg", quality=95)
            enc.stdin.write(data)
            if i % 150 == 0:
                el = time.time() - t0
                print(f"frame {i}/{nframes}  t={t:6.2f}s  elapsed {el:5.1f}s  ({i / max(el, 1e-9):.1f} fps)", flush=True)
        enc.stdin.close()
        rc = enc.wait()
        # poster frame
        page.evaluate("(t) => window.renderAt(t)", 3.6)
        page.screenshot(path=poster, type="jpeg", quality=92)
        page.close()
        b.close()
        if errors:
            print("PAGE ERRORS:", errors[:10])

    print("ffmpeg exit", rc, "frames", nframes, "->", out)
    if edge_proc is not None:
        edge_proc.terminate()
    sys.exit(rc)


if __name__ == "__main__":
    main()
