(() => {
  "use strict";
  const WHATSAPP = "917459810723";
  const EMAIL = "hotelsolitairegkp@gmail.com";
  const cfg = window.SITE_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animated = !calm && !!(window.gsap && window.ScrollTrigger); // motion.js takes over
  window.siteReady = true;
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

  /* Analytics (only when IDs are filled in config.js) */
  if (cfg.ga4Id) {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.ga4Id);
    document.head.append(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", cfg.ga4Id);
  }
  if (cfg.metaPixelId) {
    const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.append(s);
    fbq("init", cfg.metaPixelId);
    fbq("track", "PageView");
  }
  const track = (name) => {
    if (window.gtag) gtag("event", name + "_click", { page: location.pathname });
    if (window.fbq) fbq("track", "Contact", { method: name });
  };
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-track]");
    if (t) track(t.dataset.track);
  });

  /* Header and mobile navigation */
  const header = $("[data-header]");
  const toggle = $(".menu-toggle");
  const nav = $("#nav");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
    emit("site:lock", open);
    paintHeader();
  };
  const paintHeader = () => header.classList.toggle("solid", scrollY > 30 || nav.classList.contains("open"));
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (ev) => { if (ev.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (ev) => { if (ev.key === "Escape" && nav.classList.contains("open")) { setMenu(false); toggle.focus(); } });
  matchMedia("(min-width: 1241px)").addEventListener("change", () => setMenu(false));
  addEventListener("scroll", paintHeader, { passive: true });
  paintHeader();

  /* Reveal on scroll */
  const items = $$(".reveal");
  if (!animated && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -6% 0px" });
    items.forEach((el) => io.observe(el));
  } else if (!animated) items.forEach((el) => el.classList.add("in"));

  /* Hero slideshow */
  const slides = $$("[data-slides] .slide");
  if (slides.length > 1 && !calm) {
    let i = 0, layer = 1;
    setInterval(() => {
      if (document.hidden) return;
      const next = (i + 1) % slides.length;
      const picture = $("img", slides[next]);
      picture.loading = "eager";
      if (!picture.complete) return;
      const old = slides[i];
      slides[next].style.zIndex = ++layer;      // newest photo sweeps in over the top
      slides[next].classList.add("on");
      setTimeout(() => old.classList.remove("on"), 1600);
      i = next;
    }, 5500);
    // Fetch the second slide once the page has settled
    addEventListener("load", () => { $("img", slides[1]).loading = "eager"; });
  }

  /* Dates: today onwards, in the visitor's own time zone */
  const iso = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = iso(new Date());
  $$("input[type=date]").forEach((el) => { el.min = today; });
  const nice = (v) => v ? v.split("-").reverse().join("-") : "";

  const openWhatsApp = (lines) => {
    track("whatsapp");
    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
    const win = window.open(url, "_blank");
    if (win) win.opener = null; else location.href = url;
  };

  const booking = $("[data-booking]");
  if (booking) {
    const { checkin, checkout } = booking.elements;
    checkin.addEventListener("change", () => {
      if (!checkin.value) return;
      const d = new Date(checkin.value + "T00:00");
      d.setDate(d.getDate() + 1);
      checkout.min = iso(d);
      if (checkout.value && checkout.value < checkout.min) checkout.value = "";
    });
    booking.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = booking.elements;
      openWhatsApp(["Hello Hotel Solitaire, I would like to check room availability.",
        `Room: ${f.room.value}`, `Check-in: ${nice(f.checkin.value)}`, `Check-out: ${nice(f.checkout.value)}`,
        `Guests: ${f.guests.value}`]);
    });
  }

  $$("[data-enquiry]").forEach((form) => {
    const note = $(".form-note", form);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = form.elements;
      $$("input, select, textarea", form).forEach((el) => el.classList.add("touched"));
      if (!f.name.value.trim() || !form.checkValidity()) {
        note.textContent = "Please add your name and a valid phone number, and check the date.";
        ($(":invalid", form) || f.name).focus();
        return;
      }
      const lines = ["Hello Hotel Solitaire, I have an enquiry.",
        `Name: ${f.name.value.trim()}`, `Phone: ${f.phone.value.trim()}`, `Enquiry for: ${f.topic.value}`,
        f.date.value && `Date: ${nice(f.date.value)}`, f.time.value && `Time: ${f.time.value}`,
        f.guests.value && `Guests: ${f.guests.value}`, f.message.value.trim() && `Message: ${f.message.value.trim()}`];
      if (ev.submitter && ev.submitter.dataset.channel === "email") {
        track("email");
        location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Enquiry: " + f.topic.value)}&body=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
        note.textContent = "Your email app should open. Press send there to reach us.";
      } else {
        openWhatsApp(lines);
        note.textContent = "WhatsApp is opening. Press send there to reach us.";
      }
    });
  });

  /* Home hero film: plays muted on a loop, with a pause control; stays still for reduced motion */
  const film = $("[data-hero-film]");
  const filmBtn = $("[data-film-toggle]");
  if (film && filmBtn) {
    const show = () => {
      const paused = film.paused;
      filmBtn.textContent = paused ? "Play video" : "Pause video";
      filmBtn.setAttribute("aria-pressed", String(paused));
    };
    film.addEventListener("play", show);
    film.addEventListener("pause", show);
    filmBtn.addEventListener("click", () => (film.paused ? film.play() : film.pause()));
    if (calm) { film.removeAttribute("autoplay"); film.pause(); }
    else film.play().catch(show);
    show();
  }

  /* Walk-through film loads only when asked for */
  $$("[data-video]").forEach((box) => {
    $(".play", box).addEventListener("click", () => {
      const v = document.createElement("video");
      Object.assign(v, { src: box.dataset.video, controls: true, autoplay: true, playsInline: true });
      box.replaceChildren(v);
      v.focus();
    });
  });

  /* Gallery filter */
  $$(".tabs button").forEach((btn) => btn.addEventListener("click", () => {
    $$(".tabs button").forEach((b) => { b.classList.toggle("on", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
    const all = $$(".gallery .tile");
    const apply = () => all.forEach((t) => { t.hidden = btn.dataset.filter !== "all" && t.dataset.cat !== btn.dataset.filter; });
    if (window.siteFilter) window.siteFilter(all, apply); else apply();
  }));

  /* Lightbox */
  const tiles = $$("[data-lightbox]");
  if (tiles.length && window.HTMLDialogElement) {
    const box = document.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "Photo viewer");
    box.setAttribute("data-lenis-prevent", "");
    box.addEventListener("close", () => emit("site:lock", false));
    box.innerHTML = '<img alt=""><p></p><button class="lb-close" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous photo">‹</button><button class="lb-next" aria-label="Next photo">›</button>';
    document.body.append(box);
    let set = [], at = 0;
    const show = (n) => {
      at = (n + set.length) % set.length;
      $("img", box).src = set[at].href;
      $("img", box).alt = set[at].dataset.caption;
      $("p", box).textContent = set[at].dataset.caption;
    };
    tiles.forEach((tile) => tile.addEventListener("click", (ev) => {
      ev.preventDefault();
      set = tiles.filter((t) => t.dataset.lightbox === tile.dataset.lightbox && !t.hidden);
      show(set.indexOf(tile));
      box.showModal();
      emit("site:lock", true);
    }));
    box.addEventListener("click", (ev) => {
      if (ev.target.closest(".lb-prev")) show(at - 1);
      else if (ev.target.closest(".lb-next")) show(at + 1);
      else if (ev.target.tagName !== "IMG") box.close();
    });
    box.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowLeft") show(at - 1);
      if (ev.key === "ArrowRight") show(at + 1);
    });
  }

  /* Menu dishes from config.js */
  const menu = $("[data-menu]");
  if (menu && cfg.menu) {
    $$(".menu-list li", menu).forEach((li) => {
      const dishes = cfg.menu[$("h2", li).textContent];
      if (!dishes || !dishes.length) return;
      const list = document.createElement("dl");
      list.className = "dishes";
      dishes.forEach(([name, price]) => {
        const row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.textContent = name; dd.textContent = price || "";
        row.append(dt, dd); list.append(row);
      });
      li.append(list);
    });
  }

  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
