/* ===========================
   effects.js - 시각/사운드/햅틱 효과
   =========================== */

const Effects = (() => {
  // --- Web Audio API ---
  let audioCtx = null;

  function getAudioCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  function resumeAudio() {
    const ctx = getAudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
  }

  // 8비트 효과음 생성
  function playTone(freq, duration, type = 'square', volume = 0.15) {
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) { /* 오디오 실패 무시 */ }
  }

  function playCollision() {
    playTone(220, 0.1, 'square', 0.12);
    setTimeout(() => playTone(180, 0.08, 'square', 0.08), 50);
  }

  function playEggReceive() {
    playTone(800, 0.08, 'square', 0.15);
    setTimeout(() => playTone(600, 0.08, 'square', 0.12), 80);
    setTimeout(() => playTone(400, 0.15, 'square', 0.1), 160);
  }

  function playHatch() {
    // 공포스러운 부화 사운드
    const ctx = getAudioCtx();
    try {
      // 저음 으르렁
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(80, ctx.currentTime);
      osc1.frequency.linearRampToValueAtTime(40, ctx.currentTime + 1.0);
      gain1.gain.setValueAtTime(0.2, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start();
      osc1.stop(ctx.currentTime + 1.0);

      // 비명 같은 고음
      setTimeout(() => {
        playTone(1200, 0.15, 'square', 0.18);
        setTimeout(() => playTone(1600, 0.1, 'square', 0.15), 100);
        setTimeout(() => playTone(800, 0.2, 'sawtooth', 0.12), 200);
      }, 200);
    } catch (e) {}
  }

  function playItemGet() {
    playTone(523, 0.08, 'square', 0.12);
    setTimeout(() => playTone(659, 0.08, 'square', 0.12), 80);
    setTimeout(() => playTone(784, 0.12, 'square', 0.15), 160);
  }

  function playCountdown() {
    playTone(440, 0.15, 'square', 0.1);
  }

  function playRoundStart() {
    playTone(523, 0.1, 'square', 0.12);
    setTimeout(() => playTone(659, 0.1, 'square', 0.12), 100);
    setTimeout(() => playTone(784, 0.15, 'square', 0.15), 200);
    setTimeout(() => playTone(1047, 0.2, 'square', 0.18), 300);
  }

  function playTimerTick() {
    playTone(880, 0.05, 'square', 0.06);
  }

  function playReflect() {
    playTone(1000, 0.06, 'square', 0.12);
    setTimeout(() => playTone(1200, 0.06, 'square', 0.12), 60);
    setTimeout(() => playTone(1400, 0.1, 'square', 0.15), 120);
  }

  // --- 햅틱 ---
  function vibrate(pattern) {
    if (navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  function vibrateCollision() {
    vibrate([50, 30, 50]);
  }

  function vibrateHatch() {
    vibrate([100, 50, 100, 50, 200, 50, 300]);
  }

  function vibrateStun() {
    vibrate([200]);
  }

  // --- 화면 효과 ---
  const flashEl = document.getElementById('screen-flash');

  function screenFlash(type, duration = 800) {
    flashEl.className = 'screen-flash ' + type;
    setTimeout(() => {
      flashEl.className = 'screen-flash';
    }, duration);
  }

  function flashRed() {
    screenFlash('flash-red', 1200);
  }

  function flashGold() {
    screenFlash('flash-gold', 600);
  }

  // 화면 흔들림
  let shakeTimeout = null;
  function screenShake(intensity = 8, duration = 500) {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const startTime = Date.now();

    function shake() {
      const elapsed = Date.now() - startTime;
      if (elapsed > duration) {
        canvas.style.transform = '';
        return;
      }
      const factor = 1 - elapsed / duration;
      const x = (Math.random() - 0.5) * intensity * factor;
      const y = (Math.random() - 0.5) * intensity * factor;
      canvas.style.transform = `translate(${x}px, ${y}px)`;
      requestAnimationFrame(shake);
    }
    shake();
  }

  // --- BGM (간단한 루프) ---
  let bgmOsc = null;
  let bgmGain = null;
  let bgmPlaying = false;

  function startBGM() {
    if (bgmPlaying) return;
    try {
      const ctx = getAudioCtx();
      bgmGain = ctx.createGain();
      bgmGain.gain.setValueAtTime(0.03, ctx.currentTime);
      bgmGain.connect(ctx.destination);

      // 심플한 8비트 앰비언스
      bgmOsc = ctx.createOscillator();
      bgmOsc.type = 'triangle';
      bgmOsc.frequency.setValueAtTime(110, ctx.currentTime);
      bgmOsc.connect(bgmGain);
      bgmOsc.start();
      bgmPlaying = true;

      // 주기적으로 주파수 변경하여 분위기 형성
      function modulate() {
        if (!bgmPlaying) return;
        const freqs = [110, 130, 146, 110, 98, 110, 130, 146];
        let i = 0;
        function next() {
          if (!bgmPlaying || !bgmOsc) return;
          bgmOsc.frequency.setValueAtTime(freqs[i % freqs.length], ctx.currentTime);
          i++;
          setTimeout(next, 800);
        }
        next();
      }
      modulate();
    } catch (e) {}
  }

  function stopBGM() {
    bgmPlaying = false;
    try {
      if (bgmOsc) { bgmOsc.stop(); bgmOsc = null; }
      if (bgmGain) { bgmGain.disconnect(); bgmGain = null; }
    } catch (e) {}
  }

  return {
    resumeAudio,
    playCollision,
    playEggReceive,
    playHatch,
    playItemGet,
    playCountdown,
    playRoundStart,
    playTimerTick,
    playReflect,
    vibrateCollision,
    vibrateHatch,
    vibrateStun,
    flashRed,
    flashGold,
    screenShake,
    startBGM,
    stopBGM
  };
})();
