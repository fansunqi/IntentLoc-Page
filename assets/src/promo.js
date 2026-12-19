(() => {
  "use strict";

  /* ============================================================
     FILL THESE IN LATER — the outro slide shows a placeholder
     while a value is empty.
     ============================================================ */
  const LINKS = {
    arxiv: "",      // e.g. "arxiv.org/abs/2612.xxxxx"
    hfPaper: "",    // e.g. "huggingface.co/papers/2612.xxxxx"
  };

  const TOTAL = 108;

  /* ---------- easing ---------- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const eOut = p => 1 - Math.pow(1 - p, 3);
  const eIn = p => p * p * p;
  const eInOut = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const eBack = (p, s = 1.5) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);

  /* ---------- outro links ---------- */
  const fillLink = (id, value) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (value) {
      el.textContent = value;
      el.classList.remove("empty");
      el.style.color = "var(--ink)";
      el.style.fontWeight = "600";
    }
  };
  fillLink("lnk-arxiv", LINKS.arxiv);
  fillLink("lnk-hf", LINKS.hfPaper);

  /* ---------- build patch grid cells before caching ---------- */
  const pgrid = document.getElementById("pgrid");
  if (pgrid) for (let i = 0; i < 64; i++) pgrid.appendChild(document.createElement("i"));

  /* ---------- cache scene elements ---------- */
  const scenes = [...document.querySelectorAll(".scene")].map(el => ({
    el,
    start: +el.dataset.start,
    end: +el.dataset.end,
  }));

  for (const sc of scenes) {
    const E = sc.E = {};
    E.ins = [...sc.el.querySelectorAll("[data-in]")].map(e => ({
      e, t0: +e.dataset.in, dur: +(e.dataset.dur || 0.55),
      out: e.dataset.out != null ? +e.dataset.out : null,
    }));
    E.pops = [...sc.el.querySelectorAll("[data-pop]")].map(e => ({ e, t0: +e.dataset.pop }));
    E.draws = [...sc.el.querySelectorAll("[data-draw]")].map(e => {
      const direct = e.tagName.toLowerCase() === "path";
      const paths = direct ? [e] : [...e.querySelectorAll("path")];
      return {
        t0: +e.dataset.draw,
        dur: +(e.dataset.drawdur || 0.8),
        paths: paths.filter(p => typeof p.getTotalLength === "function").map((p, i) => {
          const L = p.getTotalLength();
          p.style.strokeDasharray = `${L} ${L}`;
          p.style.strokeDashoffset = L;
          return { p, L, i };
        }),
      };
    });
    E.hls = [...sc.el.querySelectorAll("[data-hl]")].map(e => ({
      e, t0: +e.dataset.hl, dur: +(e.dataset.hldur || 0.6),
    }));
    E.types = [...sc.el.querySelectorAll("[data-type]")].map(e => ({
      e, t0: +e.dataset.type, cps: +(e.dataset.cps || 20), full: e.textContent,
    }));
    E.counts = [...sc.el.querySelectorAll("[data-count]")].map(e => ({
      e, t0: +e.dataset.count, to: +e.dataset.to, dec: +(e.dataset.dec || 0),
      dur: +(e.dataset.dur || 0.9), pre: e.dataset.pre || "", suf: e.dataset.suf || "",
    }));
    E.bars = [...sc.el.querySelectorAll("[data-bar]")].map(e => ({
      e, t0: +e.dataset.bar, val: +e.dataset.val, max: +(e.dataset.max || 100),
      dur: +(e.dataset.dur || 0.8), dir: e.dataset.dir || "y",
    }));
  }

  /* ---------- custom hooks ---------- */
  const xhTrail = document.getElementById("xh-trail");
  const xhLen = xhTrail ? xhTrail.getTotalLength() : 0;
  const PTS = [[500, 336], [600, 196], [702, 96], [769, 45]]; // image px, 826 x 544
  const T = [4.2, 6.8, 9.0, 11.0];
  const segLen = [];
  for (let i = 0; i < 3; i++) segLen.push(Math.hypot(PTS[i + 1][0] - PTS[i][0], PTS[i + 1][1] - PTS[i][1]));
  const segTot = segLen.reduce((a, b) => a + b, 0);

  const HOOKS = {
    s0(lt) {
      const a = document.querySelector("#s0 .aim");
      if (a) a.style.rotate = (lt * 4) + "deg";
      const b = document.querySelector("#s0 .aim2");
      if (b) b.style.rotate = (-lt * 5) + "deg";
    },

    s3(lt) {
      if (!xhTrail) return;
      let px = PTS[0][0], py = PTS[0][1], frac = 0, stage = -1;
      let acc = 0;
      for (let i = 0; i < 3; i++) {
        if (lt >= T[i]) {
          const e = eInOut(clamp((lt - T[i]) / (T[i + 1] - T[i])));
          stage = i;
          px = PTS[i][0] + (PTS[i + 1][0] - PTS[i][0]) * e;
          py = PTS[i][1] + (PTS[i + 1][1] - PTS[i][1]) * e;
          frac = (acc + segLen[i] * e) / segTot;
        }
        acc += segLen[i];
      }
      if (lt >= T[3]) { px = PTS[3][0]; py = PTS[3][1]; frac = 1; stage = 3; }
      xhTrail.style.strokeDasharray = `${xhLen} ${xhLen}`;
      xhTrail.style.strokeDashoffset = xhLen * (1 - frac);

      const xp = (px / 826 * 100).toFixed(3) + "%";
      const yp = (py / 544 * 100).toFixed(3) + "%";
      const xh = document.getElementById("xh");
      const pulse = document.getElementById("xh-pulse");
      const label = document.getElementById("xh-label");
      if (xh) { xh.style.left = xp; xh.style.top = yp; }
      if (pulse) {
        pulse.style.left = xp; pulse.style.top = yp;
        const ph = (lt * 0.85) % 1;
        pulse.style.scale = String(1 + ph * 1.5);
        pulse.style.opacity = String((1 - ph) * 0.9);
      }
      if (label) {
        label.style.left = xp; label.style.top = yp;
        label.textContent = stage < 0 ? "" : stage === 0 ? "L1" : stage === 1 ? "L2" : stage === 2 ? "L3" : "target";
      }
      const pills = document.querySelectorAll("#s3 .d-pill");
      pills.forEach((el, i) => el.classList.toggle("active", i === stage && lt >= T[0]));

      // patch probability grid: sharpens over time
      const cells = document.querySelectorAll("#pgrid i");
      if (cells.length === 64) {
        const gp = clamp((lt - 13.8) / 2.8);
        const sigma = 2.7 - 2.15 * eInOut(gp);
        const tc = 7, tr = 0;
        for (let i = 0; i < 64; i++) {
          const cx = i % 8, cy = Math.floor(i / 8);
          const d2 = (cx - tc) * (cx - tc) + (cy - tr) * (cy - tr);
          const a = Math.exp(-d2 / (2 * sigma * sigma));
          cells[i].style.background = `rgba(255, 138, 46, ${(a * 0.95).toFixed(3)})`;
        }
      }
    },

    s5(lt) {
      const pulse = document.getElementById("emb-pulse");
      if (!pulse) return;
      const ph = (lt * 0.8) % 1;
      pulse.setAttribute("r", (56 + ph * 40).toFixed(1));
      pulse.style.opacity = String(Math.max(0, (1 - ph)) * 0.75);
      pulse.style.fill = "none";
      pulse.style.strokeWidth = "4";
    },
  };

  /* ---------- main render ---------- */
  function renderAt(t) {
    for (const sc of scenes) {
      const { el, start, end } = sc;
      const vis = t >= start - 0.3 && t <= end + 0.3;
      el.style.display = vis ? "block" : "none";
      if (!vis) continue;
      const enter = eOut(clamp((t - (start - 0.3)) / 0.5));
      const leave = 1 - eIn(clamp((t - (end - 0.3)) / 0.5));
      el.style.opacity = Math.min(enter, leave);
      el.style.translate = `0 ${(1 - enter) * 14}px`;
      const lt = t - start;
      const E = sc.E;

      for (const a of E.ins) {
        const p = eOut(clamp((lt - a.t0) / a.dur));
        const q = a.out == null ? 1 : 1 - eIn(clamp((lt - a.out) / 0.4));
        const op = p * q;
        a.e.style.opacity = op;
        a.e.style.visibility = op <= 0.002 ? "hidden" : "visible";
        a.e.style.translate = `0 ${(1 - p) * 14}px`;
      }
      for (const pp of E.pops) {
        const pr = clamp((lt - pp.t0) / 0.45);
        pp.e.style.scale = String(pr <= 0 ? 0.6 : 0.6 + 0.4 * eBack(pr));
      }
      for (const d of E.draws) {
        for (const { p, L, i } of d.paths) {
          const pr = eInOut(clamp((lt - d.t0 - i * 0.06) / d.dur));
          p.style.strokeDashoffset = String(L * (1 - pr));
        }
      }
      for (const h of E.hls) {
        const pr = eOut(clamp((lt - h.t0) / h.dur));
        h.e.style.backgroundSize = `${(pr * 100).toFixed(2)}% 0.58em`;
      }
      for (const ty of E.types) {
        const n = Math.min(ty.full.length, Math.max(0, Math.floor((lt - ty.t0) * ty.cps)));
        ty.e.textContent = ty.full.slice(0, n);
      }
      for (const c of E.counts) {
        const pr = eOut(clamp((lt - c.t0) / c.dur));
        c.e.textContent = c.pre + (c.to * pr).toFixed(c.dec) + c.suf;
      }
      for (const b of E.bars) {
        const pr = eOut(clamp((lt - b.t0) / b.dur));
        const pct = ((b.val * pr / b.max) * 100).toFixed(2) + "%";
        if (b.dir === "x") b.e.style.width = pct; else b.e.style.height = pct;
      }
      const hook = HOOKS[el.id];
      if (hook) hook(lt);
    }
  }

  window.renderAt = renderAt;
  window.PROMO = { TOTAL, LINKS };

  /* ---------- capture or preview ---------- */
  const params = new URLSearchParams(location.search);
  const capture = params.has("capture") || params.has("t");

  if (capture) {
    document.body.classList.add("capture");
    const t0 = params.has("t") ? +params.get("t") : 0;
    renderAt(t0);
    const again = () => renderAt(params.has("t") ? +params.get("t") : 0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    window.addEventListener("load", again);
  } else {
    document.body.classList.add("preview");
    const stage = document.getElementById("stage");
    const fit = () => {
      const z = Math.min(innerWidth / 1920, (innerHeight - 56) / 1080);
      stage.style.zoom = String(z);
    };
    fit();
    window.addEventListener("resize", fit);

    const btn = document.getElementById("btn-play");
    const scrub = document.getElementById("scrubber");
    const clock = document.getElementById("clock");
    scrub.max = String(TOTAL);
    let t = 0, playing = true, last = performance.now();
    btn.addEventListener("click", () => {
      if (!playing && t >= TOTAL - 0.01) t = 0;
      playing = !playing;
      btn.textContent = playing ? "⏸ Pause" : "▶ Play";
      last = performance.now();
    });
    scrub.addEventListener("input", () => { t = +scrub.value; renderAt(t); });
    window.addEventListener("keydown", e => {
      if (e.code === "Space") { e.preventDefault(); btn.click(); }
    });
    const tick = now => {
      if (playing) {
        t += (now - last) / 1000;
        if (t >= TOTAL) { t = TOTAL; playing = false; btn.textContent = "↺ Replay"; }
      }
      last = now;
      renderAt(t);
      scrub.value = String(t);
      clock.textContent = `${t.toFixed(2)} / ${TOTAL.toFixed(1)}`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
})();
