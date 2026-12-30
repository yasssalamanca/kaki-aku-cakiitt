/* ============================================
   yeyyy kakinya udaa baikann — interactive engine
   strictly lowercase, soft pinky cozy audio, whatsapp envelope
   ============================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'happy_steps_sayanggg_v2';
  const WA_NUMBER = '6289665433636'; // 089665433636 -> international format

  const defaultState = {
    theme: 'day',
    sound: true,
    mood: null,
    pact: { air: false, istirahat: false, bilang: false },
    scratchRevealedCount: 0,
    wheelPick: '',
    catchBest: 0,
    draftLetter: '',
    includeWheel: true,
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        pact: { ...defaultState.pact, ...(parsed.pact || {}) },
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  const state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full / private mode — safe to ignore
    }
  }

  // ---------- cozy web audio synth ----------
  let audioCtx = null;

  function ensureAudio() {
    if (!state.sound) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxTap() {
    playTone(587.33, 0.08, 'sine', 0.06);
  }

  function sfxCheck() {
    playTone(523.25, 0.1, 'sine', 0.07, 0);
    playTone(659.25, 0.13, 'sine', 0.07, 0.06);
  }

  function sfxTick() {
    playTone(880, 0.035, 'triangle', 0.035);
  }

  function sfxSparkle() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      playTone(n, 0.17, 'sine', 0.075, i * 0.06);
    });
  }

  function sfxOops() {
    playTone(330, 0.1, 'triangle', 0.06, 0);
    playTone(261.63, 0.14, 'triangle', 0.06, 0.07);
  }

  function buzz(ms = 12) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // ---------- toast ----------
  let toastTimer = null;
  const toastEl = document.getElementById('toast');

  function showToast(msg, duration = 2500) {
    toastEl.textContent = msg.toLowerCase();
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, duration);
  }

  // ---------- fx: confetti & floating hearts ----------
  const confettiCanvas = document.getElementById('confetti-canvas');
  const cctx = confettiCanvas.getContext('2d');
  let particles = [];
  let confettiAnim = null;

  function resizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeConfetti();
  window.addEventListener('resize', resizeConfetti);

  function launchConfetti(count = 46) {
    const colors = ['#f26c9c', '#ff9ec2', '#ffd1e1', '#ffe59e', '#c9f2e1', '#dfd0ff', '#ffbca6'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.38;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6.8;
      particles.push({
        x: cx + (Math.random() - 0.5) * 60,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.24,
        life: 1,
        shape: i % 3 === 0 ? 'heart' : i % 2 === 0 ? 'circle' : 'pill',
      });
    }
    if (!confettiAnim) tickConfetti();
  }

  function tickConfetti() {
    cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0.02);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= 0.014;

      cctx.save();
      cctx.globalAlpha = Math.max(0, p.life);
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot);
      cctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        cctx.beginPath();
        cctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        cctx.fill();
      } else if (p.shape === 'pill') {
        cctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        const s = p.size / 2.2;
        cctx.beginPath();
        cctx.moveTo(0, s);
        cctx.bezierCurveTo(-s * 1.4, 0, -s * 1.2, -s * 1.4, 0, -s * 0.4);
        cctx.bezierCurveTo(s * 1.2, -s * 1.4, s * 1.4, 0, 0, s);
        cctx.fill();
      }
      cctx.restore();
    }
    if (particles.length > 0) {
      confettiAnim = requestAnimationFrame(tickConfetti);
    } else {
      confettiAnim = null;
      cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  const heartsLayer = document.getElementById('floating-hearts-layer');

  function spawnHeartShower(count = 14) {
    const icons = ['♡', '💗', '💖', '🌸', '✦', '💕'];
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('span');
        el.className = 'rising-heart';
        el.textContent = icons[Math.floor(Math.random() * icons.length)];
        el.style.left = `${8 + Math.random() * 84}%`;
        el.style.setProperty('--dur', `${2.2 + Math.random() * 1.6}s`);
        el.style.setProperty('--drift', `${(Math.random() - 0.5) * 90}px`);
        heartsLayer.appendChild(el);
        setTimeout(() => el.remove(), 4000);
      }, i * 75);
    }
  }

  // ---------- theme & sound ----------
  const btnSound = document.getElementById('btn-sound');
  const soundOn = document.getElementById('sound-icon-on');
  const soundOff = document.getElementById('sound-icon-off');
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
    metaTheme.setAttribute('content', isNight ? '#2a1b24' : '#ffe6ee');
  }

  function applySound() {
    btnSound.setAttribute('aria-pressed', String(state.sound));
    soundOn.classList.toggle('hidden', !state.sound);
    soundOff.classList.toggle('hidden', state.sound);
  }

  btnTheme.addEventListener('click', () => {
    state.theme = state.theme === 'night' ? 'day' : 'night';
    applyTheme();
    saveState();
    sfxTap();
    showToast(state.theme === 'night' ? 'mode bobok aktif, nyaman di mata yaa ♡' : 'mode pinky cerah aktif lagii ✦');
  });

  btnSound.addEventListener('click', () => {
    state.sound = !state.sound;
    applySound();
    saveState();
    if (state.sound) {
      sfxCheck();
      showToast('suara lucunya udah nyala yaa ♪');
    } else {
      showToast('suara dimatiin biar tenang');
    }
  });

  applyTheme();
  applySound();

  // ---------- hero celebration ----------
  const btnCelebrate = document.getElementById('btn-celebrate');
  btnCelebrate.addEventListener('click', () => {
    sfxSparkle();
    buzz(22);
    launchConfetti(60);
    spawnHeartShower(18);
    showToast('yeayyy selamat sembuh yaa sayanggg!! ♡', 2800);
  });

  // ---------- sticky quick nav observer ----------
  const navPills = Array.from(document.querySelectorAll('.nav-pill'));
  const observedSections = navPills.map((p) => document.getElementById(p.dataset.nav)).filter(Boolean);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (top) {
          navPills.forEach((pill) => {
            pill.classList.toggle('is-active', pill.dataset.nav === top.target.id);
          });
        }
      },
      { rootMargin: '-24% 0px -54% 0px', threshold: [0.1, 0.35, 0.6] }
    );
    observedSections.forEach((sec) => observer.observe(sec));
  }

  // ---------- section 1: mood check & pinky promise ----------
  const MOOD_REPLIES = {
    seger: 'mantappp bangettt sayanggg!! seneng dengernya udah enteng lagii. tapi jangan langsung maraton keliling kompleks yaa hehee ♡',
    dikit: 'yeayy udah 90% tuh bagus bangettt! dikit lagi beres total, sekarang kamuu santai aja sambil minum yang hangat yaa',
    manja: 'boleh bangettt dongg! mau udah sembuh atau belum, kamuu selalu dapet jatah manja ekstra di sinii sayanggg 🧸',
    puji: 'nihh buat kamuu: kamuu hebat banget udah sabar ngelewatin pegellnya, & langkah kamuu tetep yang paling manis seduniaa 🎀',
  };

  const moodCards = Array.from(document.querySelectorAll('.mood-card'));
  const moodReplyBox = document.getElementById('mood-reply-box');
  const moodReplyText = document.getElementById('mood-reply-text');

  function renderMood() {
    moodCards.forEach((c) => c.classList.toggle('is-active', c.dataset.mood === state.mood));
    if (state.mood && MOOD_REPLIES[state.mood]) {
      moodReplyText.textContent = MOOD_REPLIES[state.mood];
    }
  }

  moodCards.forEach((card) => {
    card.addEventListener('click', () => {
      state.mood = card.dataset.mood;
      renderMood();
      saveState();
      moodReplyBox.classList.remove('pop');
      void moodReplyBox.offsetWidth;
      moodReplyBox.classList.add('pop');
      sfxCheck();
      buzz(12);
      if (state.mood === 'seger') launchConfetti(28);
      if (state.mood === 'puji') spawnHeartShower(10);
    });
  });

  renderMood();

  const pactButtons = Array.from(document.querySelectorAll('.pact-pill'));
  const pactStatus = document.getElementById('pact-status');
  const pactFill = document.getElementById('pact-fill');
  const pactBadge = document.getElementById('pact-badge');

  function renderPact() {
    let done = 0;
    pactButtons.forEach((btn) => {
      const k = btn.dataset.pact;
      const checked = Boolean(state.pact[k]);
      btn.classList.toggle('is-done', checked);
      btn.setAttribute('aria-pressed', String(checked));
      if (checked) done++;
    });
    pactStatus.textContent = `${done}/3`;
    pactFill.style.width = `${(done / 3) * 100}%`;
    pactBadge.classList.toggle('hidden', done < 3);
  }

  pactButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.pact;
      const next = !state.pact[k];
      state.pact[k] = next;
      renderPact();
      saveState();
      buzz(12);
      if (next) {
        const done = Object.values(state.pact).filter(Boolean).length;
        if (done === 3) {
          sfxSparkle();
          launchConfetti(42);
          showToast('sahh!! pinky promise dikunci buat kamuu ♡', 2800);
        } else {
          sfxCheck();
        }
      } else {
        sfxTap();
      }
    });
  });

  renderPact();

  // ---------- section 2: finger-scratch foil surprise ----------
  const SCRATCH_PRIZES = [
    { tag: 'funfact bahagia', emoji: '✨', text: 'jalan santai setelah kaki pulih bisa bantu lepas hormon endorfin yang bikin mood kamuu makin cerah!', sub: 'tapi mulainya pelan-pelan dulu yaa sayanggg' },
    { tag: 'hadiah mini', emoji: '🍓', text: 'selamat! kamuu dapet 1x traktiran jajan manis pilihan kamuu pas nanti kita ketemu!', sub: 'jangan lupa tagih yaa hehee' },
    { tag: 'apresiasi buat kamuu', emoji: '🌷', text: 'kemarin udah kuat banget nahan pegell, hari ini giliran kamuu senyum lebar & nikmatin harinya!', sub: 'kamuu keren bangettt tau nggak' },
    { tag: 'funfact unik', emoji: '👟', text: 'setelah otot kaki rileks, langkah manusia otomatis jadi lebih ringan & postur badan juga ikut lebih tegak.', sub: 'fix makin mempesona jalannya!' },
    { tag: 'bonus peluk', emoji: '🧸', text: 'kupon peluk selamat sembuh: berlaku tanpa batas waktu & bisa diklaim berkali-kali!', sub: 'gratis ongkir langsung ke kamuu' },
    { tag: 'tips anti kumat', emoji: '🧦', text: 'kalau malem kakinya mulai agak dingin, pake kaos kaki lembut bentar aja biar sirkulasi darah tetep hangat.', sub: 'biar bobok kamuu makin nyenyak' },
    { tag: 'rahasia kecil', emoji: '💌', text: 'tau nggak, denger kabar kakinya udah baikan aja udah cukup bikin hariku langsung cerah 10x lipat.', sub: 'beneran ini mah, no tipu-tipu ♡' },
    { tag: 'funfact seru', emoji: '🐾', text: 'peregangan ringan 2 menit tiap pagi bisa nurunin risiko kaki pegell mendadak sampai jauh lebih jarang!', sub: 'inget ya sayanggg, 2 menit ajaa' },
  ];

  const scratchCanvas = document.getElementById('scratch-canvas');
  const sctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  const scratchTag = document.getElementById('scratch-reveal-tag');
  const scratchEmoji = document.getElementById('scratch-reveal-emoji');
  const scratchText = document.getElementById('scratch-reveal-text');
  const scratchSub = document.getElementById('scratch-reveal-sub');
  const scratchPctEl = document.getElementById('scratch-pct');
  const scratchCountEl = document.getElementById('scratch-count');
  const btnScratchAuto = document.getElementById('btn-scratch-auto');
  const btnScratchNext = document.getElementById('btn-scratch-next');

  let prizeIdx = Math.floor(Math.random() * SCRATCH_PRIZES.length);
  let isDrawing = false;
  let isRevealed = false;
  let lastPt = null;
  let checkThrottle = 0;

  function updateScratchCount() {
    scratchCountEl.textContent = `${state.scratchRevealedCount} kebuka`;
  }
  updateScratchCount();

  function drawScratchFoil() {
    const rect = scratchCanvas.parentElement.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(204, Math.round(rect.height));
    scratchCanvas.width = w;
    scratchCanvas.height = h;
    scratchCanvas.classList.remove('is-revealed');
    isRevealed = false;
    scratchPctEl.textContent = 'gosok: 0%';

    // pastel foil gradient
    const g = sctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ffc4d9');
    g.addColorStop(0.5, '#ff9fc2');
    g.addColorStop(1, '#ffb8d2');
    sctx.globalCompositeOperation = 'source-over';
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);

    // cute glitter dots & stars
    for (let i = 0; i < 42; i++) {
      sctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(220,82,133,0.18)';
      sctx.beginPath();
      sctx.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, Math.PI * 2);
      sctx.fill();
    }

    // friendly prompt on foil
    sctx.fillStyle = '#fffcfd';
    sctx.textAlign = 'center';
    sctx.font = '700 20px "Fredoka", "Nunito", sans-serif';
    sctx.fillText('gosok di sinii yaa sayanggg ✨', w / 2, h / 2 - 4);
    sctx.font = '600 14px "Mali", "Fredoka", sans-serif';
    sctx.fillStyle = 'rgba(90, 56, 70, 0.72)';
    sctx.fillText('ada kejutan kecil di baliknya ♡', w / 2, h / 2 + 22);
  }

  function loadScratchPrize(nextRandom = true) {
    if (nextRandom) {
      prizeIdx = (prizeIdx + 1 + Math.floor(Math.random() * (SCRATCH_PRIZES.length - 1))) % SCRATCH_PRIZES.length;
    }
    const p = SCRATCH_PRIZES[prizeIdx];
    scratchTag.textContent = p.tag;
    scratchEmoji.textContent = p.emoji;
    scratchText.textContent = p.text;
    scratchSub.textContent = p.sub;
    drawScratchFoil();
  }

  function getCanvasPos(e) {
    const rect = scratchCanvas.getBoundingClientRect();
    const scaleX = scratchCanvas.width / rect.width;
    const scaleY = scratchCanvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function eraseSpot(pt) {
    sctx.globalCompositeOperation = 'destination-out';
    sctx.lineCap = 'round';
    sctx.lineJoin = 'round';
    sctx.lineWidth = 42;
    sctx.beginPath();
    if (lastPt) {
      sctx.moveTo(lastPt.x, lastPt.y);
      sctx.lineTo(pt.x, pt.y);
    } else {
      sctx.moveTo(pt.x, pt.y);
      sctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    }
    sctx.stroke();
    lastPt = pt;
  }

  function measureScratchedPct() {
    if (isRevealed) return;
    const { width, height } = scratchCanvas;
    const data = sctx.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let total = 0;
    // sample every 12th pixel for instant mobile perf
    for (let i = 3; i < data.length; i += 48) {
      total++;
      if (data[i] < 40) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / Math.max(1, total)) * 100));
    scratchPctEl.textContent = `gosok: ${pct}%`;

    if (pct >= 45) {
      revealScratchCard();
    }
  }

  function revealScratchCard() {
    if (isRevealed) return;
    isRevealed = true;
    scratchCanvas.classList.add('is-revealed');
    scratchPctEl.textContent = 'kebuka 100% ✨';
    state.scratchRevealedCount += 1;
    updateScratchCount();
    saveState();
    sfxSparkle();
    buzz(18);
    launchConfetti(36);
  }

  scratchCanvas.addEventListener('pointerdown', (e) => {
    if (isRevealed) return;
    isDrawing = true;
    scratchCanvas.setPointerCapture(e.pointerId);
    lastPt = null;
    eraseSpot(getCanvasPos(e));
    sfxTap();
  });

  scratchCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || isRevealed) return;
    eraseSpot(getCanvasPos(e));
    checkThrottle++;
    if (checkThrottle % 6 === 0) {
      measureScratchedPct();
    }
  });

  function stopScratch() {
    if (!isDrawing) return;
    isDrawing = false;
    lastPt = null;
    measureScratchedPct();
  }

  scratchCanvas.addEventListener('pointerup', stopScratch);
  scratchCanvas.addEventListener('pointercancel', stopScratch);

  btnScratchAuto.addEventListener('click', () => {
    if (isRevealed) {
      showToast('kartu ini udah kebuka kok sayanggg ♡');
      return;
    }
    revealScratchCard();
  });

  btnScratchNext.addEventListener('click', () => {
    loadScratchPrize(true);
    sfxTap();
    showToast('kartu baru udah siap digosok lagii ✦');
  });

  // wait until layout settles before initial foil draw
  requestAnimationFrame(() => loadScratchPrize(false));

  // ---------- section 3: wheel & tap-catch mini-game ----------
  const gameTabs = Array.from(document.querySelectorAll('.game-tab'));
  const panelWheel = document.getElementById('panel-wheel');
  const panelCatch = document.getElementById('panel-catch');

  gameTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      gameTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panelWheel.classList.toggle('hidden', target !== 'wheel');
      panelCatch.classList.toggle('hidden', target !== 'catch');
      sfxTap();
    });
  });

  // game 1: spin the wheel
  const WHEEL_SLICES = [
    { label: 'jajan es krim 🍦', color: '#ffd4e4' },
    { label: 'jalan santai sore 🌸', color: '#fff0c7' },
    { label: 'minum manis fav 🧋', color: '#d8f5ea' },
    { label: 'nonton bareng 🎬', color: '#eadcff' },
    { label: 'makan enak berdua 🍓', color: '#ffdcd0' },
    { label: 'peluk super lama 🧸', color: '#ffc2d8' },
    { label: 'foto lucuu bareng 📸', color: '#ffeaf2' },
    { label: 'tetep dimanja pol 🎀', color: '#e1f2ff' },
  ];

  const wheelCanvas = document.getElementById('wheel-canvas');
  const wctx = wheelCanvas.getContext('2d');
  const btnSpin = document.getElementById('btn-spin-wheel');
  const wheelResultBox = document.getElementById('wheel-result-box');
  const wheelResultText = document.getElementById('wheel-result-text');

  // high-dpi wheel canvas
  const W_SIZE = 320;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  wheelCanvas.width = W_SIZE * dpr;
  wheelCanvas.height = W_SIZE * dpr;
  wctx.scale(dpr, dpr);

  let wheelAngle = -Math.PI / 2;
  let isSpinning = false;

  function drawWheel(angle) {
    const cx = W_SIZE / 2;
    const cy = W_SIZE / 2;
    const r = W_SIZE / 2 - 10;
    const sliceAngle = (Math.PI * 2) / WHEEL_SLICES.length;

    wctx.clearRect(0, 0, W_SIZE, W_SIZE);

    // outer soft border ring
    wctx.beginPath();
    wctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    wctx.fillStyle = '#fffcfd';
    wctx.fill();
    wctx.lineWidth = 4;
    wctx.strokeStyle = '#f2aec7';
    wctx.stroke();

    WHEEL_SLICES.forEach((slice, i) => {
      const start = angle + i * sliceAngle;
      const end = start + sliceAngle;
      wctx.beginPath();
      wctx.moveTo(cx, cy);
      wctx.arc(cx, cy, r, start, end);
      wctx.closePath();
      wctx.fillStyle = slice.color;
      wctx.fill();
      wctx.lineWidth = 2;
      wctx.strokeStyle = '#fffcfd';
      wctx.stroke();

      // label
      wctx.save();
      wctx.translate(cx, cy);
      wctx.rotate(start + sliceAngle / 2);
      wctx.textAlign = 'right';
      wctx.fillStyle = '#5a3846';
      wctx.font = '600 12px "Fredoka", "Nunito", sans-serif';
      wctx.fillText(slice.label, r - 14, 4);
      wctx.restore();
    });

    // center cute hub
    wctx.beginPath();
    wctx.arc(cx, cy, 24, 0, Math.PI * 2);
    wctx.fillStyle = '#f26c9c';
    wctx.fill();
    wctx.lineWidth = 4;
    wctx.strokeStyle = '#fffcfd';
    wctx.stroke();

    wctx.fillStyle = '#fffcfd';
    wctx.textAlign = 'center';
    wctx.font = '700 16px "Fredoka", sans-serif';
    wctx.fillText('♡', cx, cy + 5);
  }

  drawWheel(wheelAngle);

  const includeWheelWrap = document.getElementById('include-wheel-wrap');
  const includeWheelToggle = document.getElementById('include-wheel-toggle');
  const includeWheelLabel = document.getElementById('include-wheel-label');

  function syncWheelAttachment() {
    if (state.wheelPick) {
      wheelResultBox.classList.remove('hidden');
      wheelResultText.textContent = state.wheelPick;
      includeWheelWrap.classList.remove('hidden');
      includeWheelLabel.textContent = `sertain hasil roda: "${state.wheelPick}"`;
      includeWheelToggle.classList.toggle('is-on', state.includeWheel);
      includeWheelToggle.setAttribute('aria-pressed', String(state.includeWheel));
    }
  }
  syncWheelAttachment();

  includeWheelToggle.addEventListener('click', () => {
    state.includeWheel = !state.includeWheel;
    syncWheelAttachment();
    saveState();
    sfxTap();
  });

  btnSpin.addEventListener('click', () => {
    if (isSpinning) return;
    isSpinning = true;
    btnSpin.disabled = true;

    const sliceAngle = (Math.PI * 2) / WHEEL_SLICES.length;
    const startAngle = wheelAngle;
    const extraTurns = (4 + Math.random() * 2.5) * Math.PI * 2;
    const targetAngle = startAngle + extraTurns;
    const duration = 3400;
    const t0 = performance.now();
    let lastSliceIdx = -1;

    function frame(now) {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      wheelAngle = startAngle + (targetAngle - startAngle) * eased;
      drawWheel(wheelAngle);

      // pointer sits at top (-PI/2)
      const pointerRel = ((-Math.PI / 2 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const curIdx = Math.floor(pointerRel / sliceAngle) % WHEEL_SLICES.length;
      if (curIdx !== lastSliceIdx) {
        lastSliceIdx = curIdx;
        sfxTick();
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        isSpinning = false;
        btnSpin.disabled = false;
        const picked = WHEEL_SLICES[curIdx].label;
        state.wheelPick = picked;
        saveState();
        syncWheelAttachment();
        sfxSparkle();
        buzz(20);
        launchConfetti(40);
        showToast(`yeayy dapet: ${picked}`, 2800);
      }
    }

    requestAnimationFrame(frame);
  });

  // game 2: tap-catch happy treats
  const catchStage = document.getElementById('catch-stage');
  const catchScoreEl = document.getElementById('catch-score');
  const catchBestEl = document.getElementById('catch-best');
  const catchMsgEl = document.getElementById('catch-msg');
  const btnCatchReset = document.getElementById('btn-catch-reset');

  const GOOD_TREATS = [
    { icon: '🍓', word: 'manis!' },
    { icon: '🧋', word: 'seger!' },
    { icon: '🌸', word: 'cantik!' },
    { icon: '🧸', word: 'peluk!' },
    { icon: '🎀', word: 'gemess!' },
    { icon: '👟', word: 'lincah!' },
    { icon: '🍦', word: 'jajan!' },
  ];

  let catchScore = 0;
  catchBestEl.textContent = String(state.catchBest);

  function spawnTreat() {
    if (catchStage.querySelectorAll('.treat-btn:not(.is-caught)').length >= 8) return;
    const isCloud = Math.random() < 0.2;
    const item = isCloud
      ? { icon: '☁️', word: 'ehh jangan pegell!' }
      : GOOD_TREATS[Math.floor(Math.random() * GOOD_TREATS.length)];

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `treat-btn ${isCloud ? 'is-cloud' : ''}`;
    btn.setAttribute('aria-label', isCloud ? 'awan pegel jangan ditekan' : 'tangkap mood manis');
    btn.textContent = item.icon;
    btn.style.left = `${6 + Math.random() * 76}%`;
    btn.style.top = `${8 + Math.random() * 68}%`;
    btn.style.setProperty('--fdur', `${1.8 + Math.random() * 1.4}s`);
    btn.style.setProperty('--dx', `${(Math.random() - 0.5) * 18}px`);
    btn.style.setProperty('--dy', `${(Math.random() - 0.5) * 16}px`);

    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-caught')) return;
      btn.classList.add('is-caught');

      const word = document.createElement('span');
      word.className = 'pop-word';
      word.textContent = item.word;
      word.style.left = `calc(${btn.style.left} + 27px)`;
      word.style.top = `calc(${btn.style.top} + 27px)`;
      catchStage.appendChild(word);
      setTimeout(() => word.remove(), 950);

      if (isCloud) {
        catchScore = Math.max(0, catchScore - 1);
        sfxOops();
        catchMsgEl.textContent = 'upss kepencet awan pegell! usir jauh-jauh yaa hehee';
      } else {
        catchScore += 1;
        if (catchScore > state.catchBest) {
          state.catchBest = catchScore;
          catchBestEl.textContent = String(state.catchBest);
          saveState();
        }
        sfxCheck();
        buzz(8);
        if (catchScore === 15 || catchScore === 30) {
          launchConfetti(30);
          catchMsgEl.textContent = `wahh ${catchScore} mood manis ketangkep! lincah banget kamuu ♡`;
        }
      }

      catchScoreEl.textContent = String(catchScore);
      setTimeout(() => {
        btn.remove();
        spawnTreat();
      }, 170);
    });

    catchStage.appendChild(btn);

    // gently recycle unclicked items so stage stays fresh
    setTimeout(() => {
      if (btn.isConnected && !btn.classList.contains('is-caught')) {
        btn.remove();
        spawnTreat();
      }
    }, 3400 + Math.random() * 1600);
  }

  function resetCatchStage() {
    catchStage.querySelectorAll('.treat-btn').forEach((n) => n.remove());
    catchScore = 0;
    catchScoreEl.textContent = '0';
    catchMsgEl.textContent = 'tap yang lucuu-lucuu yaa (🍓🧋🌸🧸), hindari awan pegell ☁️ hehee!';
    for (let i = 0; i < 6; i++) spawnTreat();
  }

  btnCatchReset.addEventListener('click', () => {
    resetCatchStage();
    sfxTap();
  });

  for (let i = 0; i < 6; i++) spawnTreat();

  // ---------- section 4: openable envelope & whatsapp ----------
  const envelopeWidget = document.getElementById('envelope-widget');
  const envelopeTrigger = document.getElementById('envelope-trigger');
  const envelopeLetter = document.getElementById('envelope-letter');
  const btnCloseEnv = document.getElementById('btn-close-env');
  const letterInput = document.getElementById('letter-input');
  const quickNoteChips = Array.from(document.querySelectorAll('.quick-note-chip'));
  const btnSendWa = document.getElementById('btn-send-wa');
  const waFallbackLink = document.getElementById('wa-fallback-link');

  letterInput.value = state.draftLetter || '';

  function openEnvelope() {
    envelopeWidget.classList.add('is-open');
    envelopeLetter.setAttribute('aria-hidden', 'false');
    sfxSparkle();
    buzz(14);
    spawnHeartShower(10);
  }

  function closeEnvelope() {
    envelopeWidget.classList.remove('is-open');
    envelopeLetter.setAttribute('aria-hidden', 'true');
    sfxTap();
  }

  envelopeTrigger.addEventListener('click', openEnvelope);
  btnCloseEnv.addEventListener('click', closeEnvelope);

  quickNoteChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const snippet = chip.dataset.text.toLowerCase();
      const cur = letterInput.value.trim();
      letterInput.value = cur ? `${cur}\n${snippet}` : snippet;
      state.draftLetter = letterInput.value.toLowerCase();
      saveState();
      sfxTap();
      letterInput.focus();
    });
  });

  letterInput.addEventListener('input', (e) => {
    state.draftLetter = e.target.value.toLowerCase();
    saveState();
  });

  btnSendWa.addEventListener('click', () => {
    const rawMsg = letterInput.value.trim().toLowerCase();
    if (!rawMsg) {
      sfxOops();
      letterInput.classList.remove('is-shake');
      void letterInput.offsetWidth;
      letterInput.classList.add('is-shake');
      letterInput.focus();
      showToast('tulis dikit dulu di suratnya yaa sayanggg, atau klik contoh di atas ♡', 2800);
      return;
    }

    let finalMsg = rawMsg;
    if (state.wheelPick && state.includeWheel) {
      finalMsg += `\n\n(ps: roda rencana tadi jatoh ke "${state.wheelPick}" yaa hehee ♡)`;
    }

    const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(finalMsg)}`;
    waFallbackLink.href = waUrl;
    waFallbackLink.classList.remove('hidden');

    sfxSparkle();
    buzz(24);
    spawnHeartShower(16);
    showToast('meluncur ke whatsapp dia sekarang yaa 💌', 2600);

    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = waUrl;
    }
  });
})();
