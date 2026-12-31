/* ==========================================================================
   2026 → 2027 · Midnight Cinema for Khushi (Parvati ji)
   Cohesive 4-stage editorial flow:
   1. Minimalist orbital midnight lock (strict until 1 Jan 2027 12:00 AM IST)
   2. Editorial midnight welcome (+ Parvati ji easter egg)
   3. Quiet genuine note + tiny playful question
   4. Full-frame monochrome stipple particle portrait (UNTOUCHED)
   ========================================================================== */

const CONFIG = {
  herName: "Khushi",
  nickname: "Parvati ji",
  targetIso: "2027-01-01T00:00:00+05:30",
  photoPath: "./assets/photo.jpg",
  audioPath: "", // Optional custom MP3 path (e.g. "./assets/ambient.mp3")
  voiceNotePath: "./assets/vn.mp3", // Your personal New Year voice note
  suriliPath: "./assets/surili.mp3", // Plays on Welcome -> Note -> Photos
  jhoomPath: "./assets/jhoom.mp3",   // Starts on Surprise button -> plays on Portrait
  galleryPhotos: [
    { src: "./assets/pic1.jpg", caption: "pretty smile ♡" },
    { src: "./assets/pic2.jpg", caption: "main character energy ✨" },
    { src: "./assets/pic3.jpg", caption: "still my fav click 🎀" },
  ],
  asciiRamp: " .:-=+*#%@",
};

const URL_PARAMS = new URLSearchParams(window.location.search);
const IS_PREVIEW = URL_PARAMS.get("preview") === "true";
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TARGET_MS = Date.parse(CONFIG.targetIso);

/* ==========================================================================
   DOM References
   ========================================================================== */
const el = {
  starCanvas: document.getElementById("starfield-canvas"),
  fxCanvas: document.getElementById("fx-canvas"),
  topBadgeText: document.getElementById("top-badge-text"),
  chapterDots: document.getElementById("chapter-dots"),
  audioToggle: document.getElementById("audio-toggle"),
  iconMuted: document.getElementById("icon-muted"),
  iconSound: document.getElementById("icon-sound"),
  audioLabel: document.getElementById("audio-label"),
  toast: document.getElementById("cinema-toast"),

  screens: {
    lock: document.getElementById("screen-lock"),
    intro: document.getElementById("screen-intro"),
    welcome: document.getElementById("screen-welcome"),
    note: document.getElementById("screen-note"),
    vn: document.getElementById("screen-vn"),
    surprise: document.getElementById("screen-surprise"),
    gallery: document.getElementById("screen-gallery"),
    portrait: document.getElementById("screen-portrait"),
  },

  cdHours: document.getElementById("cd-hours"),
  cdMinutes: document.getElementById("cd-minutes"),
  cdSeconds: document.getElementById("cd-seconds"),
  btnOpenEarly: document.getElementById("btn-open-early"),
  lockTeaseReply: document.getElementById("lock-tease-reply"),
  btnIntroOpen: document.getElementById("btn-intro-open"),
  btnBackIntro: document.getElementById("btn-back-intro"),
  herNameWelcome: document.getElementById("her-name-welcome"),
  herNicknameBtn: document.getElementById("her-nickname-btn"),
  herNicknameWelcome: document.getElementById("her-nickname-welcome"),
  btnWelcomeNext: document.getElementById("btn-welcome-next"),

  noteTapArea: document.getElementById("note-tap-area"),
  noteCoupon: document.getElementById("note-coupon"),
  noteQuestion: document.getElementById("note-question"),
  noteQActions: document.getElementById("note-q-actions"),
  btnNoteYes: document.getElementById("btn-note-yes"),
  btnNoteNo: document.getElementById("btn-note-no"),
  btnBackWelcomeNote: document.getElementById("btn-back-welcome-note"),
  btnNoteSkip: document.getElementById("btn-note-skip"),

  vnScrap: document.querySelector(".vn-scrap"),
  vnAudio: document.getElementById("vn-audio"),
  btnVnPlay: document.getElementById("btn-vn-play"),
  vnIconPlay: document.getElementById("vn-icon-play"),
  vnIconPause: document.getElementById("vn-icon-pause"),
  vnWaveform: document.getElementById("vn-waveform"),
  vnTime: document.getElementById("vn-time"),
  btnVnSpeed: document.getElementById("btn-vn-speed"),
  vnStatusNote: document.getElementById("vn-status-note"),
  btnBackNoteVn: document.getElementById("btn-back-note-vn"),
  btnVnContinue: document.getElementById("btn-vn-continue"),

  polaroidGrid: document.getElementById("polaroid-grid"),
  galleryHelperNote: document.getElementById("gallery-helper-note"),
  btnBackVnGal: document.getElementById("btn-back-vn-gal"),
  btnGalleryContinue: document.getElementById("btn-gallery-continue"),
  btnBackVnSurp: document.getElementById("btn-back-vn-surp"),
  btnSurprisePlay: document.getElementById("btn-surprise-play"),
  lightbox: document.getElementById("photo-lightbox"),
  lbImg: document.getElementById("lb-img"),
  lbCaption: document.getElementById("lb-caption"),
  lbClose: document.getElementById("lb-close"),
  lbPrev: document.getElementById("lb-prev"),
  lbNext: document.getElementById("lb-next"),

  portraitStage: document.getElementById("portrait-stage"),
  portraitCanvas: document.getElementById("portrait-canvas"),
  btnBackGallery: document.getElementById("btn-back-gallery"),
  btnPortraitPalette: document.getElementById("btn-portrait-palette"),
  portraitPaletteLabel: document.getElementById("portrait-palette-label"),
  btnPortraitReplay: document.getElementById("btn-portrait-replay"),
  btnPortraitVn: document.getElementById("btn-portrait-vn"),
  portraitFallbackNote: document.getElementById("portrait-fallback-note"),
};

el.herNameWelcome.textContent = CONFIG.herName;
if (el.herNicknameWelcome) {
  el.herNicknameWelcome.textContent = CONFIG.nickname ? `aka ${CONFIG.nickname} ♡` : "";
  el.herNicknameBtn.hidden = !CONFIG.nickname;
}

/* ==========================================================================
   Dual-Track Soundtrack Engine (surili.mp3 & jhoom.mp3 + soft UI ticks)
   - Welcome -> Note -> Photos : surili.mp3 (loops cleanly, fresh on restart)
   - Lock / VN / Surprise      : silent (so VN voice note is crystal clear!)
   - Surprise CTA -> Portrait  : jhoom.mp3 (loops until end)
   ========================================================================== */
const AudioEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let userMuted = false;
  let desiredTrack = null; // null | 'surili' | 'jhoom'
  let activeTrack = null;
  let unlockArmed = false;

  const tracks = {
    surili: new Audio(CONFIG.suriliPath),
    jhoom: new Audio(CONFIG.jhoomPath),
  };
  tracks.surili.loop = true;
  tracks.surili.volume = 0.52;
  tracks.surili.preload = "auto";
  tracks.jhoom.loop = true;
  tracks.jhoom.volume = 0.6;
  tracks.jhoom.preload = "metadata";

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.8;
    masterGain.connect(ctx.destination);
    return ctx;
  }

  function syncButton(isPlaying) {
    el.audioToggle.setAttribute("aria-pressed", String(isPlaying));
    el.audioToggle.title = isPlaying ? "Sound on" : "Sound off";
    el.iconMuted.toggleAttribute("hidden", isPlaying);
    el.iconSound.toggleAttribute("hidden", !isPlaying);
    el.audioLabel.textContent = isPlaying ? "On" : "Sound";
  }

  function pauseAllTracks(resetTime = false) {
    Object.values(tracks).forEach((t) => {
      if (!t.paused) t.pause();
      if (resetTime) {
        try { t.currentTime = 0; } catch (_) {}
      }
    });
    activeTrack = null;
  }

  function armAutoplayUnlock() {
    if (unlockArmed) return;
    unlockArmed = true;
    const tryUnlock = (e) => {
      if (e && e.target && e.target.closest && e.target.closest("#audio-toggle")) return;
      if (userMuted || !desiredTrack) return;
      const audio = tracks[desiredTrack];
      if (!audio) return;
      audio.play().then(() => {
        activeTrack = desiredTrack;
        syncButton(true);
      }).catch(() => {});
    };
    window.addEventListener("pointerdown", tryUnlock, { passive: true });
    window.addEventListener("keydown", tryUnlock, { passive: true });
  }

  function applyDesiredTrack(forceRestart = false) {
    if (!desiredTrack || userMuted) {
      pauseAllTracks(false);
      syncButton(false);
      return;
    }

    // Stop the other song completely if switching tracks
    Object.entries(tracks).forEach(([key, audio]) => {
      if (key !== desiredTrack) {
        if (!audio.paused) audio.pause();
        try { audio.currentTime = 0; } catch (_) {}
      }
    });

    const target = tracks[desiredTrack];
    if (forceRestart) {
      try { target.currentTime = 0; } catch (_) {}
    }

    if (target.paused) {
      target.play().then(() => {
        activeTrack = desiredTrack;
        syncButton(true);
      }).catch(() => {
        // Browser blocked autoplay until first tap — arm silent unlock
        syncButton(false);
        armAutoplayUnlock();
      });
    } else {
      activeTrack = desiredTrack;
      syncButton(true);
    }
  }

  function setScreenTrack(screenKey) {
    if (
      screenKey === "intro" ||
      screenKey === "welcome" ||
      screenKey === "note" ||
      screenKey === "gallery" ||
      screenKey === "surprise"
    ) {
      const switching = desiredTrack !== "surili";
      desiredTrack = "surili";
      applyDesiredTrack(switching);
    } else if (screenKey === "portrait") {
      desiredTrack = "jhoom";
      applyDesiredTrack(false);
    } else {
      // VN stays completely silent so only the personal voice note plays!
      desiredTrack = null;
      pauseAllTracks(false);
      syncButton(false);
    }
  }

  function playSuriliNow() {
    userMuted = false;
    const restart = desiredTrack !== "surili";
    desiredTrack = "surili";
    applyDesiredTrack(restart);
  }

  function playJhoomNow() {
    userMuted = false;
    desiredTrack = "jhoom";
    applyDesiredTrack(true);
  }

  function setDucked() {
    // Background music is already fully silent on VN screen!
  }

  function playChime() {
    if (userMuted || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.032, now + i * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.15);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 1.25);
    });
  }

  function playClick() {
    if (userMuted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === "suspended") c.resume().catch(() => {});
    const now = c.currentTime;

    // Soft cute bubble-pop tone
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.095);

    // Subtle crisp tactile click transient
    const tick = c.createOscillator();
    const tGain = c.createGain();
    tick.type = "triangle";
    tick.frequency.setValueAtTime(1450, now);
    tick.frequency.exponentialRampToValueAtTime(680, now + 0.025);
    tGain.gain.setValueAtTime(0.028, now);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    tick.connect(tGain);
    tGain.connect(masterGain);
    tick.start(now);
    tick.stop(now + 0.04);
  }

  function playSoftPop() {
    // Handled globally by document click listener so sounds never double-fire
  }

  function playTick() {
    if (userMuted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === "suspended") c.resume().catch(() => {});
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.04);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function toggle() {
    if (!desiredTrack) {
      showToast("song plays on welcome & portrait ♫");
      return;
    }
    userMuted = !userMuted;
    if (userMuted) {
      pauseAllTracks(false);
      syncButton(false);
    } else {
      ensureContext();
      applyDesiredTrack(false);
    }
  }

  return { toggle, setScreenTrack, playSuriliNow, playJhoomNow, playChime, playClick, playSoftPop, playTick, setDucked };
})();

el.audioToggle.addEventListener("click", () => AudioEngine.toggle());

// Cute global tactile click SFX on buttons (skips mute pill & VN play button)
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.id === "audio-toggle" || btn.id === "btn-vn-play") return;
  AudioEngine.playClick();
}, true);

/* ==========================================================================
   Global Background Starfield
   ========================================================================== */
(() => {
  const ctx = el.starCanvas.getContext("2d");
  let w = 0;
  let h = 0;
  let stars = [];
  let meteors = [];
  let lastMeteor = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    el.starCanvas.width = Math.floor(w * dpr);
    el.starCanvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(180, Math.floor((w * h) / 7200));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.35 + 0.3,
      alpha: Math.random() * 0.55 + 0.16,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.0016 + 0.0005,
      tint: Math.random() < 0.14 ? "warm" : Math.random() < 0.1 ? "blue" : "silver",
      driftY: Math.random() * 0.012 + 0.003,
    }));
  }

  function frame(now) {
    ctx.clearRect(0, 0, w, h);

    for (const s of stars) {
      const tw = REDUCED_MOTION ? 1 : 0.55 + 0.45 * Math.sin(now * s.speed + s.phase);
      const a = (s.alpha * tw).toFixed(3);

      if (!REDUCED_MOTION) {
        s.y -= s.driftY;
        if (s.y < -4) {
          s.y = h + 4;
          s.x = Math.random() * w;
        }
      }

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle =
        s.tint === "warm"
          ? `rgba(245, 223, 176, ${a})`
          : s.tint === "blue"
            ? `rgba(147, 197, 253, ${a})`
            : `rgba(232, 238, 248, ${a})`;
      ctx.fill();
    }

    if (!REDUCED_MOTION && now - lastMeteor > 8200 && Math.random() < 0.014) {
      meteors.push({
        x: Math.random() * w * 0.75 + w * 0.15,
        y: Math.random() * h * 0.25,
        vx: -4.8 - Math.random() * 2,
        vy: 2.3 + Math.random() * 1.2,
        life: 1,
        len: 75 + Math.random() * 50,
      });
      lastMeteor = now;
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.018;
      if (m.life <= 0) {
        meteors.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(
        m.x,
        m.y,
        m.x - m.vx * (m.len / 5),
        m.y - m.vy * (m.len / 5)
      );
      grad.addColorStop(0, `rgba(186, 230, 253, ${(m.life * 0.75).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * (m.len / 5), m.y - m.vy * (m.len / 5));
      ctx.stroke();
    }

    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);
})();

/* ==========================================================================
   Midnight Fireworks FX Engine
   ========================================================================== */
const FX = (() => {
  const ctx = el.fxCanvas.getContext("2d");
  let w = 0;
  let h = 0;
  const particles = [];
  let running = false;
  const palette = ["#ffffff", "#e2e8f0", "#f5dfb0", "#fdecc8", "#93c5fd"];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    el.fxCanvas.width = Math.floor(w * dpr);
    el.fxCanvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y, count = 42, speedScale = 1) {
    if (REDUCED_MOTION) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
      const spd = (1.5 + Math.random() * 4.2) * speedScale;
      const confetti = Math.random() < 0.26;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (confetti ? 1.1 : 0.4),
        size: confetti ? 3.5 + Math.random() * 2.4 : 1.4 + Math.random() * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.009 + Math.random() * 0.011,
        gravity: confetti ? 0.072 : 0.042,
        confetti,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
      });
    }
    if (!running) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  function celebrateMidnight() {
    [
      [w * 0.24, h * 0.26, 40, 0.9],
      [w * 0.76, h * 0.24, 40, 0.9],
      [w * 0.5, h * 0.18, 54, 1.08],
    ].forEach(([x, y, c, s], idx) => setTimeout(() => burst(x, y, c, s), idx * 300));
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.life -= p.decay;
      p.rot += p.vRot;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.confetti) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.52);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (particles.length > 0) requestAnimationFrame(loop);
    else {
      running = false;
      ctx.clearRect(0, 0, w, h);
    }
  }

  resize();
  window.addEventListener("resize", resize);
  return { burst, celebrateMidnight };
})();

/* ==========================================================================
   SCENE 4: Reference-Video Monochrome Stipple Particle Portrait
   - Pure obsidian black void (#000000)
   - Ultra-fine organic sand-grain stipple particles importance-sampled by
     luminance + edge sharpness (lashes, irises, jewelry & hair stay razor-sharp!)
   - Sweeping swirling particle-wave formation locking into place
   - Slow hypnotic cinematic zoom straight into her eyes (with Auto/Hold toggle)
   - Interactive finger/cursor scatter & spring-back (zoom-aware coordinates!)
   ========================================================================== */
const ButterflyPortrait = (() => {
  const canvas = el.portraitCanvas;
  const ctx = canvas.getContext("2d");

  const PALETTES = [
    { key: "warm", label: "Warm Silver", rgb: [242, 234, 218] },
    { key: "silver", label: "Pure Silver", rgb: [232, 238, 248] },
  ];
  let paletteIdx = 0;

  let autoZoom = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let drawBox = { x: 0, y: 0, w: 0, h: 0 };
  // Exact normalized eye-midpoint inside the trimmed portrait
  let eyePivot = { x: 0, y: 0 };
  let particles = [];
  let sourceImage = null;
  let imageReady = false;
  let usingFallback = false;
  let photoPromise = null;
  let rafId = null;
  let active = false;
  let startTime = 0;

  // Interactive finger / cursor scatter state (in canvas CSS coords)
  const pointer = { x: -9999, y: -9999, down: false, active: false };
  // Track current camera transform so touch coordinates map accurately even while zoomed
  let curCam = { cx: 0, cy: 0, scale: 1 };

  // Precomputed 6 tone-bucket arrays for blazing-fast batched rendering
  const BUCKETS = 6;
  const bucketAlpha = [0.22, 0.36, 0.52, 0.68, 0.84, 0.98];

  function loadPhoto() {
    if (photoPromise) return photoPromise;
    photoPromise = new Promise((resolve) => {
      if (!CONFIG.photoPath) {
        usingFallback = true;
        resolve(false);
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        sourceImage = img;
        imageReady = true;
        usingFallback = false;
        resolve(true);
      };
      img.onerror = () => {
        usingFallback = true;
        resolve(false);
      };
      img.src = CONFIG.photoPath;
    });
    return photoPromise;
  }

  function buildFallbackSampler(offCtx, w, h) {
    offCtx.fillStyle = "#000";
    offCtx.fillRect(0, 0, w, h);
    const g = offCtx.createRadialGradient(w * 0.5, h * 0.44, w * 0.05, w * 0.5, h * 0.46, w * 0.44);
    g.addColorStop(0, "rgb(255,255,255)");
    g.addColorStop(0.55, "rgb(140,140,140)");
    g.addColorStop(1, "rgb(0,0,0)");
    offCtx.fillStyle = g;
    offCtx.beginPath();
    offCtx.arc(w * 0.5, h * 0.46, w * 0.44, 0, Math.PI * 2);
    offCtx.fill();
  }

  function samplePortrait() {
    const rect = el.portraitStage.getBoundingClientRect();
    width = Math.max(260, Math.round(rect.width));
    height = Math.max(320, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isMobile = width < 600;
    const isDesktop = width >= 900;

    const iw = imageReady && sourceImage ? (sourceImage.naturalWidth || sourceImage.width) : 9;
    const ih = imageReady && sourceImage ? (sourceImage.naturalHeight || sourceImage.height) : 16;

    // Auto-trim pure black top & bottom empty space so her portrait floats big & centered!
    // Also excludes the tiny bottom-right watermark corner cleanly.
    let srcY = 0;
    let srcH = ih;
    if (imageReady && sourceImage) {
      try {
        const probeW = 96;
        const probeH = Math.min(320, ih);
        const probe = document.createElement("canvas");
        probe.width = probeW;
        probe.height = probeH;
        const pCtx = probe.getContext("2d", { willReadFrequently: true });
        pCtx.drawImage(sourceImage, 0, 0, probeW, probeH);
        const pData = pCtx.getImageData(0, 0, probeW, probeH).data;
        const rowMaxLum = (y) => {
          let brightCount = 0;
          // Ignore far bottom-right corner so tiny sparkle watermark doesn't prevent bottom trim
          const xLimit = y > probeH * 0.86 ? Math.floor(probeW * 0.82) : probeW;
          for (let x = 0; x < xLimit; x++) {
            const k = (y * probeW + x) * 4;
            const lum = (pData[k] + pData[k + 1] + pData[k + 2]) / (3 * 255);
            if (lum > 0.08) brightCount++;
          }
          return brightCount;
        };
        let topRow = 0;
        let botRow = probeH - 1;
        while (topRow < probeH * 0.3 && rowMaxLum(topRow) < 2) topRow++;
        while (botRow > probeH * 0.7 && rowMaxLum(botRow) < 2) botRow--;
        if (botRow - topRow > probeH * 0.42) {
          topRow = Math.max(0, topRow - 4);
          botRow = Math.min(probeH - 1, botRow + 4);
          srcY = Math.floor((topRow / probeH) * ih);
          srcH = Math.ceil(((botRow - topRow + 1) / probeH) * ih);
        }
      } catch {
        // Fallback silently if CORS blocks probe
      }
    }

    const imgAspect = iw / srcH;

    // Frame size: large commanding presence on desktop (~88% height) and full-bleed on mobile
    const topSafe = isMobile ? 38 : 22;
    const bottomSafe = isMobile ? (IS_PREVIEW ? 78 : 42) : (IS_PREVIEW ? 46 : 22);
    const sideSafe = isMobile ? 0 : 24;
    const availW = Math.max(220, width - sideSafe * 2);
    const availH = Math.max(280, height - topSafe - bottomSafe);

    let boxW = availW;
    let boxH = boxW / imgAspect;
    if (boxH > availH) {
      boxH = availH;
      boxW = boxH * imgAspect;
    }

    drawBox = {
      x: (width - boxW) * 0.5,
      y: topSafe + (availH - boxH) * 0.5,
      w: boxW,
      h: boxH,
    };

    // High-res offscreen luminance + edge map (300×N preserves every eyelash & pearl bead!)
    const sampleW = 300;
    const sampleH = Math.max(200, Math.round(sampleW / imgAspect));
    const off = document.createElement("canvas");
    off.width = sampleW;
    off.height = sampleH;
    const offCtx = off.getContext("2d", { willReadFrequently: true });

    let imgData = null;
    if (imageReady && sourceImage) {
      offCtx.fillStyle = "#000";
      offCtx.fillRect(0, 0, sampleW, sampleH);
      offCtx.drawImage(sourceImage, 0, srcY, iw, srcH, 0, 0, sampleW, sampleH);
      // Erase far bottom-right watermark sparkle cleanly if present
      if (srcY + srcH > ih * 0.9) {
        offCtx.fillStyle = "#000";
        offCtx.fillRect(sampleW * 0.85, sampleH * 0.88, sampleW * 0.16, sampleH * 0.14);
      }
      try {
        imgData = offCtx.getImageData(0, 0, sampleW, sampleH).data;
        usingFallback = false;
      } catch {
        usingFallback = true;
        buildFallbackSampler(offCtx, sampleW, sampleH);
        imgData = offCtx.getImageData(0, 0, sampleW, sampleH).data;
      }
    } else {
      usingFallback = true;
      buildFallbackSampler(offCtx, sampleW, sampleH);
      imgData = offCtx.getImageData(0, 0, sampleW, sampleH).data;
    }

    el.portraitFallbackNote.hidden = !(IS_PREVIEW && usingFallback);

    // Precompute perceptual luminance & Sobel-like edge sharpness
    const lums = new Float32Array(sampleW * sampleH);
    for (let i = 0; i < sampleW * sampleH; i++) {
      const k = i * 4;
      lums[i] = (0.299 * imgData[k] + 0.587 * imgData[k + 1] + 0.114 * imgData[k + 2]) / 255;
    }

    const weights = new Float32Array(sampleW * sampleH);
    const cdf = new Float64Array(sampleW * sampleH);
    let totalWeight = 0;
    let eyeSumX = 0;
    let eyeSumY = 0;
    let eyeW = 0;

    for (let y = 1; y < sampleH - 1; y++) {
      for (let x = 1; x < sampleW - 1; x++) {
        const i = y * sampleW + x;
        const lum = lums[i];
        if (lum < 0.032) {
          cdf[i] = totalWeight;
          continue;
        }
        const gx = lums[i + 1] - lums[i - 1];
        const gy = lums[i + sampleW] - lums[i - sampleW];
        const edge = Math.min(1, Math.hypot(gx, gy) * 2.8);

        // Give extra stipple density to delicate edges (eyelashes, irises, nose ring, hair, jewelry!)
        const w = Math.pow(lum, 0.86) * 0.78 + edge * Math.min(1, lum * 2.4) * 0.42;
        weights[i] = w;
        totalWeight += w;
        cdf[i] = totalWeight;

        // Track approximate bright eye/upper-face center for dead-on cinematic zoom target
        const u = x / sampleW;
        const v = y / sampleH;
        if (u > 0.34 && u < 0.68 && v > 0.18 && v < 0.38) {
          eyeSumX += x * w;
          eyeSumY += y * w;
          eyeW += w;
        }
      }
      cdf[y * sampleW + sampleW - 1] = totalWeight;
    }

    // Set slow cinematic zoom pivot right between Khushi's eyes!
    if (!usingFallback && eyeW > 0) {
      const eu = eyeSumX / eyeW / sampleW;
      const ev = eyeSumY / eyeW / sampleH;
      // Nudge slightly toward the exact eye midpoint line
      eyePivot = {
        x: drawBox.x + Math.max(0.46, Math.min(0.56, eu)) * drawBox.w,
        y: drawBox.y + Math.max(0.24, Math.min(0.36, ev)) * drawBox.h,
      };
    } else {
      eyePivot = {
        x: drawBox.x + drawBox.w * 0.51,
        y: drawBox.y + drawBox.h * 0.28,
      };
    }

    // Target ultra-fine stippled particle count: crisp sand-grain density just like the reference video!
    const targetParticles = isMobile ? 12500 : isDesktop ? 21000 : 15500;
    const built = [];

    if (totalWeight > 0) {
      const len = sampleW * sampleH;
      for (let n = 0; n < targetParticles; n++) {
        // Stratified random lookup along importance CDF -> silky smooth organic stipple!
        const rVal = ((n + Math.random()) / targetParticles) * totalWeight;
        let lo = 0;
        let hi = len - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (cdf[mid] < rVal) lo = mid + 1;
          else hi = mid;
        }

        const py = Math.floor(lo / sampleW);
        const px = lo - py * sampleW;
        const lum = lums[lo];

        // Sub-pixel organic jitter removes all mechanical grid regularity!
        const u = (px + Math.random()) / sampleW;
        const v = (py + Math.random()) / sampleH;
        const tx = drawBox.x + u * drawBox.w;
        const ty = drawBox.y + v * drawBox.h;

        // Slow dreamy swirl wave entrance sweeping left-to-right (paced to jhoom.mp3!)
        const wave = u * 0.72 + Math.sin(v * Math.PI) * 0.14 + Math.random() * 0.18;
        const delay = wave * 6200;

        const swirlAngle = Math.random() * Math.PI * 2;
        const swirlR = 65 + Math.random() * 260;
        const sx = tx - (110 + Math.random() * 260) + Math.cos(swirlAngle) * swirlR * 0.55;
        const sy = ty + Math.sin(swirlAngle) * swirlR * 0.85;

        const tone = Math.max(0, Math.min(1, Math.pow(lum, 0.84)));
        const bucket = Math.min(BUCKETS - 1, Math.floor(tone * BUCKETS));
        const size = isMobile
          ? 0.95 + tone * 0.85
          : 1.05 + tone * 0.95;

        built.push({
          tx,
          ty,
          x: REDUCED_MOTION ? tx : sx,
          y: REDUCED_MOTION ? ty : sy,
          vx: 0,
          vy: 0,
          size,
          bucket,
          delay,
          settled: REDUCED_MOTION,
        });
      }
    }

    particles = built;
    curCam = { cx: width * 0.5, cy: height * 0.5, scale: 1 };
  }

  function render(now) {
    if (!active) return;

    const elapsed = now - startTime;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    // Fixed full-portrait framing (no auto-zoom)
    const camScale = 1;
    const camCx = width * 0.5;
    const camCy = height * 0.5;

    curCam = { cx: camCx, cy: camCy, scale: camScale };

    // Convert pointer coords into unzoomed world space so touch scatter works accurately even mid-zoom!
    const worldPx = pointer.active ? (pointer.x - width * 0.5) / camScale + camCx : -99999;
    const worldPy = pointer.active ? (pointer.y - height * 0.5) / camScale + camCy : -99999;
    const repelR = (pointer.down ? 88 : 54) / Math.sqrt(camScale);
    const repelSq = repelR * repelR;

    const rgb = PALETTES[paletteIdx].rgb;
    const bucketPaths = Array.from({ length: BUCKETS }, () => []);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (!REDUCED_MOTION) {
        if (elapsed < p.delay) continue;

        const dx = p.tx - p.x;
        const dy = p.ty - p.y;

        if (!p.settled || pointer.active || Math.abs(dx) > 0.14 || Math.abs(dy) > 0.14 || Math.abs(p.vx) > 0.06 || Math.abs(p.vy) > 0.06) {
          const age = elapsed - p.delay;
          const isArriving = !pointer.active && age < 2600;
          // Velvety slow drift during entrance (fits jhoom.mp3!), snappy spring on touch scatter
          const spring = pointer.down ? 0.055 : isArriving ? 0.018 + (age / 2600) * 0.022 : 0.088;
          p.vx += dx * spring;
          p.vy += dy * spring;

          // Gentle floating curl swirl during slow arrival
          if (age < 1900) {
            const curl = (1 - age / 1900) * 0.24;
            p.vy += Math.sin(p.tx * 0.032 + elapsed * 0.0032) * curl;
            p.vx += Math.cos(p.ty * 0.028 + elapsed * 0.0028) * curl * 0.45;
          }

          // Interactive finger / cursor scatter
          if (pointer.active) {
            const pdx = p.x - worldPx;
            const pdy = p.y - worldPy;
            const d2 = pdx * pdx + pdy * pdy;
            if (d2 < repelSq && d2 > 0.001) {
              const d = Math.sqrt(d2);
              const f = 1 - d / repelR;
              const strength = f * f * (pointer.down ? 24 : 9.5);
              p.vx += (pdx / d) * strength + (Math.random() - 0.5) * (pointer.down ? 1.6 : 0.3);
              p.vy += (pdy / d) * strength + (Math.random() - 0.5) * (pointer.down ? 1.6 : 0.3);
            }
          }

          const damp = isArriving ? 0.875 : 0.78;
          p.vx *= damp;
          p.vy *= damp;
          p.x += p.vx;
          p.y += p.vy;

          if (!pointer.active && Math.abs(dx) < 0.14 && Math.abs(dy) < 0.14 && Math.abs(p.vx) < 0.06 && Math.abs(p.vy) < 0.06) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
            p.settled = true;
          } else {
            p.settled = false;
          }
        }
      }

      bucketPaths[p.bucket].push(p);
    }

    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    ctx.scale(camScale, camScale);
    ctx.translate(-camCx, -camCy);

    // Keep grain crisp at deep eye zoom without turning chunky
    const invZoom = 1 / Math.pow(camScale, 0.42);
    for (let b = 0; b < BUCKETS; b++) {
      const list = bucketPaths[b];
      if (list.length === 0) continue;
      ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${bucketAlpha[b]})`;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const sz = p.size * invZoom;
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      }
    }

    ctx.restore();
    rafId = requestAnimationFrame(render);
  }

  async function start(rebuild = true) {
    await loadPhoto();
    if (rebuild || particles.length === 0) samplePortrait();
    startTime = performance.now();
    active = true;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(render);
  }

  function stop() {
    active = false;
    cancelAnimationFrame(rafId);
  }

  function cyclePalette() {
    paletteIdx = (paletteIdx + 1) % PALETTES.length;
    el.portraitPaletteLabel.textContent = PALETTES[paletteIdx].label;
    AudioEngine.playTick();
  }

  function updatePointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  }

  function releasePointer() {
    pointer.down = false;
    pointer.active = false;
    pointer.x = -9999;
    pointer.y = -9999;
  }

  canvas.addEventListener("pointerdown", (e) => {
    pointer.down = true;
    canvas.setPointerCapture?.(e.pointerId);
    updatePointerPos(e);
  });
  canvas.addEventListener("pointermove", updatePointerPos);
  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  canvas.addEventListener("pointerleave", releasePointer);

  window.addEventListener("resize", () => {
    if (active) {
      samplePortrait();
      startTime = performance.now() - 12000;
    }
  });

  loadPhoto();

  return { start, stop, cyclePalette };
})();

/* ==========================================================================
   Toast Helper (Subtle editorial feedback)
   ========================================================================== */
let toastTimer = null;
function showToast(msg, duration = 2600) {
  clearTimeout(toastTimer);
  el.toast.textContent = msg;
  el.toast.hidden = false;
  // Retrigger pop animation
  el.toast.style.animation = "none";
  void el.toast.offsetWidth;
  el.toast.style.animation = "";
  toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, duration);
}

/* ==========================================================================
   Quiet Note Stage — Timed line reveals + playful tiny 'No' dodge
   ========================================================================== */
const NoteStage = (() => {
  const lines = Array.from(document.querySelectorAll(".note-line"));
  let timers = [];
  let currentStep = -1;
  let dodgeCount = 0;
  let dodgeReset = false;
  const NO_LABELS = ["nope 😼", "try again!", "wrong one"];

  function clearTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function revealUpTo(step) {
    currentStep = Math.max(currentStep, step);
    lines.forEach((line, idx) => {
      line.classList.toggle("visible", idx <= currentStep);
    });
    if (currentStep >= 2 && el.noteCoupon) {
      el.noteCoupon.classList.add("visible");
      el.noteCoupon.setAttribute("aria-hidden", "false");
    }
    if (currentStep >= lines.length) {
      el.noteQuestion.classList.add("visible");
      el.noteQuestion.setAttribute("aria-hidden", "false");
    }
  }

  function resetNoButton() {
    dodgeCount = 0;
    dodgeReset = false;
    el.btnNoteNo.textContent = "No";
    el.btnNoteNo.style.transform = "";
    el.btnNoteNo.style.opacity = "";
    el.btnNoteNo.style.pointerEvents = "";
    el.btnNoteNo.hidden = false;
  }

  function start() {
    clearTimers();
    currentStep = -1;
    lines.forEach((l) => l.classList.remove("visible"));
    if (el.noteCoupon) {
      el.noteCoupon.classList.remove("visible");
      el.noteCoupon.setAttribute("aria-hidden", "true");
    }
    el.noteQuestion.classList.remove("visible");
    el.noteQuestion.setAttribute("aria-hidden", "true");
    resetNoButton();

    if (REDUCED_MOTION) {
      revealUpTo(lines.length);
      return;
    }

    timers.push(setTimeout(() => revealUpTo(0), 750));   // Salute after paper unfolds
    timers.push(setTimeout(() => revealUpTo(1), 1650));  // Para 1 ink wipe
    timers.push(setTimeout(() => revealUpTo(2), 2900));  // Para 2 ink wipe
    timers.push(setTimeout(() => revealUpTo(3), 4150));  // Closing line
    timers.push(setTimeout(() => revealUpTo(4), 5050));  // Handwritten — Suraj sweep
    timers.push(setTimeout(() => revealUpTo(5), 6100));  // Tiny question floats in
  }

  function stop() {
    clearTimers();
  }

  function advanceOnTap() {
    if (currentStep < lines.length) {
      clearTimers();
      revealUpTo(currentStep + 1);
      AudioEngine.playTick();
    }
  }

  function dodgeNo() {
    if (dodgeReset) return;
    AudioEngine.playTick();
    if (dodgeCount < NO_LABELS.length) {
      const label = NO_LABELS[dodgeCount];
      el.btnNoteNo.textContent = label;
      const dx = (dodgeCount % 2 === 0 ? 1 : -1) * (window.innerWidth < 500 ? 46 : 74);
      const dy = (dodgeCount === 1 ? -14 : 10);
      el.btnNoteNo.style.transform = `translate(${dx}px, ${dy}px) scale(${(0.92 - dodgeCount * 0.08).toFixed(2)})`;
      el.btnNoteNo.style.opacity = String((0.86 - dodgeCount * 0.18).toFixed(2));
      dodgeCount += 1;
    } else {
      dodgeReset = true;
      el.btnNoteNo.style.transform = "scale(0.6)";
      el.btnNoteNo.style.opacity = "0";
      el.btnNoteNo.style.pointerEvents = "none";
      showToast("nice try — sirf ek option valid hai 🐾");
      setTimeout(() => {
        el.btnNoteNo.hidden = true;
      }, 320);
    }
  }

  return { start, stop, advanceOnTap, dodgeNo };
})();

/* ==========================================================================
   Voice Note Stage — Cute Scrapbook Audio Player + Auto Format Fallback
   ========================================================================== */
const VoiceNoteStage = (() => {
  const audio = el.vnAudio;
  const BAR_COUNT = 28;
  const SPEEDS = [1, 1.25, 1.5];
  let speedIdx = 0;
  let bars = [];
  let sourceIdx = 0;
  let hasValidSource = false;
  let dragging = false;

  const candidateSources = [CONFIG.voiceNotePath].filter(Boolean);

  // Build organic rounded waveform bars
  const heights = [
    34, 52, 74, 48, 86, 62, 42, 94, 70, 54, 88, 66, 46, 98,
    72, 58, 82, 44, 90, 68, 52, 76, 40, 64, 50, 72, 44, 30,
  ];
  if (el.vnWaveform) {
    el.vnWaveform.innerHTML = "";
    bars = heights.slice(0, BAR_COUNT).map((hPct, i) => {
      const bar = document.createElement("span");
      bar.className = "vn-bar";
      bar.style.height = `${hPct}%`;
      bar.style.animationDelay = `${((i % 7) * 0.08).toFixed(2)}s`;
      el.vnWaveform.appendChild(bar);
      return bar;
    });
  }

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function syncPlayState(playing) {
    el.btnVnPlay.setAttribute("aria-pressed", String(playing));
    el.btnVnPlay.setAttribute("aria-label", playing ? "Pause voice note" : "Play voice note");
    el.btnVnPlay.classList.toggle("is-playing", playing);
    el.vnScrap.classList.toggle("is-playing", playing);
    el.vnIconPlay.toggleAttribute("hidden", playing);
    el.vnIconPause.toggleAttribute("hidden", !playing);
    AudioEngine.setDucked(playing);
  }

  function updateProgress() {
    const dur = audio.duration || 0;
    const cur = audio.currentTime || 0;
    const frac = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
    const filledCount = Math.round(frac * bars.length);
    bars.forEach((b, i) => b.classList.toggle("filled", i < filledCount));
    el.vnTime.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
    el.vnWaveform.setAttribute("aria-valuenow", String(Math.round(frac * 100)));
  }

  function trySource(idx) {
    if (idx >= candidateSources.length) {
      hasValidSource = false;
      el.vnStatusNote.hidden = false;
      return;
    }
    sourceIdx = idx;
    audio.src = candidateSources[idx];
    audio.load();
  }

  audio.addEventListener("loadedmetadata", () => {
    hasValidSource = true;
    el.vnStatusNote.hidden = true;
    updateProgress();
  });
  audio.addEventListener("error", () => {
    if (sourceIdx + 1 < candidateSources.length) {
      trySource(sourceIdx + 1);
    } else {
      hasValidSource = false;
      el.vnStatusNote.hidden = false;
    }
  });
  audio.addEventListener("timeupdate", updateProgress);
  audio.addEventListener("play", () => syncPlayState(true));
  audio.addEventListener("pause", () => syncPlayState(false));
  audio.addEventListener("ended", () => {
    syncPlayState(false);
    audio.currentTime = 0;
    updateProgress();
    showToast("aww you listened till the end ♡");
  });

  function togglePlay() {
    if (!hasValidSource && !audio.readyState) {
      el.vnStatusNote.hidden = false;
      showToast("drop vn.mp3 in assets/ first 🎧");
      return;
    }
    if (audio.paused) {
      audio.playbackRate = SPEEDS[speedIdx];
      audio.play().catch(() => {
        el.vnStatusNote.hidden = false;
      });
    } else {
      audio.pause();
    }
  }

  function cycleSpeed() {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    const sp = SPEEDS[speedIdx];
    audio.playbackRate = sp;
    el.btnVnSpeed.textContent = `${sp}×`;
    AudioEngine.playTick();
  }

  function seekAtClientX(clientX) {
    if (!audio.duration) return;
    const rect = el.vnWaveform.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    audio.currentTime = frac * audio.duration;
    updateProgress();
  }

  el.btnVnPlay.addEventListener("click", togglePlay);
  el.btnVnSpeed.addEventListener("click", cycleSpeed);
  el.vnWaveform.addEventListener("pointerdown", (e) => {
    dragging = true;
    el.vnWaveform.setPointerCapture?.(e.pointerId);
    seekAtClientX(e.clientX);
  });
  el.vnWaveform.addEventListener("pointermove", (e) => {
    if (dragging) seekAtClientX(e.clientX);
  });
  el.vnWaveform.addEventListener("pointerup", () => { dragging = false; });
  el.vnWaveform.addEventListener("pointercancel", () => { dragging = false; });
  el.vnWaveform.addEventListener("keydown", (e) => {
    if (!audio.duration) return;
    if (e.key === "ArrowRight") audio.currentTime = Math.min(audio.duration, audio.currentTime + 3);
    if (e.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 3);
  });

  function stop() {
    if (!audio.paused) audio.pause();
    syncPlayState(false);
  }

  trySource(0);
  return { stop };
})();

/* ==========================================================================
   Cute Polaroid Photo Gallery Stage + Lightbox
   ========================================================================== */
const GalleryStage = (() => {
  const photos = CONFIG.galleryPhotos || [];
  const TILTS = [-2.4, 1.8, -1.6, 2.2, -1.9, 1.5];
  const TAPE_TILTS = [2.5, -2, 3, -2.5, 1.5, -1.8];
  const loaded = [];
  let missingCount = 0;
  let activeIdx = 0;

  function updateHelper() {
    if (el.galleryHelperNote) {
      el.galleryHelperNote.hidden = missingCount === 0;
    }
  }

  function openLightbox(idx) {
    const item = loaded[idx];
    if (!item || !el.lightbox) return;
    activeIdx = idx;
    el.lbImg.src = item.src;
    el.lbImg.alt = item.caption;
    el.lbCaption.textContent = item.caption;
    const multi = loaded.filter(Boolean).length > 1;
    el.lbPrev.hidden = !multi;
    el.lbNext.hidden = !multi;
    el.lightbox.hidden = false;
    AudioEngine.playSoftPop();
  }

  function closeLightbox() {
    if (!el.lightbox || el.lightbox.hidden) return;
    el.lightbox.hidden = true;
    AudioEngine.playTick();
  }

  function stepLightbox(dir) {
    const validIdxs = loaded.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    if (validIdxs.length < 2) return;
    const pos = validIdxs.indexOf(activeIdx);
    const nextPos = (pos + dir + validIdxs.length) % validIdxs.length;
    openLightbox(validIdxs[nextPos]);
  }

  if (el.polaroidGrid) {
    el.polaroidGrid.innerHTML = "";
    photos.forEach((pItem, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "polaroid-card";
      card.setAttribute("role", "listitem");
      card.style.setProperty("--tilt", `${TILTS[idx % TILTS.length]}deg`);
      card.style.setProperty("--tape-tilt", `${TAPE_TILTS[idx % TAPE_TILTS.length]}deg`);

      const tape = document.createElement("span");
      tape.className = "polaroid-tape";
      tape.setAttribute("aria-hidden", "true");

      const frame = document.createElement("div");
      frame.className = "polaroid-frame";

      const img = document.createElement("img");
      img.src = pItem.src;
      img.alt = pItem.caption;
      img.loading = "lazy";

      const fname = pItem.src.split('/').pop();
      img.addEventListener("load", () => {
        loaded[idx] = pItem;
      });
      img.addEventListener("error", () => {
        img.remove();
        missingCount += 1;
        updateHelper();
        const ph = document.createElement("div");
        ph.className = "polaroid-placeholder";
        ph.innerHTML = `<span class="polaroid-ph-icon" aria-hidden="true">📷</span><span class="polaroid-ph-text">${fname}</span>`;
        frame.appendChild(ph);
      });

      frame.appendChild(img);

      const cap = document.createElement("span");
      cap.className = "polaroid-caption";
      cap.textContent = pItem.caption;

      card.append(tape, frame, cap);
      card.addEventListener("click", () => {
        if (loaded[idx]) {
          openLightbox(idx);
        } else {
          showToast(`drop ${fname} in assets/ 📷`);
        }
      });
      el.polaroidGrid.appendChild(card);
    });
  }

  el.lbClose?.addEventListener("click", closeLightbox);
  el.lbPrev?.addEventListener("click", () => stepLightbox(-1));
  el.lbNext?.addEventListener("click", () => stepLightbox(1));
  el.lightbox?.addEventListener("click", (e) => {
    if (e.target === el.lightbox) closeLightbox();
  });
  window.addEventListener("keydown", (e) => {
    if (!el.lightbox || el.lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  return { closeLightbox };
})();

/* ==========================================================================
   Navigation & Chapter Dots
   ========================================================================== */
const CHAPTER_ORDER = ["intro", "welcome", "note", "gallery", "surprise", "portrait", "vn"];
let currentScreenKey = "lock";

function updateChapterDots(key) {
  const idx = CHAPTER_ORDER.indexOf(key);
  el.chapterDots.hidden = idx === -1;
  if (idx === -1) return;
  el.chapterDots.querySelectorAll("span").forEach((dot) => {
    const dIdx = CHAPTER_ORDER.indexOf(dot.dataset.ch);
    dot.classList.toggle("current", dIdx === idx);
    dot.classList.toggle("done", dIdx < idx);
  });
}

function showScreen(targetKey) {
  if (!el.screens[targetKey]) return;

  if (currentScreenKey === "note" && targetKey !== "note") {
    NoteStage.stop();
  }
  if (currentScreenKey === "vn" && targetKey !== "vn") {
    VoiceNoteStage.stop();
  }
  if (currentScreenKey === "gallery" && targetKey !== "gallery") {
    GalleryStage.closeLightbox();
  }
  if (currentScreenKey === "portrait" && targetKey !== "portrait") {
    ButterflyPortrait.stop();
  }

  const prev = el.screens[currentScreenKey];
  const next = el.screens[targetKey];

  const mountNext = () => {
    Object.entries(el.screens).forEach(([key, node]) => {
      if (key !== targetKey) {
        node.hidden = true;
        node.classList.remove("active", "leaving");
      }
    });

    next.hidden = false;
    void next.offsetWidth;
    next.classList.add("active");
    currentScreenKey = targetKey;
    document.body.classList.toggle("is-portrait-mode", targetKey === "portrait");
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute("content", targetKey === "portrait" ? "#000000" : "#ffeef4");
    updateChapterDots(targetKey);

    onScreenEnter(targetKey);
  };

  if (prev && prev !== next && !prev.hidden) {
    prev.classList.remove("active");
    prev.classList.add("leaving");
    const delay = targetKey === "portrait" ? 500 : 280;
    setTimeout(mountNext, delay);
  } else {
    mountNext();
  }
}

function onScreenEnter(key) {
  AudioEngine.setScreenTrack(key);
  if (key === "lock") {
    el.topBadgeText.textContent = "31 DEC 2026 · IST";
  } else if (key === "intro") {
    el.topBadgeText.textContent = "WELCOME · 2027";
  } else if (key === "welcome") {
    el.topBadgeText.textContent = "1 JAN 2027 · 00:00";
    FX.celebrateMidnight();
  } else if (key === "note") {
    el.topBadgeText.textContent = "FOR PARVATI JI";
    NoteStage.start();
  } else if (key === "vn") {
    el.topBadgeText.textContent = "VOICE NOTE · 2027";
  } else if (key === "gallery") {
    el.topBadgeText.textContent = "PHOTOS · 2027";
  } else if (key === "surprise") {
    el.topBadgeText.textContent = "ONE LAST THING";
  } else if (key === "portrait") {
    el.topBadgeText.textContent = "KHUSHI · 2027";
    requestAnimationFrame(() => ButterflyPortrait.start(true));
  }
}

// Secret 3-tap easter egg on 'aka Parvati ji'
let nickTaps = 0;
let nickResetTimer = null;
el.herNicknameBtn.addEventListener("click", (e) => {
  nickTaps += 1;
  clearTimeout(nickResetTimer);
  nickResetTimer = setTimeout(() => { nickTaps = 0; }, 1600);
  AudioEngine.playTick();
  if (nickTaps >= 3) {
    nickTaps = 0;
    showToast("vip nickname unlocked ♡ — Parvati ji!");
    const r = e.currentTarget.getBoundingClientRect();
    FX.burst(r.left + r.width / 2, r.top + r.height / 2, 34, 0.95);
  }
});

/* ==========================================================================
   Button Wiring
   ========================================================================== */
el.btnIntroOpen.addEventListener("click", (e) => {
  AudioEngine.playSuriliNow();
  const r = e.currentTarget.getBoundingClientRect();
  FX.burst(r.left + r.width / 2, r.top + r.height / 2, 34, 0.95);
  showScreen("welcome");
});

el.btnBackIntro.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("intro");
});

el.btnWelcomeNext.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("note");
});

el.btnBackWelcomeNote.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("welcome");
});

el.noteTapArea.addEventListener("click", (e) => {
  if (e.target.closest("button")) return;
  NoteStage.advanceOnTap();
});

el.btnNoteYes.addEventListener("click", (e) => {
  AudioEngine.playChime();
  const r = e.currentTarget.getBoundingClientRect();
  FX.burst(r.left + r.width / 2, r.top + r.height / 2, 38, 1);
  showToast("deal locked for 2027! no refunds 🐾♡", 2200);
  setTimeout(() => {
    showScreen("gallery");
  }, 750);
});

el.btnNoteNo.addEventListener("mouseenter", () => {
  if (window.matchMedia('(hover: hover)').matches) NoteStage.dodgeNo();
});
el.btnNoteNo.addEventListener("click", (e) => {
  e.preventDefault();
  NoteStage.dodgeNo();
});

el.btnNoteSkip.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("gallery");
});

el.btnBackNoteVn.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("portrait");
});

el.btnVnContinue.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("intro");
});

el.btnBackVnGal.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("note");
});

el.btnGalleryContinue.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("surprise");
});

el.btnBackVnSurp.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("gallery");
});

el.btnSurprisePlay.addEventListener("click", (e) => {
  AudioEngine.playJhoomNow();
  const r = e.currentTarget.getBoundingClientRect();
  FX.burst(r.left + r.width / 2, r.top + r.height / 2, 42, 1);
  showScreen("portrait");
});

el.btnBackGallery.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("surprise");
});

el.btnPortraitVn.addEventListener("click", () => {
  AudioEngine.playSoftPop();
  showScreen("vn");
});

el.btnPortraitPalette.addEventListener("click", () => {
  ButterflyPortrait.cyclePalette();
});

el.btnPortraitReplay.addEventListener("click", () => {
  AudioEngine.playTick();
  ButterflyPortrait.start(true);
});

/* ==========================================================================
   Strict Midnight Countdown Lock (Auto-unlocks at 1 Jan 2027, 12:00 AM IST)
   ========================================================================== */
let countdownInterval = null;
let hasUnlocked = false;

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, "0");
}

function updateCountdown() {
  const diff = TARGET_MS - Date.now();
  if (diff <= 0) {
    if (el.cdHours) el.cdHours.textContent = "00";
    if (el.cdMinutes) el.cdMinutes.textContent = "00";
    if (el.cdSeconds) el.cdSeconds.textContent = "00";
    if (!hasUnlocked) {
      hasUnlocked = true;
      clearInterval(countdownInterval);
      FX.celebrateMidnight();
      showScreen("intro");
    }
    return;
  }

  const totalSec = Math.floor(diff / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (el.cdHours) el.cdHours.textContent = pad2(hours);
  if (el.cdMinutes) el.cdMinutes.textContent = pad2(minutes);
  const nextSec = pad2(seconds);
  if (el.cdSeconds && el.cdSeconds.textContent !== nextSec) {
    el.cdSeconds.textContent = nextSec;
    el.cdSeconds.classList.remove("cd-tick");
    void el.cdSeconds.offsetWidth;
    el.cdSeconds.classList.add("cd-tick");
  }
}

const TEASE_REPLIES = [
  "nice try cutie! abhi nahi 🐾",
  "timer toh dekh lo pehle! 😼",
  "vip ticket 12:00 AM pe unlock hoga ♡",
  "bas kuch hi minutes aur! ✨",
  "12 baje milte hain, pakka! 🎀",
];
let teaseIdx = 0;
if (el.btnOpenEarly) {
  el.btnOpenEarly.addEventListener("click", (e) => {
    AudioEngine.playTick();
    el.btnOpenEarly.classList.remove("wiggle");
    void el.btnOpenEarly.offsetWidth;
    el.btnOpenEarly.classList.add("wiggle");
    el.lockTeaseReply.textContent = TEASE_REPLIES[teaseIdx % TEASE_REPLIES.length];
    el.lockTeaseReply.classList.add("show");
    teaseIdx += 1;
    const r = e.currentTarget.getBoundingClientRect();
    FX.burst(r.left + r.width / 2, r.top + r.height / 2, 12, 0.72);
  });
}

/* ==========================================================================
   Boot — Strictly locked until 1 Jan 2027, 12:00 AM IST
   ========================================================================== */
updateCountdown();
countdownInterval = setInterval(updateCountdown, 1000);

if (Date.now() >= TARGET_MS) {
  hasUnlocked = true;
  showScreen("intro");
} else {
  showScreen("lock");
}
