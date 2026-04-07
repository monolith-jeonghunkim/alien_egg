/* ===========================
   input.js - 키보드 & 터치 입력 처리
   =========================== */

const Input = (() => {
  const keys = {};
  let joystickDir = { x: 0, y: 0 };
  let reversed = false;
  let enabled = true;

  // 키보드 입력
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    e.preventDefault();
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // 터치 조이스틱
  const joystickZone = document.getElementById('joystick-zone');
  const joystickBase = document.getElementById('joystick-base');
  const joystickThumb = document.getElementById('joystick-thumb');
  let joystickActive = false;
  let joystickCenter = { x: 0, y: 0 };
  const JOYSTICK_MAX = 40;

  if (joystickBase) {
    joystickBase.addEventListener('touchstart', (e) => {
      joystickActive = true;
      const rect = joystickBase.getBoundingClientRect();
      joystickCenter.x = rect.left + rect.width / 2;
      joystickCenter.y = rect.top + rect.height / 2;
      updateJoystick(e.touches[0]);
      e.preventDefault();
    });

    window.addEventListener('touchmove', (e) => {
      if (!joystickActive) return;
      updateJoystick(e.touches[0]);
      e.preventDefault();
    }, { passive: false });

    window.addEventListener('touchend', () => {
      joystickActive = false;
      joystickDir = { x: 0, y: 0 };
      if (joystickThumb) {
        joystickThumb.style.transform = 'translate(0, 0)';
      }
    });
  }

  function updateJoystick(touch) {
    let dx = touch.clientX - joystickCenter.x;
    let dy = touch.clientY - joystickCenter.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > JOYSTICK_MAX) {
      dx = (dx / dist) * JOYSTICK_MAX;
      dy = (dy / dist) * JOYSTICK_MAX;
    }

    if (joystickThumb) {
      joystickThumb.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    joystickDir.x = dx / JOYSTICK_MAX;
    joystickDir.y = dy / JOYSTICK_MAX;
  }

  function getDirection() {
    if (!enabled) return { x: 0, y: 0 };

    let dx = 0, dy = 0;

    // 키보드
    if (keys['ArrowUp'] || keys['KeyW']) dy = -1;
    if (keys['ArrowDown'] || keys['KeyS']) dy = 1;
    if (keys['ArrowLeft'] || keys['KeyA']) dx = -1;
    if (keys['ArrowRight'] || keys['KeyD']) dx = 1;

    // 조이스틱 (키보드 미사용 시)
    if (dx === 0 && dy === 0) {
      dx = joystickDir.x;
      dy = joystickDir.y;
    }

    // 리버스 아이템
    if (reversed) {
      dx = -dx;
      dy = -dy;
    }

    // 정규화
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }

    return { x: dx, y: dy };
  }

  function setReversed(val) {
    reversed = val;
  }

  function setEnabled(val) {
    enabled = val;
  }

  function isReversed() {
    return reversed;
  }

  return {
    getDirection,
    setReversed,
    setEnabled,
    isReversed
  };
})();
