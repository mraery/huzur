/**
 * Huzur v3.0 - Bütünsel Meditasyon, Nefes, 8 Katmanlı Ses Mikseri & Farkındalık Platformu
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==================== 0. YARDIMCI & NATIVE KÖPRÜ ====================
  const NativeBridge = {
    isAvailable() {
      return typeof window.HuzurNative !== 'undefined' && typeof window.HuzurNative.postMessage === 'function';
    },
    send(payload) {
      if (!this.isAvailable()) return false;
      try {
        window.HuzurNative.postMessage(JSON.stringify(payload));
        return true;
      } catch (e) {
        return false;
      }
    },
    haptic(type = 'light') {
      this.send({ action: 'haptic', type });
    },
    setWakelock(enabled) {
      this.send({ action: 'wakelock', enabled: !!enabled });
    },
    saveImage(filename, dataUrl) {
      return this.send({ action: 'saveImage', filename, dataUrl });
    },
    shareImage(filename, text, dataUrl) {
      return this.send({ action: 'shareImage', filename, text, dataUrl });
    },
    copyText(text) {
      return this.send({ action: 'copyText', text });
    }
  };

  function safeParseJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDateKeyOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Toast bildirimi
  const toastEl = document.getElementById('huzur-toast');
  let toastTimeout = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('toast-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('toast-visible');
    }, 2600);
  }

  window.onNativeResult = function(action, success, message) {
    if (message) {
      showToast(message);
    } else if (success && action === 'saveImage') {
      showToast('Görsel galeriye kaydedildi ✨');
    } else if (!success) {
      showToast('İşlem tamamlanamadı');
    }
  };

  // ==================== 1. VERİ & DURUM YÖNETİMİ ====================
  const STATE = {
    activeTab: 'tab-meditation',
    activityDates: safeParseJSON('huzur_activity_dates', []),
    bestStreak: parseInt(localStorage.getItem('huzur_best_streak') || '1', 10),
    totalMins: parseInt(localStorage.getItem('huzur_total_mins') || '0', 10),
    totalSessions: parseInt(localStorage.getItem('huzur_total_sessions') || '0', 10),
    favorites: safeParseJSON('huzur_favorites', []),
    customAffirmations: safeParseJSON('huzur_custom', []),
    gratitudeEntries: safeParseJSON('huzur_gratitude', []),
    moodHistory: safeParseJSON('huzur_mood_history', {}),
    activeMedCategory: 'all',
    activeBreathTech: BREATHWORK_TECHNIQUES[0],
    breathSoundEnabled: localStorage.getItem('huzur_breath_sound') !== 'false',
    breathTargetCycles: 0,
    isBreathing: false,
    activeMeditation: null,
    isFreestyleMode: false,
    freestyleIntervalBellMins: 0,
    isMeditationPlaying: false,
    ttsEnabled: false,
    playerMuted: false,
    wisdomIndex: 0
  };

  // Bugünkü girişi kaydet ve seriyi hesapla
  function recordDailyActivity() {
    const today = getTodayKey();
    if (!STATE.activityDates.includes(today)) {
      STATE.activityDates.push(today);
      if (STATE.activityDates.length > 365) {
        STATE.activityDates = STATE.activityDates.slice(-365);
      }
      localStorage.setItem('huzur_activity_dates', JSON.stringify(STATE.activityDates));
    }
    const streak = calculateCurrentStreak();
    if (streak > STATE.bestStreak) {
      STATE.bestStreak = streak;
      localStorage.setItem('huzur_best_streak', String(STATE.bestStreak));
    }
    localStorage.setItem('huzur_streak', String(streak));
    updateStatsDisplay();
  }

  function calculateCurrentStreak() {
    const dateSet = new Set(STATE.activityDates);
    const today = getTodayKey();
    const yesterday = getDateKeyOffset(-1);

    let cursor = 0;
    if (dateSet.has(today)) {
      cursor = 0;
    } else if (dateSet.has(yesterday)) {
      cursor = -1;
    } else {
      return 1;
    }

    let streak = 0;
    while (dateSet.has(getDateKeyOffset(cursor))) {
      streak++;
      cursor--;
    }
    return Math.max(1, streak);
  }

  // Zaman bazlı selamlama & Spotlight önerisi
  function setupTimeOfDayGreetingAndSpotlight() {
    const hour = new Date().getHours();
    const greetingEl = document.getElementById('header-greeting');
    let greetingText = 'Bütünsel Meditasyon & Farkındalık';
    let spotlightId = 'med_sleep';
    let badgeText = '⭐ Günün Önerisi';

    if (hour >= 5 && hour < 12) {
      greetingText = 'Günaydın · Berrak ve huzurlu bir gün olsun';
      spotlightId = 'med_morning';
      badgeText = '🌅 Sabah Önerisi';
    } else if (hour >= 12 && hour < 17) {
      greetingText = 'İyi Günler · Zihnini tazele, ana dön';
      spotlightId = 'med_focus';
      badgeText = '🎯 Gün Ortası Odak';
    } else if (hour >= 17 && hour < 21) {
      greetingText = 'İyi Akşamlar · Günün yükünü bırakma vakti';
      spotlightId = 'med_gratitude';
      badgeText = '✨ Akşam Kapanışı';
    } else {
      greetingText = 'İyi Geceler · Derin dinlenme ve sükunet';
      spotlightId = 'med_sleep';
      badgeText = '🌙 Gece Önerisi';
    }

    if (greetingEl) greetingEl.textContent = greetingText;

    const spotlight = GUIDED_MEDITATIONS.find(m => m.id === spotlightId) || GUIDED_MEDITATIONS[0];
    const presetLabels = {
      gece: '🌙 Gece Ormanı',
      piyano: '🎹 432Hz Piyano',
      yagmur: '🌧️ Yağmur & Su',
      kamp: '🏕️ Gece Kampı',
      okyanus: '🌊 Okyanus',
      zen: '🔔 Tibet Çanağı',
      theta: '🧠 6Hz Theta'
    };

    const badgeEl = document.getElementById('spotlight-badge');
    const ambientEl = document.getElementById('spotlight-ambient');
    const titleEl = document.getElementById('spotlight-title');
    const descEl = document.getElementById('spotlight-desc');
    const btnLabelEl = document.getElementById('spotlight-btn-label');
    const bgIconEl = document.getElementById('spotlight-bg-icon');
    const btnStart = document.getElementById('btn-spotlight-start');

    if (badgeEl) badgeEl.textContent = badgeText;
    if (ambientEl) ambientEl.textContent = presetLabels[spotlight.ambientPreset] || '🎶 Ambiyans';
    if (titleEl) titleEl.textContent = spotlight.title;
    if (descEl) descEl.textContent = spotlight.subtitle;
    if (btnLabelEl) btnLabelEl.textContent = `Seansı Başlat (${spotlight.durationText})`;
    if (bgIconEl) bgIconEl.textContent = spotlight.icon;
    if (btnStart) {
      btnStart.onclick = () => window.startMeditationById(spotlight.id);
    }
  }

  // ==================== 2. TAB NAVİGASYONU ====================
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  function switchTab(tabId) {
    STATE.activeTab = tabId;
    NativeBridge.haptic('selection');

    tabButtons.forEach(btn => {
      const isTarget = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', isTarget);
      btn.classList.toggle('text-sky-400', isTarget);
      btn.classList.toggle('text-slate-400', !isTarget);
    });

    tabPanes.forEach(pane => {
      const isTarget = pane.id === tabId;
      pane.classList.toggle('hidden', !isTarget);
      pane.classList.toggle('active', isTarget);
    });

    if (tabId === 'tab-affirmations') {
      renderCardStack();
    } else if (tabId === 'tab-sounds') {
      updateAllSoundUI();
    } else if (tabId === 'tab-profile') {
      updateStatsDisplay();
      renderWeeklyActivity();
      renderGratitudeHistory();
    }
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  const streakBadge = document.getElementById('streak-badge');
  if (streakBadge) {
    streakBadge.addEventListener('click', () => switchTab('tab-profile'));
  }

  // ==================== 3. REHBERLİ MEDİTASYON & SERBEST ZAMANLAYICI ====================
  const meditationsGrid = document.getElementById('meditations-grid');
  const medCatFilters = document.getElementById('meditation-category-filters');
  const medCountLabel = document.getElementById('meditation-count-label');
  const playerModal = document.getElementById('meditation-player-modal');
  const btnClosePlayer = document.getElementById('btn-close-player');
  const btnPlayerPlayPause = document.getElementById('btn-player-play-pause');
  const btnPlayerBell = document.getElementById('btn-player-bell');
  const btnPlayerTts = document.getElementById('btn-player-tts');
  const btnPlayerMute = document.getElementById('btn-player-mute');
  const btnPlayerPrevStep = document.getElementById('btn-player-prev-step');
  const btnPlayerNextStep = document.getElementById('btn-player-next-step');
  const playerCategory = document.getElementById('player-category');
  const playerTitle = document.getElementById('player-title');
  const playerTimeDisplay = document.getElementById('player-time-display');
  const playerCueDisplay = document.getElementById('player-cue-display');
  const playerGuideText = document.getElementById('player-guide-text');
  const playerCircleProgress = document.getElementById('player-circle-progress');
  const playerStepDots = document.getElementById('player-step-dots');

  let meditationTimer = null;
  let finishTimeout = null;
  let meditationSecondsRemaining = 0;
  let meditationTotalSeconds = 0;
  let currentStepIndex = -1;

  function renderMeditationCategories() {
    if (!medCatFilters || typeof MEDITATION_CATEGORIES === 'undefined') return;
    medCatFilters.innerHTML = MEDITATION_CATEGORIES.map(cat => `
      <button data-med-cat="${cat.id}" class="med-cat-btn px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${cat.id === STATE.activeMedCategory ? 'bg-sky-500 text-white shadow-md' : 'glass-button text-slate-300 hover:text-white'}">
        <span>${cat.icon}</span>
        <span>${cat.name}</span>
      </button>
    `).join('');

    medCatFilters.querySelectorAll('.med-cat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.activeMedCategory = btn.getAttribute('data-med-cat');
        NativeBridge.haptic('selection');
        renderMeditationCategories();
        renderMeditationsList();
      });
    });
  }

  function renderMeditationsList() {
    if (!meditationsGrid) return;
    const list = STATE.activeMedCategory === 'all'
      ? GUIDED_MEDITATIONS
      : GUIDED_MEDITATIONS.filter(m => m.category === STATE.activeMedCategory);

    if (medCountLabel) {
      medCountLabel.textContent = `${list.length} Rehberli Seans`;
    }

    meditationsGrid.innerHTML = list.map(med => `
      <div class="glass-card rounded-2xl p-4 flex items-center justify-between gap-3.5 hover:border-sky-400/40 transition-all cursor-pointer group" onclick="startMeditationById('${med.id}')">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-12 h-12 shrink-0 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
            ${med.icon}
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h4 class="text-sm font-bold text-white group-hover:text-sky-300 transition-colors truncate">${med.title}</h4>
              <span class="px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-slate-300 font-medium shrink-0">${med.durationText}</span>
            </div>
            <p class="text-xs text-slate-400 mt-0.5 line-clamp-1">${med.subtitle}</p>
          </div>
        </div>
        <button class="w-10 h-10 shrink-0 rounded-full bg-sky-500/20 text-sky-300 flex items-center justify-center group-hover:bg-sky-500 group-hover:text-white transition-all shadow-md" aria-label="Başlat">
          <svg class="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
      </div>
    `).join('');
  }

  function speakGuideText(text) {
    if (!STATE.ttsEnabled || typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'tr-TR';
      utter.rate = 0.88;
      utter.pitch = 0.95;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  function stopSpeaking() {
    if (typeof window.speechSynthesis !== 'undefined') {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function renderPlayerStepDots(steps, activeIdx) {
    if (!playerStepDots) return;
    if (!steps || steps.length <= 1) {
      playerStepDots.innerHTML = '';
      return;
    }
    playerStepDots.innerHTML = steps.map((_, idx) => `
      <span class="h-1.5 rounded-full transition-all duration-300 ${idx === activeIdx ? 'w-6 bg-sky-400' : idx < activeIdx ? 'w-2 bg-sky-400/50' : 'w-2 bg-white/15'}"></span>
    `).join('');
  }

  function applyStepContent(stepIdx, playChime) {
    if (!STATE.activeMeditation || !STATE.activeMeditation.steps) return;
    const steps = STATE.activeMeditation.steps;
    const step = steps[stepIdx];
    if (!step) return;

    currentStepIndex = stepIdx;
    playerCueDisplay.textContent = step.cue;
    playerGuideText.textContent = step.text;
    playerGuideText.classList.remove('animate-fade-in');
    void playerGuideText.offsetWidth;
    playerGuideText.classList.add('animate-fade-in');
    renderPlayerStepDots(steps, stepIdx);

    if (playChime && window.audioEngine && !STATE.playerMuted) {
      window.audioEngine.playStepChime();
    }
    if (STATE.ttsEnabled) {
      speakGuideText(step.text);
    }
  }

  window.startMeditationById = async function(medId) {
    const med = GUIDED_MEDITATIONS.find(m => m.id === medId);
    if (!med) return;

    clearTimeout(finishTimeout);
    STATE.isFreestyleMode = false;
    STATE.freestyleIntervalBellMins = 0;
    STATE.activeMeditation = med;
    STATE.playerMuted = false;

    playerCategory.textContent = med.categoryName;
    playerTitle.textContent = med.title;
    meditationTotalSeconds = med.duration;
    meditationSecondsRemaining = med.duration;
    currentStepIndex = -1;

    btnPlayerPrevStep.classList.remove('invisible');
    btnPlayerNextStep.classList.remove('invisible');
    btnPlayerTts.classList.remove('hidden');
    updatePlayerMuteUI();

    playerModal.classList.remove('hidden');
    NativeBridge.setWakelock(true);
    NativeBridge.haptic('medium');

    // İlk adımı anında göster (v2.0 hatası düzeltildi!)
    applyStepContent(0, false);
    updatePlayerTimerVisuals();

    if (window.audioEngine) {
      window.audioEngine.strikeBell();
      if (med.ambientPreset) {
        await window.audioEngine.applyPreset(med.ambientPreset);
        updateAllSoundUI();
        updateQuickSoundButton();
      }
    }

    startMeditationInterval();
  };

  async function startFreestyleSession(minutes, intervalBellMins, ambientPreset) {
    clearTimeout(finishTimeout);
    STATE.isFreestyleMode = true;
    STATE.freestyleIntervalBellMins = intervalBellMins;
    STATE.playerMuted = false;
    STATE.activeMeditation = {
      id: 'freestyle',
      title: `${minutes} Dakikalık Serbest Seans`,
      categoryName: 'Serbest Zen Zamanlayıcısı',
      duration: minutes * 60,
      steps: [
        {
          time: 0,
          cue: intervalBellMins > 0 ? `Her ${intervalBellMins} dk'da bir çan` : 'Sessiz Farkındalık',
          text: 'Duruşunu rahatlat, gözlerini yumuşakça kapat. Dikkatin yalnızca nefesinin doğal akışında kalsın.'
        }
      ]
    };

    playerCategory.textContent = STATE.activeMeditation.categoryName;
    playerTitle.textContent = STATE.activeMeditation.title;
    meditationTotalSeconds = minutes * 60;
    meditationSecondsRemaining = minutes * 60;
    currentStepIndex = -1;

    btnPlayerPrevStep.classList.add('invisible');
    btnPlayerNextStep.classList.add('invisible');
    btnPlayerTts.classList.add('hidden');
    updatePlayerMuteUI();

    playerModal.classList.remove('hidden');
    NativeBridge.setWakelock(true);
    NativeBridge.haptic('medium');

    applyStepContent(0, false);
    updatePlayerTimerVisuals();

    if (window.audioEngine) {
      window.audioEngine.strikeBell();
      if (ambientPreset && ambientPreset !== 'sessiz') {
        await window.audioEngine.applyPreset(ambientPreset);
      } else {
        window.audioEngine.stopAll();
      }
      updateAllSoundUI();
      updateQuickSoundButton();
    }

    startMeditationInterval();
  }

  function startMeditationInterval() {
    STATE.isMeditationPlaying = true;
    btnPlayerPlayPause.textContent = '⏸';
    NativeBridge.setWakelock(true);
    clearInterval(meditationTimer);

    meditationTimer = setInterval(() => {
      if (meditationSecondsRemaining > 0) {
        meditationSecondsRemaining--;
        const elapsed = meditationTotalSeconds - meditationSecondsRemaining;

        // Serbest modda ara çan kontrolü
        if (
          STATE.isFreestyleMode &&
          STATE.freestyleIntervalBellMins > 0 &&
          elapsed > 0 &&
          meditationSecondsRemaining > 0 &&
          elapsed % (STATE.freestyleIntervalBellMins * 60) === 0
        ) {
          if (window.audioEngine && !STATE.playerMuted) {
            window.audioEngine.strikeBell();
          }
          NativeBridge.haptic('light');
        }

        updatePlayerDisplay();
      } else {
        finishMeditation();
      }
    }, 1000);
  }

  function pauseMeditation() {
    STATE.isMeditationPlaying = false;
    btnPlayerPlayPause.textContent = '▶';
    clearInterval(meditationTimer);
    stopSpeaking();
    NativeBridge.setWakelock(false);
  }

  function updatePlayerTimerVisuals() {
    const elapsed = meditationTotalSeconds - meditationSecondsRemaining;
    const mins = Math.floor(meditationSecondsRemaining / 60);
    const secs = meditationSecondsRemaining % 60;
    playerTimeDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const progress = meditationTotalSeconds > 0 ? elapsed / meditationTotalSeconds : 0;
    const offset = 578 - 578 * progress;
    playerCircleProgress.style.strokeDashoffset = String(offset);
  }

  function updatePlayerDisplay() {
    updatePlayerTimerVisuals();
    if (!STATE.activeMeditation || !STATE.activeMeditation.steps) return;

    const elapsed = meditationTotalSeconds - meditationSecondsRemaining;
    const steps = STATE.activeMeditation.steps;
    for (let i = steps.length - 1; i >= 0; i--) {
      if (elapsed >= steps[i].time) {
        if (currentStepIndex !== i) {
          applyStepContent(i, i > 0);
          NativeBridge.haptic('light');
        }
        break;
      }
    }
  }

  function finishMeditation() {
    pauseMeditation();
    if (window.audioEngine) {
      window.audioEngine.strikeBell();
    }
    NativeBridge.haptic('medium');

    const durationMins = Math.max(1, Math.round(meditationTotalSeconds / 60));
    STATE.totalMins += durationMins;
    STATE.totalSessions += 1;
    localStorage.setItem('huzur_total_mins', String(STATE.totalMins));
    localStorage.setItem('huzur_total_sessions', String(STATE.totalSessions));
    recordDailyActivity();

    playerCueDisplay.textContent = 'Seans Tamamlandı ✨';
    playerGuideText.textContent = 'Tebrikler. Bu dinginliği ve içsel huzuru günün geri kalanına taşı.';
    showToast(`+${durationMins} dk meditasyon kaydedildi ✨`);

    clearTimeout(finishTimeout);
    finishTimeout = setTimeout(() => {
      closeMeditationPlayer();
    }, 3600);
  }

  function closeMeditationPlayer() {
    clearTimeout(finishTimeout);
    pauseMeditation();
    playerModal.classList.add('hidden');
  }

  function updatePlayerMuteUI() {
    if (!btnPlayerMute) return;
    btnPlayerMute.textContent = STATE.playerMuted ? '🔇' : '🔊';
    btnPlayerMute.classList.toggle('text-rose-300', STATE.playerMuted);
    btnPlayerMute.classList.toggle('text-sky-300', !STATE.playerMuted);
  }

  btnClosePlayer.addEventListener('click', closeMeditationPlayer);

  btnPlayerPlayPause.addEventListener('click', () => {
    NativeBridge.haptic('light');
    if (STATE.isMeditationPlaying) {
      pauseMeditation();
    } else {
      startMeditationInterval();
    }
  });

  btnPlayerBell.addEventListener('click', () => {
    NativeBridge.haptic('medium');
    if (window.audioEngine) window.audioEngine.strikeBell();
  });

  if (btnPlayerTts) {
    btnPlayerTts.addEventListener('click', () => {
      STATE.ttsEnabled = !STATE.ttsEnabled;
      NativeBridge.haptic('selection');
      btnPlayerTts.classList.toggle('text-sky-300', STATE.ttsEnabled);
      btnPlayerTts.classList.toggle('border-sky-400/50', STATE.ttsEnabled);
      btnPlayerTts.classList.toggle('text-slate-400', !STATE.ttsEnabled);
      if (STATE.ttsEnabled) {
        showToast('Sesli rehberlik açıldı 🗣️');
        if (STATE.activeMeditation && STATE.activeMeditation.steps[currentStepIndex]) {
          speakGuideText(STATE.activeMeditation.steps[currentStepIndex].text);
        }
      } else {
        stopSpeaking();
        showToast('Sesli rehberlik kapatıldı');
      }
    });
  }

  if (btnPlayerMute) {
    btnPlayerMute.addEventListener('click', () => {
      STATE.playerMuted = !STATE.playerMuted;
      NativeBridge.haptic('selection');
      if (window.audioEngine) {
        if (STATE.playerMuted) {
          window.audioEngine.stopAll();
        } else if (STATE.activeMeditation && STATE.activeMeditation.ambientPreset) {
          window.audioEngine.applyPreset(STATE.activeMeditation.ambientPreset);
        }
        updateAllSoundUI();
        updateQuickSoundButton();
      }
      updatePlayerMuteUI();
    });
  }

  // Adım geçiş düğmeleri (v2.0'daki güncellenmeme hatası düzeltildi!)
  btnPlayerPrevStep.addEventListener('click', () => {
    if (!STATE.activeMeditation || !STATE.activeMeditation.steps) return;
    if (currentStepIndex > 0) {
      const targetIdx = currentStepIndex - 1;
      const step = STATE.activeMeditation.steps[targetIdx];
      meditationSecondsRemaining = Math.max(0, meditationTotalSeconds - step.time);
      applyStepContent(targetIdx, false);
      updatePlayerTimerVisuals();
      NativeBridge.haptic('selection');
    }
  });

  btnPlayerNextStep.addEventListener('click', () => {
    if (!STATE.activeMeditation || !STATE.activeMeditation.steps) return;
    if (currentStepIndex < STATE.activeMeditation.steps.length - 1) {
      const targetIdx = currentStepIndex + 1;
      const step = STATE.activeMeditation.steps[targetIdx];
      meditationSecondsRemaining = Math.max(0, meditationTotalSeconds - step.time);
      applyStepContent(targetIdx, false);
      updatePlayerTimerVisuals();
      NativeBridge.haptic('selection');
    }
  });

  // Serbest Zamanlayıcı Modalı Kontrolleri
  const freestyleModal = document.getElementById('freestyle-modal');
  const btnOpenFreestyle = document.getElementById('btn-open-freestyle');
  const btnCloseFreestyle = document.getElementById('btn-close-freestyle');
  const btnStartFreestyle = document.getElementById('btn-start-freestyle');
  const freestyleAmbientSelect = document.getElementById('freestyle-ambient-select');

  let selectedFreestyleMins = 5;
  let selectedFreestyleBell = 0;

  if (btnOpenFreestyle) {
    btnOpenFreestyle.addEventListener('click', () => {
      NativeBridge.haptic('selection');
      freestyleModal.classList.remove('hidden');
    });
  }
  if (btnCloseFreestyle) {
    btnCloseFreestyle.addEventListener('click', () => freestyleModal.classList.add('hidden'));
  }

  document.querySelectorAll('.fs-dur-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedFreestyleMins = parseInt(btn.getAttribute('data-mins'), 10);
      NativeBridge.haptic('selection');
      document.querySelectorAll('.fs-dur-btn').forEach(b => {
        b.classList.remove('bg-sky-500/25', 'border-sky-400/50', 'text-sky-200');
        b.classList.add('glass-button', 'text-slate-300');
      });
      btn.classList.remove('glass-button', 'text-slate-300');
      btn.classList.add('bg-sky-500/25', 'border', 'border-sky-400/50', 'text-sky-200');
    });
  });

  document.querySelectorAll('.fs-bell-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedFreestyleBell = parseInt(btn.getAttribute('data-bell'), 10);
      NativeBridge.haptic('selection');
      document.querySelectorAll('.fs-bell-btn').forEach(b => {
        b.classList.remove('bg-sky-500/25', 'border-sky-400/50', 'text-sky-200');
        b.classList.add('glass-button', 'text-slate-300');
      });
      btn.classList.remove('glass-button', 'text-slate-300');
      btn.classList.add('bg-sky-500/25', 'border', 'border-sky-400/50', 'text-sky-200');
    });
  });

  if (btnStartFreestyle) {
    btnStartFreestyle.addEventListener('click', () => {
      freestyleModal.classList.add('hidden');
      const preset = freestyleAmbientSelect ? freestyleAmbientSelect.value : 'zen';
      startFreestyleSession(selectedFreestyleMins, selectedFreestyleBell, preset);
    });
  }

  // ==================== 4. İNTERAKTİF NEFES KOÇU ====================
  const breathTechList = document.getElementById('breath-tech-list');
  const breathBubble = document.getElementById('breath-bubble');
  const breathHalo = document.getElementById('breath-halo');
  const breathProgressRing = document.getElementById('breath-progress-ring');
  const breathActionText = document.getElementById('breath-action-text');
  const breathSecondsText = document.getElementById('breath-seconds-text');
  const breathSubCue = document.getElementById('breath-sub-cue');
  const breathCycleCount = document.getElementById('breath-cycle-count');
  const breathTotalTime = document.getElementById('breath-total-time');
  const btnBreathStart = document.getElementById('btn-breath-start');
  const btnBreathReset = document.getElementById('btn-breath-reset');
  const btnBreathSoundToggle = document.getElementById('btn-breath-sound-toggle');
  const breathTechTag = document.getElementById('breath-tech-tag');
  const breathTechTitle = document.getElementById('breath-tech-title');
  const breathTechDesc = document.getElementById('breath-tech-desc');

  let breathInterval = null;
  let breathPhaseIndex = 0;
  let breathSecondsInPhase = 0;
  let breathPhaseTotalDuration = 1;
  let totalBreathSeconds = 0;
  let loggedBreathMinutes = 0;
  let breathCycles = 0;

  function renderBreathTechButtons() {
    if (!breathTechList) return;
    breathTechList.innerHTML = BREATHWORK_TECHNIQUES.map(t => {
      const isSelected = t.id === STATE.activeBreathTech.id;
      return `
        <button data-tech="${t.id}" class="breath-tech-btn px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${isSelected ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40' : 'glass-button text-slate-300'}">
          ${t.icon} ${t.name.split('(')[0].trim()}
        </button>
      `;
    }).join('');

    breathTechList.querySelectorAll('.breath-tech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const techId = btn.getAttribute('data-tech');
        selectBreathTechnique(techId);
      });
    });
  }

  function selectBreathTechnique(techId) {
    const tech = BREATHWORK_TECHNIQUES.find(t => t.id === techId);
    if (!tech) return;
    STATE.activeBreathTech = tech;
    NativeBridge.haptic('selection');

    if (breathTechTag) breathTechTag.textContent = tech.tag;
    if (breathTechTitle) breathTechTitle.textContent = tech.name;
    if (breathTechDesc) breathTechDesc.textContent = tech.subtitle;

    renderBreathTechButtons();
    resetBreathwork();
  }

  function updateBreathSoundUI() {
    if (!btnBreathSoundToggle) return;
    btnBreathSoundToggle.textContent = STATE.breathSoundEnabled ? '🔊' : '🔇';
    btnBreathSoundToggle.classList.toggle('text-sky-300', STATE.breathSoundEnabled);
    btnBreathSoundToggle.classList.toggle('text-slate-500', !STATE.breathSoundEnabled);
  }

  if (btnBreathSoundToggle) {
    btnBreathSoundToggle.addEventListener('click', () => {
      STATE.breathSoundEnabled = !STATE.breathSoundEnabled;
      localStorage.setItem('huzur_breath_sound', String(STATE.breathSoundEnabled));
      updateBreathSoundUI();
      NativeBridge.haptic('selection');
      showToast(STATE.breathSoundEnabled ? 'Nefes ses işaretleri açık 🔊' : 'Nefes ses işaretleri kapalı 🔇');
    });
  }

  document.querySelectorAll('.breath-target-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      STATE.breathTargetCycles = parseInt(btn.getAttribute('data-cycles'), 10);
      NativeBridge.haptic('selection');
      document.querySelectorAll('.breath-target-btn').forEach(b => {
        b.classList.remove('bg-sky-500/25', 'text-sky-300', 'border-sky-400/40');
        b.classList.add('glass-button', 'text-slate-300');
      });
      btn.classList.remove('glass-button', 'text-slate-300');
      btn.classList.add('bg-sky-500/25', 'text-sky-300', 'border', 'border-sky-400/40');
      updateBreathCycleLabel();
    });
  });

  function updateBreathCycleLabel() {
    if (!breathCycleCount) return;
    breathCycleCount.textContent = STATE.breathTargetCycles > 0
      ? `${breathCycles} / ${STATE.breathTargetCycles}`
      : String(breathCycles);
  }

  btnBreathStart.addEventListener('click', () => {
    NativeBridge.haptic('light');
    if (STATE.isBreathing) {
      pauseBreathwork();
    } else {
      startBreathwork();
    }
  });

  btnBreathReset.addEventListener('click', () => {
    NativeBridge.haptic('selection');
    resetBreathwork();
  });

  function startBreathwork() {
    STATE.isBreathing = true;
    NativeBridge.setWakelock(true);
    btnBreathStart.textContent = 'Egzersizi Duraklat';
    btnBreathStart.classList.remove('from-sky-400', 'to-indigo-600');
    btnBreathStart.classList.add('from-amber-500', 'to-orange-600');

    if (breathSecondsInPhase === 0) {
      breathPhaseIndex = 0;
      const firstPhase = STATE.activeBreathTech.phases[0];
      breathSecondsInPhase = firstPhase.duration;
      breathPhaseTotalDuration = firstPhase.duration;
      triggerBreathPhase(firstPhase);
    }

    clearInterval(breathInterval);
    breathInterval = setInterval(() => {
      totalBreathSeconds++;
      updateBreathTimerDisplay();

      // Her gerçek 60 saniyede bir istatistiği kaydet (v2.0 hatası düzeltildi!)
      const fullMinutes = Math.floor(totalBreathSeconds / 60);
      if (fullMinutes > loggedBreathMinutes) {
        loggedBreathMinutes = fullMinutes;
        STATE.totalMins += 1;
        localStorage.setItem('huzur_total_mins', String(STATE.totalMins));
        recordDailyActivity();
      }

      if (breathSecondsInPhase > 1) {
        breathSecondsInPhase--;
        breathSecondsText.textContent = String(breathSecondsInPhase);
        updateBreathProgressRing();
      } else {
        breathPhaseIndex = (breathPhaseIndex + 1) % STATE.activeBreathTech.phases.length;
        if (breathPhaseIndex === 0) {
          breathCycles++;
          updateBreathCycleLabel();

          if (STATE.breathTargetCycles > 0 && breathCycles >= STATE.breathTargetCycles) {
            finishBreathworkTarget();
            return;
          }
        }
        const nextPhase = STATE.activeBreathTech.phases[breathPhaseIndex];
        breathSecondsInPhase = nextPhase.duration;
        breathPhaseTotalDuration = nextPhase.duration;
        triggerBreathPhase(nextPhase);
      }
    }, 1000);
  }

  function finishBreathworkTarget() {
    pauseBreathwork();
    STATE.totalSessions += 1;
    localStorage.setItem('huzur_total_sessions', String(STATE.totalSessions));
    if (loggedBreathMinutes === 0) {
      STATE.totalMins += 1;
      localStorage.setItem('huzur_total_mins', String(STATE.totalMins));
    }
    recordDailyActivity();
    if (window.audioEngine) window.audioEngine.strikeBell();
    NativeBridge.haptic('medium');

    breathActionText.textContent = 'Harika! ✨';
    breathSecondsText.textContent = '✓';
    breathSubCue.textContent = `${breathCycles} döngü tamamlandı`;
    btnBreathStart.textContent = 'Tekrar Başlat';
    breathSecondsInPhase = 0;
    showToast(`${breathCycles} nefes döngüsü tamamlandı 🌬️`);
  }

  function updateBreathProgressRing() {
    if (!breathProgressRing) return;
    const elapsedInPhase = breathPhaseTotalDuration - breathSecondsInPhase + 1;
    const ratio = Math.min(1, Math.max(0, elapsedInPhase / breathPhaseTotalDuration));
    breathProgressRing.style.strokeDashoffset = String(641 - 641 * ratio);
  }

  function triggerBreathPhase(phase) {
    breathActionText.textContent = phase.action;
    breathSecondsText.textContent = String(phase.duration);
    breathSubCue.textContent = phase.desc;

    // Faz süresine tam uyumlu pürüzsüz animasyon süresi!
    const durSec = Math.max(0.8, phase.duration);
    breathBubble.style.transitionDuration = `${durSec}s`;
    breathHalo.style.transitionDuration = `${durSec}s`;

    const phaseType = phase.type || (
      phase.action.includes('Al') ? 'inhale'
      : phase.action.includes('Tut') ? 'hold'
      : phase.action.includes('Ver') ? 'exhale'
      : 'rest'
    );

    breathBubble.classList.remove('breath-inhale', 'breath-hold', 'breath-exhale', 'breath-rest');

    if (phaseType === 'inhale') {
      breathBubble.classList.add('breath-inhale');
      breathHalo.style.transform = 'scale(1.42)';
      breathHalo.style.backgroundColor = 'rgba(56, 189, 248, 0.24)';
      if (breathProgressRing) breathProgressRing.setAttribute('stroke', '#38bdf8');
    } else if (phaseType === 'hold') {
      breathBubble.classList.add('breath-hold');
      breathHalo.style.transform = 'scale(1.42)';
      breathHalo.style.backgroundColor = 'rgba(129, 140, 248, 0.22)';
      if (breathProgressRing) breathProgressRing.setAttribute('stroke', '#818cf8');
    } else if (phaseType === 'exhale') {
      breathBubble.classList.add('breath-exhale');
      breathHalo.style.transform = 'scale(0.82)';
      breathHalo.style.backgroundColor = 'rgba(52, 211, 153, 0.16)';
      if (breathProgressRing) breathProgressRing.setAttribute('stroke', '#34d399');
    } else {
      breathBubble.classList.add('breath-rest');
      breathHalo.style.transform = 'scale(0.95)';
      breathHalo.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      if (breathProgressRing) breathProgressRing.setAttribute('stroke', '#94a3b8');
    }

    updateBreathProgressRing();
    NativeBridge.haptic('light');
    if (STATE.breathSoundEnabled && window.audioEngine) {
      window.audioEngine.playBreathCue(phaseType);
    }
  }

  function pauseBreathwork() {
    STATE.isBreathing = false;
    NativeBridge.setWakelock(false);
    btnBreathStart.textContent = 'Devam Et';
    btnBreathStart.classList.remove('from-amber-500', 'to-orange-600');
    btnBreathStart.classList.add('from-sky-400', 'to-indigo-600');
    clearInterval(breathInterval);
  }

  function resetBreathwork() {
    pauseBreathwork();
    btnBreathStart.textContent = 'Egzersizi Başlat';
    breathPhaseIndex = 0;
    breathSecondsInPhase = 0;
    breathPhaseTotalDuration = 1;
    totalBreathSeconds = 0;
    loggedBreathMinutes = 0;
    breathCycles = 0;
    updateBreathCycleLabel();
    breathTotalTime.textContent = '00:00';
    breathActionText.textContent = 'Hazır';
    breathSecondsText.textContent = '--';
    breathSubCue.textContent = "Başlat'a dokunun";
    breathBubble.style.transitionDuration = '0.6s';
    breathHalo.style.transitionDuration = '0.6s';
    breathBubble.classList.remove('breath-inhale', 'breath-hold', 'breath-exhale', 'breath-rest');
    breathHalo.style.transform = 'scale(1)';
    breathHalo.style.backgroundColor = 'rgba(56, 189, 248, 0.1)';
    if (breathProgressRing) {
      breathProgressRing.style.strokeDashoffset = '641';
      breathProgressRing.setAttribute('stroke', '#38bdf8');
    }
  }

  function updateBreathTimerDisplay() {
    const mins = Math.floor(totalBreathSeconds / 60);
    const secs = totalBreathSeconds % 60;
    breathTotalTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  // ==================== 5. 3D OLUMLAMA KARTLARI & ÖZEL KARTLAR ====================
  const cardStack = document.getElementById('card-stack');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnShuffle = document.getElementById('btn-shuffle');
  const btnFavorite = document.getElementById('btn-favorite');
  const btnCopyCard = document.getElementById('btn-copy-card');
  const btnDownloadCard = document.getElementById('btn-download-card');
  const categoryFilters = document.getElementById('category-filters');

  let currentCategory = 'all';
  let filteredList = [];
  let currentIndex = 0;
  let lastRenderedExport = { dataUrl: '', filename: '', text: '' };

  const AFF_CATEGORIES = [
    { id: 'all', name: 'Tümü', icon: '✨' },
    { id: 'huzur', name: 'İç Huzur', icon: '🌊' },
    { id: 'ozsevgi', name: 'Öz Sevgi', icon: '💖' },
    { id: 'basari', name: 'Bolluk', icon: '🌟' },
    { id: 'sukran', name: 'Şükran', icon: '🙏' },
    { id: 'saglik', name: 'Sağlık', icon: '🌿' },
    { id: 'cesaret', name: 'Cesaret', icon: '🦁' },
    { id: 'favorites', name: 'Favoriler', icon: '❤️' },
    { id: 'custom', name: 'Benim Kartlarım', icon: '✍️' }
  ];

  const CATEGORY_STYLE_MAP = {
    huzur: { name: 'İç Huzur & Dinginlik', icon: '🌊', gradient: 'from-cyan-950 via-teal-900 to-blue-950', colors: ['#083344', '#134e4a', '#172554'] },
    ozsevgi: { name: 'Öz Sevgi & Değerlilik', icon: '💖', gradient: 'from-rose-950 via-pink-900 to-slate-950', colors: ['#4c0519', '#831843', '#0f172a'] },
    basari: { name: 'Bolluk & Başarı', icon: '🌟', gradient: 'from-amber-950 via-yellow-900 to-slate-950', colors: ['#451a03', '#713f12', '#0f172a'] },
    sukran: { name: 'Şükran & Farkındalık', icon: '🙏', gradient: 'from-emerald-950 via-teal-900 to-slate-950', colors: ['#022c22', '#134e4a', '#0f172a'] },
    saglik: { name: 'Sağlık & Canlılık', icon: '🌿', gradient: 'from-green-950 via-emerald-900 to-slate-950', colors: ['#052e16', '#064e3b', '#0f172a'] },
    cesaret: { name: 'Cesaret & Özgürleşme', icon: '🦁', gradient: 'from-indigo-950 via-purple-900 to-slate-950', colors: ['#1e1b4b', '#581c87', '#0f172a'] }
  };

  function renderCategoryFilters() {
    if (!categoryFilters) return;
    categoryFilters.innerHTML = AFF_CATEGORIES.map(cat => `
      <button data-cat="${cat.id}" class="cat-filter-btn px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${cat.id === currentCategory ? 'bg-sky-500 text-white shadow-md' : 'glass-button text-slate-300 hover:text-white'}">
        <span>${cat.icon}</span>
        <span>${cat.name}</span>
      </button>
    `).join('');

    categoryFilters.querySelectorAll('.cat-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentCategory = btn.getAttribute('data-cat');
        NativeBridge.haptic('selection');
        renderCategoryFilters();
        updateFilteredList();
      });
    });
  }

  function getAllAffirmations() {
    return [...STATE.customAffirmations, ...AFFIRMATIONS_DATA];
  }

  function updateFilteredList() {
    const all = getAllAffirmations();
    if (currentCategory === 'all') {
      filteredList = all;
    } else if (currentCategory === 'favorites') {
      filteredList = all.filter(c => STATE.favorites.includes(c.id));
    } else if (currentCategory === 'custom') {
      filteredList = [...STATE.customAffirmations];
    } else {
      filteredList = all.filter(c => c.category === currentCategory);
    }

    if (filteredList.length === 0) {
      const isCustom = currentCategory === 'custom';
      filteredList = [{
        id: -1,
        category: currentCategory,
        categoryName: isCustom ? 'Benim Kartlarım' : 'Favorilerim',
        text: isCustom
          ? 'Henüz kendi olumlamanı eklemedin. Sağ üstteki “＋ Ekle” butonuna dokunarak kişisel niyetini oluşturabilirsin.'
          : 'Henüz favori kart eklemedin. Kartı sağa kaydırarak veya kalp butonuna dokunarak beğendiklerini toplayabilirsin.',
        subtext: 'Kendine iyi gelen sözleri biriktir.',
        icon: isCustom ? '✍️' : '❤️',
        gradient: 'from-rose-950 via-indigo-950 to-slate-950'
      }];
    }

    currentIndex = 0;
    renderCardStack();
  }

  function buildCardMarkup(card, layerClass, isActive) {
    const idxText = `${(currentIndex % filteredList.length) + 1} / ${filteredList.length}`;
    const deleteBtn = isActive && card.isCustom
      ? `<button id="btn-delete-custom-card" class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-semibold hover:bg-rose-500/35">Sil 🗑️</button>`
      : '';

    return `
      <div ${isActive ? 'id="active-card"' : ''} class="affirmation-card ${layerClass} absolute inset-0 rounded-3xl p-6 sm:p-7 bg-gradient-to-br ${card.gradient || 'from-sky-950 to-indigo-950'} border border-white/20 shadow-2xl flex flex-col justify-between select-none ${isActive ? 'cursor-grab' : ''}">
        ${isActive ? '<div id="swipe-badge-like" class="swipe-badge swipe-badge-like">FAVORİ ❤️</div><div id="swipe-badge-pass" class="swipe-badge swipe-badge-pass">SONRAKİ →</div>' : ''}
        <div class="flex items-center justify-between gap-2">
          <span class="px-3 py-1 rounded-full bg-black/40 text-white/90 text-xs font-bold flex items-center gap-1.5 backdrop-blur-sm">
            <span>${card.icon || '✨'}</span>
            <span>${escapeHtml(card.categoryName || 'Olumlama')}</span>
          </span>
          <div class="flex items-center gap-2">
            ${deleteBtn}
            <span class="text-xs text-white/55 font-mono">${isActive ? idxText : ''}</span>
          </div>
        </div>

        <div class="my-auto py-5 text-center">
          <p class="text-xl sm:text-2xl font-serif font-medium text-white leading-relaxed drop-shadow-sm">
            “${escapeHtml(card.text)}”
          </p>
          ${card.subtext ? `<p class="text-xs text-white/75 italic mt-4">${escapeHtml(card.subtext)}</p>` : ''}
        </div>

        <div class="flex items-center justify-between text-[11px] text-white/45 pt-2 border-t border-white/10">
          <span>${card.isCustom ? 'Kişisel Niyetim ✨' : 'Huzur Meditasyon'}</span>
          <span>Derin nefes al 🍃</span>
        </div>
      </div>
    `;
  }

  function renderCardStack() {
    if (!cardStack || filteredList.length === 0) return;
    const len = filteredList.length;
    const card = filteredList[currentIndex % len];
    const isFav = STATE.favorites.includes(card.id);

    if (btnFavorite) {
      btnFavorite.innerHTML = isFav
        ? `<svg class="w-4 h-4 text-rose-500 fill-current" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
        : `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>`;
    }

    let html = '';
    if (len > 2) {
      html += buildCardMarkup(filteredList[(currentIndex + 2) % len], 'card-tertiary', false);
    }
    if (len > 1) {
      html += buildCardMarkup(filteredList[(currentIndex + 1) % len], 'card-secondary', false);
    }
    html += buildCardMarkup(card, 'card-active-layer', true);
    cardStack.innerHTML = html;

    const deleteBtn = document.getElementById('btn-delete-custom-card');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        STATE.customAffirmations = STATE.customAffirmations.filter(c => c.id !== card.id);
        STATE.favorites = STATE.favorites.filter(id => id !== card.id);
        localStorage.setItem('huzur_custom', JSON.stringify(STATE.customAffirmations));
        localStorage.setItem('huzur_favorites', JSON.stringify(STATE.favorites));
        showToast('Kişisel kart silindi');
        updateStatsDisplay();
        updateFilteredList();
      });
    }

    setupCardSwipe();
  }

  // Sıfır bellek sızıntılı Pointer Events tabanlı kaydırma (v2.0 window listener leak düzeltildi!)
  function setupCardSwipe() {
    const el = document.getElementById('active-card');
    if (!el) return;

    const likeBadge = document.getElementById('swipe-badge-like');
    const passBadge = document.getElementById('swipe-badge-pass');
    let startX = 0;
    let currentX = 0;
    let isDragging = false;
    let activePointerId = null;

    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      currentX = 0;
      el.classList.add('is-dragging');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });

    el.addEventListener('pointermove', (e) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      currentX = e.clientX - startX;
      el.style.transform = `translate3d(${currentX}px, ${Math.abs(currentX) * 0.04}px, 0) rotate(${currentX * 0.055}deg)`;
      const ratio = Math.min(1, Math.abs(currentX) / 100);
      if (likeBadge) likeBadge.style.opacity = currentX > 15 ? String(ratio) : '0';
      if (passBadge) passBadge.style.opacity = currentX < -15 ? String(ratio) : '0';
    });

    const finishDrag = (e) => {
      if (!isDragging || e.pointerId !== activePointerId) return;
      isDragging = false;
      el.classList.remove('is-dragging');
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}

      if (currentX > 90) {
        el.classList.add('swiped-right');
        NativeBridge.haptic('medium');
        setTimeout(() => {
          addFavoriteIfNeeded();
          nextCard();
        }, 230);
      } else if (currentX < -90) {
        el.classList.add('swiped-left');
        NativeBridge.haptic('light');
        setTimeout(() => {
          nextCard();
        }, 230);
      } else {
        el.style.transform = '';
        if (likeBadge) likeBadge.style.opacity = '0';
        if (passBadge) passBadge.style.opacity = '0';
      }
    };

    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);
  }

  function nextCard() {
    currentIndex = (currentIndex + 1) % Math.max(1, filteredList.length);
    renderCardStack();
  }

  function prevCard() {
    if (currentIndex > 0) currentIndex--;
    else currentIndex = Math.max(0, filteredList.length - 1);
    renderCardStack();
  }

  function addFavoriteIfNeeded() {
    const card = filteredList[currentIndex % filteredList.length];
    if (!card || card.id === -1) return;
    if (!STATE.favorites.includes(card.id)) {
      STATE.favorites.push(card.id);
      localStorage.setItem('huzur_favorites', JSON.stringify(STATE.favorites));
      showToast('Favorilere eklendi ❤️');
      updateStatsDisplay();
    }
  }

  function toggleFavoriteCurrent() {
    const card = filteredList[currentIndex % filteredList.length];
    if (!card || card.id === -1) return;

    const idx = STATE.favorites.indexOf(card.id);
    if (idx >= 0) {
      STATE.favorites.splice(idx, 1);
      showToast('Favorilerden çıkarıldı');
    } else {
      STATE.favorites.push(card.id);
      showToast('Favorilere eklendi ❤️');
    }
    NativeBridge.haptic('light');
    localStorage.setItem('huzur_favorites', JSON.stringify(STATE.favorites));
    updateStatsDisplay();
    if (currentCategory === 'favorites') {
      updateFilteredList();
    } else {
      renderCardStack();
    }
  }

  if (btnNext) btnNext.addEventListener('click', () => { NativeBridge.haptic('selection'); nextCard(); });
  if (btnPrev) btnPrev.addEventListener('click', () => { NativeBridge.haptic('selection'); prevCard(); });
  if (btnFavorite) btnFavorite.addEventListener('click', toggleFavoriteCurrent);
  if (btnShuffle) {
    btnShuffle.addEventListener('click', () => {
      NativeBridge.haptic('light');
      for (let i = filteredList.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [filteredList[i], filteredList[j]] = [filteredList[j], filteredList[i]];
      }
      currentIndex = 0;
      renderCardStack();
      showToast('Kartlar karıştırıldı 🔀');
    });
  }

  if (btnCopyCard) {
    btnCopyCard.addEventListener('click', async () => {
      const card = filteredList[currentIndex % filteredList.length];
      if (!card || card.id === -1) return;
      const textToCopy = `“${card.text}” — Huzur`;
      NativeBridge.haptic('light');
      if (NativeBridge.copyText(textToCopy)) {
        showToast('Olumlama panoya kopyalandı 📋');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(textToCopy);
          showToast('Olumlama panoya kopyalandı 📋');
        } catch (e) {
          showToast('Kopyalama desteklenmiyor');
        }
      }
    });
  }

  // Kendi Olumlamanı Ekle Modalı
  const customAffModal = document.getElementById('custom-affirmation-modal');
  const btnOpenCustomAff = document.getElementById('btn-open-custom-affirmation');
  const btnCloseCustomAff = document.getElementById('btn-close-custom-affirmation');
  const btnSaveCustomAff = document.getElementById('btn-save-custom-affirmation');

  if (btnOpenCustomAff) {
    btnOpenCustomAff.addEventListener('click', () => {
      NativeBridge.haptic('selection');
      customAffModal.classList.remove('hidden');
      const textarea = document.getElementById('custom-aff-text');
      if (textarea) setTimeout(() => textarea.focus(), 100);
    });
  }
  if (btnCloseCustomAff) {
    btnCloseCustomAff.addEventListener('click', () => customAffModal.classList.add('hidden'));
  }
  if (btnSaveCustomAff) {
    btnSaveCustomAff.addEventListener('click', () => {
      const cat = document.getElementById('custom-aff-category').value;
      const text = document.getElementById('custom-aff-text').value.trim();
      const subtext = document.getElementById('custom-aff-subtext').value.trim();

      if (!text) {
        showToast('Lütfen bir olumlama metni yazın');
        return;
      }

      const style = CATEGORY_STYLE_MAP[cat] || CATEGORY_STYLE_MAP.huzur;
      const newCard = {
        id: 'custom_' + Date.now(),
        isCustom: true,
        category: cat,
        categoryName: style.name,
        icon: style.icon,
        gradient: style.gradient,
        text,
        subtext
      };

      STATE.customAffirmations.unshift(newCard);
      localStorage.setItem('huzur_custom', JSON.stringify(STATE.customAffirmations));

      document.getElementById('custom-aff-text').value = '';
      document.getElementById('custom-aff-subtext').value = '';
      customAffModal.classList.add('hidden');

      currentCategory = 'custom';
      renderCategoryFilters();
      updateFilteredList();
      NativeBridge.haptic('medium');
      showToast('Kişisel kartın kaydedildi ✨');
    });
  }

  // Görsel Oluşturma, Önizleme ve Native Galeriye Kaydet / Paylaş
  const exportModal = document.getElementById('export-preview-modal');
  const exportPreviewImg = document.getElementById('export-preview-img');
  const btnCloseExport = document.getElementById('btn-close-export');
  const btnExportSave = document.getElementById('btn-export-save');
  const btnExportShare = document.getElementById('btn-export-share');

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderAffirmationStoryPng(card) {
    const canvas = document.getElementById('card-export-canvas');
    if (!canvas) return '';
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    const style = CATEGORY_STYLE_MAP[card.category] || CATEGORY_STYLE_MAP.huzur;
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#060913');
    grad.addColorStop(0.45, style.colors[0]);
    grad.addColorStop(1, style.colors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Dekoratif ışık halkası
    const radial = ctx.createRadialGradient(540, 920, 60, 540, 920, 620);
    radial.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    radial.addColorStop(1, 'rgba(6, 9, 19, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 1080, 1920);

    // Cam Kart Çerçevesi
    drawRoundedRect(ctx, 90, 420, 900, 1040, 54);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.stroke();

    // Kategori Rozeti
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${card.icon || '✨'}  ${card.categoryName || 'Günün Olumlaması'}`, 540, 550);

    // Ana Olumlama Metni (dikey ortalanmış)
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 54px Georgia, serif';
    const lines = measureWrappedLines(ctx, `“${card.text}”`, 770);
    const lineHeight = 80;
    const blockHeight = lines.length * lineHeight;
    let startY = 930 - blockHeight / 2 + 40;
    lines.forEach(line => {
      ctx.fillText(line, 540, startY);
      startY += lineHeight;
    });

    // Alt Tefekkür Notu
    if (card.subtext) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '32px sans-serif';
      const subLines = measureWrappedLines(ctx, card.subtext, 760);
      let subY = 1320;
      subLines.slice(0, 2).forEach(line => {
        ctx.fillText(line, 540, subY);
        subY += 46;
      });
    }

    // Alt İmza
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('🪷 Huzur — Bütünsel Meditasyon & Farkındalık', 540, 1775);

    return canvas.toDataURL('image/png');
  }

  function measureWrappedLines(ctx, text, maxWidth) {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  if (btnDownloadCard) {
    btnDownloadCard.addEventListener('click', () => {
      const card = filteredList[currentIndex % filteredList.length];
      if (!card || card.id === -1) return;
      NativeBridge.haptic('light');

      const dataUrl = renderAffirmationStoryPng(card);
      lastRenderedExport = {
        dataUrl,
        filename: `huzur_olumlama_${Date.now()}.png`,
        text: `“${card.text}” — Huzur Meditasyon`
      };
      if (exportPreviewImg) exportPreviewImg.src = dataUrl;
      if (exportModal) exportModal.classList.remove('hidden');
    });
  }

  if (btnCloseExport) {
    btnCloseExport.addEventListener('click', () => exportModal.classList.add('hidden'));
  }

  if (btnExportSave) {
    btnExportSave.addEventListener('click', () => {
      if (!lastRenderedExport.dataUrl) return;
      NativeBridge.haptic('medium');
      if (!NativeBridge.saveImage(lastRenderedExport.filename, lastRenderedExport.dataUrl)) {
        const a = document.createElement('a');
        a.download = lastRenderedExport.filename;
        a.href = lastRenderedExport.dataUrl;
        a.click();
        showToast('Görsel indirildi ✨');
      }
    });
  }

  if (btnExportShare) {
    btnExportShare.addEventListener('click', async () => {
      if (!lastRenderedExport.dataUrl) return;
      NativeBridge.haptic('medium');
      if (!NativeBridge.shareImage(lastRenderedExport.filename, lastRenderedExport.text, lastRenderedExport.dataUrl)) {
        // Web tarayıcı yedeği
        if (navigator.share) {
          try {
            const res = await fetch(lastRenderedExport.dataUrl);
            const blob = await res.blob();
            const file = new File([blob], lastRenderedExport.filename, { type: 'image/png' });
            await navigator.share({ title: 'Huzur Olumlama', text: lastRenderedExport.text, files: [file] });
            return;
          } catch (e) {}
        }
        const a = document.createElement('a');
        a.download = lastRenderedExport.filename;
        a.href = lastRenderedExport.dataUrl;
        a.click();
        showToast('Görsel indirildi ✨');
      }
    });
  }

  // ==================== 6. 8 KATMANLI AMBİYANS SESLERİ & MİKSER ====================
  const btnQuickSound = document.getElementById('btn-quick-sound');
  const quickSoundLabel = document.getElementById('quick-sound-label');
  const activeChannelsLabel = document.getElementById('active-channels-label');
  const volMaster = document.getElementById('vol-master');
  const btnStopAllSounds = document.getElementById('btn-stop-all-sounds');
  const sleepTimerSelect = document.getElementById('sleep-timer-select');
  const sleepTimerCountdown = document.getElementById('sleep-timer-countdown');
  const soundWaveBars = document.querySelectorAll('#sound-visualizer .sound-wave-bar');

  const soundChannels = ['campfire', 'crickets', 'water', 'wind', 'piano', 'ocean', 'bowl', 'binaural'];

  soundChannels.forEach(ch => {
    const toggleBtn = document.getElementById(`toggle-${ch}`);
    const slider = document.getElementById(`vol-${ch}`);

    if (toggleBtn && window.audioEngine) {
      toggleBtn.addEventListener('click', async () => {
        NativeBridge.haptic('selection');
        await window.audioEngine.toggleChannel(ch);
        updateAllSoundUI();
        updateQuickSoundButton();
      });
    }

    if (slider && window.audioEngine) {
      slider.addEventListener('input', async (e) => {
        const val = parseFloat(e.target.value);
        await window.audioEngine.initContext();
        window.audioEngine.setChannelVolume(ch, val);
        if (val > 0 && !window.audioEngine.activeChannels[ch]) {
          window.audioEngine.activePreset = null;
          window.audioEngine.setChannelState(ch, true);
          updateAllSoundUI();
          updateQuickSoundButton();
        } else if (val === 0 && window.audioEngine.activeChannels[ch]) {
          window.audioEngine.setChannelState(ch, false);
          updateAllSoundUI();
          updateQuickSoundButton();
        }
      });
    }
  });

  if (volMaster && window.audioEngine) {
    volMaster.addEventListener('input', (e) => {
      window.audioEngine.setMasterVolume(e.target.value);
    });
  }

  if (btnStopAllSounds && window.audioEngine) {
    btnStopAllSounds.addEventListener('click', () => {
      NativeBridge.haptic('light');
      window.audioEngine.stopAll();
      updateAllSoundUI();
      updateQuickSoundButton();
      showToast('Tüm ortam sesleri kapatıldı');
    });
  }

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const preset = btn.getAttribute('data-preset');
      NativeBridge.haptic('light');
      if (window.audioEngine) {
        await window.audioEngine.applyPreset(preset);
        updateAllSoundUI();
        updateQuickSoundButton();
      }
    });
  });

  function updateAllSoundUI() {
    if (!window.audioEngine) return;
    soundChannels.forEach(ch => {
      const toggleBtn = document.getElementById(`toggle-${ch}`);
      const slider = document.getElementById(`vol-${ch}`);
      const isActive = window.audioEngine.activeChannels[ch];

      if (toggleBtn) {
        toggleBtn.textContent = isActive ? 'Açık' : 'Kapalı';
        toggleBtn.classList.toggle('bg-sky-500', isActive);
        toggleBtn.classList.toggle('text-white', isActive);
        toggleBtn.classList.toggle('bg-white/10', !isActive);
        toggleBtn.classList.toggle('text-slate-400', !isActive);
      }
      if (slider) {
        slider.value = String(window.audioEngine.volumes[ch]);
      }
    });

    document.querySelectorAll('.preset-btn').forEach(btn => {
      const isMatch = btn.getAttribute('data-preset') === window.audioEngine.activePreset;
      btn.classList.toggle('preset-active', isMatch);
    });

    if (activeChannelsLabel) {
      const count = window.audioEngine.getActiveChannelCount();
      activeChannelsLabel.textContent = count > 0
        ? `${count} / 8 Katman Aktif`
        : 'Sessiz · 8 Katman Hazır';
    }
  }

  function updateQuickSoundButton() {
    if (!quickSoundLabel || !window.audioEngine) return;
    const count = window.audioEngine.getActiveChannelCount();
    const isAnyActive = count > 0;
    quickSoundLabel.textContent = isAnyActive ? `Çalıyor (${count})` : 'Ambiyans';
    btnQuickSound.classList.toggle('border-sky-400', isAnyActive);
    btnQuickSound.classList.toggle('text-white', isAnyActive);
  }

  if (btnQuickSound && window.audioEngine) {
    btnQuickSound.addEventListener('click', async () => {
      NativeBridge.haptic('light');
      await window.audioEngine.toggleAll();
      updateAllSoundUI();
      updateQuickSoundButton();
    });
  }

  if (sleepTimerSelect && window.audioEngine) {
    sleepTimerSelect.addEventListener('change', (e) => {
      const mins = parseInt(e.target.value, 10);
      NativeBridge.haptic('selection');
      window.audioEngine.setSleepTimer(
        mins,
        () => {
          sleepTimerSelect.value = '0';
          if (sleepTimerCountdown) sleepTimerCountdown.classList.add('hidden');
          updateAllSoundUI();
          updateQuickSoundButton();
          showToast('Uyku zamanlayıcısı tamamlandı 🌙');
        },
        (remainingSecs) => {
          if (!sleepTimerCountdown) return;
          if (remainingSecs > 0) {
            const m = Math.floor(remainingSecs / 60);
            const s = remainingSecs % 60;
            sleepTimerCountdown.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            sleepTimerCountdown.classList.remove('hidden');
          } else {
            sleepTimerCountdown.classList.add('hidden');
          }
        }
      );
      if (mins > 0) {
        showToast(`Uyku zamanlayıcısı ${mins} dakikaya ayarlandı ⏱️`);
      }
    });
  }

  // Canlı Ses Dalga Çubukları Animasyonu
  function animateVisualizer() {
    if (soundWaveBars.length > 0 && window.audioEngine) {
      if (window.audioEngine.isPlaying) {
        const data = window.audioEngine.getVisualizerData();
        soundWaveBars.forEach((bar, i) => {
          const val = data.length > i * 2 ? data[i * 2] : 0;
          const pct = Math.max(25, Math.min(100, Math.round((val / 180) * 100) + 18));
          bar.style.height = `${pct}%`;
        });
      } else {
        const resting = ['30%', '70%', '45%', '55%'];
        soundWaveBars.forEach((bar, i) => {
          bar.style.height = resting[i % resting.length];
        });
      }
    }
    requestAnimationFrame(animateVisualizer);
  }
  animateVisualizer();

  // ==================== 7. PROFİL, HAFTALIK RİTİM, RUH HALİ & ŞÜKRAN GÜNLÜĞÜ ====================
  const moodButtons = document.querySelectorAll('.mood-btn');
  const moodAdvice = document.getElementById('mood-advice');
  const moodAdviceText = document.getElementById('mood-advice-text');
  const btnMoodAction = document.getElementById('btn-mood-action');
  const btnSaveGratitude = document.getElementById('btn-save-gratitude');
  const gratitudeHistoryWrap = document.getElementById('gratitude-history-wrap');
  const gratitudeHistoryList = document.getElementById('gratitude-history-list');
  const gratitudeCountLabel = document.getElementById('gratitude-count-label');
  const weeklyActivityBar = document.getElementById('weekly-activity-bar');
  const statTotalMins = document.getElementById('stat-total-mins');
  const statTotalSessions = document.getElementById('stat-total-sessions');
  const statStreak = document.getElementById('stat-streak');
  const statBestStreak = document.getElementById('stat-best-streak');
  const statFavorites = document.getElementById('stat-favorites');
  const streakText = document.getElementById('streak-text');
  const zenQuoteText = document.getElementById('zen-quote-text');
  const zenQuoteAuthor = document.getElementById('zen-quote-author');
  const btnNextWisdom = document.getElementById('btn-next-wisdom');

  const MOOD_ADVICE = {
    huzurlu: {
      text: "Bu dinginliği kutla. Şimdi bir rehberli 'Öz Şefkat & Metta' meditasyonuyla kalbini tüm evrene açabilirsin.",
      actionLabel: '🕊️ Öz Şefkat Seansını Başlat →',
      run: () => window.startMeditationById('med_metta')
    },
    enerjik: {
      text: "Yüksek enerjini verimli bir akışa dönüştürmek için 7 dakikalık 'Derin Odaklanma & Akış' seansını dene.",
      actionLabel: '🎯 Derin Odaklanma Seansını Başlat →',
      run: () => window.startMeditationById('med_focus')
    },
    kaygili: {
      text: "Yalnız değilsin. Kalp hızını hızla dengeleyen 3 dakikalık 'Hızlı Stres Savar' seansı veya Fizyolojik İç Çekiş sana çok iyi gelecek.",
      actionLabel: '🛡️ Hızlı Stres Savarı Başlat →',
      run: () => window.startMeditationById('med_stress')
    },
    minnettar: {
      text: "Minnettarlık kalbin en yüksek titreşimidir. Aşağıdaki Şükran Günlüğü'ne bugünün 3 güzelliğini yazabilir veya Akşam Şükranı seansını dinleyebilirsin.",
      actionLabel: '✨ Akşam Şükranı Seansını Başlat →',
      run: () => window.startMeditationById('med_gratitude')
    },
    yorgun: {
      text: "Bedenin dinlenmek istiyor. 'Derin Uykuya Geçiş' seansıyla zihnini yavaşlat ve gece ormanı sesleriyle gevşe.",
      actionLabel: '🌙 Derin Uykuya Geçişi Başlat →',
      run: () => window.startMeditationById('med_sleep')
    }
  };

  let activeMoodAction = null;

  function applyMoodUI(mood) {
    if (!mood || !MOOD_ADVICE[mood]) return;
    moodButtons.forEach(b => {
      const isSelected = b.getAttribute('data-mood') === mood;
      b.classList.toggle('border-sky-400', isSelected);
      b.classList.toggle('bg-sky-500/20', isSelected);
    });
    const config = MOOD_ADVICE[mood];
    if (moodAdvice && moodAdviceText && btnMoodAction) {
      moodAdviceText.textContent = `💡 ${config.text}`;
      btnMoodAction.textContent = config.actionLabel;
      activeMoodAction = config.run;
      moodAdvice.classList.remove('hidden');
    }
  }

  moodButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const mood = btn.getAttribute('data-mood');
      const today = getTodayKey();
      STATE.moodHistory[today] = mood;
      localStorage.setItem('huzur_mood_history', JSON.stringify(STATE.moodHistory));
      localStorage.setItem('huzur_today_mood', mood);
      NativeBridge.haptic('selection');
      applyMoodUI(mood);
      recordDailyActivity();
      renderWeeklyActivity();
    });
  });

  if (btnMoodAction) {
    btnMoodAction.addEventListener('click', () => {
      if (typeof activeMoodAction === 'function') activeMoodAction();
    });
  }

  // Şükran Günlüğü (Bugünü yükleme + geçmiş kayıtlar)
  function prefillTodayGratitude() {
    const todayKey = getTodayKey();
    const todayEntry = STATE.gratitudeEntries.find(e => e.dateKey === todayKey);
    if (!todayEntry || !todayEntry.items) return;
    const g1 = document.getElementById('gratitude-1');
    const g2 = document.getElementById('gratitude-2');
    const g3 = document.getElementById('gratitude-3');
    if (g1 && todayEntry.items[0]) g1.value = todayEntry.items[0];
    if (g2 && todayEntry.items[1]) g2.value = todayEntry.items[1];
    if (g3 && todayEntry.items[2]) g3.value = todayEntry.items[2];
  }

  function renderGratitudeHistory() {
    if (!gratitudeHistoryWrap || !gratitudeHistoryList) return;
    if (STATE.gratitudeEntries.length === 0) {
      gratitudeHistoryWrap.classList.add('hidden');
      return;
    }

    gratitudeHistoryWrap.classList.remove('hidden');
    if (gratitudeCountLabel) {
      gratitudeCountLabel.textContent = `${STATE.gratitudeEntries.length} kayıt`;
    }

    gratitudeHistoryList.innerHTML = STATE.gratitudeEntries.slice(0, 14).map((entry, idx) => `
      <div class="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-sky-300">📅 ${escapeHtml(entry.date)}</span>
          <button data-del-grat="${idx}" class="btn-del-grat text-[10px] text-slate-400 hover:text-rose-400 px-1.5 py-0.5">Sil</button>
        </div>
        <ul class="space-y-1 text-xs text-slate-200">
          ${(entry.items || []).map(item => `<li class="flex items-start gap-1.5"><span class="text-amber-300">•</span><span>${escapeHtml(item)}</span></li>`).join('')}
        </ul>
      </div>
    `).join('');

    gratitudeHistoryList.querySelectorAll('.btn-del-grat').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-del-grat'), 10);
        STATE.gratitudeEntries.splice(idx, 1);
        localStorage.setItem('huzur_gratitude', JSON.stringify(STATE.gratitudeEntries));
        renderGratitudeHistory();
        showToast('Günlük kaydı silindi');
      });
    });
  }

  if (btnSaveGratitude) {
    btnSaveGratitude.addEventListener('click', () => {
      const g1 = document.getElementById('gratitude-1').value.trim();
      const g2 = document.getElementById('gratitude-2').value.trim();
      const g3 = document.getElementById('gratitude-3').value.trim();
      const items = [g1, g2, g3].filter(Boolean);

      if (items.length === 0) {
        showToast('En az bir şükran maddesi yazın ✨');
        return;
      }

      const todayKey = getTodayKey();
      const entry = {
        dateKey: todayKey,
        date: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
        items
      };

      const existingIdx = STATE.gratitudeEntries.findIndex(e => e.dateKey === todayKey);
      if (existingIdx >= 0) {
        STATE.gratitudeEntries[existingIdx] = entry;
      } else {
        STATE.gratitudeEntries.unshift(entry);
      }

      localStorage.setItem('huzur_gratitude', JSON.stringify(STATE.gratitudeEntries));
      recordDailyActivity();
      renderGratitudeHistory();
      renderWeeklyActivity();
      NativeBridge.haptic('medium');
      showToast('Şükran günlüğün kaydedildi ✨');

      btnSaveGratitude.textContent = 'Kaydedildi! Kalbin Ferah Olsun ✨';
      btnSaveGratitude.classList.replace('text-sky-300', 'text-emerald-300');
      setTimeout(() => {
        btnSaveGratitude.textContent = 'Günün Şükranını Kaydet ✨';
        btnSaveGratitude.classList.replace('text-emerald-300', 'text-sky-300');
      }, 2600);
    });
  }

  function renderWeeklyActivity() {
    if (!weeklyActivityBar) return;
    const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const activitySet = new Set(STATE.activityDates);
    const cells = [];

    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const key = getDateKeyOffset(offset);
      const isActive = activitySet.has(key);
      const isToday = offset === 0;
      const dayLabel = dayNames[d.getDay()];

      cells.push(`
        <div class="flex flex-col items-center gap-1.5">
          <span class="text-[10px] ${isToday ? 'text-sky-300 font-bold' : 'text-slate-400'}">${dayLabel}</span>
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isActive ? 'bg-gradient-to-tr from-sky-400 to-emerald-400 text-slate-950 shadow-md shadow-sky-500/30' : isToday ? 'border border-sky-400/50 bg-sky-500/10 text-sky-300' : 'bg-white/5 text-slate-500 border border-white/5'}">
            ${isActive ? '✓' : d.getDate()}
          </div>
        </div>
      `);
    }
    weeklyActivityBar.innerHTML = cells.join('');
  }

  function updateStatsDisplay() {
    const currentStreak = calculateCurrentStreak();
    if (statTotalMins) statTotalMins.textContent = String(STATE.totalMins);
    if (statTotalSessions) statTotalSessions.textContent = String(STATE.totalSessions);
    if (statStreak) statStreak.textContent = String(currentStreak);
    if (statBestStreak) statBestStreak.textContent = `${Math.max(currentStreak, STATE.bestStreak)} Gün`;
    if (statFavorites) statFavorites.textContent = String(STATE.favorites.length);
    if (streakText) streakText.textContent = `${currentStreak}. Gün`;
  }

  function showZenWisdom(index) {
    if (!zenQuoteText || !zenQuoteAuthor || typeof ZEN_WISDOM === 'undefined' || ZEN_WISDOM.length === 0) return;
    STATE.wisdomIndex = ((index % ZEN_WISDOM.length) + ZEN_WISDOM.length) % ZEN_WISDOM.length;
    const item = ZEN_WISDOM[STATE.wisdomIndex];
    zenQuoteText.textContent = `“${item.quote}”`;
    zenQuoteAuthor.textContent = `— ${item.author} (${item.theme})`;
  }

  if (btnNextWisdom) {
    btnNextWisdom.addEventListener('click', () => {
      NativeBridge.haptic('selection');
      showZenWisdom(STATE.wisdomIndex + 1);
    });
  }

  // ==================== 8. ANDROID GERİ TUŞU YÖNETİMİ ====================
  let lastBackPressAt = 0;
  window.handleNativeBack = function() {
    if (exportModal && !exportModal.classList.contains('hidden')) {
      exportModal.classList.add('hidden');
      return 'handled';
    }
    if (customAffModal && !customAffModal.classList.contains('hidden')) {
      customAffModal.classList.add('hidden');
      return 'handled';
    }
    if (freestyleModal && !freestyleModal.classList.contains('hidden')) {
      freestyleModal.classList.add('hidden');
      return 'handled';
    }
    if (playerModal && !playerModal.classList.contains('hidden')) {
      closeMeditationPlayer();
      return 'handled';
    }
    if (STATE.activeTab !== 'tab-meditation') {
      switchTab('tab-meditation');
      return 'handled';
    }
    const now = Date.now();
    if (now - lastBackPressAt < 2000) {
      return 'exit';
    }
    lastBackPressAt = now;
    showToast('Çıkmak için tekrar geri basın');
    return 'confirm_exit';
  };

  // ==================== 9. ZEN PARÇACIK EFEKTİ (CANVAS) ====================
  const canvas = document.getElementById('zen-particles');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = Array.from({ length: 32 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.9,
      speedX: (Math.random() - 0.5) * 0.35,
      speedY: -Math.random() * 0.45 - 0.1,
      alpha: Math.random() * 0.55 + 0.2
    }));

    function animateParticles() {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y < 0) p.y = height;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(186, 230, 253, ${p.alpha})`;
        ctx.fill();
      });
      requestAnimationFrame(animateParticles);
    }
    animateParticles();
  }

  // ==================== 10. BAŞLANGIÇ ÇAĞRILARI ====================
  setupTimeOfDayGreetingAndSpotlight();
  renderMeditationCategories();
  renderMeditationsList();
  renderBreathTechButtons();
  updateBreathSoundUI();
  renderCategoryFilters();
  updateFilteredList();
  updateAllSoundUI();
  updateQuickSoundButton();
  applyMoodUI(STATE.moodHistory[getTodayKey()]);
  prefillTodayGratitude();
  renderGratitudeHistory();
  renderWeeklyActivity();
  updateStatsDisplay();
  showZenWisdom(Math.floor(Math.random() * (typeof ZEN_WISDOM !== 'undefined' ? ZEN_WISDOM.length : 1)));
});
