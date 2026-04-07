/* ===========================
   collision.js - 충돌 감지 시스템
   =========================== */

const Collision = (() => {

  /**
   * 두 플레이어 간의 원형 충돌 검사
   */
  function checkCircleCollision(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const minDist = a.radius + b.radius + 4;  // 약간의 여유를 두어 전달이 잘 되도록
    return dist < minDist;
  }

  /**
   * 두 플레이어를 서로 밀어내기 (겹침 해소)
   */
  function resolveOverlap(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist === 0) return;

    const minDist = a.radius + b.radius;
    const overlap = minDist - dist;
    if (overlap <= 0) return;

    const nx = dx / dist;
    const ny = dy / dist;
    const pushBack = overlap / 2 + 1;

    a.x -= nx * pushBack;
    a.y -= ny * pushBack;
    b.x += nx * pushBack;
    b.y += ny * pushBack;
  }

  /**
   * 알 전달 로직 처리
   * @returns {Array} 이벤트 배열 [{type, from, to, egg}]
   */
  function processEggCollisions(players) {
    const events = [];

    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i];
        const b = players[j];

        if (!checkCircleCollision(a, b)) continue;

        // 겹침 해소
        resolveOverlap(a, b);

        // 둘 다 알이 없으면 무시
        if (!a.hasEgg && !b.hasEgg) continue;

        // 둘 다 알을 가지고 있으면 전달 안 함
        if (a.hasEgg && b.hasEgg) continue;

        // 둘 다 스턴 상태면 무시
        if (a.stunned && b.stunned) continue;

        // 알 전달 처리:
        // - 알을 가진 쪽 → 알이 없는 쪽으로만 전달
        // - 알 보유자가 스턴 중이면 전달 불가 (3초간 알 전달 금지)
        // - 받는 쪽이 스턴 중이면 전달 불가
        if (a.hasEgg && !b.hasEgg && !a.stunned && !b.stunned) {
          // a → b 방향 알 전달
          if (b.hasShield) {
            events.push({ type: 'reflect', from: a, to: b });
          } else {
            const egg = a.eggs[0];
            egg.transferTo(b);
            b.applyStun(3000);  // 받는 쪽만 스턴
            events.push({ type: 'transfer', from: a, to: b, egg: egg });
          }
        } else if (b.hasEgg && !a.hasEgg && !b.stunned && !a.stunned) {
          // b → a 방향 알 전달
          if (a.hasShield) {
            events.push({ type: 'reflect', from: b, to: a });
          } else {
            const egg = b.eggs[0];
            egg.transferTo(a);
            a.applyStun(3000);  // 받는 쪽만 스턴
            events.push({ type: 'transfer', from: b, to: a, egg: egg });
          }
        }
      }
    }

    return events;
  }

  /**
   * 모든 플레이어 간 겹침 해소 (알 무관)
   */
  function resolveAllOverlaps(players) {
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        if (checkCircleCollision(players[i], players[j])) {
          resolveOverlap(players[i], players[j]);
        }
      }
    }
  }

  return {
    checkCircleCollision,
    resolveOverlap,
    processEggCollisions,
    resolveAllOverlaps
  };
})();
