(() => {
  "use strict";

  /* ---------- sticky nav ---------- */
  const nav = document.getElementById("topnav");
  const hero = document.querySelector(".hero");
  const onScroll = () => nav.classList.toggle("show", window.scrollY > hero.offsetHeight * 0.6);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toc = document.getElementById("sidetoc");
  const navLinks = [...document.querySelectorAll(".navlinks a, .sidetoc a")];
  const ids = [...new Set(navLinks.map(a => a.getAttribute("href")))];
  const sections = ids.map(id => document.querySelector(id)).filter(Boolean);
  const setActive = id => {
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
    const cur = document.querySelector(`.navlinks a[href="#${id}"]`);
    if (cur) {
      const bar = cur.parentElement;
      bar.scrollLeft = cur.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2;
    }
  };
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(s => spy.observe(s));
  const onScrollToc = () => toc.classList.toggle("show", window.scrollY > hero.offsetHeight * 0.6);
  window.addEventListener("scroll", onScrollToc, { passive: true });
  onScrollToc();

  /* ---------- reveal on scroll ---------- */
  const revealTargets = document.querySelectorAll(
    ".section-title, .lead, .figure, .card, .contrib-item, .takeaway, .callout, .table-wrap, .bench-card, .res, .dist-chart, .bib"
  );
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  revealTargets.forEach(el => { el.classList.add("reveal"); revealer.observe(el); });

  /* ---------- KaTeX ---------- */
  window.addEventListener("load", () => {
    if (window.renderMathInElement) {
      renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
        ],
        throwOnError: false,
      });
    }
  });

  /* ---------- results table filter ---------- */
  document.querySelectorAll(".seg[data-target]").forEach(seg => {
    const table = document.getElementById(seg.dataset.target);
    seg.addEventListener("click", ev => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      seg.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
      const f = btn.dataset.filter;
      table.querySelectorAll("tbody tr").forEach(tr => {
        tr.hidden = f !== "all" && tr.dataset.g !== f;
      });
    });
  });

  /* ---------- image viewers ---------- */
  const viewers = {
    conv: {
      fig: "conv-viewer",
      items: [
        {
          src: "static/images/vis_crosshair_convergence_unreal.jpg",
          cap: "<b>Unreal Engine (Windows)</b>, instruction “stop level demo”. The crosshair moves from the central viewport (C1) toward the small stop control in the top toolbar: distance to target 0.406 → 0.313 → 0.043, and 0.003 for the final prediction (P).",
        },
        {
          src: "static/images/vis_crosshair_convergence_excel.jpg",
          cap: "<b>Excel (macOS)</b>, instruction “search for excel functionalities”. C1 and C2 form coarse hypotheses over the upper interface, and C3 moves close to the search control in the upper-right corner: distance 0.467 → 0.321 → 0.048, and 0.036 for the final prediction.",
        },
      ],
    },
    small: {
      fig: "small-viewer",
      items: [
        { src: "static/images/vis_small_target_underline_button.jpg", cap: "<b>MMBench-GUI-L2</b>, instruction “Click the underline button in the Font group of the Word ribbon.” The target covers only 0.0057% of the screen." },
        { src: "static/images/vis_small_target_red_flag.jpg", cap: "<b>MMBench-GUI-L2</b>, instruction “Click the red flag icon next to the Amazon email.” The target covers only 0.0081% of the screen." },
        { src: "static/images/vis_small_target_clear_input.jpg", cap: "<b>OSWorld-G</b>, instruction “Click the icon that clears the current input.” The target covers only 0.0073% of the screen." },
        { src: "static/images/vis_small_target_mount_volume.jpg", cap: "<b>MMBench-GUI-L2</b>, instruction “Mount the selected APFS volume.” The target covers only 0.0088% of the screen." },
      ],
    },
  };

  Object.entries(viewers).forEach(([key, cfg]) => {
    const fig = document.getElementById(cfg.fig);
    const img = fig.querySelector("img");
    const cap = fig.querySelector("figcaption");
    const seg = document.querySelector(`.seg[data-viewer="${key}"]`);
    const show = i => {
      const it = cfg.items[i];
      img.src = it.src;
      cap.innerHTML = it.cap;
      seg.querySelectorAll("button").forEach((b, j) => b.classList.toggle("active", j === i));
    };
    seg.addEventListener("click", ev => {
      const btn = ev.target.closest("button");
      if (btn) show(+btn.dataset.idx);
    });
    cfg.items.slice(1).forEach(it => { new Image().src = it.src; });
    show(0);
  });

  /* ---------- distance bar chart ---------- */
  const bars = document.getElementById("dist-bars");
  const tip = document.getElementById("chart-tip");
  const chart = bars.closest(".dist-chart");
  const maxV = 0.4;
  const grow = () => {
    bars.querySelectorAll(".bar").forEach(b => {
      const v = parseFloat(b.dataset.v);
      const pct = (v / maxV) * 100;
      b.querySelector(".fill").style.height = pct + "%";
      b.querySelector(".val").style.bottom = pct + "%";
    });
    bars.classList.add("in");
  };
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) { grow(); obs.disconnect(); }
  }, { threshold: 0.4 }).observe(bars);

  bars.querySelectorAll(".bar").forEach(b => {
    b.addEventListener("mousemove", ev => {
      const r = chart.getBoundingClientRect();
      tip.textContent = `${b.dataset.l}: ${b.dataset.v}`;
      tip.style.left = ev.clientX - r.left + 12 + "px";
      tip.style.top = ev.clientY - r.top - 34 + "px";
      tip.classList.add("on");
    });
    b.addEventListener("mouseleave", () => tip.classList.remove("on"));
  });

  /* ---------- lightbox ---------- */
  const lb = document.getElementById("lightbox");
  const lbImg = lb.querySelector("img");
  const prev = lb.querySelector(".lb-prev");
  const next = lb.querySelector(".lb-next");
  let group = [], idx = 0;

  const render = () => {
    lbImg.src = group[idx];
    prev.hidden = next.hidden = group.length < 2;
  };
  const open = (srcs, i = 0) => {
    group = srcs; idx = i; render();
    lb.classList.add("open"); lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };
  const close = () => {
    lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };
  const step = d => { idx = (idx + d + group.length) % group.length; render(); };

  document.addEventListener("click", ev => {
    const z = ev.target.closest("img.zoomable");
    if (z) return open([z.currentSrc || z.src]);
    const card = ev.target.closest(".bench-card");
    if (card) open([card.dataset.full, card.dataset.alt].filter(Boolean));
  });
  lb.addEventListener("click", ev => {
    if (ev.target === prev) return step(-1);
    if (ev.target === next) return step(1);
    close();
  });
  document.addEventListener("keydown", ev => {
    if (!lb.classList.contains("open")) return;
    if (ev.key === "Escape") close();
    if (ev.key === "ArrowLeft") step(-1);
    if (ev.key === "ArrowRight") step(1);
  });

  /* ---------- copy bibtex ---------- */
  const copyBtn = document.getElementById("copy-bib");
  copyBtn.addEventListener("click", async () => {
    const text = document.getElementById("bib-text").textContent;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied!";
    } catch {
      copyBtn.textContent = "Press Ctrl+C";
      const range = document.createRange();
      range.selectNodeContents(document.getElementById("bib-text"));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    }
    setTimeout(() => (copyBtn.textContent = "Copy"), 1600);
  });
})();
