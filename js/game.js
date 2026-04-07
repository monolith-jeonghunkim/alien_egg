/* ===========================
   game.js - 게임 메인 루프 & Canvas 렌더링
   =========================== */

const Game = (() => {
  // --- 상수 ---
  const PLAYER_COUNT = 20;
  const EGG_COUNT = 4;
  const ROUND_DURATION = 30000;  // 30초
  const TOTAL_ROUNDS = 4;
  const ITEM_SPOT_COUNT = 3;

  // --- 상태 ---
  let canvas, ctx;
  let stageW = 800;
  let stageH = 600;
  let players = [];
  let eggs = [];
  let itemSpots = [];
  let hatchParticles = [];
  let running = false;
  let currentRound = 1;
  let roundTimer = ROUND_DURATION;
  let lastTime = 0;
  let animFrameId = null;
  let humanPlayer = null;

  // 콜백
  let onRoundEnd = null;
  let onGameEnd = null;

  // 타일맵 캐시
  let tileCanvas = null;

  // --- 초기화 ---
  function init(roundEndCb, gameEndCb) {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    onRoundEnd = roundEndCb;
    onGameEnd = gameEndCb;

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    generateTileMap();
  }

  function resizeCanvas() {
    const maxW = window.innerWidth;
    const maxH = window.innerHeight;

    // 화면 전체를 꽉 채우는 가로형 캔버스 (스크롤 없음)
    canvas.width = maxW;
    canvas.height = maxH;
    stageW = maxW;
    stageH = maxH;

    // 타일맵 재생성
    generateTileMap();
  }

  function generateTileMap() {
    tileCanvas = document.createElement('canvas');
    tileCanvas.width = stageW;
    tileCanvas.height = stageH;
    const tCtx = tileCanvas.getContext('2d');

    const tileSize = 32;
    const cols = Math.ceil(stageW / tileSize);
    const rows = Math.ceil(stageH / tileSize);

    // 쯔꾸르 스타일 타일맵 배경
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * tileSize;
        const y = row * tileSize;

        // 체커보드 패턴 (어두운 풀밭)
        const isDark = (row + col) % 2 === 0;
        tCtx.fillStyle = isDark ? '#1a2a1a' : '#1e2e1e';
        tCtx.fillRect(x, y, tileSize, tileSize);

        // 풀 텍스처 디테일
        tCtx.fillStyle = isDark ? '#223322' : '#253525';
        // 랜덤 풀 점
        const seed = (row * 137 + col * 251) % 100;
        if (seed < 30) {
          const gx = x + (seed % 7) * 4 + 2;
          const gy = y + (seed % 5) * 6 + 3;
          tCtx.fillRect(gx, gy, 2, 2);
        }
        if (seed > 60 && seed < 80) {
          const gx = x + ((seed * 3) % 7) * 4;
          const gy = y + ((seed * 2) % 5) * 6;
          tCtx.fillStyle = '#2a3a2a';
          tCtx.fillRect(gx, gy, 1, 3);
        }

        // 타일 테두리 (미세한 격자선)
        tCtx.strokeStyle = 'rgba(255,255,255,0.02)';
        tCtx.lineWidth = 1;
        tCtx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // 스테이지 외곽 테두리 (벽)
    const wallWidth = 6;
    tCtx.strokeStyle = '#4a4a6a';
    tCtx.lineWidth = wallWidth;
    tCtx.strokeRect(wallWidth / 2, wallWidth / 2, stageW - wallWidth, stageH - wallWidth);

    // 벽 하이라이트
    tCtx.strokeStyle = 'rgba(100, 100, 180, 0.3)';
    tCtx.lineWidth = 2;
    tCtx.strokeRect(wallWidth, wallWidth, stageW - wallWidth * 2, stageH - wallWidth * 2);

    // 코너 장식
    const cornerSize = 16;
    const corners = [
      [wallWidth, wallWidth],
      [stageW - wallWidth - cornerSize, wallWidth],
      [wallWidth, stageH - wallWidth - cornerSize],
      [stageW - wallWidth - cornerSize, stageH - wallWidth - cornerSize]
    ];
    tCtx.fillStyle = '#5a5a8a';
    for (const [cx, cy] of corners) {
      tCtx.fillRect(cx, cy, cornerSize, cornerSize);
      tCtx.fillStyle = '#6a6aaa';
      tCtx.fillRect(cx + 2, cy + 2, cornerSize - 4, cornerSize - 4);
      tCtx.fillStyle = '#5a5a8a';
    }
  }

  // --- 라운드 시작 ---
  function startRound(roundNum) {
    currentRound = roundNum;
    roundTimer = ROUND_DURATION;
    eggs = [];
    hatchParticles = [];

    // 플레이어가 아직 없으면 생성
    if (players.length === 0) {
      createPlayers();
    } else {
      // 기존 플레이어 라운드 초기화 + 위치 리셋
      repositionPlayers();
      for (const p of players) {
        p.resetRoundStats();
      }
    }

    // 랜덤 4명에게 알 배정
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    for (let i = 0; i < EGG_COUNT; i++) {
      const egg = new Egg(i, shuffled[i]);
      eggs.push(egg);
    }

    // 아이템 스팟 생성
    createItemSpots();

    // 게임 루프 시작
    running = true;
    lastTime = performance.now();
    if (animFrameId) cancelAnimationFrame(animFrameId);
    gameLoop(lastTime);

    Effects.startBGM();
  }

  function createPlayers() {
    players = [];
    const margin = 60;

    for (let i = 0; i < PLAYER_COUNT; i++) {
      const x = margin + Math.random() * (stageW - margin * 2);
      const y = margin + Math.random() * (stageH - margin * 2);
      const isHuman = (i === 0);
      players.push(new Player(i, x, y, isHuman));
    }

    humanPlayer = players[0];
  }

  function repositionPlayers() {
    const margin = 60;
    for (const p of players) {
      p.x = margin + Math.random() * (stageW - margin * 2);
      p.y = margin + Math.random() * (stageH - margin * 2);
    }
  }

  function createItemSpots() {
    itemSpots = [];
    const margin = 80;
    const spotPositions = [];

    for (let i = 0; i < ITEM_SPOT_COUNT; i++) {
      let x, y, valid;
      let attempts = 0;
      do {
        x = margin + Math.random() * (stageW - margin * 2);
        y = margin + Math.random() * (stageH - margin * 2);
        valid = true;
        for (const sp of spotPositions) {
          const d = Math.sqrt((sp.x - x) ** 2 + (sp.y - y) ** 2);
          if (d < 120) { valid = false; break; }
        }
        attempts++;
      } while (!valid && attempts < 50);

      spotPositions.push({ x, y });
      itemSpots.push(new ItemSpot(x, y, i));
    }
  }

  // --- 게임 루프 ---
  function gameLoop(timestamp) {
    if (!running) return;

    const dt = Math.min(timestamp - lastTime, 50);  // 최대 50ms cap
    lastTime = timestamp;

    update(dt);
    render();

    animFrameId = requestAnimationFrame(gameLoop);
  }

  function update(dt) {
    // 타이머 업데이트
    roundTimer -= dt;

    // 10초 이하 -> 틱 사운드
    const sec = Math.ceil(roundTimer / 1000);
    const prevSec = Math.ceil((roundTimer + dt) / 1000);
    if (sec !== prevSec && sec <= 10 && sec > 0) {
      Effects.playTimerTick();
    }

    // 플레이어 업데이트
    for (const p of players) {
      p.update(dt, stageW, stageH, players);
    }

    // 충돌 처리 (알 전달 먼저, 겹침 해소 나중)
    const collisionEvents = Collision.processEggCollisions(players);
    Collision.resolveAllOverlaps(players);

    for (const evt of collisionEvents) {
      if (evt.type === 'transfer') {
        Effects.playEggReceive();
        Effects.vibrateCollision();

        if (evt.to.isHuman) {
          UI.showStunOverlay(true);
          setTimeout(() => UI.showStunOverlay(false), 3000);
        }

        evt.from.showEmote('😅', 1500);
        evt.to.showEmote('😱', 2000);
      } else if (evt.type === 'reflect') {
        Effects.playReflect();
        evt.to.showEmote('🛡️', 1500);
        evt.from.showEmote('😤', 1500);
      }
    }

    // 알 업데이트
    let anyHatched = false;
    for (const egg of eggs) {
      const justHatched = egg.update(dt);
      if (justHatched) {
        anyHatched = true;
        if (egg.owner) {
          egg.owner.hatchCount++;
          egg.owner._roundHatched = true;
          egg.owner.showEmote('😱💀', 3000);

          // 부화 파티클
          for (let i = 0; i < 30; i++) {
            hatchParticles.push(new HatchParticle(egg.owner.x, egg.owner.y));
          }
        }
      }
    }

    // 파티클 업데이트
    hatchParticles = hatchParticles.filter(p => {
      p.update(dt);
      return !p.isDead;
    });

    // 전체 각성 or 타이머 종료 → 각성 연출 후 라운드 종료
    if (roundTimer <= 0) {
      // 남은 아기도 강제 각성
      let hasHatchingEggs = false;
      for (const egg of eggs) {
        if (!egg.hatched && egg.owner) {
          egg.hatched = true;
          egg.hatching = true;
          egg.hatchAnimTimer = 3000; // 3초 각성 연출
          egg.owner.hatchCount++;
          egg.owner._roundHatched = true;
          egg.owner.showEmote('😱💀', 3000);
          hasHatchingEggs = true;
          for (let i = 0; i < 40; i++) {
            hatchParticles.push(new HatchParticle(egg.owner.x, egg.owner.y));
          }
        }
      }
      anyHatched = true;
      
      // 각성 연출 루프 실행 후 endRound() 호출
      if (hasHatchingEggs) {
        running = false;
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
        Effects.playHatch();
        Effects.vibrateHatch();
        Effects.flashRed();
        Effects.screenShake(12, 800);
        runHatchAnimation(() => {
          endRound();
        });
      } else {
        endRound();
      }
      return;
    }

    // 부화 연출
    if (anyHatched) {
      UI.showHatchOverlay(players.filter(p => p._roundHatched));
    }

    // 아이템 스팟 업데이트
    for (const spot of itemSpots) {
      const result = spot.update(dt, players);
      if (result) {
        // 아이템 획득
        if (result.item.id === 'curse_egg') {
          // 저주의 알: 본인에게 새 알 생성
          const newEgg = new Egg(eggs.length, result.player);
          eggs.push(newEgg);
          result.player.itemsCollected++;
          UI.showItemNotify(result.item, result.player.name);
          result.player.showEmote('😰', 2000);
        } else {
          UI.showItemNotify(result.item, result.player.name);
          result.player.showEmote(result.item.icon, 2000);
        }
      }
    }

    // HUD 업데이트
    UI.updateHUD(currentRound, TOTAL_ROUNDS, roundTimer, humanPlayer);

    // 스턴 오버레이 동기화
    if (humanPlayer && humanPlayer.stunned) {
      UI.showStunOverlay(true);
    } else {
      UI.showStunOverlay(false);
    }
  }

  function render() {
    // 배경 타일맵
    if (tileCanvas) {
      ctx.drawImage(tileCanvas, 0, 0);
    } else {
      ctx.fillStyle = '#1a2a1a';
      ctx.fillRect(0, 0, stageW, stageH);
    }

    const camX = 0;
    const camY = 0;

    // 아이템 스팟 (플레이어 아래)
    for (const spot of itemSpots) {
      spot.draw(ctx, camX, camY);
    }

    // 플레이어 (알 비보유자 먼저, 보유자 나중)
    const noEggPlayers = players.filter(p => !p.hasEgg);
    const eggPlayers = players.filter(p => p.hasEgg);

    for (const p of noEggPlayers) {
      p.draw(ctx, camX, camY);
    }
    for (const p of eggPlayers) {
      p.draw(ctx, camX, camY);
    }

    // 알 그리기 (머리 위에 고정 표시)
    for (const egg of eggs) {
      if (egg.hatched || !egg.owner) continue;
      egg.drawAbovePlayer(ctx, egg.owner.x - camX, egg.owner.y - camY);
    }

    // 부화 파티클
    for (const p of hatchParticles) {
      p.draw(ctx, camX, camY);
    }

    // 부화된 에일리언 (각성 성체) 대폭 확대 표시
    for (const egg of eggs) {
      if (!egg.hatched || !egg.owner) continue;
      if (egg.hatchAnimTimer > 0) {
        egg.hatchAnimTimer -= 16;
        const sx = egg.owner.x - camX;
        const sy = egg.owner.y - camY;

        // 0 → 5배로 확대 (easeOutCubic)
        const progress = Math.min(1, (3000 - egg.hatchAnimTimer) / 1500);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const scale = easeOut * 5.0;
        
        // 페이드 아웃 (마지막 500ms)
        let alpha = 1;
        if (egg.hatchAnimTimer < 500) {
          alpha = Math.max(0, egg.hatchAnimTimer / 500);
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sx, sy - 30 * easeOut); // 위로 솟아오르는 효과
        ctx.scale(scale, scale);
        
        // 빨간 글로우 효과
        ctx.shadowColor = 'rgba(255, 0, 0, 0.8)';
        ctx.shadowBlur = 30 * easeOut;
        
        const alienImg = ALIEN_IMAGES[egg.imageIndex];
        const imgSize = 48;
        if (alienImg && alienImg.complete) {
          ctx.drawImage(alienImg, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
        } else {
          ctx.font = '28px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('👾', 0, 0);
        }
        ctx.restore();
      }
    }

    // 라운드 타이머 경고 비네트
    if (roundTimer < 10000) {
      const intensity = (10000 - roundTimer) / 10000 * 0.3;
      const vignette = ctx.createRadialGradient(
        stageW / 2, stageH / 2, stageW * 0.3,
        stageW / 2, stageH / 2, stageW * 0.7
      );
      vignette.addColorStop(0, 'transparent');
      vignette.addColorStop(1, `rgba(150, 0, 0, ${intensity})`);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, stageW, stageH);
    }
  }

  // ── 각성 연출 전용 애니메이션 루프 ──
  function runHatchAnimation(onComplete) {
    const ANIM_DURATION = 3000; // 3초 연출
    let elapsed = 0;
    let lastTime = performance.now();

    function animFrame(now) {
      const dt = now - lastTime;
      lastTime = now;
      elapsed += dt;

      const camX = 0;
      const camY = 0;

      // 배경 렌더링 (정지 상태)
      ctx.clearRect(0, 0, stageW, stageH);
      if (tileCanvas) {
        ctx.drawImage(tileCanvas, 0, 0);
      } else {
        ctx.fillStyle = '#1a2a1a';
        ctx.fillRect(0, 0, stageW, stageH);
      }

      // 아이템 스팟
      for (const spot of itemSpots) {
        spot.draw(ctx, camX, camY);
      }

      // 플레이어 (정지 상태 그리기)
      for (const player of players) {
        player.draw(ctx, camX, camY);
      }

      // 파티클
      hatchParticles = hatchParticles.filter(p => {
        p.update(dt);
        return !p.isDead;
      });
      for (const p of hatchParticles) {
        p.draw(ctx, camX, camY);
      }

      // ── 화면 전체 어둡게 (시네마틱) ──
      const dimAlpha = Math.min(0.6, elapsed / 1000);
      ctx.fillStyle = `rgba(0, 0, 0, ${dimAlpha})`;
      ctx.fillRect(0, 0, stageW, stageH);

      // ── 각 부화된 알의 성체 외계인 확대 연출 ──
      for (const egg of eggs) {
        if (!egg.hatched || !egg.owner) continue;

        const sx = egg.owner.x - camX;
        const sy = egg.owner.y - camY;

        // 0 → 5배로 확대 (easeOutBack 느낌)
        const progress = Math.min(1, elapsed / 1500);
        const easeOut = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        const scale = easeOut * 5.0;

        // 페이드 아웃 (마지막 500ms)
        let alpha = 1;
        if (elapsed > ANIM_DURATION - 500) {
          alpha = Math.max(0, (ANIM_DURATION - elapsed) / 500);
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sx, sy - 30 * easeOut); // 위로 솟아오르는 효과
        ctx.scale(scale, scale);

        // 빨간 글로우 효과
        ctx.shadowColor = 'rgba(255, 0, 0, 0.8)';
        ctx.shadowBlur = 30 * easeOut;

        const alienImg = ALIEN_IMAGES[egg.imageIndex];
        const imgSize = 48;
        if (alienImg && alienImg.complete) {
          ctx.drawImage(alienImg, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
        } else {
          ctx.font = '28px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('👾', 0, 0);
        }
        ctx.restore();
      }

      // 빨간 비네트 펄스
      const pulseIntensity = 0.3 + Math.sin(elapsed / 150) * 0.15;
      const vignette = ctx.createRadialGradient(
        stageW / 2, stageH / 2, stageW * 0.2,
        stageW / 2, stageH / 2, stageW * 0.7
      );
      vignette.addColorStop(0, 'transparent');
      vignette.addColorStop(1, `rgba(200, 0, 0, ${pulseIntensity})`);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, stageW, stageH);

      if (elapsed < ANIM_DURATION) {
        requestAnimationFrame(animFrame);
      } else {
        // 연출 끝 → endRound 호출
        if (onComplete) onComplete();
      }
    }

    requestAnimationFrame(animFrame);
  }

  function endRound() {
    running = false;
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    Effects.stopBGM();

    // 부화 연출 후 결과 화면
    setTimeout(() => {
      if (currentRound >= TOTAL_ROUNDS) {
        if (onGameEnd) onGameEnd(players);
      } else {
        if (onRoundEnd) onRoundEnd(currentRound, players);
      }

      // _roundHatched 플래그 초기화
      for (const p of players) {
        p._roundHatched = false;
      }
    }, 2800);
  }

  function stop() {
    running = false;
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    Effects.stopBGM();
  }

  function reset() {
    stop();
    players = [];
    eggs = [];
    itemSpots = [];
    hatchParticles = [];
    currentRound = 1;
  }

  function getPlayers() { return players; }
  function getCurrentRound() { return currentRound; }

  return {
    init,
    startRound,
    stop,
    reset,
    getPlayers,
    getCurrentRound,
    TOTAL_ROUNDS
  };
})();
