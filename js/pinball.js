(function () {
  window.WokDiner = window.WokDiner || {};

  // 古早味夜市彈珠台（滿 7 晚觸發，免費無限重玩，點亮 3 格或靈感達 200 分即可解鎖本週新菜！）
  class PinballGame {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.callbacks = callbacks || {};

      this.bgImg = new Image();
      this.bgReady = false;
      this.bgImg.onload = () => { this.bgReady = true; };
      this.bgImg.src = './assets/bg_pinball_nightmarket.jpg';

      this.slotImgs = new Map();
      this.running = false;
      this.rafId = null;
      this.lastTime = 0;

      // 遊戲狀態
      this.weekNum = 1;
      this.targetScore = 200;
      this.targetSlots = 3;
      this.maxMarbles = 5;
      this.marblesLeft = 5;
      this.score = 0;
      this.litSlots = []; // boolean[7]
      this.phase = 'ready'; // 'ready' | 'charging' | 'flying' | 'won' | 'failed'
      this.power = 0;
      this.powerDir = 1;
      this.tickAccum = 0;
      this.roundLocked = false;
      this.lastResult = null;
      this.currentTargetRecipe = null;
      this.auntieText = '長按右下方拉桿控力道，彈出 5 顆彈珠吧！';

      // 物理彈珠（標準化盤面座標 u ∈ [0, 1], v ∈ [0, 1]）
      // u: 0=左木邊緣, 0.875=發射道分隔牆, 1.0=右木邊緣
      // v: 0=頂部拱門最高點, 0.82=進入下方 7 格食材槽位, 1.0=槽位底部
      this.laneDividerU = 0.875;
      this.ball = null;
      this.trail = [];
      this.particles = [];
      this.floatTexts = [];
      this.flashSlotIdx = -1;
      this.flashSlotTimer = 0;
      this.lastChargeTick = 0;

      // 彈珠顏色（復古台味玻璃珠）
      this.marbleColors = ['#e11d48', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];

      // 預建錯落木釘與 3 顆金色加分星釘（避開右側發射道）
      this.pegs = this._buildPegs();
      this._preloadSlotImages();
      this._bindEvents();
    }

    _preloadSlotImages() {
      const slots = window.WokDiner.Data.PINBALL_SLOTS || [];
      slots.forEach((s) => {
        if (!s.img) return;
        const img = new Image();
        img.src = s.img;
        this.slotImgs.set(s.id, img);
      });
    }

    _buildPegs() {
      const pegs = [];
      const rows = [
        { v: 0.21, count: 5, uMin: 0.16, uMax: 0.72, gold: [] },
        { v: 0.30, count: 6, uMin: 0.10, uMax: 0.78, gold: [2] },
        { v: 0.39, count: 5, uMin: 0.16, uMax: 0.72, gold: [] },
        { v: 0.48, count: 6, uMin: 0.10, uMax: 0.78, gold: [1, 4] },
        { v: 0.57, count: 5, uMin: 0.15, uMax: 0.73, gold: [] },
        { v: 0.66, count: 6, uMin: 0.09, uMax: 0.79, gold: [] }
      ];
      rows.forEach((row) => {
        for (let i = 0; i < row.count; i++) {
          const t = row.count === 1 ? 0.5 : i / (row.count - 1);
          pegs.push({
            u: row.uMin + (row.uMax - row.uMin) * t,
            v: row.v,
            r: 0.017,
            isGold: row.gold.includes(i),
            hitFlash: 0
          });
        }
      });
      return pegs;
    }

    _bindEvents() {
      const launchBtn = document.getElementById('btn-pb-launch');
      if (launchBtn) {
        const startCharge = (e) => {
          e.preventDefault();
          if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
          this.startCharging();
        };
        const releaseCharge = (e) => {
          e.preventDefault();
          this.releaseMarble();
        };
        launchBtn.addEventListener('pointerdown', startCharge);
        window.addEventListener('pointerup', () => {
          if (this.running && this.phase === 'charging') this.releaseMarble();
        });
        launchBtn.addEventListener('pointercancel', releaseCharge);
      }

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', (e) => {
          if (!this.running || this.phase !== 'ready') return;
          const rect = this.canvas.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const py = e.clientY - rect.top;
          if (px > rect.width * 0.65 && py > rect.height * 0.55) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
            this.startCharging();
          }
        });
      }

      const backBtn = document.getElementById('btn-pb-back');
      if (backBtn) {
        backBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.close();
          if (this.callbacks.onClose) this.callbacks.onClose();
        });
      }

      const retryBtn = document.getElementById('btn-pb-retry');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.resetRound();
        });
      }

      const claimBtn = document.getElementById('btn-pb-claim');
      if (claimBtn) {
        claimBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
          const res = this.lastResult;
          this.close();
          if (this.callbacks.onWinClaimed) this.callbacks.onWinClaimed(res);
        });
      }

      const failCloseBtn = document.getElementById('btn-pb-fail-close');
      if (failCloseBtn) {
        failCloseBtn.addEventListener('click', () => {
          this.close();
          if (this.callbacks.onClose) this.callbacks.onClose();
        });
      }
    }

    open(weekNum) {
      this.weekNum = weekNum || Math.max(1, Math.floor((window.WokDiner.State.save.night || 7) / 7));
      const overlay = document.getElementById('pinball-overlay');
      if (overlay) overlay.classList.add('active');
      this.running = true;
      this.resetRound();
      this.resize();
      this.lastTime = performance.now();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.033, Math.max(0.004, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.update(dt, now);
        this.render(now);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    close() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      const overlay = document.getElementById('pinball-overlay');
      if (overlay) overlay.classList.remove('active');
    }

    resetRound() {
      const slotCount = (window.WokDiner.Data.PINBALL_SLOTS || []).length || 7;
      this.marblesLeft = this.maxMarbles;
      this.score = 0;
      this.litSlots = Array(slotCount).fill(false);
      this.phase = 'ready';
      this.power = 0;
      this.powerDir = 1;
      this.ball = null;
      this.trail = [];
      this.particles = [];
      this.floatTexts = [];
      this.flashSlotIdx = -1;
      this.flashSlotTimer = 0;
      this.roundLocked = false;
      this.lastResult = null;
      this.currentTargetRecipe = window.WokDiner.State.getNextPinballRecipe();
      this.auntieText = '長按右下「發射！」控力道，點亮 3 格或達 200 分就過關！';
      this._hideResultCard();
      this._syncHud();
    }

    startCharging() {
      if (this.phase !== 'ready' || this.marblesLeft <= 0) return;
      this.phase = 'charging';
      this.power = 0.08;
      this.powerDir = 1;
      this.lastChargeTick = 0;
      this.auntieText = '抓好力道～放開手指彈射！';
      this._syncHud();
    }

    releaseMarble() {
      if (this.phase !== 'charging') return;
      const p = Math.max(0.28, Math.min(1.0, this.power));
      this.marblesLeft -= 1;
      this.phase = 'flying';
      const color = this.marbleColors[(this.maxMarbles - this.marblesLeft - 1) % this.marbleColors.length];
      this.ball = {
        u: 0.935,
        v: 0.78,
        vu: 0,
        vv: -(1.42 + p * 0.72), // 在發射道向上衝出拱門
        inLane: true,
        r: 0.025,
        color,
        stuckTime: 0,
        spin: 0,
        launchPower: p
      };
      this.trail = [];
      if (window.WokDiner.Audio && window.WokDiner.Audio.pinballLaunch) {
        window.WokDiner.Audio.pinballLaunch(p);
      }
      this._syncHud();
    }

    _getLitCount() {
      return this.litSlots.filter(Boolean).length;
    }

    _syncHud() {
      const litCount = this._getLitCount();
      const nextRecipe = this.currentTargetRecipe;
      const missionTitle = document.getElementById('pb-mission-title');
      if (missionTitle) {
        missionTitle.textContent = nextRecipe
          ? `【第 ${this.weekNum} 週新菜：${nextRecipe.name}】點亮 3 格或達 ${this.targetScore} 分`
          : `【第 ${this.weekNum} 週慶典挑戰】點亮 3 格或達 ${this.targetScore} 分`;
      }
      const orbsEl = document.getElementById('pb-slot-orbs');
      if (orbsEl) {
        let html = '';
        for (let i = 0; i < this.targetSlots; i++) {
          html += `<span class="pb-orb ${i < litCount ? 'lit' : ''}"></span>`;
        }
        orbsEl.innerHTML = html;
      }
      const litTxt = document.getElementById('pb-lit-text');
      if (litTxt) litTxt.textContent = `已點亮：${litCount} / ${this.targetSlots}`;
      const scoreTxt = document.getElementById('pb-score-text');
      if (scoreTxt) scoreTxt.textContent = `靈感：${this.score} / ${this.targetScore} 分`;

      const bubble = document.getElementById('pb-auntie-bubble');
      if (bubble) bubble.textContent = this.auntieText;

      const btn = document.getElementById('btn-pb-launch');
      if (btn) {
        const disabled = this.phase !== 'ready' && this.phase !== 'charging';
        btn.disabled = disabled;
        btn.classList.toggle('is-charging', this.phase === 'charging');
        const mainSpan = btn.querySelector('.pb-btn-main');
        const subSpan = btn.querySelector('.pb-btn-sub');
        if (mainSpan) {
          mainSpan.textContent = this.phase === 'charging' ? '放開彈射！' : (this.phase === 'flying' ? '滾動中…' : '長按發射！');
        }
        if (subSpan) {
          subSpan.textContent = `剩餘 ${this.marblesLeft} 顆`;
        }
      }
    }

    _showResultCard(won, winRes) {
      const card = document.getElementById('pb-result-card');
      const winBox = document.getElementById('pb-result-win');
      const failBox = document.getElementById('pb-result-fail');
      if (!card || !winBox || !failBox) return;

      card.classList.remove('hidden');
      winBox.classList.toggle('hidden', !won);
      failBox.classList.toggle('hidden', won);

      if (won && winRes) {
        const img = document.getElementById('pb-win-img');
        const title = document.getElementById('pb-win-title');
        const sub = document.getElementById('pb-win-sub');
        const tip = document.getElementById('pb-win-tip');
        if (winRes.recipe) {
          if (img) {
            img.src = winRes.recipe.dishImg;
            img.style.display = 'block';
          }
          if (title) title.textContent = `解鎖每週新菜「${winRes.recipe.name}」！`;
          if (sub) sub.textContent = `售價 NT$ ${winRes.recipe.price} ＋ 稀有鑽石 💎 +${winRes.bonusGems}`;
          if (tip) tip.textContent = winRes.recipe.tip || '今晚營業就能看到客人點這道新菜囉！';
        } else {
          if (img) img.style.display = 'none';
          if (title) title.textContent = '週年靈感大豐收！';
          if (sub) sub.textContent = `已集齊全部每週新菜！獎勵 NT$ ${winRes.bonusCash} ＋ 💎 +${winRes.bonusGems}`;
          if (tip) tip.textContent = '老闆娘手藝越來越高深，巷口客人天天排隊期待！';
        }
      } else {
        const failInfo = document.getElementById('pb-fail-info');
        if (failInfo) {
          failInfo.textContent = `這局點亮了 ${this._getLitCount()}/3 格・靈感 ${this.score}/${this.targetScore} 分`;
        }
      }
    }

    _hideResultCard() {
      const card = document.getElementById('pb-result-card');
      if (card) card.classList.add('hidden');
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(420, Math.round(rect.height));
      if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
      }
      this.w = w;
      this.h = h;
      this.dpr = dpr;
    }

    _getImgRect() {
      // bg_pinball_nightmarket.jpg 為 864×1152 (3:4)，用 cover 鋪滿但保留中央彈珠台視野
      const iw = 864, ih = 1152;
      const scale = Math.max(this.w / iw, this.h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.w - dw) * 0.5;
      const dy = (this.h - dh) * 0.5;
      return { dx, dy, dw, dh, scale };
    }

    // 將盤面邏輯座標 (u, v) 映射到畫布真實像素座標（配合原圖木框透視梯形）
    _uvToXY(u, v) {
      const r = this._getImgRect();
      // 上緣（v=0）：左 0.252, 右 0.752, y=0.360
      // 槽位上緣（v=0.81）：左 0.095, 右 0.905, y=0.720
      // 槽位底緣（v=1.0）：左 0.056, 右 0.946, y=0.858
      const vc = Math.max(-0.08, Math.min(1.08, v));
      const leftX = vc <= 0.81
        ? 0.252 + (0.095 - 0.252) * (vc / 0.81)
        : 0.095 + (0.056 - 0.095) * ((vc - 0.81) / 0.19);
      const rightX = vc <= 0.81
        ? 0.752 + (0.905 - 0.752) * (vc / 0.81)
        : 0.905 + (0.946 - 0.905) * ((vc - 0.81) / 0.19);
      const topY = 0.360;
      const slotTopY = 0.720;
      const botY = 0.858;
      const ny = vc <= 0.81
        ? topY + (slotTopY - topY) * (vc / 0.81)
        : slotTopY + (botY - slotTopY) * ((vc - 0.81) / 0.19);
      const nx = leftX + (rightX - leftX) * u;
      return {
        x: r.dx + nx * r.dw,
        y: r.dy + ny * r.dh,
        scale: r.scale * (0.72 + vc * 0.38)
      };
    }

    _spawnSpark(u, v, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.08 + Math.random() * 0.25;
        this.particles.push({
          u, v,
          vu: Math.cos(ang) * spd,
          vv: Math.sin(ang) * spd - 0.06,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
          r: 2.2 + Math.random() * 2.5
        });
      }
    }

    _addFloatText(u, v, text, color) {
      this.floatTexts.push({ u, v, text, color, life: 1.25 });
    }

    update(dt, now) {
      if (this.flashSlotTimer > 0) this.flashSlotTimer = Math.max(0, this.flashSlotTimer - dt);

      // 更新木釘閃光
      this.pegs.forEach((p) => {
        if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 3.5);
      });

      // 更新粒子與飄字
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.u += pt.vu * dt;
        pt.v += pt.vv * dt;
        pt.vv += 0.35 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.v -= 0.09 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      if (this.phase === 'charging') {
        this.power += this.powerDir * dt * 1.15;
        if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
        if (this.power <= 0.1) { this.power = 0.1; this.powerDir = 1; }
        if (now - this.lastChargeTick > 95) {
          this.lastChargeTick = now;
          if (window.WokDiner.Audio && window.WokDiner.Audio.pinballTick) {
            window.WokDiner.Audio.pinballTick(this.power);
          }
        }
        return;
      }

      if (this.phase !== 'flying' || !this.ball) return;

      const subSteps = 3;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        this._stepBall(subDt);
        if (!this.ball) break;
      }
    }

    _stepBall(dt) {
      const b = this.ball;
      if (!b) return;

      if (b.inLane) {
        b.v += b.vv * dt;
        b.vv += 1.05 * dt; // 輕微重力減速
        this.trail.push({ u: b.u, v: b.v });
        if (this.trail.length > 14) this.trail.shift();

        // 到達頂端拱門，平滑左彎進入木釘區！
        if (b.v <= 0.115) {
          b.inLane = false;
          b.v = 0.11;
          b.u = this.laneDividerU - 0.025;
          // 根據力道決定拋進盤面左／中／右側，讓控力道真正有影響！
          const spread = (b.launchPower - 0.35) * 0.85 + (Math.random() - 0.5) * 0.24;
          b.vu = -(0.46 + Math.max(0, Math.min(0.62, spread)));
          b.vv = 0.10 + (Math.random() - 0.5) * 0.08;
        }
        return;
      }

      // 盤面主區自由彈跳物理
      b.vv += 1.18 * dt;
      b.u += b.vu * dt;
      b.v += b.vv * dt;
      b.spin += b.vu * dt * 8;

      this.trail.push({ u: b.u, v: b.v });
      if (this.trail.length > 16) this.trail.shift();

      // 頂部拱門反彈
      if (b.v < 0.07) {
        b.v = 0.07;
        b.vv = Math.abs(b.vv) * 0.62 + 0.04;
      }
      // 左邊界
      if (b.u < 0.03) {
        b.u = 0.03;
        b.vu = Math.abs(b.vu) * 0.68 + 0.04;
      }
      // 右側發射道分隔木牆
      const maxU = this.laneDividerU - b.r - 0.01;
      if (b.u > maxU) {
        b.u = maxU;
        b.vu = -Math.abs(b.vu) * 0.68 - 0.04;
      }

      // 木釘碰撞反彈
      for (const peg of this.pegs) {
        const du = b.u - peg.u;
        const dv = b.v - peg.v;
        const dist = Math.hypot(du, dv);
        const minDist = b.r + peg.r;
        if (dist < minDist && dist > 0.0001) {
          const nx = du / dist;
          const ny = dv / dist;
          b.u = peg.u + nx * (minDist + 0.002);
          b.v = peg.v + ny * (minDist + 0.002);

          const dot = b.vu * nx + b.vv * ny;
          if (dot < 0) {
            const rest = 0.64;
            b.vu = (b.vu - (1 + rest) * dot * nx) + (Math.random() - 0.5) * 0.09;
            b.vv = (b.vv - (1 + rest) * dot * ny);
            // 防止垂直水平卡死
            if (Math.abs(b.vu) < 0.04) b.vu += (Math.random() < 0.5 ? -0.07 : 0.07);
          }

          if (peg.hitFlash < 0.25) {
            peg.hitFlash = 1.0;
            if (peg.isGold) {
              this.score += 15;
              this._spawnSpark(peg.u, peg.v, '#fde047', 10);
              this._addFloatText(peg.u, peg.v - 0.02, '+15 ✨', '#fef08a');
              this._syncHud();
            } else {
              this._spawnSpark(peg.u, peg.v, '#fff7ed', 4);
            }
            if (window.WokDiner.Audio && window.WokDiner.Audio.pinballPeg) {
              window.WokDiner.Audio.pinballPeg(peg.isGold);
            }
          }
        }
      }

      // 槽位分隔柱微反彈（讓彈珠更自然落袋）
      const slotCount = 7;
      const playW = this.laneDividerU - 0.015;
      if (b.v >= 0.77 && b.v < 0.85) {
        for (let k = 1; k < slotCount; k++) {
          const divU = (playW / slotCount) * k;
          if (Math.abs(b.u - divU) < b.r * 0.8) {
            b.vu = b.u < divU ? -Math.abs(b.vu) - 0.05 : Math.abs(b.vu) + 0.05;
          }
        }
      }

      // 防卡球保險
      if (Math.hypot(b.vu, b.vv) < 0.14) {
        b.stuckTime += dt;
        if (b.stuckTime > 0.35) {
          b.vu += (Math.random() < 0.5 ? -0.18 : 0.18);
          b.vv += 0.22;
          b.stuckTime = 0;
        }
      } else {
        b.stuckTime = 0;
      }

      // 落入下方 7 格食材靈感槽位！
      if (b.v >= 0.86) {
        const idx = Math.max(0, Math.min(slotCount - 1, Math.floor((b.u / playW) * slotCount)));
        this._handleSlotLand(idx);
      }
    }

    _handleSlotLand(idx) {
      const slots = window.WokDiner.Data.PINBALL_SLOTS || [];
      const slot = slots[idx] || { name: '靈感', score: 60, color: '#fde047' };
      const wasLit = Boolean(this.litSlots[idx]);
      this.litSlots[idx] = true;

      const gain = wasLit ? Math.round(slot.score * 0.55) : slot.score;
      this.score += gain;
      this.flashSlotIdx = idx;
      this.flashSlotTimer = 0.85;

      const playW = this.laneDividerU - 0.015;
      const slotU = (playW / 7) * (idx + 0.5);
      this._spawnSpark(slotU, 0.86, slot.color, 18);
      this._addFloatText(slotU, 0.77, wasLit ? `+${gain}` : `點亮！+${gain}`, wasLit ? '#fde68a' : '#86efac');

      if (window.WokDiner.Audio && window.WokDiner.Audio.pinballSlot) {
        window.WokDiner.Audio.pinballSlot(!wasLit);
      }

      this.ball = null;
      this.trail = [];

      const litCount = this._getLitCount();
      if (litCount >= this.targetSlots || this.score >= this.targetScore) {
        // 過關解鎖本週新菜！
        this.phase = 'won';
        this.auntieText = '太厲害啦！靈光一閃～本週新菜誕生囉！';
        if (!this.roundLocked) {
          this.roundLocked = true;
          this.lastResult = window.WokDiner.State.completeWeeklyPinball(this.weekNum);
        }
        if (window.WokDiner.Audio && window.WokDiner.Audio.pinballWin) {
          window.WokDiner.Audio.pinballWin();
        }
        this._syncHud();
        window.setTimeout(() => {
          if (this.running && this.phase === 'won') {
            this._showResultCard(true, this.lastResult);
          }
        }, 550);
      } else if (this.marblesLeft <= 0) {
        // 沒湊滿 → 免費再打一局（Choice 2.A）！
        this.phase = 'failed';
        this.auntieText = '差一點點耶～沒關係，再免費打一局就中啦！';
        if (window.WokDiner.Audio && window.WokDiner.Audio.pinballFail) {
          window.WokDiner.Audio.pinballFail();
        }
        this._syncHud();
        window.setTimeout(() => {
          if (this.running && this.phase === 'failed') {
            this._showResultCard(false, null);
          }
        }, 500);
      } else {
        this.phase = 'ready';
        if (litCount === 2) {
          this.auntieText = '再點亮 1 格就解鎖本週新菜囉！加油！';
        } else {
          this.auntieText = `打中「${slot.name}」＋${gain} 分！繼續下一顆～`;
        }
        this._syncHud();
      }
    }

    render(now) {
      if (!this.ctx || !this.canvas) return;
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);

      // 深暖木色底背景
      ctx.fillStyle = '#24140b';
      ctx.fillRect(0, 0, this.w, this.h);

      const r = this._getImgRect();
      if (this.bgReady) {
        ctx.drawImage(this.bgImg, r.dx, r.dy, r.dw, r.dh);
      }

      // 1. 以暖木紋理覆蓋原圖內盤面的靜態彈珠與光軌，保留外框質感與夜市氛圍！
      this._drawCleanWoodenPlayfield(ctx);

      // 2. 繪製 7 格動態食材靈感槽位（蓋住原圖舊發光字樣）
      this._drawIngredientSlots(ctx, now);

      // 3. 繪製錯落木釘與金色加分釘
      this._drawPegs(ctx, now);

      // 4. 繪製右側彈簧拉桿與力道弧形表
      this._drawPlungerAndGauge(ctx, r);

      // 5. 繪製彈珠拖尾與玻璃彈珠
      if (this.ball) {
        this._drawBall(ctx, this.ball);
      } else if (this.phase === 'ready' && this.marblesLeft > 0) {
        // 待發射玻璃彈珠預覽
        const nextCol = this.marbleColors[(this.maxMarbles - this.marblesLeft) % this.marbleColors.length];
        this._drawStaticMarble(ctx, 0.935, 0.77, 0.025, nextCol);
      }

      // 6. 粒子與飄浮靈感加分字
      this.particles.forEach((pt) => {
        const p = this._uvToXY(pt.u, pt.v);
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pt.r * p.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      this.floatTexts.forEach((ft) => {
        const p = this._uvToXY(ft.u, ft.v);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
        ctx.font = `bold ${Math.round(14 * (0.85 + p.scale * 0.25))}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#3b1d0c';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, p.x, p.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, p.x, p.y);
        ctx.restore();
      });
    }

    _drawCleanWoodenPlayfield(ctx) {
      const tl = this._uvToXY(0.0, 0.0);
      const tr = this._uvToXY(1.0, 0.0);
      const bl = this._uvToXY(0.0, 0.82);
      const br = this._uvToXY(1.0, 0.82);

      // 主木紋底色（搭配微漸層暖光）
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y + 8);
      ctx.quadraticCurveTo((tl.x + tr.x) * 0.5, tl.y - 16, tr.x, tr.y + 8);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, tl.y, 0, bl.y);
      grad.addColorStop(0, '#a67446');
      grad.addColorStop(0.5, '#b88454');
      grad.addColorStop(1, '#9c6b3f');
      ctx.fillStyle = grad;
      ctx.fill();

      // 細緻直向木紋線條
      ctx.clip();
      ctx.strokeStyle = 'rgba(72, 42, 18, 0.14)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 16; i++) {
        const u = i / 15;
        const p0 = this._uvToXY(u, 0.0);
        const p1 = this._uvToXY(u, 0.84);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      // 柔和頂燈光暈
      const lamp = ctx.createRadialGradient(
        (tl.x + tr.x) * 0.5, tl.y + (bl.y - tl.y) * 0.35, 8,
        (tl.x + tr.x) * 0.5, tl.y + (bl.y - tl.y) * 0.35, (br.x - bl.x) * 0.55
      );
      lamp.addColorStop(0, 'rgba(255, 226, 160, 0.24)');
      lamp.addColorStop(1, 'rgba(42, 22, 10, 0.22)');
      ctx.fillStyle = lamp;
      ctx.fillRect(bl.x - 10, tl.y - 20, br.x - bl.x + 20, bl.y - tl.y + 30);

      // 發射道內側分隔木條
      const dTop = this._uvToXY(this.laneDividerU, 0.18);
      const dBot = this._uvToXY(this.laneDividerU, 0.82);
      ctx.strokeStyle = '#5c3317';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(dTop.x, dTop.y);
      ctx.lineTo(dBot.x, dBot.y);
      ctx.stroke();
      ctx.strokeStyle = '#d4a36c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dTop.x - 1, dTop.y);
      ctx.lineTo(dBot.x - 1, dBot.y);
      ctx.stroke();

      // 內框陰影描邊
      ctx.strokeStyle = '#4e2a12';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    _drawIngredientSlots(ctx, now) {
      const slots = window.WokDiner.Data.PINBALL_SLOTS || [];
      const slotCount = slots.length || 7;
      const playW = this.laneDividerU - 0.015;

      for (let i = 0; i < slotCount; i++) {
        const s = slots[i];
        const u0 = (playW / slotCount) * i;
        const u1 = (playW / slotCount) * (i + 1);
        const pTL = this._uvToXY(u0 + 0.004, 0.805);
        const pTR = this._uvToXY(u1 - 0.004, 0.805);
        const pBL = this._uvToXY(u0 + 0.004, 0.995);
        const pBR = this._uvToXY(u1 - 0.004, 0.995);

        const isLit = Boolean(this.litSlots[i]);
        const isFlashing = this.flashSlotIdx === i && this.flashSlotTimer > 0;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pTL.x, pTL.y);
        ctx.lineTo(pTR.x, pTR.y);
        ctx.lineTo(pBR.x, pBR.y);
        ctx.lineTo(pBL.x, pBL.y);
        ctx.closePath();

        if (isLit) {
          ctx.fillStyle = isFlashing ? '#fef08a' : s.color;
          ctx.globalAlpha = 1;
          ctx.fill();
          ctx.strokeStyle = '#fffef0';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#efe2cb';
          ctx.fill();
          ctx.strokeStyle = '#6f4222';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // 槽內食材圖示與名稱
        const cx = (pTL.x + pTR.x + pBL.x + pBR.x) * 0.25;
        const cy = (pTL.y + pTR.y + pBL.y + pBR.y) * 0.25;
        const slotW = pBR.x - pBL.x;
        const img = this.slotImgs.get(s.id);
        if (img && img.complete && img.naturalWidth > 0) {
          const sz = Math.min(slotW * 0.72, 26);
          ctx.drawImage(img, cx - sz * 0.5, cy - sz * 0.78, sz, sz);
        } else {
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(s.icon, cx, cy - 2);
        }

        ctx.font = `bold ${slotW < 38 ? 9 : 10}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = isLit ? '#27170b' : '#4a2e1a';
        ctx.fillText(s.name, cx, pBL.y - 6);

        if (isLit) {
          ctx.font = 'bold 9px "Noto Sans TC", sans-serif';
          ctx.fillStyle = '#fffef0';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.4;
          ctx.strokeText('亮!', cx, pTL.y - 3);
          ctx.fillText('亮!', cx, pTL.y - 3);
        }
        ctx.restore();
      }
    }

    _drawPegs(ctx, now) {
      this.pegs.forEach((peg) => {
        const p = this._uvToXY(peg.u, peg.v);
        const rad = Math.max(3.6, 5.2 * p.scale);

        ctx.save();
        // 陰影
        ctx.fillStyle = 'rgba(42, 20, 8, 0.38)';
        ctx.beginPath();
        ctx.arc(p.x + 1.5, p.y + 2.5, rad, 0, Math.PI * 2);
        ctx.fill();

        if (peg.isGold) {
          const glow = 0.5 + 0.5 * Math.sin(now * 0.006 + peg.u * 10);
          ctx.fillStyle = peg.hitFlash > 0 ? '#ffffff' : (glow > 0.5 ? '#fde047' : '#f59e0b');
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad * 1.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = peg.hitFlash > 0 ? '#fef08a' : '#d6a46c';
          ctx.strokeStyle = '#5c3317';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,248,220,0.65)';
          ctx.beginPath();
          ctx.arc(p.x - rad * 0.25, p.y - rad * 0.25, rad * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    _drawPlungerAndGauge(ctx, r) {
      // 右側彈簧壓縮視覺
      const springTop = this._uvToXY(0.935, 0.80 + (this.phase === 'charging' ? this.power * 0.10 : 0));
      const springBot = this._uvToXY(0.935, 0.99);
      ctx.save();
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const coils = 6;
      for (let i = 0; i <= coils; i++) {
        const t = i / coils;
        const y = springTop.y + (springBot.y - springTop.y) * t;
        const x = springTop.x + (i % 2 === 0 ? -7 : 7);
        if (i === 0) ctx.moveTo(springTop.x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // 金屬頂帽
      ctx.fillStyle = '#9ca3af';
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1.5;
      ctx.fillRect(springTop.x - 9, springTop.y - 4, 18, 6);
      ctx.strokeRect(springTop.x - 9, springTop.y - 4, 18, 6);
      ctx.restore();

      // 右側即時力道條（加暖木背板完全覆蓋原圖靜態文字與箭頭）
      const gx = r.dx + r.dw * 0.895;
      const gy = r.dy + r.dh * 0.455;
      const gh = r.dh * 0.175;
      ctx.save();
      ctx.fillStyle = 'rgba(46, 24, 12, 0.94)';
      ctx.strokeStyle = '#c99652';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(gx - 24, gy - 12, 48, gh + 48, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(22, 12, 6, 0.92)';
      ctx.strokeStyle = '#f5d08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(gx - 8, gy, 16, gh, 999);
      ctx.fill();
      ctx.stroke();

      const fillRatio = this.phase === 'charging' ? this.power : 0;
      const fh = Math.max(0, (gh - 6) * fillRatio);
      if (fh > 1) {
        const g = ctx.createLinearGradient(0, gy + gh, 0, gy);
        g.addColorStop(0, '#4ade80');
        g.addColorStop(0.55, '#facc15');
        g.addColorStop(1, '#ef4444');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(gx - 5, gy + gh - 3 - fh, 10, fh, 999);
        ctx.fill();
      }
      ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('力道', gx, gy + gh + 22);
      ctx.restore();
    }

    _drawBall(ctx, b) {
      // 柔和拖尾光軌
      for (let i = 0; i < this.trail.length; i++) {
        const t = (i + 1) / this.trail.length;
        const p = this._uvToXY(this.trail[i].u, this.trail[i].v);
        ctx.save();
        ctx.globalAlpha = t * 0.45;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5 * t * p.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      this._drawStaticMarble(ctx, b.u, b.v, b.r, b.color);
    }

    _drawStaticMarble(ctx, u, v, rLog, color) {
      const p = this._uvToXY(u, v);
      const rad = Math.max(7, 9.2 * p.scale);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.arc(p.x + 2, p.y + 3, rad, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(p.x - rad * 0.3, p.y - rad * 0.3, 1, p.x, p.y, rad);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  window.WokDiner.PinballGame = PinballGame;
})();
