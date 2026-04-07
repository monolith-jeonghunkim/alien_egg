/* ===========================
   egg.js - 알 & 에일리언 시스템
   =========================== */

class Egg {
  constructor(id, owner) {
    this.id = id;
    this.owner = owner;       // Player 참조
    this.hatchTimer = 30000;  // 30초 부화
    this.hatched = false;
    this.hatching = false;    // 부화 애니메이션 중
    this.hatchAnimTimer = 0;

    // 비주얼
    this.wobble = 0;
    this.wobbleSpeed = 2 + Math.random();

    // 소유자의 eggs 배열에 추가
    if (owner) {
      owner.eggs.push(this);
    }
  }

  update(dt) {
    if (this.hatched) return;

    this.hatchTimer -= dt;
    this.wobble += dt / 1000 * this.wobbleSpeed;

    // 부화 임박 (마지막 5초) - 더 격렬한 흔들림
    if (this.hatchTimer < 5000 && this.hatchTimer > 0) {
      this.wobbleSpeed = 8 + (5000 - this.hatchTimer) / 500;
    }

    // 부화!
    if (this.hatchTimer <= 0 && !this.hatched) {
      this.hatched = true;
      this.hatching = true;
      this.hatchAnimTimer = 2500;  // 부화 연출 시간
      return true;  // 부화 이벤트 발생
    }

    return false;
  }

  transferTo(newOwner) {
    // 이전 소유자에서 제거
    if (this.owner) {
      const idx = this.owner.eggs.indexOf(this);
      if (idx !== -1) this.owner.eggs.splice(idx, 1);
    }
    // 새 소유자에 추가
    this.owner = newOwner;
    if (newOwner) {
      newOwner.eggs.push(this);
    }
  }

  getRemainingSeconds() {
    return Math.max(0, Math.ceil(this.hatchTimer / 1000));
  }

  getProgress() {
    return 1 - Math.max(0, this.hatchTimer / 30000);
  }

  // 머리 위에 알 + 타이머 표시 (궤도 없이 고정)
  drawAbovePlayer(ctx, px, py) {
    if (this.hatched) return;

    const eggRadius = 12;
    const eggX = px;
    const eggY = py - 46;  // 큰 플레이어 머리 위 고정 위치

    // 흔들림
    const wobbleOffset = Math.sin(this.wobble) * (this.hatchTimer < 5000 ? 5 : 2);

    ctx.save();
    ctx.translate(eggX + wobbleOffset, eggY);

    // 부화 임박 글로우
    if (this.hatchTimer < 10000) {
      const intensity = (10000 - this.hatchTimer) / 10000;
      ctx.shadowColor = `rgba(255, 0, 0, ${intensity})`;
      ctx.shadowBlur = 12 + intensity * 18;
    }

    // 알 몸체
    const eggGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, eggRadius);
    if (this.hatchTimer < 5000) {
      // 부화 임박: 빨간 빛
      eggGrad.addColorStop(0, '#ff8888');
      eggGrad.addColorStop(0.6, '#cc4444');
      eggGrad.addColorStop(1, '#881111');
    } else if (this.hatchTimer < 15000) {
      // 중간: 주황색
      eggGrad.addColorStop(0, '#ffe0b0');
      eggGrad.addColorStop(0.5, '#f0c080');
      eggGrad.addColorStop(1, '#cc9050');
    } else {
      // 평상시
      eggGrad.addColorStop(0, '#fffde8');
      eggGrad.addColorStop(0.5, '#f5e6ca');
      eggGrad.addColorStop(1, '#d4b896');
    }

    ctx.beginPath();
    ctx.ellipse(0, 0, eggRadius * 0.8, eggRadius, 0, 0, Math.PI * 2);
    ctx.fillStyle = eggGrad;
    ctx.fill();
    ctx.strokeStyle = this.hatchTimer < 5000 ? '#ff3333' : '#b89a70';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 부화 임박 시 균열 표시
    if (this.hatchTimer < 8000) {
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, -eggRadius * 0.3);
      ctx.lineTo(1, 0);
      ctx.lineTo(-1, eggRadius * 0.3);
      ctx.stroke();

      if (this.hatchTimer < 4000) {
        ctx.beginPath();
        ctx.moveTo(2, -eggRadius * 0.5);
        ctx.lineTo(-1, -eggRadius * 0.1);
        ctx.lineTo(3, eggRadius * 0.2);
        ctx.stroke();
      }
    }

    ctx.restore();

    // 타이머 표시 (알 위에 큰 글자로)
    const remaining = this.getRemainingSeconds();
    ctx.font = '8px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    if (this.hatchTimer < 5000) {
      ctx.fillStyle = '#ff2222';
    } else if (this.hatchTimer < 10000) {
      ctx.fillStyle = '#ff8800';
    } else {
      ctx.fillStyle = '#ffcc00';
    }
    ctx.fillText(`${remaining}s`, eggX + wobbleOffset, eggY - eggRadius - 3);

    // 부화 프로그래스 바 (알 아래)
    const barW = 24;
    const barH = 3;
    const barX = eggX - barW / 2;
    const barY = eggY + eggRadius + 3;
    const progress = this.getProgress();

    // 배경
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(barX, barY, barW, barH);

    // 프로그래스
    let barColor;
    if (progress > 0.83) barColor = '#ff2222';
    else if (progress > 0.66) barColor = '#ff8800';
    else barColor = '#44cc44';
    ctx.fillStyle = barColor;
    ctx.fillRect(barX, barY, barW * progress, barH);

    // 테두리
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(barX, barY, barW, barH);
  }
}

// 에일리언 부화 파티클
class HatchParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 6;
    this.vy = (Math.random() - 0.5) * 6 - 2;
    this.life = 800 + Math.random() * 500;
    this.maxLife = this.life;
    this.size = 3 + Math.random() * 4;
    this.color = Math.random() > 0.5 ? '#ff4444' : '#ffaa00';
  }

  update(dt) {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1;  // 중력
    this.life -= dt;
  }

  draw(ctx, camX, camY) {
    if (this.life <= 0) return;
    const alpha = this.life / this.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x - camX - this.size / 2, this.y - camY - this.size / 2, this.size, this.size);
    ctx.globalAlpha = 1;
  }

  get isDead() {
    return this.life <= 0;
  }
}
