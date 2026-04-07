/* ===========================
   ui.js - UI 오버레이 관리
   =========================== */

const UI = (() => {
  const hudRound = document.getElementById('hud-round');
  const hudTimer = document.getElementById('hud-timer');
  const hudEggs = document.getElementById('hud-eggs');
  const hudItemActive = document.getElementById('hud-item-active');
  const overlayCountdown = document.getElementById('overlay-countdown');
  const countdownText = overlayCountdown?.querySelector('.countdown-text');
  const overlayStun = document.getElementById('overlay-stun');
  const overlayHatch = document.getElementById('overlay-hatch');
  const itemNotify = document.getElementById('item-notify');

  let itemNotifyTimer = null;

  function updateHUD(round, totalRounds, timeLeft, player) {
    if (hudRound) hudRound.textContent = `라운드 ${round}/${totalRounds}`;

    if (hudTimer) {
      const seconds = Math.ceil(timeLeft / 1000);
      hudTimer.textContent = seconds;

      // 10초 이하면 긴급 스타일
      if (seconds <= 10) {
        hudTimer.classList.add('timer-urgent');
      } else {
        hudTimer.classList.remove('timer-urgent');
      }
    }

    if (hudEggs && player) {
      hudEggs.textContent = `🥚 ×${player.eggs.length}`;
    }

    if (hudItemActive && player) {
      let itemText = '';
      if (player.hasShield) itemText = '🛡️';
      else if (player.speedBoosted) itemText = '⚡';
      else if (player.isReversed) itemText = '🔄';
      hudItemActive.textContent = itemText;
    }
  }

  async function showCountdown(onComplete) {
    overlayCountdown.classList.add('active');

    const counts = ['3', '2', '1', 'GO!'];
    for (let i = 0; i < counts.length; i++) {
      countdownText.textContent = counts[i];
      countdownText.style.animation = 'none';
      void countdownText.offsetWidth; // reflow
      countdownText.style.animation = 'countPop 0.5s ease-out';

      if (i < 3) {
        Effects.playCountdown();
      } else {
        Effects.playRoundStart();
      }

      await sleep(800);
    }

    overlayCountdown.classList.remove('active');
    if (onComplete) onComplete();
  }

  function showStunOverlay(show) {
    if (show) {
      overlayStun.classList.add('active');
    } else {
      overlayStun.classList.remove('active');
    }
  }

  async function showHatchOverlay(hatchedPlayers) {
    overlayHatch.classList.add('active');
    Effects.flashRed();
    Effects.screenShake(12, 800);
    Effects.playHatch();
    Effects.vibrateHatch();

    await sleep(2500);
    overlayHatch.classList.remove('active');
  }

  function showItemNotify(itemType, playerName) {
    if (!itemNotify) return;

    if (itemNotifyTimer) clearTimeout(itemNotifyTimer);

    itemNotify.innerHTML = `${itemType.icon} <strong>${itemType.name}</strong> 획득!`;
    itemNotify.classList.add('show');

    Effects.playItemGet();
    Effects.flashGold();

    itemNotifyTimer = setTimeout(() => {
      itemNotify.classList.remove('show');
    }, 2500);
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  return {
    updateHUD,
    showCountdown,
    showStunOverlay,
    showHatchOverlay,
    showItemNotify
  };
})();
