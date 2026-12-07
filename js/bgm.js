(function () {
  const cfg = (window.SITE_CONFIG && window.SITE_CONFIG.bgm) || {};
  const labels = (window.SITE_CONFIG && window.SITE_CONFIG.labels) || {};

  const bgMusic = document.getElementById('bg-music');
  const bgmFloatingBtn = document.getElementById('bgmFloatingBtn');
  const iconBgmOff = document.getElementById('iconBgmOff');
  const iconBgmOn = document.getElementById('iconBgmOn');
  const bgmBtnLabel = document.getElementById('bgmBtnLabel');

  if (!bgMusic || !bgmFloatingBtn) return;

  bgMusic.volume = typeof cfg.volume === 'number' ? cfg.volume : 0.65;

  let audioCtx = null;
  let masterGain = null;
  let hasMp3Source = true;
  let isPlaying = false;
  let userMuted = false;
  let melodyTimer = null;
  let noteIndex = 0;

  // Giai điệu hộp nhạc Happy Birthday dự phòng khi không tìm thấy file .mp3
  const MELODY_NOTES = [
    [261.63, 0.35], [261.63, 0.35], [293.66, 0.7], [261.63, 0.7], [349.23, 0.7], [329.63, 1.3],
    [261.63, 0.35], [261.63, 0.35], [293.66, 0.7], [261.63, 0.7], [392.00, 0.7], [349.23, 1.3],
    [261.63, 0.35], [261.63, 0.35], [523.25, 0.7], [440.00, 0.7], [349.23, 0.7], [329.63, 0.7], [293.66, 1.2],
    [466.16, 0.35], [466.16, 0.35], [440.00, 0.7], [349.23, 0.7], [392.00, 0.7], [349.23, 1.4],
  ];

  function updateBgmUi(playing) {
    isPlaying = playing;
    if (playing) {
      iconBgmOff.classList.add('hidden');
      iconBgmOn.classList.remove('hidden');
      bgmBtnLabel.textContent = labels.bgmOn || 'BGM: On';
      bgmFloatingBtn.classList.add('bg-berry-200');
    } else {
      iconBgmOff.classList.remove('hidden');
      iconBgmOn.classList.add('hidden');
      bgmBtnLabel.textContent = labels.bgmOff || 'BGM: Off';
      bgmFloatingBtn.classList.remove('bg-berry-200');
    }
  }

  const audioSources = bgMusic.querySelectorAll('source');
  if (audioSources.length > 0) {
    audioSources[audioSources.length - 1].addEventListener('error', () => {
      hasMp3Source = false;
    });
  }

  function playMusicBoxNote(freq, dur) {
    if (!audioCtx || !isPlaying) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.15);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + dur * 1.2);
  }

  function scheduleNextNote() {
    if (!isPlaying) return;
    const [freq, beats] = MELODY_NOTES[noteIndex % MELODY_NOTES.length];
    const durMs = beats * 520;
    playMusicBoxNote(freq, beats * 0.52);
    noteIndex++;
    melodyTimer = setTimeout(scheduleNextNote, durMs);
  }

  async function startBgm(fromUserGesture = false) {
    if (userMuted && !fromUserGesture) return false;
    userMuted = false;

    // 1. Ưu tiên phát thẻ <audio id="bg-music"> nếu có file .mp3 hợp lệ
    if (hasMp3Source && bgMusic.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE) {
      try {
        await bgMusic.play();
        clearTimeout(melodyTimer);
        updateBgmUi(true);
        return true;
      } catch (err) {
        if (bgMusic.error || bgMusic.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
          hasMp3Source = false;
        } else {
          updateBgmUi(false);
          return false;
        }
      }
    }

    // 2. Fallback sang giai điệu hộp nhạc nếu không tìm thấy file .mp3
    if (cfg.fallbackSynth === false) {
      updateBgmUi(false);
      return false;
    }

    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = typeof cfg.volume === 'number' ? cfg.volume : 0.65;
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      if (audioCtx.state !== 'running') {
        updateBgmUi(false);
        return false;
      }
      clearTimeout(melodyTimer);
      updateBgmUi(true);
      scheduleNextNote();
      return true;
    } catch (_) {
      updateBgmUi(false);
      return false;
    }
  }

  function stopBgm(byUser = false) {
    if (byUser) userMuted = true;
    bgMusic.pause();
    clearTimeout(melodyTimer);
    updateBgmUi(false);
  }

  bgmFloatingBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (isPlaying) {
      stopBgm(true);
    } else {
      await startBgm(true);
    }
  });

  const unlockAudioOnFirstInteraction = async () => {
    if (!isPlaying && !userMuted) {
      const started = await startBgm(true);
      if (started) {
        window.removeEventListener('pointerdown', unlockAudioOnFirstInteraction);
        window.removeEventListener('keydown', unlockAudioOnFirstInteraction);
      }
    }
  };
  window.addEventListener('pointerdown', unlockAudioOnFirstInteraction, { passive: true });
  window.addEventListener('keydown', unlockAudioOnFirstInteraction, { passive: true });

  if (cfg.autoPlayOnLoad !== false) {
    window.addEventListener('DOMContentLoaded', () => startBgm(false));
  }
})();