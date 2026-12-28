/* ============================================
   klinik kaki sayanggg — interactive engine
   strictly lowercase, soft cozy audio, mobile-first
   ============================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'klinik_sayanggg_v1';

  const defaultState = {
    theme: 'day',
    sound: true,
    pegel: 5,
    checklist: { air: false, bantal: false, kaos: false, senyum: false },
    checkedZones: [],
    favIds: [],
    openedCount: 0,
    bubblePops: 0,
    hugCount: 0,
    voucher: {
      area: 'semua bagian',
      duration: '30 menit',
      bonuses: ['minuman hangat', 'puk-puk kepala'],
      note: '',
      claimed: false,
      code: '',
      claimedAt: '',
    },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        checklist: { ...defaultState.checklist, ...(parsed.checklist || {}) },
        voucher: { ...defaultState.voucher, ...(parsed.voucher || {}) },
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full / private mode — safe to ignore
    }
  }

  function makeVoucherCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `pjt-syg-${num}`;
  }

  if (!state.voucher.code) {
    state.voucher.code = makeVoucherCode();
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
    osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxTap() {
    playTone(587.33, 0.09, 'sine', 0.06);
  }

  function sfxCheck() {
    playTone(523.25, 0.1, 'sine', 0.07, 0);
    playTone(659.25, 0.14, 'sine', 0.07, 0.06);
  }

  function sfxFlip() {
    playTone(440, 0.08, 'triangle', 0.06, 0);
    playTone(554.37, 0.1, 'triangle', 0.05, 0.05);
  }

  function sfxBubble(combo = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const f = scale[combo % scale.length];
    playTone(f, 0.11, 'sine', 0.08, 0);
    playTone(f * 1.5, 0.07, 'sine', 0.03, 0.02);
  }

  function sfxSparkle() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 0.18, 'sine', 0.075, i * 0.065));
  }

  function buzz(ms = 12) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // ---------- toast ----------
  let toastTimer = null;
  const toastEl = document.getElementById('toast');

  function showToast(msg, duration = 2400) {
    toastEl.textContent = msg.toLowerCase();
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, duration);
  }

  // ---------- fx: confetti & rising hearts ----------
  const confettiCanvas = document.getElementById('confetti-canvas');
  const cctx = confettiCanvas.getContext('2d');
  let particles = [];
  let animFrameId = null;

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function launchConfetti(count = 44) {
    const colors = ['#f26c9c', '#ff9ec2', '#ffd1e1', '#ffe59e', '#c9f2e1', '#dfd0ff', '#ffbca6'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.42;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6.5;
      particles.push({
        x: cx + (Math.random() - 0.5) * 60,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
        shape: i % 3 === 0 ? 'heart' : i % 2 === 0 ? 'circle' : 'pill',
      });
    }
    if (!animFrameId) tickConfetti();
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
      animFrameId = requestAnimationFrame(tickConfetti);
    } else {
      animFrameId = null;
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

  // ---------- theme & sound toggles ----------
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
      showToast('suara dimatiin biar tenang buat bobok');
    }
  });

  applyTheme();
  applySound();

  // ---------- active quick-nav highlight ----------
  const navPills = Array.from(document.querySelectorAll('.nav-pill'));
  const observedSections = navPills.map((p) => document.getElementById(p.dataset.nav)).filter(Boolean);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          navPills.forEach((pill) => {
            pill.classList.toggle('is-active', pill.dataset.nav === visible.target.id);
          });
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );
    observedSections.forEach((sec) => observer.observe(sec));
  }

  // ---------- section 1: pegel slider & checklist ----------
  const pegelSlider = document.getElementById('pegel-slider');
  const pegelValue = document.getElementById('pegel-value');
  const pegelTitle = document.getElementById('pegel-title');
  const pegelMsg = document.getElementById('pegel-msg');
  const btnEmergency = document.getElementById('btn-emergency-hug');
  const moodFace = document.getElementById('mood-face-svg');

  const faceBrowL = document.getElementById('face-brow-l');
  const faceBrowR = document.getElementById('face-brow-r');
  const faceMouth = document.getElementById('face-mouth');
  const faceTearL = document.getElementById('face-tear-l');
  const faceTearR = document.getElementById('face-tear-r');
  const faceSweat = document.getElementById('face-sweat');
  const faceSparkleL = document.getElementById('face-sparkle-l');
  const faceSparkleR = document.getElementById('face-sparkle-r');

  function getPegelInfo(val) {
    if (val <= 2) {
      return {
        title: 'yeayy udah ringan banget',
        msg: 'alhamdulillah udah enakann yaa sayanggg! tetap minum air & jangan terlalu capek berdiri lama dulu yaa ♡',
        browL: 'M29 40q7-6 14-1',
        browR: 'M67 39q7-5 14 1',
        mouth: 'M40 70q15 14 30 0',
        sparkle: true,
        sweat: false,
        tear: false,
        emergency: false,
      };
    }
    if (val <= 4) {
      return {
        title: 'pegell tipis-tipis',
        msg: 'masih ringan sih, tapi jangan dianggurin yaa. ayo selonjoran sambil ganjel bantal empuk bentarr',
        browL: 'M29 41q7-4 14 0',
        browR: 'M67 41q7-4 14 0',
        mouth: 'M43 72q12 8 24 0',
        sparkle: true,
        sweat: false,
        tear: false,
        emergency: false,
      };
    }
    if (val <= 6) {
      return {
        title: 'lumayan berat yaa',
        msg: 'aduhh mulai berasa pegell banget yaa, sini deh dipijitin pelan-pelan sambil ditemenin ngobrol ♡',
        browL: 'M29 43q7-1 14-3',
        browR: 'M67 40q7 2 14 3',
        mouth: 'M44 74q11-1 22 0',
        sparkle: false,
        sweat: false,
        tear: false,
        emergency: false,
      };
    }
    if (val <= 8) {
      return {
        title: 'aduhh cakittt nihhh',
        msg: 'ya ampun sayanggg pasti capek banget hari ini yaa. sini rebahan dulu, aku siapin kompres hangat & peluk paling erattt',
        browL: 'M29 46q7-2 14-7',
        browR: 'M67 39q7 5 14 7',
        mouth: 'M43 77q12-9 24 0',
        sparkle: false,
        sweat: true,
        tear: false,
        emergency: true,
      };
    }
    return {
      title: 'darurat cakittt max!!',
      msg: 'astagaaa ini mah darurat level maksimal!! wajib langsung dikompres hangat + pijat ekstra lama + disuapin cemilan fav sayanggg!!',
      browL: 'M29 48q7-3 14-9',
      browR: 'M67 39q7 6 14 9',
      mouth: 'M42 79q13-13 26 0',
      sparkle: false,
      sweat: true,
      tear: true,
      emergency: true,
    };
  }

  function renderPegel(val, animate = false) {
    const num = Number(val);
    const pct = ((num - 1) / 9) * 100;
    pegelSlider.value = String(num);
    pegelSlider.style.background = `linear-gradient(90deg, var(--pink-primary) 0%, var(--pink-primary) ${pct}%, var(--border) ${pct}%, var(--border) 100%)`;
    pegelValue.textContent = `level ${num} / 10`;

    const info = getPegelInfo(num);
    pegelTitle.textContent = info.title;
    pegelMsg.textContent = info.msg;
    faceBrowL.setAttribute('d', info.browL);
    faceBrowR.setAttribute('d', info.browR);
    faceMouth.setAttribute('d', info.mouth);
    faceSparkleL.classList.toggle('hidden', !info.sparkle);
    faceSparkleR.classList.toggle('hidden', !info.sparkle);
    faceSweat.classList.toggle('hidden', !info.sweat);
    faceTearL.classList.toggle('hidden', !info.tear);
    faceTearR.classList.toggle('hidden', !info.tear);
    btnEmergency.classList.toggle('hidden', !info.emergency);

    if (animate) {
      moodFace.classList.remove('pop');
      void moodFace.offsetWidth;
      moodFace.classList.add('pop');
      setTimeout(() => moodFace.classList.remove('pop'), 220);
    }
  }

  pegelSlider.addEventListener('input', (e) => {
    const v = Number(e.target.value);
    state.pegel = v;
    renderPegel(v, true);
    saveState();
  });

  pegelSlider.addEventListener('change', () => {
    sfxTap();
    buzz(10);
  });

  btnEmergency.addEventListener('click', () => {
    state.hugCount += 1;
    updateHugCount();
    saveState();
    sfxSparkle();
    buzz(22);
    spawnHeartShower(20);
    showToast('peluk hangat darurat udah meluncur buat sayanggg ♡', 3000);
  });

  renderPegel(state.pegel);

  // checklist
  const checkButtons = Array.from(document.querySelectorAll('.check-pill'));
  const checklistFill = document.getElementById('checklist-fill');
  const checklistStatus = document.getElementById('checklist-status');

  function renderChecklist() {
    let done = 0;
    checkButtons.forEach((btn) => {
      const key = btn.dataset.check;
      const checked = Boolean(state.checklist[key]);
      btn.classList.toggle('is-done', checked);
      btn.setAttribute('aria-pressed', String(checked));
      if (checked) done++;
    });
    checklistStatus.textContent = `${done}/4`;
    checklistFill.style.width = `${(done / 4) * 100}%`;
  }

  checkButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.check;
      const next = !state.checklist[key];
      state.checklist[key] = next;
      renderChecklist();
      saveState();
      buzz(12);
      if (next) {
        const count = Object.values(state.checklist).filter(Boolean).length;
        if (count === 4) {
          sfxSparkle();
          launchConfetti(48);
          showToast('pintar banget sayanggg!! semua udah dilakuin ♡', 3000);
        } else {
          sfxCheck();
          showToast('bagus sayanggg, lanjut pelan-pelan yaa ♡');
        }
      } else {
        sfxTap();
      }
    });
  });

  renderChecklist();

  // ---------- section 2: interactive foot clinic ----------
  const ZONES = {
    betis: {
      name: 'betis',
      areaValue: 'betis',
      x: 124,
      y: 78,
      rot: -14,
      funny: [
        'betisnya tegang karena kebanyakan berlari-lari di pikiranku seharian penuhh',
        'ini gejala "kelebihan semangat jadi cewek paling manis sejagat raya"',
        'dideteksi ada energi capek nempel gara-gara kurang peluk dari pacarnya',
      ],
      tip: 'coba lurusin kaki sambil ganjel bantal di bawah betis, terus tarik jari kaki pelan ke arah badan selama 15 detik yaa.',
      rx: ['pijat betis ke arah atas', 'kompres hangat 10 menit', 'peluk ekstra'],
    },
    pergelangan: {
      name: 'pergelangan',
      areaValue: 'pergelangan',
      x: 130,
      y: 144,
      rot: 10,
      funny: [
        'pergelangannya agak capek nahan keseimbangan hati biar nggak jatuh cinta makin dalam',
        'hasil scan: sendinya kangen diputerin pelan-pelan sambil ditemenin cerita receh',
        'kemungkinan besar efek kelamaan jalan-jalan di mall dalam mimpi semalem',
      ],
      tip: 'puter pergelangan kaki pelan-pelan 8 kali ke kanan dan 8 kali ke kiri sambil duduk santai biar lebih rileks.',
      rx: ['elusan lembut', 'istirahat tanpa buru-buru', 'minuman hangat'],
    },
    tumit: {
      name: 'tumit',
      areaValue: 'tumit',
      x: 96,
      y: 191,
      rot: -24,
      funny: [
        'tumitnya protes karena tiap hari kerja keras nemenin bidadari melangkah',
        'diagnosis: kebanyakan nahan beban "terlalu gemess buat jadi manusia biasa"',
        'terdeteksi tumit butuh perhatian vip + bantal paling empuk di rumah',
      ],
      tip: 'coba pijat memutar lembut area tumit atau gelindingin botol air hangat kecil di bawah telapak yaa.',
      rx: ['rendam air hangat', 'alas empuk', '1x pijat manja'],
    },
    telapak: {
      name: 'telapak kaki',
      areaValue: 'telapak',
      x: 182,
      y: 192,
      rot: -10,
      funny: [
        'telapak kakinya kecapekan gara-gara setiap langkahnya selalu ninggalin jejak cantik',
        'positif sindrom "kelamaan berdiri & butuh segera duduk sambil disayanggg"',
        'alarm dokter bunyi: telapak ini resmi minta dipijat pake jempol paling sabar!',
      ],
      tip: 'tarik napas pelan, terus tekan-tekan lembut bagian tengah telapak sambil rendam air hangat sebentar.',
      rx: ['pijat telapak 15 menit', 'kaos kaki lembut', 'cemilan fav'],
    },
    jari: {
      name: 'jari-jari kaki',
      areaValue: 'jari-jari',
      x: 262,
      y: 191,
      rot: 18,
      funny: [
        'jari-jarinya pegell gara-gara sering melangkah masuk ke hati aku tanpa permisi',
        'diagnosis resmi: jari kaki paling imut tapi juga paling gampang capek!',
        'butuh segera diangetin biar nggak kedinginan dan nggak cemberut lagii',
      ],
      tip: 'coba mekarin & tekuk jari-jari kaki pelan-pelan beberapa kali biar otot kecilnya lebih lega.',
      rx: ['urut lembut tiap jari', 'selimut hangat', 'ciuman jauh'],
    },
  };

  let activeZoneKey = null;
  const diagIdxMap = {};

  const footZones = Array.from(document.querySelectorAll('.foot-zone'));
  const zoneChips = Array.from(document.querySelectorAll('.zone-chip'));
  const footBandaid = document.getElementById('foot-bandaid');
  const checkedProgress = document.getElementById('checked-progress');
  const diagEmpty = document.getElementById('diag-empty');
  const diagContent = document.getElementById('diag-content');
  const diagZoneName = document.getElementById('diag-zone-name');
  const diagCode = document.getElementById('diag-code');
  const diagFunny = document.getElementById('diag-funny');
  const diagTip = document.getElementById('diag-tip');
  const diagRxList = document.getElementById('diag-rx-list');
  const btnDiagReroll = document.getElementById('btn-diag-reroll');
  const btnDiagClaim = document.getElementById('btn-diag-claim');

  function updateZoneUI() {
    footZones.forEach((el) => {
      const k = el.dataset.zone;
      el.classList.toggle('is-active', k === activeZoneKey);
      el.classList.toggle('is-checked', state.checkedZones.includes(k));
    });
    zoneChips.forEach((el) => {
      el.classList.toggle('is-active', el.dataset.zone === activeZoneKey);
    });
    checkedProgress.textContent = `${state.checkedZones.length}/5 dicek`;
  }

  function selectZone(key, reroll = false) {
    const data = ZONES[key];
    if (!data) return;
    activeZoneKey = key;

    if (!state.checkedZones.includes(key)) {
      state.checkedZones.push(key);
      saveState();
    }

    // slide band-aid onto selected spot
    footBandaid.classList.remove('hidden');
    footBandaid.setAttribute('transform', `translate(${data.x} ${data.y - 16}) rotate(${data.rot})`);

    // pick funny diagnosis line
    const prevIdx = diagIdxMap[key] ?? -1;
    let nextIdx = reroll ? (prevIdx + 1) % data.funny.length : (prevIdx === -1 ? 0 : prevIdx);
    diagIdxMap[key] = nextIdx;

    diagEmpty.classList.add('hidden');
    diagContent.classList.remove('hidden');
    diagZoneName.textContent = data.name;
    diagCode.textContent = `syg-00${state.checkedZones.indexOf(key) + 1}`;
    diagFunny.textContent = data.funny[nextIdx];
    diagTip.textContent = data.tip;
    diagRxList.innerHTML = '';
    data.rx.forEach((item) => {
      const pill = document.createElement('span');
      pill.className = 'rx-pill';
      pill.textContent = item;
      diagRxList.appendChild(pill);
    });

    updateZoneUI();
    sfxCheck();
    buzz(14);
  }

  footZones.forEach((el) => {
    el.addEventListener('click', () => selectZone(el.dataset.zone));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectZone(el.dataset.zone);
      }
    });
  });

  zoneChips.forEach((chip) => {
    chip.addEventListener('click', () => selectZone(chip.dataset.zone));
  });

  btnDiagReroll.addEventListener('click', () => {
    if (activeZoneKey) {
      selectZone(activeZoneKey, true);
      showToast('nahh ini versi diagnosis lain yaa hehee');
    }
  });

  btnDiagClaim.addEventListener('click', () => {
    if (!activeZoneKey) return;
    const areaVal = ZONES[activeZoneKey].areaValue;
    if (state.voucher.claimed) {
      showToast('voucher udah diklaim nihh, tinggal simpen atau ubah dulu yaa');
    } else {
      state.voucher.area = areaVal;
      renderVoucher();
      saveState();
      showToast(`area "${areaVal}" udah dipilih otomatis di voucher ♡`);
    }
    document.getElementById('sec-voucher').scrollIntoView({ behavior: 'smooth', block: 'start' });
    sfxSparkle();
  });

  updateZoneUI();

  // ---------- section 3: gacha funfact & gombalan ----------
  const GACHA_CARDS = [
    // funfact kaki
    { id: 'f1', cat: 'funfact', label: 'funfact kaki', rarity: 'biasa', emoji: '🦴', text: 'seperempat dari seluruh tulang tubuh manusia ada di dua kaki kita, totalnya sekitar 52 tulang.', sub: 'pantes aja ya kakinya berharga banget!' },
    { id: 'f2', cat: 'funfact', label: 'funfact kaki', rarity: 'langka', emoji: '🛁', text: 'merendam kaki di air hangat 10 menit sebelum tidur bisa bikin badan rileks & tidur lebih nyenyak.', sub: 'nanti cobain yaa sayanggg biar boboknya pules' },
    { id: 'f3', cat: 'funfact', label: 'funfact kaki', rarity: 'biasa', emoji: '🦵', text: 'angkat kaki sedikit lebih tinggi dari posisi badan pake bantal bantu melancarkan aliran darah.', sub: 'solusi paling gampang pas lagi pegell banget!' },
    { id: 'f4', cat: 'funfact', label: 'funfact kaki', rarity: 'langka', emoji: '🐾', text: 'telapak kaki punya ribuan ujung saraf sensitif, makanya dipijat pelan rasanya langsung bikin tenang.', sub: 'kode keras buat cepet diklaim vouchernya hehee' },
    { id: 'f5', cat: 'funfact', label: 'funfact kaki', rarity: 'super gemess', emoji: '🧦', text: 'ukuran kaki bisa sedikit membesar di sore atau malam hari setelah seharian jalan & berdiri.', sub: 'wajar banget kalau malem rasanya penuh & pegell' },
    { id: 'f6', cat: 'funfact', label: 'funfact kaki', rarity: 'biasa', emoji: '🐧', text: 'penguin nggak pernah kedinginan kakinya di es karena pembuluh darah kakinya punya sistem penghangat alami.', sub: 'kalau kaki sayanggg dingin, penghangatnya aku aja yaa' },
    { id: 'f7', cat: 'funfact', label: 'funfact kaki', rarity: 'langka', emoji: '🦶', text: 'rata-rata kaki manusia menempuh ribuan langkah tiap hari tanpa pernah minta libur.', sub: 'jadi hari ini kakimu berhak dapet liburan panjang!' },
    { id: 'f8', cat: 'funfact', label: 'funfact kaki', rarity: 'super gemess', emoji: '🐰', text: 'kucing & kelinci sering njilatin atau ngerapihin kaki sebelum bobok buat bikin diri mereka tenang.', sub: 'manusia cukup rebahan & ditemenin orang kesayangan' },
    { id: 'f9', cat: 'funfact', label: 'funfact kaki', rarity: 'rahasia banget', emoji: '👣', text: 'jarak dari pergelangan tangan ke siku biasanya mirip banget sama panjang telapak kaki kamu.', sub: 'jangan diukur sekarang, rebahan aja dulu yaa!' },
    // receh lucu
    { id: 'r1', cat: 'receh', label: 'receh lucu', rarity: 'biasa', emoji: '😂', text: 'kenapa kaki nggak pernah diajak main petak umpet? soalnya dia selalu ketahuan jejaknya.', sub: 'maaf receh banget, yang penting sayanggg senyum dikit' },
    { id: 'r2', cat: 'receh', label: 'receh lucu', rarity: 'langka', emoji: '👟', text: 'sepatu apa yang paling sopan? sepatu yang selalu dilepas dulu sebelum masuk ke hati.', sub: 'tapi kalau kamu sih langsung masuk aja gak papa' },
    { id: 'r3', cat: 'receh', label: 'receh lucu', rarity: 'biasa', emoji: '🧦', text: 'misteri terbesar dunia bukan segitiga bermuda, tapi ke mana perginya satu kaos kaki di mesin cuci.', sub: 'semoga yang hilang nggak bikin kakimu kedinginan yaa' },
    { id: 'r4', cat: 'receh', label: 'receh lucu', rarity: 'super gemess', emoji: '🪿', text: 'kaki pegell + kasur empuk + selimut hangat itu trio terbaik yang bisa ngalahin segala drama hari ini.', sub: 'tambahin satu pacar yang siap mijitin = sempurna!' },
    { id: 'r5', cat: 'receh', label: 'receh lucu', rarity: 'langka', emoji: '🍦', text: 'katanya kaki pegell nggak boleh terlalu dipikirin, lebih baik dipikirin mau jajan apa besok.', sub: 'oke fix besok jajan yang manis-manis yaa!' },
    { id: 'r6', cat: 'receh', label: 'receh lucu', rarity: 'biasa', emoji: '🐌', text: 'hari ini mode jalannya dikurangin jadi mode siput imut dulu yaa, nggak usah ngebut-ngebut.', sub: 'pelan tapi manis itu yang paling gemess!' },
    { id: 'r7', cat: 'receh', label: 'receh lucu', rarity: 'super gemess', emoji: '🧸', text: 'berita terkini: sepasang kaki dilaporkan kelelahan akibat membawa pemiliknya yang terlalu menggemaskan.', sub: 'komisi perlindungan kaki menetapkan wajib rebahan!' },
    // gombal dikit
    { id: 'g1', cat: 'gombal', label: 'gombal dikit', rarity: 'super gemess', emoji: '💗', text: 'kalau kakimu capek melangkah hari ini, sini istirahat di tempat yang selalu nerima kamu apa adanya.', sub: 'hint: tempat itu ada di samping akuu ♡' },
    { id: 'g2', cat: 'gombal', label: 'gombal dikit', rarity: 'rahasia banget', emoji: '🍓', text: 'aku nggak jago jadi dokter beneran, tapi aku jago banget bikin kamu ngerasa disayanggg tiap hari.', sub: 'beneran ini mah, garansi seumur hidup' },
    { id: 'g3', cat: 'gombal', label: 'gombal dikit', rarity: 'langka', emoji: '🌷', text: 'capekmu valid, pegellmu valid, dan kamu nggak harus kuat terus. boleh banget manja sekarang.', sub: 'sini manja sepuasnya sama akuu' },
    { id: 'g4', cat: 'gombal', label: 'gombal dikit', rarity: 'super gemess', emoji: '✨', text: 'di dunia yang segini luasnya, makasih yaa karena kakimu selalu milih buat berjalan bareng aku.', sub: 'udah jangan nangis, senyum aja hehee ♡' },
    { id: 'g5', cat: 'gombal', label: 'gombal dikit', rarity: 'rahasia banget', emoji: '💌', text: 'jujur ya, senyum kecil sayanggg pas baca ini aja udah cukup bikin hariku jadi 100 kali lebih baik.', sub: 'nah tuh keliatan kan senyumnya!' },
    { id: 'g6', cat: 'gombal', label: 'gombal dikit', rarity: 'langka', emoji: '🎀', text: 'kalau rasa pegell bisa dipindahin, biar setengahnya pindah ke aku aja biar sayanggg cepet enteng.', sub: 'serius dikit nggak apa-apa kan yaa ♡' },
  ];

  let currentCat = 'semua';
  let currentCard = null;
  let lastCardId = null;

  const gachaCardEl = document.getElementById('gacha-card');
  const gachaFilters = Array.from(document.querySelectorAll('.gacha-filter'));
  const gachaProgress = document.getElementById('gacha-progress');
  const gachaCatBadge = document.getElementById('gacha-cat-badge');
  const gachaRarityBack = document.getElementById('gacha-rarity-back');
  const gachaRarityFront = document.getElementById('gacha-rarity-front');
  const gachaEmoji = document.getElementById('gacha-emoji');
  const gachaText = document.getElementById('gacha-text');
  const gachaSub = document.getElementById('gacha-sub');
  const btnGachaDraw = document.getElementById('btn-gacha-draw');
  const btnGachaLike = document.getElementById('btn-gacha-like');
  const likeHeartIcon = document.getElementById('like-heart-icon');
  const likeLabel = document.getElementById('like-label');
  const btnGachaFavs = document.getElementById('btn-gacha-favs');
  const btnCloseFavs = document.getElementById('btn-close-favs');
  const favPanel = document.getElementById('fav-panel');
  const favList = document.getElementById('fav-list');
  const favCountEl = document.getElementById('fav-count');

  function getFilteredPool() {
    return currentCat === 'semua'
      ? GACHA_CARDS
      : GACHA_CARDS.filter((c) => c.cat === currentCat);
  }

  function pickRandomCard() {
    const pool = getFilteredPool();
    const candidates = pool.length > 1 ? pool.filter((c) => c.id !== lastCardId) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    lastCardId = picked.id;
    return picked;
  }

  function renderCardContent(card) {
    currentCard = card;
    gachaCatBadge.textContent = card.label;
    gachaRarityBack.textContent = card.rarity;
    gachaRarityFront.textContent = card.rarity === 'rahasia banget' ? 'kartu rahasia!' : 'mystery card';
    gachaEmoji.textContent = card.emoji;
    gachaText.textContent = card.text;
    gachaSub.textContent = card.sub;
    updateLikeButton();
  }

  function updateLikeButton() {
    const liked = currentCard && state.favIds.includes(currentCard.id);
    btnGachaLike.classList.toggle('is-liked', Boolean(liked));
    likeHeartIcon.textContent = liked ? '♥' : '♡';
    likeLabel.textContent = liked ? 'tersimpan' : 'lucuu banget';
    favCountEl.textContent = String(state.favIds.length);
  }

  function renderFavPanel() {
    favList.innerHTML = '';
    const favCards = GACHA_CARDS.filter((c) => state.favIds.includes(c.id));
    if (favCards.length === 0) {
      const p = document.createElement('p');
      p.className = 'fav-empty';
      p.textContent = 'belum ada kartu favorit nihh, pencet "lucuu banget" di kartu yang disuka yaa ♡';
      favList.appendChild(p);
      return;
    }
    favCards.forEach((c) => {
      const div = document.createElement('div');
      div.className = 'fav-item';
      div.textContent = `${c.emoji} ${c.text}`;
      favList.appendChild(div);
    });
  }

  function updateGachaStats() {
    gachaProgress.textContent = `${state.openedCount} dibuka`;
    favCountEl.textContent = String(state.favIds.length);
  }

  function drawAndFlipCard() {
    if (!gachaCardEl.classList.contains('is-flipped')) {
      const card = currentCard || pickRandomCard();
      renderCardContent(card);
      gachaCardEl.classList.add('is-flipped');
      state.openedCount += 1;
      updateGachaStats();
      saveState();
      sfxFlip();
      buzz(10);
      if (card.rarity === 'rahasia banget') {
        launchConfetti(28);
        showToast('woahh sayanggg dapet kartu rahasia!! ♡');
      }
      return;
    }

    // flip back briefly, shake, draw a new one, then flip open
    gachaCardEl.classList.remove('is-flipped');
    sfxTap();
    setTimeout(() => {
      const next = pickRandomCard();
      renderCardContent(next);
      gachaCardEl.classList.add('is-shaking');
      setTimeout(() => {
        gachaCardEl.classList.remove('is-shaking');
        gachaCardEl.classList.add('is-flipped');
        state.openedCount += 1;
        updateGachaStats();
        saveState();
        sfxFlip();
        if (next.rarity === 'rahasia banget') {
          launchConfetti(28);
          showToast('woahh sayanggg dapet kartu rahasia!! ♡');
        }
      }, 240);
    }, 260);
  }

  // pre-seed first card
  renderCardContent(pickRandomCard());
  updateGachaStats();

  gachaCardEl.addEventListener('click', (e) => {
    if (e.target.closest('#btn-gacha-like')) return;
    drawAndFlipCard();
  });

  gachaCardEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      drawAndFlipCard();
    }
  });

  btnGachaDraw.addEventListener('click', drawAndFlipCard);

  gachaFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentCat = btn.dataset.cat;
      gachaFilters.forEach((b) => b.classList.toggle('is-active', b === btn));
      gachaCardEl.classList.remove('is-flipped');
      renderCardContent(pickRandomCard());
      sfxTap();
    });
  });

  btnGachaLike.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!currentCard) return;
    const idx = state.favIds.indexOf(currentCard.id);
    if (idx === -1) {
      state.favIds.push(currentCard.id);
      sfxCheck();
      spawnHeartShower(6);
      showToast('kartu disimpan ke favorit sayanggg ♡');
    } else {
      state.favIds.splice(idx, 1);
      sfxTap();
      showToast('kartu dihapus dari favorit');
    }
    updateLikeButton();
    renderFavPanel();
    saveState();
  });

  btnGachaFavs.addEventListener('click', () => {
    renderFavPanel();
    favPanel.classList.toggle('hidden');
    sfxTap();
  });

  btnCloseFavs.addEventListener('click', () => {
    favPanel.classList.add('hidden');
    sfxTap();
  });

  // ---------- section 4: mini-games ----------
  const gameTabs = Array.from(document.querySelectorAll('.game-tab'));
  const panelBubble = document.getElementById('panel-bubble');
  const panelQuiz = document.getElementById('panel-quiz');

  gameTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      gameTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panelBubble.classList.toggle('hidden', target !== 'bubble');
      panelQuiz.classList.toggle('hidden', target !== 'quiz');
      sfxTap();
    });
  });

  // game 1: cozy bubble pop
  const bubbleStage = document.getElementById('bubble-stage');
  const bubblePopEl = document.getElementById('bubble-pop-count');
  const bubbleStreakEl = document.getElementById('bubble-streak');
  const bubbleMsgEl = document.getElementById('bubble-msg');
  const btnBubbleRefill = document.getElementById('btn-bubble-refill');

  const BUBBLE_COLORS = ['#ffc7db', '#ffd8c4', '#e5d4ff', '#d4f5e7', '#fff0be', '#ffb8d2'];
  const BUBBLE_ICONS = ['♡', '✦', '🌸', '🎀', '✿', '💗', '🍓'];
  const POP_WORDS = ['cantik!', 'hebat!', 'gemess!', 'disayang!', 'peluk!', 'manis!', 'kuat!', 'lucuu!', 'istirahat!'];

  let bubbleStreak = 0;
  let lastPopTime = 0;

  bubblePopEl.textContent = String(state.bubblePops);

  function spawnOneBubble() {
    const size = 48 + Math.floor(Math.random() * 20);
    const leftPct = 4 + Math.random() * 76;
    const topPct = 6 + Math.random() * 68;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pop-bubble';
    b.setAttribute('aria-label', 'pecahkan gelembung');
    b.style.width = `${size}px`;
    b.style.height = `${size}px`;
    b.style.left = `${leftPct}%`;
    b.style.top = `${topPct}%`;
    b.style.background = BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)];
    b.style.setProperty('--fdur', `${2.8 + Math.random() * 2.2}s`);
    b.style.setProperty('--dx', `${(Math.random() - 0.5) * 16}px`);
    b.style.setProperty('--dy', `${(Math.random() - 0.5) * 16}px`);
    b.textContent = BUBBLE_ICONS[Math.floor(Math.random() * BUBBLE_ICONS.length)];

    b.addEventListener('click', () => popBubble(b));
    bubbleStage.appendChild(b);
  }

  function refillBubbles(target = 9) {
    const existing = bubbleStage.querySelectorAll('.pop-bubble:not(.is-popping)').length;
    const need = Math.max(0, target - existing);
    for (let i = 0; i < need; i++) {
      spawnOneBubble();
    }
  }

  function popBubble(el) {
    if (el.classList.contains('is-popping')) return;
    const now = Date.now();
    bubbleStreak = now - lastPopTime < 2200 ? bubbleStreak + 1 : 1;
    lastPopTime = now;

    state.bubblePops += 1;
    bubblePopEl.textContent = String(state.bubblePops);
    bubbleStreakEl.textContent = String(bubbleStreak);
    saveState();

    // floating compliment word
    const word = document.createElement('span');
    word.className = 'pop-word';
    word.textContent = POP_WORDS[Math.floor(Math.random() * POP_WORDS.length)];
    word.style.left = `calc(${el.style.left} + ${parseInt(el.style.width, 10) / 2}px)`;
    word.style.top = `calc(${el.style.top} + ${parseInt(el.style.height, 10) / 2}px)`;
    bubbleStage.appendChild(word);
    setTimeout(() => word.remove(), 980);

    el.classList.add('is-popping');
    sfxBubble(bubbleStreak - 1);
    buzz(8);

    setTimeout(() => {
      el.remove();
      if (bubbleStage.querySelectorAll('.pop-bubble').length <= 3) {
        refillBubbles(9);
      } else {
        spawnOneBubble();
      }
    }, 180);

    if (state.bubblePops === 10 || state.bubblePops === 25 || state.bubblePops === 50) {
      launchConfetti(32);
      bubbleMsgEl.textContent = `yayyy udah ${state.bubblePops} gelembung pecah! semoga pegellnya ikutan pecah yaa sayanggg ♡`;
    } else if (bubbleStreak >= 5) {
      bubbleMsgEl.textContent = `wihh combo ${bubbleStreak}x! seru banget yaa, lanjut pencet sepuasnyaa ✦`;
    }
  }

  btnBubbleRefill.addEventListener('click', () => {
    bubbleStage.querySelectorAll('.pop-bubble').forEach((n) => n.remove());
    refillBubbles(10);
    sfxCheck();
    bubbleMsgEl.textContent = 'gelembung baru udah siap semuaa, pencet lagi yuk sayanggg!';
  });

  refillBubbles(9);

  // game 2: cute quiz
  const QUIZ = [
    {
      q: 'kalau lagi pegell banget gini, posisi paling mantap menurut sayanggg?',
      opts: [
        'rebahan lurus sambil selimutan hangat',
        'ganjel kaki pake dua bantal empuk',
        'nyender manja sambil minta dipijitin',
      ],
    },
    {
      q: 'minuman pendamping paling cocok buat nemenin kaki istirahat?',
      opts: [
        'teh hangat manis biar rileks',
        'susu hangat / cokelat panas gemess',
        'air hangat dulu, nanti nyusul yang manis',
      ],
    },
    {
      q: 'siapa cewek paling keren yang udah berjuang sampai hari ini?',
      opts: [
        'akuu donggg (iya kamu sayanggg!)',
        'yang lagi baca web pink ini sekarang',
        'semua jawaban di atas bener 100%',
      ],
    },
    {
      q: 'kalau kaki bisa ngomong sekarang, kira-kira dia bakal bilang apa?',
      opts: [
        '"tolong pijitin donggg, aku capek"',
        '"istirahat bentar yaa, kita udah hebat"',
        '"klaim voucher pijat di bawah cepetan!"',
      ],
    },
    {
      q: 'setelah semua ini, hal apa yang paling kamu butuhin sekarang?',
      opts: [
        'pijat pelan-pelan + puk-puk kepala',
        'ditemenin santai tanpa mikir macem-macem',
        'peluk paling hangat dari pacarmu ♡',
      ],
    },
  ];

  let quizStep = 0;
  const quizDots = document.getElementById('quiz-dots');
  const quizBody = document.getElementById('quiz-body');
  const quizResult = document.getElementById('quiz-result');
  const quizBadge = document.getElementById('quiz-badge');
  const quizResultTitle = document.getElementById('quiz-result-title');
  const quizResultDesc = document.getElementById('quiz-result-desc');
  const btnQuizRestart = document.getElementById('btn-quiz-restart');

  const QUIZ_RESULTS = [
    {
      badge: 'juara bertahan 10/10',
      title: 'ratu langkah paling berharga',
      desc: 'semua jawabanmu bener semua sayanggg! kakimu udah kerja keras banget, sekarang waktunya dapet pelayanan vip & pijat ekstra lama ♡',
    },
    {
      badge: 'skor: 1000 / 100',
      title: 'pemilik kaki paling gemess',
      desc: 'selamat! hasil kuis bilang sayanggg wajib banget dimanjain hari ini, nggak boleh nolak peluk & istirahat cukup yaa ✦',
    },
  ];

  function renderQuiz() {
    quizDots.innerHTML = '';
    QUIZ.forEach((_, idx) => {
      const d = document.createElement('span');
      d.className = 'q-dot';
      if (idx < quizStep) d.classList.add('is-done');
      if (idx === quizStep) d.classList.add('is-current');
      quizDots.appendChild(d);
    });

    if (quizStep >= QUIZ.length) {
      quizBody.classList.add('hidden');
      quizResult.classList.remove('hidden');
      const res = QUIZ_RESULTS[Math.floor(Math.random() * QUIZ_RESULTS.length)];
      quizBadge.textContent = res.badge;
      quizResultTitle.textContent = res.title;
      quizResultDesc.textContent = res.desc;
      sfxSparkle();
      launchConfetti(36);
      return;
    }

    quizBody.classList.remove('hidden');
    quizResult.classList.add('hidden');
    const item = QUIZ[quizStep];
    quizBody.innerHTML = '';

    const qEl = document.createElement('p');
    qEl.className = 'quiz-q';
    qEl.textContent = `${quizStep + 1}. ${item.q}`;
    quizBody.appendChild(qEl);

    const optWrap = document.createElement('div');
    optWrap.className = 'quiz-options';
    item.opts.forEach((optText) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt';
      b.textContent = optText;
      b.addEventListener('click', () => {
        sfxCheck();
        buzz(10);
        quizStep += 1;
        renderQuiz();
      });
      optWrap.appendChild(b);
    });
    quizBody.appendChild(optWrap);
  }

  btnQuizRestart.addEventListener('click', () => {
    quizStep = 0;
    renderQuiz();
    sfxTap();
  });

  renderQuiz();

  // ---------- section 5: claimable massage voucher ----------
  const voucherTicket = document.getElementById('voucher-ticket');
  const voucherCodeEl = document.getElementById('voucher-code');
  const voucherDateEl = document.getElementById('voucher-date');
  const voucherAreaEl = document.getElementById('voucher-summary-area');
  const voucherDurEl = document.getElementById('voucher-summary-duration');
  const voucherBonusEl = document.getElementById('voucher-summary-bonuses');
  const voucherNoteEl = document.getElementById('voucher-summary-note');
  const voucherNoteInput = document.getElementById('voucher-note-input');
  const voucherControls = document.getElementById('voucher-controls');
  const voucherClaimedActions = document.getElementById('voucher-claimed-actions');
  const btnClaimVoucher = document.getElementById('btn-claim-voucher');
  const btnSaveVoucher = document.getElementById('btn-save-voucher');
  const btnCopyVoucher = document.getElementById('btn-copy-voucher');
  const btnResetVoucher = document.getElementById('btn-reset-voucher');

  const vAreaChips = Array.from(document.querySelectorAll('.v-area-chip'));
  const vDurChips = Array.from(document.querySelectorAll('.v-dur-chip'));
  const vBonusChips = Array.from(document.querySelectorAll('.v-bonus-chip'));

  function formatIndoDateLower(date) {
    const months = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
    const d = date.getDate();
    const m = months[date.getMonth()];
    const y = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${d} ${m} ${y} · ${hh}:${mm}`;
  }

  function renderVoucher() {
    const v = state.voucher;
    voucherCodeEl.textContent = v.code;
    voucherAreaEl.textContent = v.area;
    voucherDurEl.textContent = v.duration;
    voucherBonusEl.textContent = v.bonuses.length ? v.bonuses.join(', ') : 'peluk ekstra aja';
    voucherNoteEl.textContent = v.note.trim() ? v.note.trim().toLowerCase() : 'pijat pelan-pelan yaa sayanggg';
    voucherNoteInput.value = v.note;
    voucherDateEl.textContent = v.claimed && v.claimedAt ? `diklaim ${v.claimedAt}` : 'siap diklaim kapan ajaa';

    vAreaChips.forEach((c) => c.classList.toggle('is-active', c.dataset.area === v.area));
    vDurChips.forEach((c) => c.classList.toggle('is-active', c.dataset.dur === v.duration));
    vBonusChips.forEach((c) => c.classList.toggle('is-active', v.bonuses.includes(c.dataset.bonus)));

    voucherTicket.classList.toggle('is-claimed', v.claimed);
    voucherControls.classList.toggle('hidden', v.claimed);
    voucherClaimedActions.classList.toggle('hidden', !v.claimed);
  }

  vAreaChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.voucher.area = chip.dataset.area;
      renderVoucher();
      saveState();
      sfxTap();
    });
  });

  vDurChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.voucher.duration = chip.dataset.dur;
      renderVoucher();
      saveState();
      sfxTap();
    });
  });

  vBonusChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const val = chip.dataset.bonus;
      const idx = state.voucher.bonuses.indexOf(val);
      if (idx === -1) state.voucher.bonuses.push(val);
      else state.voucher.bonuses.splice(idx, 1);
      renderVoucher();
      saveState();
      sfxTap();
    });
  });

  voucherNoteInput.addEventListener('input', (e) => {
    state.voucher.note = e.target.value.toLowerCase();
    voucherNoteEl.textContent = state.voucher.note.trim() || 'pijat pelan-pelan yaa sayanggg';
    saveState();
  });

  btnClaimVoucher.addEventListener('click', () => {
    state.voucher.claimed = true;
    state.voucher.claimedAt = formatIndoDateLower(new Date());
    renderVoucher();
    saveState();
    sfxSparkle();
    buzz(30);
    launchConfetti(60);
    spawnHeartShower(16);
    showToast('yeayy voucher resmi diklaim! tinggal kirim ke aku yaa ♡', 3200);
  });

  btnResetVoucher.addEventListener('click', () => {
    state.voucher.claimed = false;
    state.voucher.code = makeVoucherCode();
    state.voucher.claimedAt = '';
    renderVoucher();
    saveState();
    sfxTap();
    showToast('oke sayanggg, silakan atur voucher barunya yaa');
  });

  btnCopyVoucher.addEventListener('click', async () => {
    const v = state.voucher;
    const bonusText = v.bonuses.length ? v.bonuses.join(' + ') : 'peluk ekstra';
    const noteText = v.note.trim() ? v.note.trim().toLowerCase() : 'pijat pelan-pelan yaa';
    const msg = `sayanggg aku klaim voucher pijat nihh ♡\nkode: ${v.code}\narea: ${v.area}\ndurasi: ${v.duration}\nbonus: ${bonusText}\ncatatan: ${noteText}\ndiklaim: ${v.claimedAt}\ncepet pijitin yaa hehee`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(msg);
      } else {
        const ta = document.createElement('textarea');
        ta.value = msg;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      sfxCheck();
      showToast('pesan udah disalin! tinggal paste ke chat aku yaa ♡');
    } catch {
      showToast('ups gagal salin otomatis, bisa screenshot vouchernya aja yaa');
    }
  });

  // export crisp soft-pinky voucher png using canvas
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
    return curY;
  }

  btnSaveVoucher.addEventListener('click', () => {
    const v = state.voucher;
    const canvas = document.createElement('canvas');
    const W = 720;
    const H = 540;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // soft pink bg
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fff4f8');
    bg.addColorStop(0.5, '#ffe3ed');
    bg.addColorStop(1, '#ffeff5');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // outer card
    roundRectPath(ctx, 36, 40, W - 72, H - 76, 34);
    ctx.fillStyle = '#fffcfd';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#f2aec7';
    ctx.stroke();

    // cute bow doodle centered on top border
    ctx.save();
    ctx.translate(W / 2, 40);
    ctx.fillStyle = '#f79aba';
    ctx.strokeStyle = '#b9567b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-20, 0, 20, 12, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(20, 0, 20, 12, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe1ec';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // subtle left & right ticket notches
    ctx.fillStyle = '#ffe6ef';
    ctx.beginPath();
    ctx.arc(36, H / 2 + 24, 18, 0, Math.PI * 2);
    ctx.arc(W - 36, H / 2 + 24, 18, 0, Math.PI * 2);
    ctx.fill();

    // title text (strictly lowercase!)
    ctx.fillStyle = '#ac8293';
    ctx.font = '600 20px "Fredoka", "Nunito", sans-serif';
    ctx.fillText('tiket manja · berlaku selamanya', 72, 102);

    ctx.fillStyle = '#dc5285';
    ctx.font = '700 40px "Fredoka", "Nunito", sans-serif';
    ctx.fillText('gratis pijat kaki ♡', 72, 150);

    // code pill
    roundRectPath(ctx, W - 228, 88, 156, 40, 20);
    ctx.fillStyle = '#ffe4ee';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f2aec7';
    ctx.stroke();
    ctx.fillStyle = '#dc5285';
    ctx.font = '700 18px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(v.code, W - 150, 114);
    ctx.textAlign = 'left';

    // dashed divider
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = '#f2aec7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(72, 180);
    ctx.lineTo(W - 72, 180);
    ctx.stroke();
    ctx.restore();

    // details
    const rows = [
      ['buat', 'sayanggg tersayang ♡'],
      ['area', v.area],
      ['durasi', v.duration],
      ['bonus', v.bonuses.length ? v.bonuses.join(', ') : 'peluk ekstra aja'],
      ['catatan', v.note.trim() ? v.note.trim().toLowerCase() : 'pijat pelan-pelan yaa sayanggg'],
    ];

    let ry = 224;
    rows.forEach(([k, val]) => {
      ctx.fillStyle = '#ac8293';
      ctx.font = '600 20px "Fredoka", "Nunito", sans-serif';
      ctx.fillText(k, 72, ry);

      ctx.fillStyle = '#5a3846';
      ctx.font = '700 22px "Nunito", sans-serif';
      ry = wrapCanvasText(ctx, val.toLowerCase(), 178, ry, 340, 28);
      ry += 38;
    });

    // stamp
    ctx.save();
    ctx.translate(W - 156, H - 156);
    ctx.rotate(-0.22);
    roundRectPath(ctx, -78, -36, 156, 72, 16);
    ctx.fillStyle = 'rgba(255, 240, 245, 0.92)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#dc5285';
    ctx.stroke();
    ctx.fillStyle = '#dc5285';
    ctx.textAlign = 'center';
    ctx.font = '700 20px "Fredoka", "Nunito", sans-serif';
    ctx.fillText('udah diklaim', 0, -4);
    ctx.fillText('♡ resmi ♡', 0, 22);
    ctx.restore();

    // footer divider & text
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = '#f2aec7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, H - 96);
    ctx.lineTo(W - 72, H - 96);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ac8293';
    ctx.font = '600 18px "Fredoka", "Nunito", sans-serif';
    ctx.fillText(`diklaim ${v.claimedAt}`, 72, H - 62);
    ctx.textAlign = 'right';
    ctx.fillText('ttd. pacarmu', W - 72, H - 62);

    try {
      const link = document.createElement('a');
      link.download = `voucher-pijat-${v.code}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      sfxSparkle();
      showToast('gambar voucher udah disimpan yaa sayanggg ♡');
    } catch {
      showToast('bisa screenshot langsung aja vouchernya yaa sayanggg');
    }
  });

  renderVoucher();

  // ---------- footer hug button ----------
  const btnSendHug = document.getElementById('btn-send-hug');
  const hugCountEl = document.getElementById('hug-count');

  function updateHugCount() {
    hugCountEl.textContent = String(state.hugCount);
  }
  updateHugCount();

  btnSendHug.addEventListener('click', () => {
    state.hugCount += 1;
    updateHugCount();
    saveState();
    sfxSparkle();
    buzz(16);
    spawnHeartShower(16);
    showToast(
      state.hugCount >= 5
        ? `wahh udah ${state.hugCount} peluk terkirim! makasih sayanggg ♡`
        : 'peluk balik udah diterima, hangat bangettt ♡'
    );
  });
})();
