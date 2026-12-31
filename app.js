/* ============================================
   rekap 2026 -> countdown 2027 · interactive engine
   realtime 2027 countdown, fireworks, those eyes player
   ============================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'recap_2026_2027_sayanggg';
  // midnight jan 1, 2027 in local device timezone (matches 23:00 -> 00:00 wib cleanly)
  const TARGET_TIME = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const IS_PREVIEW = new URLSearchParams(window.location.search).get('preview') === '2027';

  const defaultState = {
    theme: 'day',
    miniPlayer: false,
    pickedWishes: [],
    nyHugCount: 0,
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  const state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  // ---------- toast ----------
  let toastTimer = null;
  const toastEl = document.getElementById('toast');

  function showToast(msg, duration = 2600) {
    toastEl.textContent = msg.toLowerCase();
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, duration);
  }

  // ---------- gentle web audio chimes (for taps / midnight) ----------
  let chimeCtx = null;

  function playChime(freq, dur = 0.14, vol = 0.05, delay = 0) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!chimeCtx) chimeCtx = new Ctx();
      if (chimeCtx.state === 'suspended') chimeCtx.resume().catch(() => {});
      const now = chimeCtx.currentTime + delay;
      const osc = chimeCtx.createOscillator();
      const gain = chimeCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(chimeCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // audio not unlocked yet
    }
  }

  function playCelebrationFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playChime(f, 0.22, 0.055, i * 0.08));
  }

  function buzz(ms = 12) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // ---------- floating hearts ----------
  const heartsLayer = document.getElementById('floating-hearts-layer');

  function spawnHeartShower(count = 14) {
    const icons = ['♡', '💗', '💖', '🌸', '✦', '💕'];
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('span');
        el.className = 'rising-heart';
        el.textContent = icons[Math.floor(Math.random() * icons.length)];
        el.style.left = `${8 + Math.random() * 84}%`;
        el.style.setProperty('--dur', `${2.3 + Math.random() * 1.5}s`);
        el.style.setProperty('--drift', `${(Math.random() - 0.5) * 90}px`);
        heartsLayer.appendChild(el);
        setTimeout(() => el.remove(), 4000);
      }, i * 75);
    }
  }

  // ---------- fireworks & pastel confetti engine ----------
  const fwCanvas = document.getElementById('fw-canvas');
  const fctx = fwCanvas.getContext('2d');
  let particles = [];
  let fwAnim = null;

  function resizeFw() {
    fwCanvas.width = window.innerWidth;
    fwCanvas.height = window.innerHeight;
  }
  resizeFw();
  window.addEventListener('resize', resizeFw);

  function burstFirework(x, y, count = 44) {
    const palette = ['#f26c9c', '#ff9ec2', '#ffd1e1', '#ffe59e', '#c9f2e1', '#dfd0ff', '#ffb88c', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 2.4 + Math.random() * 5.8;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 3 + Math.random() * 4.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.011 + Math.random() * 0.008,
        heart: i % 6 === 0,
      });
    }
    if (!fwAnim) tickFw();
  }

  function launchFireworksShow(bursts = 5) {
    for (let b = 0; b < bursts; b++) {
      setTimeout(() => {
        const rx = window.innerWidth * (0.18 + Math.random() * 0.64);
        const ry = window.innerHeight * (0.16 + Math.random() * 0.36);
        burstFirework(rx, ry, 42);
      }, b * 320);
    }
  }

  function tickFw() {
    fctx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    particles = particles.filter((p) => p.life > 0.02);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.075;
      p.vx *= 0.982;
      p.life -= p.decay;

      fctx.save();
      fctx.globalAlpha = Math.max(0, p.life);
      fctx.fillStyle = p.color;
      fctx.translate(p.x, p.y);
      if (p.heart) {
        const s = p.size * 0.85;
        fctx.beginPath();
        fctx.moveTo(0, s);
        fctx.bezierCurveTo(-s * 1.4, 0, -s * 1.2, -s * 1.4, 0, -s * 0.4);
        fctx.bezierCurveTo(s * 1.2, -s * 1.4, s * 1.4, 0, 0, s);
        fctx.fill();
      } else {
        fctx.beginPath();
        fctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        fctx.fill();
      }
      fctx.restore();
    }

    if (particles.length > 0) {
      fwAnim = requestAnimationFrame(tickFw);
    } else {
      fwAnim = null;
      fctx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    }
  }

  // ---------- theme toggle ----------
  const btnTheme = document.getElementById('btn-theme');
  const iconMoon = document.getElementById('theme-icon-moon');
  const iconSun = document.getElementById('theme-icon-sun');
  const metaTheme = document.getElementById('meta-theme-color');

  function applyTheme() {
    const isNight = state.theme === 'night';
    document.documentElement.setAttribute('data-theme', state.theme);
    btnTheme.setAttribute('aria-pressed', String(isNight));
    iconMoon.classList.toggle('hidden', isNight);
    iconSun.classList.toggle('hidden', !isNight);
    metaTheme.setAttribute('content', isNight ? '#261822' : '#ffe8f1');
  }

  btnTheme.addEventListener('click', () => {
    state.theme = state.theme === 'night' ? 'day' : 'night';
    applyTheme();
    saveState();
    playChime(587.33, 0.09, 0.045);
    showToast(state.theme === 'night' ? 'mode malam lembut aktif ♡' : 'mode pinky cerah aktif lagii ✦');
  });

  applyTheme();

  // ---------- floating "those eyes" music player ----------
  const bgAudio = document.getElementById('bg-audio');
  const musicPill = document.getElementById('music-pill');
  const btnPlayPause = document.getElementById('btn-play-pause');
  const iconPlay = document.getElementById('icon-play');
  const iconPause = document.getElementById('icon-pause');
  const musicBarFill = document.getElementById('music-progress-fill');
  const btnToggleMini = document.getElementById('btn-toggle-mini');
  const minBtnIcon = document.getElementById('min-btn-icon');

  bgAudio.volume = 0.68;

  function applyMusicUI(isPlaying) {
    musicPill.classList.toggle('is-playing', isPlaying);
    iconPlay.classList.toggle('hidden', isPlaying);
    iconPause.classList.toggle('hidden', !isPlaying);
  }

  function applyMiniState() {
    musicPill.classList.toggle('is-mini', state.miniPlayer);
    minBtnIcon.textContent = state.miniPlayer ? '+' : '−';
  }
  applyMiniState();

  async function startMusicIfPaused(showNotice = false) {
    try {
      if (bgAudio.paused) {
        await bgAudio.play();
        applyMusicUI(true);
        if (showNotice) showToast('memutar "those eyes" ♪');
      }
    } catch {
      if (showNotice) showToast('tap tombol play di pojok kanan bawah yaa ♪');
    }
  }

  btnPlayPause.addEventListener('click', async () => {
    if (bgAudio.paused) {
      await startMusicIfPaused(true);
    } else {
      bgAudio.pause();
      applyMusicUI(false);
      showToast('lagu dijeda sebentar');
    }
  });

  btnToggleMini.addEventListener('click', () => {
    state.miniPlayer = !state.miniPlayer;
    applyMiniState();
    saveState();
  });

  bgAudio.addEventListener('play', () => applyMusicUI(true));
  bgAudio.addEventListener('pause', () => applyMusicUI(false));
  bgAudio.addEventListener('timeupdate', () => {
    if (bgAudio.duration > 0) {
      musicBarFill.style.width = `${(bgAudio.currentTime / bgAudio.duration) * 100}%`;
    }
  });

  // hero start button: scroll + start "those eyes" cleanly on user tap
  const btnStartRecap = document.getElementById('btn-start-recap');
  btnStartRecap.addEventListener('click', () => {
    startMusicIfPaused(true);
    spawnHeartShower(10);
    document.getElementById('sec-story').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---------- scroll reveal & active nav ----------
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => revObs.observe(el));

    const navPills = Array.from(document.querySelectorAll('.nav-pill'));
    const navTargets = navPills.map((p) => document.getElementById(p.dataset.nav)).filter(Boolean);
    const navObs = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (top) {
          navPills.forEach((p) => p.classList.toggle('is-active', p.dataset.nav === top.target.id));
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );
    navTargets.forEach((sec) => navObs.observe(sec));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // ---------- timeline mini reactions ----------
  document.querySelectorAll('.mini-react-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      playChime(659.25, 0.11, 0.05);
      buzz(10);
      spawnHeartShower(7);
      showToast(btn.dataset.toast || 'lucuu bangettt ♡', 3000);
    });
  });

  // ---------- whatsapp 18 des "sayanggg" bubble ----------
  const waBubble = document.getElementById('wa-sayang-bubble');
  waBubble.addEventListener('click', () => {
    playCelebrationFanfare();
    buzz(16);
    spawnHeartShower(16);
    showToast('pesan bintang paling berharga di 2026 ⭐♡', 2800);
  });

  // ---------- polaroid photo lightbox ----------
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxDate = document.getElementById('lightbox-date');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const btnCloseLightbox = document.getElementById('btn-close-lightbox');

  document.querySelectorAll('.polaroid-photo-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      lightboxImg.src = btn.dataset.full;
      lightboxDate.textContent = btn.dataset.date || '';
      lightboxCaption.textContent = btn.dataset.cap || '';
      lightbox.classList.remove('hidden');
      playChime(587.33, 0.09, 0.045);
    });
  });

  function closeLightbox() {
    lightbox.classList.add('hidden');
  }

  btnCloseLightbox.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) {
      closeLightbox();
    }
  });

  // ---------- countdown wishes while waiting ----------
  const wishButtons = Array.from(document.querySelectorAll('.wish-pill'));
  const wishFeedback = document.getElementById('wish-feedback');

  function renderWishes() {
    wishButtons.forEach((btn) => {
      const text = btn.dataset.wish;
      btn.classList.toggle('is-picked', state.pickedWishes.includes(text));
    });
  }
  renderWishes();

  wishButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = btn.dataset.wish;
      const idx = state.pickedWishes.indexOf(w);
      if (idx === -1) {
        state.pickedWishes.push(w);
        playChime(659.25, 0.12, 0.05);
        spawnHeartShower(8);
        wishFeedback.textContent = `amin!! "${w}" udah dititipin ke 2027 ♡`;
      } else {
        state.pickedWishes.splice(idx, 1);
      }
      renderWishes();
      saveState();
      buzz(10);
    });
  });

  // ---------- realtime 2027 countdown & midnight trigger ----------
  const activeView = document.getElementById('countdown-active-view');
  const newYearView = document.getElementById('newyear-view');
  const cdDaysBox = document.getElementById('cd-days-box');
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const cdClock = document.getElementById('cd-now-clock');
  const btnFireworks = document.getElementById('btn-fireworks');
  const btnNyHug = document.getElementById('btn-ny-hug');
  const nyHugCount = document.getElementById('ny-hug-count');

  nyHugCount.textContent = String(state.nyHugCount);

  let hasCelebratedMidnight = false;
  let lastBeepSec = -1;
  let autoFwInterval = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function triggerMidnightCelebration() {
    if (hasCelebratedMidnight) return;
    hasCelebratedMidnight = true;

    activeView.classList.add('hidden');
    newYearView.classList.remove('hidden');

    playCelebrationFanfare();
    buzz(35);
    launchFireworksShow(7);
    spawnHeartShower(24);
    showToast('happy new year 2027, sayanggg!! 🎆♡', 4000);

    // gentle occasional background fireworks for a moment
    let rounds = 0;
    autoFwInterval = setInterval(() => {
      rounds++;
      if (rounds > 4) {
        clearInterval(autoFwInterval);
        return;
      }
      launchFireworksShow(2);
    }, 2600);
  }

  function tickCountdown() {
    if (IS_PREVIEW) {
      triggerMidnightCelebration();
      return;
    }

    const now = new Date();
    const diff = TARGET_TIME - now.getTime();

    if (diff <= 0) {
      triggerMidnightCelebration();
      return;
    }

    const totalSecs = Math.floor(diff / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    cdDaysBox.classList.toggle('hidden', days <= 0);
    cdDays.textContent = pad2(days);
    cdHours.textContent = pad2(hours);
    cdMins.textContent = pad2(mins);
    cdSecs.textContent = pad2(secs);

    cdClock.textContent = `sekarang jam ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

    // final 10-second gentle tick anticipation
    if (totalSecs <= 10 && totalSecs > 0 && secs !== lastBeepSec) {
      lastBeepSec = secs;
      playChime(784, 0.08, 0.04);
    }
  }

  tickCountdown();
  if (!IS_PREVIEW) {
    setInterval(tickCountdown, 250);
  }

  btnFireworks.addEventListener('click', () => {
    playCelebrationFanfare();
    buzz(20);
    launchFireworksShow(6);
    spawnHeartShower(14);
  });

  btnNyHug.addEventListener('click', () => {
    state.nyHugCount += 1;
    nyHugCount.textContent = String(state.nyHugCount);
    saveState();
    playCelebrationFanfare();
    buzz(18);
    spawnHeartShower(20);
    showToast('peluk 2027 diterima! i love u 3000 ♡', 2800);
  });
})();
