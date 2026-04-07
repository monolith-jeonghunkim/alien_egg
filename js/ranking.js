/* ===========================
   ranking.js - 점수 계산 & 랭킹 시스템
   =========================== */

const Ranking = (() => {

  /**
   * 플레이어 배열을 랭킹 순서로 정렬
   * 1순위: 부화 횟수 적은 순
   * 2순위: 알 보유 시간 짧은 순
   * 3순위: 아이템 획득 많은 순
   */
  function calculateRanking(players) {
    const ranked = [...players].sort((a, b) => {
      // 1. 부화 횟수 적은 순
      if (a.hatchCount !== b.hatchCount) return a.hatchCount - b.hatchCount;
      // 2. 알 보유 시간 짧은 순
      if (a.totalEggTime !== b.totalEggTime) return a.totalEggTime - b.totalEggTime;
      // 3. 아이템 획득 많은 순
      return b.itemsCollected - a.itemsCollected;
    });

    return ranked.map((player, index) => ({
      rank: index + 1,
      player: player,
      hatchCount: player.hatchCount,
      eggTime: player.totalEggTime,
      itemsCollected: player.itemsCollected,
      isFirst: index === 0,
      isLast: index === ranked.length - 1
    }));
  }

  /**
   * 라운드 결과 HTML 생성
   */
  function renderRoundResult(players, roundNum) {
    const container = document.getElementById('round-result-content');
    const title = document.getElementById('round-result-title');
    if (!container || !title) return;

    title.textContent = `라운드 ${roundNum} 결과`;

    let html = '';

    // 이번 라운드에서 알이 부화한 플레이어 먼저
    const hatched = players.filter(p => p._roundHatched);
    const safe = players.filter(p => !p._roundHatched);

    if (hatched.length > 0) {
      html += '<div style="font-size:10px;color:#ff4757;margin-bottom:8px;">💀 에일리언 부화!</div>';
      for (const p of hatched) {
        html += `
          <div class="round-result-player hatched">
            <div class="player-color" style="background:${p.color}"></div>
            <span>${p.name}</span>
            <span class="result-label label-hatch">👾 부화 (총 ${p.hatchCount}회)</span>
          </div>`;
      }
    }

    html += '<div style="font-size:10px;color:#4ecca3;margin:8px 0;">✅ 생존!</div>';
    for (const p of safe.slice(0, 6)) {  // 상위 6명만 표시
      html += `
        <div class="round-result-player">
          <div class="player-color" style="background:${p.color}"></div>
          <span>${p.name}${p.isHuman ? ' ⭐' : ''}</span>
          <span class="result-label label-safe">안전</span>
        </div>`;
    }
    if (safe.length > 6) {
      html += `<div style="font-size:9px;color:#8892a4;text-align:center;margin-top:4px;">...외 ${safe.length - 6}명 생존</div>`;
    }

    container.innerHTML = html;
  }

  /**
   * 최종 랭킹 HTML 생성
   */
  function renderFinalRanking(players) {
    const container = document.getElementById('final-ranking');
    const awardsContainer = document.getElementById('final-awards');
    if (!container) return;

    const ranked = calculateRanking(players);
    let html = '';

    for (const entry of ranked) {
      const p = entry.player;
      let rankClass = '';
      let rankIcon = '';

      if (entry.rank === 1) { rankClass = 'rank-1'; rankIcon = '🥇'; }
      else if (entry.rank === 2) { rankClass = 'rank-2'; rankIcon = '🥈'; }
      else if (entry.rank === 3) { rankClass = 'rank-3'; rankIcon = '🥉'; }
      else if (entry.isLast) { rankClass = 'rank-last'; rankIcon = '💀'; }
      else { rankIcon = `${entry.rank}`; }

      if (p.isHuman) rankClass += ' is-player';

      const eggTimeSec = (entry.eggTime / 1000).toFixed(1);

      html += `
        <div class="rank-row ${rankClass}">
          <span class="rank-num">${rankIcon}</span>
          <div class="player-color" style="background:${p.color}"></div>
          <span class="rank-name">${p.name}</span>
          <span class="rank-stats">
            부화:${entry.hatchCount} | 보유:${eggTimeSec}s | 아이템:${entry.itemsCollected}
          </span>
        </div>`;
    }

    container.innerHTML = html;

    // 특별 칭호
    if (awardsContainer) {
      const first = ranked[0];
      const last = ranked[ranked.length - 1];

      awardsContainer.innerHTML = `
        <div class="award-badge">
          <span class="award-icon">🏅</span>
          <strong>MVP</strong><br>
          ${first.player.name}<br>
          <span style="font-size:8px;color:#8892a4">부화 ${first.hatchCount}회 | ${(first.eggTime / 1000).toFixed(1)}초</span>
        </div>
        <div class="award-badge" style="border-color:#ff4757;">
          <span class="award-icon">💀</span>
          <strong>에일리언 친구</strong><br>
          ${last.player.name}<br>
          <span style="font-size:8px;color:#8892a4">부화 ${last.hatchCount}회 | ${(last.eggTime / 1000).toFixed(1)}초</span>
        </div>
      `;
    }
  }

  return {
    calculateRanking,
    renderRoundResult,
    renderFinalRanking
  };
})();
