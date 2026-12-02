/* Scroll animation layer: GSAP + ScrollTrigger + SplitText + Flip, with Lenis smooth scrolling.
   The page is complete without this file; everything here is enhancement only. */
(() => {
  "use strict";
  const root = document.documentElement;
  const ready = () => root.classList.remove("intro");
  const { gsap, ScrollTrigger, SplitText, Flip, Lenis } = window;
  if (!gsap || !ScrollTrigger || matchMedia("(prefers-reduced-motion: reduce)").matches) { ready(); return; }

  gsap.registerPlugin(...[ScrollTrigger, SplitText, Flip].filter(Boolean));
  root.classList.add("gsap");
  gsap.defaults({ ease: "power3.out", duration: 1 });
  gsap.config({ nullTargetWarn: false }); // not every page has every element
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Smooth scrolling (mouse and trackpad only; touch stays native) ---------- */
  let lenis;
  if (Lenis && fine) {
    lenis = new Lenis({ lerp: 0.1, anchors: { offset: -90 } });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener("site:lock", (ev) => (ev.detail ? lenis.stop() : lenis.start()));
    $("#nav").setAttribute("data-lenis-prevent", "");
  }

  /* ---------- Progress line and self-hiding header ---------- */
  const bar = document.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.append(bar);
  gsap.to(bar, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  const header = $("[data-header]");
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate: (st) => header.classList.toggle("away", st.direction === 1 && st.scroll() > 500 && !$("#nav.open"))
  });

  /* ---------- Opening sequence ---------- */
  const heroText = $(".hero-text, .page-hero .wrap, .plain-hero .wrap");
  const opening = () => {
    if (!heroText) { ready(); return; }
    const title = $("h1", heroText);
    const rest = [...heroText.children].filter((el) => el !== title);
    const tl = gsap.timeline();
    if (SplitText && title) {
      const split = SplitText.create(title, { type: "lines,words", mask: "lines" });
      // Alternate lines sweep in from opposite sides
      tl.from(split.lines, { xPercent: (i) => (i % 2 ? 118 : -118), stagger: 0.14, duration: 1.4, ease: "power4.out" }, 0.1);
      tl.from(split.words, { yPercent: 40, opacity: 0, stagger: 0.05, duration: 0.9 }, 0.2);
    }
    tl.from(rest, { y: 30, autoAlpha: 0, stagger: 0.1 }, 0.35);
    const media = $(".page-hero .bg, .hero .slides, .hero-film");
    if (media) tl.from(media, { scale: 1.18, duration: 2.2, ease: "power2.out" }, 0);
    const booking = $(".booking");
    if (booking) tl.from(booking, { y: 70, autoAlpha: 0 }, 0.7);
    ready();
  };
  // Wait for the display font briefly so line breaks are correct
  Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 700))]).then(opening);

  /* ---------- Pinned scenes (created in page order) ---------- */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px) and (min-height: 560px)", () => {
    const story = $(".story");
    if (!story) return;
    story.classList.add("cinema");
    const stage = $(".story-stage", story);
    const acts = $$(".act", story);
    const dots = $$(".story-progress span", story);
    const diamond = (r) => `polygon(50% ${50 - r}%, ${50 + r}% 50%, 50% ${50 + r}%, ${50 - r}% 50%)`;
    const mark = (p) => {
      const n = Math.round(p * (acts.length - 1));
      dots.forEach((d, i) => d.classList.toggle("on", i === n));
    };
    const tl = gsap.timeline({
      defaults: { ease: "none", duration: 1 },
      scrollTrigger: {
        trigger: stage, start: "top top", end: () => "+=" + (acts.length - 1) * innerHeight,
        pin: true, scrub: 0.6, invalidateOnRefresh: true, refreshPriority: 2,
        onUpdate: (st) => mark(st.progress)
      }
    });
    acts.slice(1).forEach((act, i) => {
      const prev = acts[i];
      tl.fromTo(act, { clipPath: diamond(0) }, { clipPath: diamond(105), ease: "power1.in" }, i)
        .fromTo($("img", act), { scale: 1.35 }, { scale: 1 }, i)
        .to($("img", prev), { scale: 1.2 }, i)
        .to($(".act-text", prev), { y: -90, autoAlpha: 0, duration: 0.4 }, i)
        .fromTo($(".act-text", act).children, { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.35 }, i + 0.5);
    });
    mark(0);
    // Keyboard users: scroll to whichever scene receives focus
    const onFocus = (ev) => {
      const i = acts.indexOf(ev.target.closest(".act"));
      if (i < 0 || !ev.target.matches(":focus-visible")) return;
      stage.scrollTop = 0;
      const st = tl.scrollTrigger;
      const y = st.start + (st.end - st.start) * (i / (acts.length - 1));
      if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo({ top: y, behavior: "instant" });
    };
    stage.addEventListener("focusin", onFocus);
    return () => { story.classList.remove("cinema"); stage.removeEventListener("focusin", onFocus); };
  });

  // Our Spaces: cards travel right to left as you scroll, on phones too
  mm.add("(min-height: 500px)", () => {
    const section = $(".showcase");
    if (!section) return;
    section.classList.add("sideways");
    const track = $(".venues", section);
    $$(".venue", track).forEach((v) => v.classList.remove("reveal"));
    const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    const slide = gsap.to(track, {
      x: () => -distance(), ease: "none",
      scrollTrigger: { trigger: section, start: "top top", end: () => "+=" + distance(), pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 1 }
    });
    $$(".venue img", track).forEach((img) => gsap.fromTo(img, { xPercent: -6 }, {
      xPercent: 6, ease: "none",
      scrollTrigger: { trigger: img.parentElement, containerAnimation: slide, start: "left right", end: "right left", scrub: true }
    }));
    // Keyboard users: bring the focused card into view
    const onFocus = (ev) => {
      const card = ev.target.closest(".venue");
      if (!card || !card.matches(":focus-visible")) return;
      section.scrollLeft = 0; track.parentElement.scrollLeft = 0;
      const st = slide.scrollTrigger;
      const wanted = card.offsetLeft - (innerWidth - card.offsetWidth) / 2;
      const y = st.start + gsap.utils.clamp(0, distance(), wanted);
      if (lenis) lenis.scrollTo(y); else scrollTo(0, y);
    };
    track.addEventListener("focusin", onFocus);
    return () => { section.classList.remove("sideways"); track.removeEventListener("focusin", onFocus); gsap.set(track, { clearProps: "transform" }); };
  });

  /* ---------- Hero parallax ---------- */
  const hero = $(".hero, .page-hero");
  if (hero) {
    const scrub = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
    gsap.to($$(".slides, .bg, .hero-film", hero), { yPercent: 18, ease: "none", scrollTrigger: scrub });
    gsap.fromTo($(".wrap", hero), { y: 0, opacity: 1 }, { y: -80, opacity: 0.15, ease: "none", immediateRender: false, scrollTrigger: { ...scrub } });
  }

  /* ---------- Moving band: follows scroll speed and direction ---------- */
  const track = $(".marquee-track");
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, ease: "none", duration: 32, repeat: -1 });
    loop.totalTime(loop.duration() * 100); // room to run backwards
    ScrollTrigger.create({
      trigger: ".marquee", start: "top bottom", end: "bottom top",
      onUpdate: (st) => {
        const boost = gsap.utils.clamp(-6, 6, st.getVelocity() / 250);
        gsap.to(loop, { timeScale: st.direction * (1 + Math.abs(boost)), duration: 0.2, overwrite: true,
          onComplete: () => gsap.to(loop, { timeScale: st.direction, duration: 1.2 }) });
      }
    });
  }

  /* ---------- Section headings: text beside a photo slides across; centred headings rise ---------- */
  // +1 = enters from the right (moves right to left); -1 = enters from the left
  const sideOf = (el) => { const s = el.closest(".split"); return s ? (s.classList.contains("flip") ? -1 : 1) : 0; };
  $$(".head, .split-text, .cta .wrap, .story-intro").forEach((block) => {
    const title = $("h2", block);
    const kicker = $(".kicker", block);
    const side = sideOf(block);
    if (kicker) gsap.from(kicker, { letterSpacing: ".7em", x: side * 60, autoAlpha: 0, duration: 1.2, scrollTrigger: { trigger: block, start: "top 85%", once: true } });
    if (title && SplitText) {
      SplitText.create(title, {
        type: "lines,words", mask: "lines", autoSplit: true,
        onSplit: (s) => gsap.from(s.words, side
          ? { xPercent: side * 120, stagger: 0.06, duration: 1.2, ease: "power4.out", scrollTrigger: { trigger: title, start: "top 88%", once: true } }
          : { yPercent: 110, stagger: 0.05, ease: "power4.out", scrollTrigger: { trigger: title, start: "top 88%", once: true } })
      });
    }
  });

  /* ---------- Photographs: wipe in from the side, then drift inside the frame ---------- */
  $$("figure.arch, figure.frame").forEach((fig) => {
    const img = $("img", fig);
    const shot = document.createElement("span");
    shot.className = "shot";
    img.replaceWith(shot);
    shot.append(img);
    fig.classList.remove("reveal");
    const side = -sideOf(fig) || -1; // photo comes from the opposite side to its text
    const closed = side < 0 ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)";
    gsap.fromTo(shot, { clipPath: closed }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "power4.inOut",
      scrollTrigger: { trigger: fig, start: "top 82%", once: true }, onComplete: () => gsap.set(shot, { clearProps: "clipPath" }) });
    gsap.from(fig, { x: side * 90, duration: 1.5, ease: "power4.out", scrollTrigger: { trigger: fig, start: "top 82%", once: true } });
    gsap.fromTo(img, { xPercent: side * -6, scale: 1.2 }, { xPercent: side * 6, scale: 1.2, ease: "none",
      scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true } });
    if (fig.classList.contains("arch")) gsap.from(fig, { borderColor: "rgba(212,164,56,0)", duration: 1.6, scrollTrigger: { trigger: fig, start: "top 82%", once: true } });
  });

  /* ---------- Everything else slides or rises into place, in small groups ---------- */
  const rising = $$(".reveal").filter((el) => !el.matches(".head, .split-text") && !el.closest(".cta"));
  const settle = (els) => els.forEach((el) => { el.classList.add("in", "shown"); gsap.set(el, { clearProps: "transform,opacity,visibility" }); });
  const entry = (el, i) => {
    if (el.matches(".features li")) return { x: 120, y: 0 };                 // right to left
    if (el.matches(".card")) return { x: -90, y: 0 };                        // left to right
    if (el.matches(".menu-list li, .faq details")) return { x: i % 2 ? 100 : -100, y: 0 };
    if (el.matches(".tile") && !el.closest(".gallery")) {                    // outer columns slide in, middle rises
      const at = [...el.parentElement.children].indexOf(el);
      if (innerWidth < 900) return { x: at % 2 ? 90 : -90, y: 0 };
      return { x: [-120, 0, 120][at % 3], y: at % 3 === 1 ? 90 : 0 };
    }
    return { x: 0, y: 60 };
  };
  rising.forEach((el, i) => gsap.set(el, { ...entry(el, i), opacity: 0 }));
  ScrollTrigger.batch(rising, {
    start: "top 92%", once: true,
    onEnter: (els) => gsap.to(els, { x: 0, y: 0, opacity: 1, stagger: 0.08, duration: 1, overwrite: true, onComplete: () => settle(els) })
  });
  // Text columns: heading is handled above, remaining lines follow it from the same side
  $$(".head, .split-text, .cta .wrap").forEach((block) => {
    block.classList.add("in");
    const side = sideOf(block);
    const lines = [...block.children].filter((el) => !el.matches("h2, .kicker"));
    if (lines.length) gsap.from(lines, { x: side * 80, y: side ? 0 : 34, autoAlpha: 0, stagger: 0.09, delay: 0.15, scrollTrigger: { trigger: block, start: "top 85%", once: true } });
    // Paragraph text fills in word by word as you read down the page
    if (SplitText && block.matches(".split-text")) $$(":scope > p:not(.kicker)", block).forEach((p) => {
      SplitText.create(p, { type: "words", autoSplit: true,
        onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.2 }, { opacity: 1, stagger: 0.1, ease: "none",
          scrollTrigger: { trigger: p, start: "top 88%", end: "bottom 55%", scrub: true } }) });
    });
  });

  /* ---------- Photo rails and outlined words: opposite directions, tied to scroll ---------- */
  const rail = $(".rail");
  if (rail) {
    const rows = $$(".rail-row", rail);
    const words = $$(".outline", rail);
    const pull = (el, from, to, scrub = 1) => gsap.fromTo(el, { xPercent: from }, { xPercent: to, ease: "none",
      scrollTrigger: { trigger: rail, start: "top bottom", end: "bottom top", scrub } });
    pull(words[0], 0, -42, 0.8);          // right to left
    pull(rows[0], 4, -34);                // right to left
    pull(rows[1], -34, 4);                // left to right
    pull(words[1], -42, 0, 0.8);          // left to right
    ScrollTrigger.create({
      trigger: rail, start: "top bottom", end: "bottom top",
      onUpdate: (st) => {
        const lean = gsap.utils.clamp(-7, 7, st.getVelocity() / -450);
        gsap.to([...rows, ...words], { skewX: lean, duration: 0.25, overwrite: "auto",
          onComplete: () => gsap.to([...rows, ...words], { skewX: 0, duration: 0.9, ease: "power3.out" }) });
      }
    });
  }

  /* ---------- Reviews glide right to left on wider screens ---------- */
  mm.add("(min-width: 901px)", () => {
    const sec = $(".voices");
    if (!sec) return;
    const list = $(".reviews", sec);
    const cards = $$(".review", list);
    sec.classList.add("run");
    cards.forEach((c) => c.classList.remove("reveal"));
    gsap.set(cards, { clearProps: "all" });
    const travel = () => Math.max(0, list.scrollWidth - document.documentElement.clientWidth);
    const glide = gsap.fromTo(list, { x: () => 0 }, { x: () => -travel(), ease: "none",
      scrollTrigger: { trigger: sec, start: "top 80%", end: "bottom 30%", scrub: 0.9, invalidateOnRefresh: true } });
    return () => { sec.classList.remove("run"); cards.forEach((c) => c.classList.add("reveal", "in")); glide.scrollTrigger && glide.scrollTrigger.kill(); gsap.set(list, { clearProps: "transform" }); };
  });

  /* ---------- Footer columns arrive from the right ---------- */
  const cols = $$(".site-footer .cols > *");
  if (cols.length) gsap.from(cols, { x: 110, autoAlpha: 0, stagger: 0.12, duration: 1.1,
    scrollTrigger: { trigger: ".site-footer", start: "top 88%", once: true } });
  // Never leave focused content invisible
  document.addEventListener("focusin", (ev) => {
    const hidden = ev.target.closest(".reveal:not(.shown)");
    if (hidden && rising.includes(hidden)) { gsap.killTweensOf(hidden); settle([hidden]); }
  });

  /* ---------- Film grows to meet the viewer ---------- */
  // One smooth scrubbed growth only (no second reveal tween fighting it)
  const video = $(".video");
  if (video) {
    gsap.fromTo(video, { scale: 0.8, borderRadius: "180px" }, { scale: 1, borderRadius: "0px", ease: "power1.out",
      scrollTrigger: { trigger: video, start: "top bottom", end: "center center", scrub: 0.6 } });
  }

  /* ---------- Rotating facets behind the closing call to action ---------- */
  $$(".cta").forEach((cta) => {
    [[340, "8%", "-12%"], [200, "78%", "55%"], [120, "66%", "8%"]].forEach(([size, left, top], i) => {
      const f = document.createElement("span");
      f.className = "facet";
      f.setAttribute("aria-hidden", "true");
      Object.assign(f.style, { width: size + "px", height: size + "px", left, top });
      cta.prepend(f);
      gsap.fromTo(f, { rotate: 20, y: 90 }, { rotate: 135 + i * 30, y: -90, ease: "none", scrollTrigger: { trigger: cta, start: "top bottom", end: "bottom top", scrub: 1 } });
    });
  });

  /* ---------- Footer wordmark ---------- */
  const word = $(".wordmark");
  if (word) gsap.fromTo(word, { letterSpacing: "-.04em", yPercent: 45 }, { letterSpacing: ".06em", yPercent: 0, ease: "none",
    scrollTrigger: { trigger: word, start: "top bottom", end: "max", scrub: 0.6 } });

  /* ---------- Gallery filter: tiles glide to their new places ---------- */
  if (Flip) {
    window.siteFilter = (tiles, apply) => {
      const pending = tiles.filter((t) => t.classList.contains("reveal") && !t.classList.contains("shown"));
      gsap.killTweensOf(pending);
      settle(pending);
      gsap.killTweensOf(tiles);
      gsap.set(tiles, { clearProps: "all" });
      const state = Flip.getState(tiles);
      apply();
      Flip.from(state, {
        duration: 0.7, ease: "power2.inOut", absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.6 }),
        onComplete: () => ScrollTrigger.refresh()
      });
    };
  }

  /* ---------- Pointer effects ---------- */
  if (fine) {
    const cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    document.body.append(cursor);
    const cx = gsap.quickTo(cursor, "x", { duration: 0.35 });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.35 });
    addEventListener("pointermove", (ev) => {
      cx(ev.clientX); cy(ev.clientY);
      const t = ev.target;
      cursor.classList.toggle("show", !t.closest("input, select, textarea, iframe, video, dialog"));
      const view = !!t.closest(".tile, .venue");
      cursor.classList.toggle("view", view);
      cursor.classList.toggle("link", !view && !!t.closest("a, button, summary"));
    }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.remove("show"));

    $$(".btn, .play, .float-wa").forEach((el) => {
      const x = gsap.quickTo(el, "x", { duration: 0.4 });
      const y = gsap.quickTo(el, "y", { duration: 0.4 });
      el.addEventListener("pointermove", (ev) => {
        const r = el.getBoundingClientRect();
        x((ev.clientX - r.left - r.width / 2) * 0.2);
        y((ev.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener("pointerleave", () => { x(0); y(0); });
    });

    $$(".review, .card, .features li").forEach((el) => {
      el.addEventListener("pointermove", (ev) => {
        if (!el.classList.contains("shown") && el.classList.contains("reveal")) return;
        const r = el.getBoundingClientRect();
        gsap.to(el, { rotateY: ((ev.clientX - r.left) / r.width - 0.5) * 7, rotateX: -((ev.clientY - r.top) / r.height - 0.5) * 7,
          transformPerspective: 800, duration: 0.4, overwrite: "auto" });
      });
      el.addEventListener("pointerleave", () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.7, overwrite: "auto" }));
    });
  }

  // Measure again in document order once images and fonts have settled
  const remeasure = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
  addEventListener("load", remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
})();
