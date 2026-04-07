/* ===========================
   player.js - 플레이어 클래스
   =========================== */

const PLAYER_COLORS = [
  '#e94560', '#53d8fb', '#4ecca3', '#ffd700', '#ff6b6b',
  '#a29bfe', '#fd79a8', '#00cec9', '#fab1a0', '#81ecec',
  '#74b9ff', '#55efc4', '#fdcb6e', '#e17055', '#6c5ce7',
  '#00b894', '#e84393', '#0984e3', '#d63031', '#636e72'
];

const PLAYER_NAMES = [
  '용사', '마법사', '도적', '기사', '궁수',
  '성직자', '음유시인', '대장장이', '연금술사', '드루이드',
  '광전사', '현자', '해적', '닌자', '사무라이',
  '마술사', '요정', '거인', '유령', '아이'
];

class Player {
  constructor(id, x, y, isHuman = false) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.isHuman = isHuman;
    this.radius = 30;
    this.speed = 1.8;
    this.baseSpeed = 1.8;
    this.color = PLAYER_COLORS[id % PLAYER_COLORS.length];
    this.name = PLAYER_NAMES[id % PLAYER_NAMES.length];

    // 알 관련
    this.eggs = [];  // 보유 중인 egg 참조 배열
    this.totalEggTime = 0;  // 알 보유 총 시간 (ms)
    this.hatchCount = 0;  // 부화 횟수
    this.itemsCollected = 0;  // 아이템 획득 횟수

    // 상태
    this.stunned = false;
    this.stunTimer = 0;
    this.speedBoosted = false;
    this.speedBoostTimer = 0;
    this.hasShield = false;
    this.shieldTimer = 0;
    this.isReversed = false;
    this.reverseTimer = 0;

    // AI
    this.aiDirX = 0;
    this.aiDirY = 0;
    this.aiDirChangeTimer = 0;
    this.aiDirChangeInterval = 1500 + Math.random() * 2000;

    // 비주얼
    this.animFrame = 0;
    this.animTimer = 0;
    this.emote = null;
    this.emoteTimer = 0;
    this.bobOffset = Math.random() * Math.PI * 2;

    // 파티클 트레일
    this.trail = [];
  }

  get hasEgg() {
    return this.eggs.length > 0;
  }

  update(dt, stageW, stageH, allPlayers) {
    const dtSec = dt / 1000;

    // 이모트 타이머
    if (this.emote && this.emoteTimer > 0) {
      this.emoteTimer -= dt;
      if (this.emoteTimer <= 0) this.emote = null;
    }

    // 스턴 처리
    if (this.stunned) {
      this.stunTimer -= dt;
      if (this.stunTimer <= 0) {
        this.stunned = false;
        this.stunTimer = 0;
      }
      this.animTimer += dt;
      if (this.animTimer > 200) {
        this.animFrame = (this.animFrame + 1) % 2;
        this.animTimer = 0;
      }
      return;
    }

    // 아이템 타이머
    if (this.speedBoosted) {
      this.speedBoostTimer -= dt;
      if (this.speedBoostTimer <= 0) {
        this.speedBoosted = false;
        this.speed = this.baseSpeed;
      }
    }

    if (this.hasShield) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) {
        this.hasShield = false;
      }
    }

    if (this.isReversed) {
      this.reverseTimer -= dt;
      if (this.reverseTimer <= 0) {
        this.isReversed = false;
        if (this.isHuman) Input.setReversed(false);
      }
    }

    // 알 보유 시간 추적
    if (this.hasEgg) {
      this.totalEggTime += dt;
    }

    // 이동
    let dx = 0, dy = 0;

    if (this.isHuman) {
      const dir = Input.getDirection();
      dx = dir.x;
      dy = dir.y;
    } else {
      // AI: 랜덤 이동
      this.aiDirChangeTimer -= dt;
      if (this.aiDirChangeTimer <= 0) {
        this.changeAIDirection(stageW, stageH, allPlayers);
        this.aiDirChangeTimer = this.aiDirChangeInterval;
        this.aiDirChangeInterval = 1500 + Math.random() * 2000;
      }
      dx = this.aiDirX;
      dy = this.aiDirY;
    }

    const currentSpeed = this.speed * 60;
    this.x += dx * currentSpeed * dtSec;
    this.y += dy * currentSpeed * dtSec;

    // 벽 충돌
    const margin = this.radius;
    if (this.x < margin) { this.x = margin; this.aiDirX = Math.abs(this.aiDirX); }
    if (this.x > stageW - margin) { this.x = stageW - margin; this.aiDirX = -Math.abs(this.aiDirX); }
    if (this.y < margin) { this.y = margin; this.aiDirY = Math.abs(this.aiDirY); }
    if (this.y > stageH - margin) { this.y = stageH - margin; this.aiDirY = -Math.abs(this.aiDirY); }

    // 애니메이션
    this.animTimer += dt;
    if (this.animTimer > 250) {
      this.animFrame = (this.animFrame + 1) % 4;
      this.animTimer = 0;
    }

    // 트레일
    if (this.speedBoosted && Math.random() > 0.5) {
      this.trail.push({ x: this.x, y: this.y, alpha: 0.5, life: 300 });
    }
    this.trail = this.trail.filter(t => {
      t.life -= dt;
      t.alpha = Math.max(0, t.life / 300 * 0.5);
      return t.life > 0;
    });
  }

  changeAIDirection(stageW, stageH, allPlayers) {
    // 벽에 가까우면 중앙으로 향하도록
    const cx = stageW / 2, cy = stageH / 2;
    const distToCenter = Math.sqrt((this.x - cx) ** 2 + (this.y - cy) ** 2);
    const maxDist = Math.min(stageW, stageH) * 0.4;

    if (distToCenter > maxDist) {
      // 중앙 쪽으로
      const angle = Math.atan2(cy - this.y, cx - this.x) + (Math.random() - 0.5) * 1.5;
      this.aiDirX = Math.cos(angle) * 0.6;
      this.aiDirY = Math.sin(angle) * 0.6;
    } else {
      // 랜덤 방향
      const angle = Math.random() * Math.PI * 2;
      this.aiDirX = Math.cos(angle) * (0.3 + Math.random() * 0.4);
      this.aiDirY = Math.sin(angle) * (0.3 + Math.random() * 0.4);
    }

    // 알을 가진 AI는 다른 플레이어에게 다가가려고 시도
    if (this.hasEgg && allPlayers) {
      let nearestDist = Infinity;
      let nearestPlayer = null;
      for (const p of allPlayers) {
        if (p === this || p.stunned) continue;
        const d = Math.sqrt((p.x - this.x) ** 2 + (p.y - this.y) ** 2);
        if (d < nearestDist) {
          nearestDist = d;
          nearestPlayer = p;
        }
      }
      if (nearestPlayer && nearestDist < 200) {
        const angle = Math.atan2(nearestPlayer.y - this.y, nearestPlayer.x - this.x);
        this.aiDirX = Math.cos(angle) * 0.7;
        this.aiDirY = Math.sin(angle) * 0.7;
      }
    }
  }

  applyStun(durationMs = 3000) {
    this.stunned = true;
    this.stunTimer = durationMs;
  }

  applySpeedBoost(durationMs = 8000) {
    this.speedBoosted = true;
    this.speed = this.baseSpeed * 2;
    this.speedBoostTimer = durationMs;
    this.itemsCollected++;
  }

  applyShield(durationMs = 10000) {
    this.hasShield = true;
    this.shieldTimer = durationMs;
    this.itemsCollected++;
  }

  applyReverse(durationMs = 15000) {
    this.isReversed = true;
    this.reverseTimer = durationMs;
    if (this.isHuman) Input.setReversed(true);
    this.itemsCollected++;
  }

  showEmote(emote, duration = 2000) {
    this.emote = emote;
    this.emoteTimer = duration;
  }

  draw(ctx, cameraX, cameraY) {
    const sx = this.x - cameraX;
    const sy = this.y - cameraY;

    // 트레일
    for (const t of this.trail) {
      ctx.globalAlpha = t.alpha;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(t.x - cameraX, t.y - cameraY, this.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const bobY = Math.sin((Date.now() / 400) + this.bobOffset) * 2;

    // 알 보유자 글로우
    if (this.hasEgg) {
      ctx.save();
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 20 + Math.sin(Date.now() / 200) * 10;
      ctx.beginPath();
      ctx.arc(sx, sy + bobY, this.radius + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 0, 0, 0.15)';
      ctx.fill();
      ctx.restore();
    }

    // 실드 이펙트
    if (this.hasShield) {
      ctx.save();
      ctx.strokeStyle = `rgba(83, 216, 251, ${0.4 + Math.sin(Date.now() / 300) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -Date.now() / 50;
      ctx.beginPath();
      ctx.arc(sx, sy + bobY, this.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 메인 바디 (범퍼카 스타일 원형)
    ctx.save();

    // 스턴 시 깜빡임
    if (this.stunned && Math.floor(Date.now() / 150) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // 바디 외곽
    ctx.beginPath();
    ctx.arc(sx, sy + bobY, this.radius, 0, Math.PI * 2);
    const bodyGrad = ctx.createRadialGradient(sx - 4, sy + bobY - 4, 2, sx, sy + bobY, this.radius);
    bodyGrad.addColorStop(0, this.lightenColor(this.color, 40));
    bodyGrad.addColorStop(0.7, this.color);
    bodyGrad.addColorStop(1, this.darkenColor(this.color, 40));
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // 범퍼카 테두리
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.darkenColor(this.color, 60);
    ctx.stroke();

    // 눈
    const eyeOffsetX = 9;
    const eyeY = sy + bobY - 5;

    // 흰자
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(sx - eyeOffsetX, eyeY, 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(sx + eyeOffsetX, eyeY, 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 눈동자
    ctx.fillStyle = '#222';
    const pupilBounce = this.stunned ? (Math.random() - 0.5) * 4 : 0;
    ctx.beginPath();
    ctx.arc(sx - eyeOffsetX + pupilBounce, eyeY + 1, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + eyeOffsetX + pupilBounce, eyeY + 1, 3, 0, Math.PI * 2);
    ctx.fill();

    // 입
    if (this.stunned) {
      // 놀란 입
      ctx.beginPath();
      ctx.arc(sx, sy + bobY + 10, 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (this.hasEgg) {
      // 걱정하는 입
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy + bobY + 13);
      ctx.quadraticCurveTo(sx, sy + bobY + 7, sx + 6, sy + bobY + 13);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // 평범한 웃는 입
      ctx.beginPath();
      ctx.arc(sx, sy + bobY + 8, 6, 0.1, Math.PI - 0.1);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();

    // (알 표시는 egg.js의 drawAbovePlayer에서 처리)

    // 아이템 효과 표시
    if (this.speedBoosted) {
      ctx.font = '10px serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', sx + this.radius + 5, sy + bobY - 5);
    }
    if (this.isReversed) {
      ctx.font = '10px serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔄', sx - this.radius - 5, sy + bobY - 5);
    }

    // 이모트
    if (this.emote) {
      ctx.font = '20px serif';
      ctx.textAlign = 'center';
      const emoteY = sy + bobY - this.radius - 28;
      ctx.fillText(this.emote, sx, emoteY);
    }

    // 이름 (플레이어만)
    if (this.isHuman) {
      ctx.font = '8px "Press Start 2P"';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd700';
      ctx.fillText('▼ YOU', sx, sy + bobY + this.radius + 14);
    }
  }

  lightenColor(hex, amount) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (num >> 16) + amount);
    const g = Math.min(255, ((num >> 8) & 0x00FF) + amount);
    const b = Math.min(255, (num & 0x0000FF) + amount);
    return `rgb(${r},${g},${b})`;
  }

  darkenColor(hex, amount) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, (num >> 16) - amount);
    const g = Math.max(0, ((num >> 8) & 0x00FF) - amount);
    const b = Math.max(0, (num & 0x0000FF) - amount);
    return `rgb(${r},${g},${b})`;
  }

  resetRoundStats() {
    // 라운드별 초기화 (누적 통계는 유지)
    this.stunned = false;
    this.stunTimer = 0;
    this.speedBoosted = false;
    this.speedBoostTimer = 0;
    this.speed = this.baseSpeed;
    this.hasShield = false;
    this.shieldTimer = 0;
    this.isReversed = false;
    this.reverseTimer = 0;
    this.eggs = [];
    this.emote = null;
    this.trail = [];
    if (this.isHuman) Input.setReversed(false);
  }
}
