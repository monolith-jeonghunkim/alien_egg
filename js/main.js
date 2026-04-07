/* ===========================
   main.js - 앱 진입점 & 화면 전환 관리
   =========================== */

const App = (() => {
  // --- 화면 요소 ---
  const screens = {
    title: document.getElementById('screen-title'),
    how: document.getElementById('screen-how'),
    game: document.getElementById('screen-game'),
    roundResult: document.getElementById('screen-round-result'),
    final: document.getElementById('screen-final')
  };

  let currentScreen = 'title';

  // --- 화면 전환 ---
  function switchScreen(name) {
    // 현재 화면 나가기
    const current = screens[currentScreen];
    if (current) {
      current.classList.add('screen-exit');
      setTimeout(() => {
        current.classList.remove('active', 'screen-exit');
      }, 300);
    }

    // 새 화면 들어오기
    setTimeout(() => {
      const next = screens[name];
      if (next) {
        next.classList.add('active', 'screen-enter');
        setTimeout(() => next.classList.remove('screen-enter'), 400);
      }
      currentScreen = name;
    }, 300);
  }

  // --- 라운드 결과 처리 ---
  function handleRoundEnd(roundNum, players) {
    Ranking.renderRoundResult(players, roundNum);
    switchScreen('roundResult');

    // 다음 라운드 카운트다운
    let countdown = 5;
    const timerEl = document.getElementById('next-round-timer');
    if (timerEl) timerEl.textContent = countdown;

    const interval = setInterval(() => {
      countdown--;
      if (timerEl) timerEl.textContent = countdown;

      if (countdown <= 0) {
        clearInterval(interval);
        startNextRound(roundNum + 1);
      }
    }, 1000);
  }

  // --- 게임 종료 처리 ---
  function handleGameEnd(players) {
    // 잠시 부화 연출 후 최종 결과
    setTimeout(() => {
      Ranking.renderFinalRanking(players);
      switchScreen('final');
    }, 500);
  }

  // --- 라운드 시작 ---
  function startNextRound(roundNum) {
    switchScreen('game');

    setTimeout(() => {
      UI.showCountdown(() => {
        Game.startRound(roundNum);
      });
    }, 400);
  }

  // --- 게임 시작 ---
  function startGame() {
    Effects.resumeAudio();
    Game.reset();
    Game.init(handleRoundEnd, handleGameEnd);

    switchScreen('game');

    setTimeout(() => {
      UI.showCountdown(() => {
        Game.startRound(1);
      });
    }, 500);
  }

  // --- 이벤트 바인딩 ---
  function bindEvents() {
    // 시작 버튼
    const btnStart = document.getElementById('btn-start');
    if (btnStart) {
      btnStart.addEventListener('click', () => {
        startGame();
      });
    }

    // 게임 방법 버튼
    const btnHow = document.getElementById('btn-how');
    if (btnHow) {
      btnHow.addEventListener('click', () => {
        switchScreen('how');
      });
    }

    // 게임 방법 돌아가기
    const btnHowBack = document.getElementById('btn-how-back');
    if (btnHowBack) {
      btnHowBack.addEventListener('click', () => {
        switchScreen('title');
      });
    }

    // 다시 시작 버튼
    const btnRestart = document.getElementById('btn-restart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        Game.reset();
        switchScreen('title');
      });
    }

    // 모바일 풀스크린 (터치 시)
    document.addEventListener('touchstart', () => {
      Effects.resumeAudio();
    }, { once: true });
  }

  // --- PWA 서비스 워커 등록 ---
  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(() => console.log('SW 등록 완료'))
        .catch((err) => console.log('SW 등록 실패:', err));
    }
  }

  // --- 앱 초기화 ---
  function init() {
    bindEvents();
    registerSW();
    console.log('🥚👾 에일리언 알 돌리기 - 준비 완료!');
  }

  // DOM 로드 완료 시 초기화
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    startGame,
    switchScreen
  };
})();
