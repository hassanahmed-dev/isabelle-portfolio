/* =========================================================
   ISABELLE — Portfolio interactions
   GSAP + ScrollTrigger + Lenis + Canvas particles
   ========================================================= */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = typeof gsap !== "undefined";

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Text splitting ---------- */
  // Words in headings
  $$(".split-words").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    const g = el.classList.contains("grad") ? ' class="grad"' : "";
    el.classList.remove("grad");
    el.innerHTML = words.map((w) => `<span class="word"><span${g}>${w}</span></span>`).join(" ");
  });
  // Characters in statement
  const st = $("#statementText");
  if (st) {
    st.innerHTML = st.textContent
      .split("")
      .map((c) => (c === " " ? " " : `<span class="ch">${c}</span>`))
      .join("");
  }

  /* ---------- Particles (fireflies + petals) ----------
     Glows are pre-rendered once into small sprites, so each frame is
     only cheap drawImage calls (no per-frame shadowBlur). */
  const cvs = $("#particles");
  const ctx = cvs.getContext("2d");
  let W, H, DPR, parts = [], running = true;
  const mouse = { x: -999, y: -999 };
  const COLORS = ["#e9d5ff", "#c084fc", "#f0abfc", "#a855f7"];
  const S = 32; // sprite size
  const sprite = (c, petal) => {
    const o = document.createElement("canvas");
    o.width = o.height = S;
    const g = o.getContext("2d");
    const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    rg.addColorStop(0, c); rg.addColorStop(petal ? 0.35 : 0.18, c); rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    if (petal) { g.translate(S / 2, S / 2); g.scale(1, 0.45); g.beginPath(); g.arc(0, 0, S / 2, 0, Math.PI * 2); g.fill(); }
    else g.fillRect(0, 0, S, S);
    return o;
  };
  const DOTS = COLORS.map((c) => sprite(c, false));
  const PETALS = COLORS.map((c) => sprite(c, true));

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 1.5);
    W = cvs.width = innerWidth * DPR;
    H = cvs.height = innerHeight * DPR;
    cvs.style.width = innerWidth + "px";
    cvs.style.height = innerHeight + "px";
    const n = Math.round(Math.min(fine ? 60 : 28, (innerWidth * innerHeight) / 20000));
    parts = Array.from({ length: n }, () => makeP(true));
  }
  function makeP(rand) {
    const petal = Math.random() < 0.25, ci = (Math.random() * COLORS.length) | 0;
    return {
      x: Math.random() * W,
      y: rand ? Math.random() * H : H + 20 * DPR,
      r: (petal ? 10 + Math.random() * 10 : 6 + Math.random() * 8) * DPR,
      vx: (Math.random() - 0.5) * 0.25 * DPR,
      vy: -(0.15 + Math.random() * 0.45) * DPR,
      a: Math.random() * Math.PI * 2,
      va: (Math.random() - 0.5) * 0.02,
      tw: Math.random() * Math.PI * 2,
      img: petal ? PETALS[ci] : DOTS[ci],
      petal,
    };
  }
  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    const mx = mouse.x * DPR, my = mouse.y * DPR, R = 140 * DPR;
    for (const p of parts) {
      p.tw += 0.03;
      p.a += p.va;
      p.x += p.vx + Math.sin(p.tw * 0.5) * 0.15 * DPR;
      p.y += p.vy;
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < R * R) {
        const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 2.2;
        p.x += (dx / d) * f; p.y += (dy / d) * f;
      }
      if (p.y < -30 * DPR || p.x < -30 * DPR || p.x > W + 30 * DPR) Object.assign(p, makeP(false));
      ctx.globalAlpha = 0.45 + Math.sin(p.tw) * 0.35;
      if (p.petal) {
        ctx.setTransform(Math.cos(p.a), Math.sin(p.a), -Math.sin(p.a), Math.cos(p.a), p.x, p.y);
        ctx.drawImage(p.img, -p.r / 2, -p.r / 2, p.r, p.r);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      } else ctx.drawImage(p.img, p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }
  resize();
  let rT;
  addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(resize, 150); });
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running && !reduce) requestAnimationFrame(tick);
  });
  if (!reduce) requestAnimationFrame(tick);

  /* ---------- Cursor ---------- */
  const cur = $("#cursor"), dot = $("#cursorDot"), label = $("#cursorLabel");
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener("mousemove", (e) => {
    tx = e.clientX; ty = e.clientY;
    mouse.x = e.clientX; mouse.y = e.clientY;
    dot.style.transform = `translate(${tx}px, ${ty}px)`;
  });
  (function follow() {
    cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
    cur.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(follow);
  })();
  if (fine) {
    document.addEventListener("mouseover", (e) => {
      const t = e.target.closest("[data-cursor]");
      const l = e.target.closest("a, button, summary");
      cur.classList.toggle("is-hover", !!t);
      cur.classList.toggle("is-link", !t && !!l);
      label.textContent = t ? t.dataset.cursor : "";
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (fine) {
    $$(".magnetic").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.3}px, ${y * 0.35}px)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transition = "transform .6s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 600);
      });
    });
  }

  /* ---------- 3D tilt ---------- */
  if (fine) {
    $$(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(1000px) rotateY(${(px - 0.5) * 12}deg) rotateX(${(0.5 - py) * 12}deg)`;
        el.style.setProperty("--mx", px * 100 + "%");
        el.style.setProperty("--my", py * 100 + "%");
      });
      el.addEventListener("mouseleave", () => {
        el.style.transition = "transform .8s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 800);
      });
    });
  }

  /* ---------- Hero mouse parallax ---------- */
  const heroArt = $(".hero__art");
  if (fine && heroArt) {
    $("#hero").addEventListener("mousemove", (e) => {
      const x = (e.clientX / innerWidth - 0.5) * 2, y = (e.clientY / innerHeight - 0.5) * 2;
      heroArt.style.transform = `translate(${x * -14}px, ${y * -12}px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)`;
    });
  }

  /* ---------- Nav ---------- */
  const nav = $("#nav");
  let lastY = 0;
  const onScrollNav = (y) => {
    nav.classList.toggle("is-scrolled", y > 40);
    nav.classList.toggle("is-hidden", y > lastY && y > 400 && !menu.classList.contains("is-open"));
    lastY = y;
  };
  const burger = $("#burger"), menu = $("#menu");
  burger.addEventListener("click", () => {
    burger.classList.toggle("is-open");
    menu.classList.toggle("is-open");
  });
  $$("a", menu).forEach((a) => a.addEventListener("click", () => {
    burger.classList.remove("is-open");
    menu.classList.remove("is-open");
  }));

  /* ---------- Testimonials ---------- */
  const items = $$(".love__item"), dots = $$("#loveDots button");
  let li = 0, lt;
  const showLove = (i) => {
    li = i;
    items.forEach((el, k) => el.classList.toggle("is-active", k === i));
    dots.forEach((el, k) => el.classList.toggle("is-active", k === i));
  };
  const loopLove = () => { clearInterval(lt); lt = setInterval(() => showLove((li + 1) % items.length), 5000); };
  dots.forEach((d, i) => d.addEventListener("click", () => { showLove(i); loopLove(); }));
  if (items.length) loopLove();

  /* ---------- FAQ: one open at a time ---------- */
  $$(".faq__item").forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) $$(".faq__item").forEach((o) => o !== d && (o.open = false));
  }));

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox"), lbMedia = $("#lbMedia"), lbCap = $("#lbCap");
  let dragged = false;
  $$(".card").forEach((c) => c.addEventListener("click", () => {
    if (dragged) return;
    lbMedia.innerHTML = "";
    const im = $("img", c);
    if (im) { const big = im.cloneNode(); big.loading = "eager"; lbMedia.appendChild(big); }
    lbCap.textContent = $("h3", c).textContent;
    lb.classList.add("is-open");
    lenis && lenis.stop();
  }));
  const closeLb = () => { lb.classList.remove("is-open"); lenis && lenis.start(); };
  $("#lbClose").addEventListener("click", closeLb);
  lb.addEventListener("click", (e) => e.target === lb && closeLb());
  addEventListener("keydown", (e) => e.key === "Escape" && closeLb());

  /* ---------- Gallery filters ---------- */
  $$(".filter").forEach((b) => b.addEventListener("click", () => {
    $$(".filter").forEach((x) => x.classList.toggle("is-active", x === b));
    const f = b.dataset.filter;
    $$(".card").forEach((c) => c.classList.toggle("is-dim", f !== "all" && c.dataset.cat !== f));
  }));

  /* =========================================================
     GSAP-powered motion
     ========================================================= */
  let lenis = null;

  if (!hasGSAP) {
    // graceful fallback
    $("#loader").remove();
    document.body.classList.remove("is-loading");
    $$(".reveal-up").forEach((e) => { e.style.opacity = 1; e.style.transform = "none"; });
    addEventListener("scroll", () => onScrollNav(scrollY));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  if (typeof Lenis !== "undefined" && !reduce) {
    lenis = new Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on("scroll", (e) => { ScrollTrigger.update(); onScrollNav(e.scroll); });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    addEventListener("scroll", () => onScrollNav(scrollY));
  }

  // Anchor links via Lenis
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const t = id === "#top" ? 0 : $(id);
    if (t === null) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(t, { offset: 0, duration: 1.6 }) : (t === 0 ? scrollTo(0, 0) : t.scrollIntoView({ behavior: "smooth" }));
  }));

  /* ---------- Preloader ---------- */
  const countEl = $("#loaderCount");
  const counter = { v: 0 };
  const intro = gsap.timeline({ paused: true });

  gsap.timeline()
    .to(counter, {
      v: 100, duration: reduce ? 0.1 : 0.5, ease: "power2.out",
      onUpdate: () => (countEl.textContent = Math.round(counter.v)),
    })
    .to(".loader__sigil, .loader__count", { opacity: 0, scale: 0.85, duration: 0.3, ease: "power2.in" })
    .to(".loader__curtain", { scaleY: 1, duration: 0.4, ease: "power4.inOut" }, "<0.05")
    .set(".loader", { background: "transparent" })
    .to(".loader__curtain--top", { yPercent: -100, duration: 0.55, ease: "power4.inOut" })
    .to(".loader__curtain--bot", { yPercent: 100, duration: 0.55, ease: "power4.inOut" }, "<")
    .add(() => intro.play(), "<0.2")
    .add(() => { $("#loader").remove(); document.body.classList.remove("is-loading"); ScrollTrigger.refresh(); });

  /* ---------- Hero intro ---------- */
  intro
    .from(".nav > *", { y: -40, opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out" })
    .from(".hero__title .split", { yPercent: 115, rotate: 4, duration: 1.3, stagger: 0.12, ease: "power4.out" }, 0)
    .from(".hero__frame", { clipPath: "inset(100% 0 0 0 round 28px)", duration: 1.6, ease: "power4.inOut" }, 0)
    .from(".hero__frame img, .silhouette", { scale: 1.35, duration: 2, ease: "power3.out" }, 0.2)
    .from(".hero__tag", { scale: 0, opacity: 0, stagger: 0.15, duration: 0.8, ease: "back.out(2)" }, 0.9)
    .from(".hero__orbit", { scale: 0.6, opacity: 0, rotate: -60, duration: 2, ease: "power3.out" }, 0)
    .to("#hero .reveal-up", { opacity: 1, y: 0, stagger: 0.1, duration: 1, ease: "power3.out" }, 0.5)
    .from(".hero__scroll", { opacity: 0, y: 20, duration: 0.8 }, 1.2)
    .add(() => {
      $$(".count").forEach((el) => {
        const o = { v: 0 };
        gsap.to(o, { v: +el.dataset.to, duration: 2, ease: "power2.out", onUpdate: () => (el.textContent = Math.round(o.v)) });
      });
    }, 0.8);

  // Hero scroll-out parallax
  gsap.to(".hero__content", { yPercent: -25, opacity: 0.2, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero__frame", { yPercent: 12, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });

  /* ---------- Generic reveals ---------- */
  $$(".reveal-up").filter((el) => !el.closest("#hero")).forEach((el) => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
  });
  $$(".title, .contact__title").forEach((t) => {
    const parts = $$(".word > span, .split", t);
    if (!parts.length || t.closest("#hero")) return;
    gsap.from(parts, { yPercent: 110, rotate: 3, duration: 1.2, stagger: 0.07, ease: "power4.out", scrollTrigger: { trigger: t, start: "top 85%" } });
  });
  $$(".eyebrow .line").forEach((l) => gsap.from(l, { scaleX: 0, transformOrigin: "left", duration: 1, ease: "power3.out", scrollTrigger: { trigger: l, start: "top 90%" } }));

  // Marquee speed-skew with scroll velocity
  const mq = $(".marquee__track");
  if (lenis) {
    const skewTo = gsap.quickTo(mq, "skewX", { duration: 0.4, ease: "power3" });
    lenis.on("scroll", (e) => skewTo(gsap.utils.clamp(-12, 12, e.velocity * -0.6)));
  }

  /* ---------- About ---------- */
  gsap.from(".about__portrait", { clipPath: "inset(20% 20% 20% 20% round 24px)", opacity: 0, duration: 1.6, ease: "power4.out", scrollTrigger: { trigger: ".about__portrait", start: "top 80%" } });
  gsap.from(".about__skills span", { opacity: 0, y: 20, scale: 0.8, stagger: 0.05, duration: 0.6, ease: "back.out(2)", scrollTrigger: { trigger: ".about__skills", start: "top 90%" } });

  /* ---------- Horizontal gallery ---------- */
  const track = $("#workTrack");
  const prog = $("#workProgress");
  const mm = gsap.matchMedia();
  mm.add("(min-width: 641px)", () => {
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: ".work__pin",
        pin: true,
        start: "top top",
        end: () => "+=" + dist(),
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (s) => gsap.set(prog, { scaleX: s.progress }),
      },
    });
    // each card drifts slightly for depth
    $$(".card", track).forEach((c, i) => {
      gsap.fromTo(c, { y: i % 2 ? 40 : -30 }, { y: i % 2 ? -40 : 30, ease: "none", scrollTrigger: { trigger: c, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
    });
    return () => gsap.set(track, { x: 0 });
  });
  mm.add("(max-width: 640px)", () => {
    // native swipe on mobile
    const pin = $(".work__pin");
    pin.style.height = "auto";
    pin.style.padding = "6rem 0 3rem";
    track.style.overflowX = "auto";
    track.style.width = "100%";
    track.style.scrollSnapType = "x mandatory";
    $$(".card, .work__end", track).forEach((c) => (c.style.scrollSnapAlign = "center"));
    track.addEventListener("scroll", () => gsap.set(prog, { scaleX: track.scrollLeft / (track.scrollWidth - track.clientWidth) }));
  });
  gsap.fromTo(".card__media",
    { clipPath: "inset(100% 0% 0% 0% round 20px)", scale: 1.15 },
    { clipPath: "inset(0% 0% 0% 0% round 20px)", scale: 1, stagger: 0.1, duration: 1.4, ease: "power4.out", scrollTrigger: { trigger: "#work", start: "top 75%" } });
  gsap.from(".card__meta", { opacity: 0, y: 30, stagger: 0.1, duration: 1, delay: 0.4, ease: "power3.out", scrollTrigger: { trigger: "#work", start: "top 75%" } });

  // detect drag on track so click-to-open doesn't fire while swiping
  let downX = 0;
  track.addEventListener("pointerdown", (e) => { downX = e.clientX; dragged = false; });
  track.addEventListener("pointerup", (e) => { dragged = Math.abs(e.clientX - downX) > 6; });

  /* ---------- Services ---------- */
  gsap.from(".svc", {
    opacity: 0, y: 100, rotateX: -25, transformOrigin: "50% 100%", stagger: { each: 0.1, grid: "auto", from: "start" },
    duration: 1.2, ease: "power4.out", scrollTrigger: { trigger: ".services__grid", start: "top 80%" },
  });

  /* ---------- Statement char reveal ---------- */
  gsap.to(".statement__text .ch", {
    color: "#f4ecff", stagger: 0.02, ease: "none",
    scrollTrigger: { trigger: ".statement", start: "top 75%", end: "bottom 60%", scrub: true },
  });

  /* ---------- Process path draw + steps ---------- */
  const path = $("#processPath");
  if (path) {
    gsap.fromTo(path, { strokeDasharray: 1000, strokeDashoffset: 1000 }, {
      strokeDashoffset: 0, ease: "none",
      scrollTrigger: { trigger: ".process__wrap", start: "top 70%", end: "bottom 70%", scrub: true },
    });
  }
  $$(".step").forEach((s) => {
    gsap.from($(".step__body", s), { opacity: 0, x: 80, duration: 1, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 82%" } });
    ScrollTrigger.create({ trigger: s, start: "top 70%", end: "bottom 30%", toggleClass: "is-active" });
  });

  /* ---------- Contact ---------- */
  gsap.from(".contact__ring", { scale: 0.4, opacity: 0, duration: 2, ease: "power3.out", scrollTrigger: { trigger: ".contact", start: "top 75%" } });

  /* ---------- Footer big text ---------- */
  gsap.from(".footer__big", { yPercent: 60, opacity: 0, duration: 1.5, ease: "power4.out", scrollTrigger: { trigger: ".footer", start: "top 95%" } });

  // triggers were created out of page order (pinned gallery sits mid-page) — sort so pin spacing is accounted for
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  addEventListener("load", () => {
    ScrollTrigger.refresh();
    const warm = () => $$("img[loading=lazy]").forEach((i) => (i.loading = "eager"));
    "requestIdleCallback" in window ? requestIdleCallback(warm, { timeout: 2000 }) : setTimeout(warm, 1200);
  });
})();
