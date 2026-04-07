/* ===========================
   item.js - 아이템 스팟 & 아이템 시스템
   =========================== */

const ITEM_TYPES = [
  {
    id: 'shield',
    name: '반사 실드',
    icon: '🛡️',
    description: '알 충돌 시 반사!',
    color: '#53d8fb',
    apply: (player) => player.applyShield(10000)
  },
  {
    id: 'speed',
    name: '스피드 부스트',
    icon: '⚡',
    description: '속도 2배!',
    color: '#ffd700',
    apply: (player) => player.applySpeedBoost(8000)
  },
  {
    id: 'curse_egg',
    name: '저주의 아기',
    icon: '👶',
    description: '아기가 한 명 더 생겼다...',
    color: '#e94560',
    apply: null  // game.js에서 별도 처리
  },
  {
    id: 'reverse',
    name: '리버스',
    icon: '🔄',
    description: '조작이 반대로!',
    color: '#a29bfe',
    apply: (player) => player.applyReverse(15000)
  }
];

class ItemSpot {
  constructor(x, y, id) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = 24;
    this.active = true;
    this.cooldown = 0;
    this.cooldownMax = 8000;  // 아이템 획득 후 재생성 시간

    // 플레이어 체류 추적
    this.playerInside = null;
    this.stayTimer = 0;
    this.stayRequired = 1500;  // 1.5초 체류 필요

    // 비주얼
    this.pulsePhase = Math.random() * Math.PI * 2;
    this.particles = [];
    this.glowIntensity = 0;
  }

  update(dt, players) {
    // 쿨다운 처리
    if (!this.active) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.active = true;
        this.cooldown = 0;
      }
      return null;
    }

    this.pulsePhase += dt / 500;
    this.glowIntensity = 0.5 + Math.sin(this.pulsePhase) * 0.3;

    // 파티클 업데이트
    if (Math.random() > 0.85) {
      this.particles.push({
        x: this.x + (Math.random() - 0.5) * this.radius * 2,
        y: this.y + (Math.random() - 0.5) * this.radius * 2,
        vy: -0.3 - Math.random() * 0.5,
        life: 1000,
        maxLife: 1000,
        size: 2 + Math.random() * 2
      });
    }
    this.particles = this.particles.filter(p => {
      p.y += p.vy;
      p.life -= dt;
      return p.life > 0;
    });

    // 플레이어 체류 감지
    let playerFound = null;
    for (const player of players) {
      if (player.stunned) continue;
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < this.radius + player.radius) {
        playerFound = player;
        break;
      }
    }

    if (playerFound) {
      if (this.playerInside === playerFound) {
        this.stayTimer += dt;
        if (this.stayTimer >= this.stayRequired) {
          // 아이템 획득!
          const item = this.giveRandomItem(playerFound);
          this.active = false;
          this.cooldown = this.cooldownMax;
          this.stayTimer = 0;
          this.playerInside = null;
          return { player: playerFound, item: item };
        }
      } else {
        this.playerInside = playerFound;
        this.stayTimer = 0;
      }
    } else {
      this.playerInside = null;
      this.stayTimer = 0;
    }

    return null;
  }

  giveRandomItem(player) {
    const itemType = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
    if (itemType.apply) {
      itemType.apply(player);
    }
    return itemType;
  }

  getStayProgress() {
    if (!this.playerInside || !this.active) return 0;
    return Math.min(1, this.stayTimer / this.stayRequired);
  }

  draw(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;

    if (!this.active) {
      // 비활성 - 어두운 원
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#333';
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }

    // 마법진 효과
    ctx.save();

    // 외곽 글로우
    ctx.shadowColor = '#a29bfe';
    ctx.shadowBlur = 15 + Math.sin(this.pulsePhase) * 8;

    // 바닥 원
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
    const spotGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, this.radius);
    spotGrad.addColorStop(0, `rgba(162, 155, 254, ${this.glowIntensity * 0.4})`);
    spotGrad.addColorStop(0.5, `rgba(108, 92, 231, ${this.glowIntensity * 0.25})`);
    spotGrad.addColorStop(1, 'rgba(108, 92, 231, 0)');
    ctx.fillStyle = spotGrad;
    ctx.fill();

    // 마법진 원형 테두리
    ctx.strokeStyle = `rgba(162, 155, 254, ${this.glowIntensity})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -Date.now() / 100;
    ctx.beginPath();
    ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 내부 회전 심볼
    ctx.setLineDash([]);
    const rotAngle = Date.now() / 1000;
    for (let i = 0; i < 4; i++) {
      const a = rotAngle + (i * Math.PI / 2);
      const ix = sx + Math.cos(a) * (this.radius * 0.6);
      const iy = sy + Math.sin(a) * (this.radius * 0.6);
      ctx.fillStyle = `rgba(255, 255, 255, ${this.glowIntensity * 0.6})`;
      ctx.fillRect(ix - 1.5, iy - 1.5, 3, 3);
    }

    ctx.restore();

    // 파티클
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha * 0.6;
      ctx.fillStyle = '#d4a6ff';
      ctx.fillRect(p.x - camX - p.size / 2, p.y - camY - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 체류 프로그래스 바
    const progress = this.getStayProgress();
    if (progress > 0) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, this.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
    }

    // 아이콘
    ctx.font = '16px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨', sx, sy);
  }
}
