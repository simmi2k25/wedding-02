(() => {
  const video = document.getElementById("heroVideo");
  const gate = document.getElementById("gate");
  const controls = document.getElementById("controls");
  const soundBtn = document.getElementById("soundBtn");
  const replayBtn = document.getElementById("replayBtn");

  // The curtains start closing at ~17.45s. Hold on the names instead of
  // letting the curtains shut on the front page.
  const HOLD_AT = 16.9;
  let held = false;

  function setSound(on) {
    video.muted = !on;
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? "Mute sound" : "Turn sound on");
  }

  function play() {
    held = false;
    const p = video.play();
    if (p && p.catch) {
      // If the browser still refuses sound, fall back to muted playback.
      p.catch(() => { setSound(false); video.play().catch(() => {}); });
    }
  }

  // Keep the page on the front screen until the invitation is opened
  document.body.classList.add("is-locked");

  gate.addEventListener("click", () => {
    document.body.classList.remove("is-locked");
    gate.classList.add("is-hidden");
    controls.hidden = false;
    setSound(true);
    video.currentTime = 0;
    play();
  }, { once: true });

  video.addEventListener("timeupdate", () => {
    if (!held && video.currentTime >= HOLD_AT) {
      held = true;
      video.pause();
      document.body.classList.add("intro-done");
    }
  });

  soundBtn.addEventListener("click", () => setSound(video.muted));

  replayBtn.addEventListener("click", () => {
    document.body.classList.remove("intro-done");
    video.currentTime = 0;
    play();
  });
})();

/* ---------- Scratch to reveal the date ---------- */
(() => {
  const WEDDING = { y: 2027, m: 11, d: 27 };           // Saturday, 27 November 2027
  const ART_CIRCLE = { cx: 512, cy: 945, r: 220 };     // gold circle on the 1024x1536 artwork
  const REVEAL_AT = 0.5;                               // fraction scratched before auto-reveal

  const section = document.getElementById("date");
  const wrap = document.getElementById("scratch");
  const foil = document.getElementById("foil");
  const ctx = foil.getContext("2d", { willReadFrequently: true });
  const art = new Image();
  art.src = "assets/date-bg.webp";

  let size = 0, dpr = 1, drawing = false, last = null, revealed = false, moves = 0;

  function paintFoil() {
    const rect = foil.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = Math.round(rect.width * dpr);
    foil.width = foil.height = size;

    ctx.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip();

    // the foil is the artwork's own gold circle, so it matches the design exactly
    const { cx, cy, r } = ART_CIRCLE;
    if (art.complete && art.naturalWidth) {
      ctx.drawImage(art, cx - r, cy - r, r * 2, r * 2, 0, 0, size, size);
    } else {
      ctx.fillStyle = "#cdb48a"; ctx.fillRect(0, 0, size, size);
    }
    // soft champagne sheen
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(.45, "rgba(255,248,230,.28)");
    g.addColorStop(.55, "rgba(255,248,230,.28)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);

    // engraved "scratch here" label
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `600 ${size * 0.075}px "Cormorant Garamond", Georgia, serif`;
    ctx.letterSpacing = `${size * 0.012}px`;
    ctx.fillStyle = "rgba(255,250,240,.85)";
    ctx.fillText("SCRATCH HERE", size / 2, size * 0.36 + dpr * 1.2);
    ctx.fillStyle = "rgba(125,69,96,.78)";
    ctx.fillText("SCRATCH HERE", size / 2, size * 0.36);
    ctx.font = `${size * 0.05}px serif`;
    ctx.fillStyle = "rgba(160,98,124,.7)";
    ctx.fillText("✦   ✦   ✦", size / 2, size * 0.46);
    ctx.restore();
  }

  function pos(e) {
    const r = foil.getBoundingClientRect();
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
  }

  function scratchTo(p) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.17;
    ctx.beginPath();
    ctx.moveTo((last || p).x, (last || p).y);
    ctx.lineTo(p.x + 0.01, p.y);
    ctx.stroke();
    last = p;
  }

  function scratchedFraction() {
    const data = ctx.getImageData(0, 0, size, size).data;
    const step = Math.max(4, Math.floor(size / 60));
    let total = 0, clear = 0;
    const c = size / 2, r2 = (size / 2) ** 2;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        if ((x - c) ** 2 + (y - c) ** 2 > r2) continue;
        total++;
        if (data[(y * size + x) * 4 + 3] < 40) clear++;
      }
    }
    return total ? clear / total : 0;
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    wrap.classList.add("is-revealed");
    section.classList.add("is-revealed");
    if (navigator.vibrate) navigator.vibrate(30);
    petalShower();
  }

  foil.addEventListener("pointerdown", (e) => {
    if (revealed) return;
    drawing = true; last = null;
    wrap.classList.add("is-touched");
    try { foil.setPointerCapture(e.pointerId); } catch (_) {}
    scratchTo(pos(e));
  });
  foil.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    scratchTo(pos(e));
    if (++moves % 12 === 0 && scratchedFraction() >= REVEAL_AT) reveal();
  });
  const end = () => {
    if (!drawing) return;
    drawing = false; last = null;
    if (scratchedFraction() >= REVEAL_AT) reveal();
  };
  foil.addEventListener("pointerup", end);
  foil.addEventListener("pointercancel", end);

  art.addEventListener("load", paintFoil);
  document.fonts && document.fonts.ready.then(() => { if (!revealed && !moves) paintFoil(); });
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (!revealed && !moves) paintFoil(); }, 150);
  });
  paintFoil();

  /* Petal shower in the palette: blush, rose, lavender, gold */
  function petalShower() {
    const cv = document.getElementById("petals");
    const c = cv.getContext("2d");
    const r = cv.getBoundingClientRect();
    const k = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = r.width * k; cv.height = r.height * k;
    c.scale(k, k);
    const colors = ["#f4c6d3", "#e7a9bf", "#c9a7d9", "#b98bb8", "#e6cf9c", "#c9a45c", "#a0627c"];
    const N = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 70;
    const ps = Array.from({ length: N }, () => ({
      x: r.width / 2 + (Math.random() - .5) * 60,
      y: r.height * 0.6,
      vx: (Math.random() - .5) * 7,
      vy: -Math.random() * 9 - 4,
      s: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - .5) * .25,
      sway: Math.random() * Math.PI * 2,
      col: colors[(Math.random() * colors.length) | 0],
    }));
    const t0 = performance.now();
    (function frame(t) {
      const age = (t - t0) / 1000;
      c.clearRect(0, 0, r.width, r.height);
      c.globalAlpha = Math.max(0, Math.min(1, 4.2 - age));
      for (const p of ps) {
        p.vy = Math.min(p.vy + 0.25, 2.2);
        p.vx *= 0.985;
        p.sway += 0.05;
        p.x += p.vx + Math.sin(p.sway) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        c.save();
        c.translate(p.x, p.y); c.rotate(p.rot);
        c.scale(1, Math.abs(Math.cos(p.sway * 1.3)) * 0.6 + 0.4);
        c.fillStyle = p.col;
        c.beginPath();
        c.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      if (age < 4.3) requestAnimationFrame(frame);
      else c.clearRect(0, 0, r.width, r.height);
    })(t0);
  }

  /* Add to Calendar: downloads an .ics with the date (all-day event) */
  document.getElementById("calBtn").addEventListener("click", () => {
    const pad = (n) => String(n).padStart(2, "0");
    const start = `${WEDDING.y}${pad(WEDDING.m)}${pad(WEDDING.d)}`;
    const next = new Date(Date.UTC(WEDDING.y, WEDDING.m - 1, WEDDING.d + 1));
    const endD = `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nanda and Reyhan//Wedding//EN",
      "BEGIN:VEVENT",
      `UID:nanda-reyhan-${start}@wedding`,
      `DTSTAMP:${start}T000000Z`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${endD}`,
      "SUMMARY:Wedding of Nanda & Reyhan",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "Nanda-Reyhan-Wedding.ics" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
})();
