(function () {
  window.WokDiner = window.WokDiner || {};

  // 58 顆精準對應 pb_layer_pegs.png (864×1152) 的鐵釘與 7 根厚木柱（厚木柱為 +15 金色加分彈柱）
  const PEGS_864 = [
    {x:400,y:473,r:5,post:false}, {x:428,y:473,r:5,post:false}, {x:372,y:477,r:5,post:false},
    {x:458,y:475,r:5,post:false}, {x:484,y:483,r:5,post:false}, {x:344,y:483,r:5,post:false},
    {x:311,y:507,r:11,post:true}, {x:518,y:507,r:11,post:true},
    {x:414,y:507,r:5,post:false}, {x:386,y:509,r:5,post:false}, {x:444,y:509,r:5,post:false},
    {x:357,y:515,r:5,post:false}, {x:472,y:515,r:5,post:false},
    {x:250,y:535,r:11,post:true}, {x:547,y:535,r:11,post:true},
    {x:323,y:585,r:11,post:true}, {x:483,y:585,r:11,post:true},
    {x:519,y:581,r:5,post:false}, {x:224,y:581,r:5,post:false}, {x:257,y:581,r:5,post:false},
    {x:289,y:581,r:5,post:false}, {x:551,y:581,r:5,post:false}, {x:583,y:581,r:5,post:false},
    {x:235,y:609,r:5,post:false}, {x:267,y:609,r:5,post:false}, {x:299,y:609,r:5,post:false},
    {x:505,y:609,r:5,post:false}, {x:538,y:609,r:5,post:false}, {x:570,y:609,r:5,post:false},
    {x:245,y:641,r:5,post:false}, {x:279,y:641,r:5,post:false}, {x:525,y:641,r:5,post:false},
    {x:558,y:641,r:5,post:false},
    {x:400,y:705,r:12,post:true},
    {x:217,y:715,r:5,post:false}, {x:253,y:717,r:5,post:false}, {x:289,y:715,r:5,post:false},
    {x:325,y:717,r:5,post:false}, {x:469,y:717,r:5,post:false}, {x:505,y:717,r:5,post:false},
    {x:541,y:715,r:5,post:false}, {x:577,y:715,r:5,post:false},
    {x:191,y:751,r:5,post:false}, {x:229,y:751,r:5,post:false}, {x:266,y:749,r:6,post:false},
    {x:303,y:751,r:5,post:false}, {x:489,y:751,r:5,post:false}, {x:526,y:751,r:6,post:false},
    {x:563,y:751,r:5,post:false}, {x:601,y:751,r:5,post:false},
    {x:205,y:789,r:5,post:false}, {x:242,y:789,r:6,post:false}, {x:280,y:787,r:6,post:false},
    {x:320,y:787,r:6,post:false}, {x:472,y:789,r:6,post:false}, {x:510,y:787,r:6,post:false},
    {x:548,y:787,r:6,post:false}, {x:586,y:789,r:6,post:false}
  ];

  // 7 張手繪食材卡在 864×1152 座標的精準擺放位置
  const SLOT_RECTS = [
    { x: 66,  y: 857, w: 101, h: 111 },
    { x: 166, y: 857, w: 91,  h: 111 },
    { x: 253, y: 857, w: 94,  h: 111 },
    { x: 345, y: 857, w: 85,  h: 111 },
    { x: 439, y: 857, w: 83,  h: 111 },
    { x: 526, y: 857, w: 85,  h: 111 },
    { x: 610, y: 857, w: 97,  h: 111 }
  ];

  // 6 根底部木分隔牆上緣中心 x（對應 7 格入口）
  const SLOT_DIVIDERS_TOP = [
    { x: 185, y: 830 }, { x: 274, y: 830 }, { x: 355, y: 830 },
    { x: 434, y: 830 }, { x: 515, y: 830 }, { x: 602, y: 830 }
  ];

  // 2 塊側面三角擋板（簡化為折線牆段碰撞）
  const BUMPER_TRIS = [
    // 左中三角
    [ {x:156,y:696}, {x:220,y:654}, {x:194,y:604} ],
    // 右中三角
    [ {x:642,y:696}, {x:582,y:654}, {x:604,y:604} ]
  ];

  // 古早味夜市彈珠台（5 層精準手繪分解圖＋真實可伸縮拉桿把手＋物理滾動玻璃彈珠）
  class PinballGame {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.callbacks = callbacks || {};

      this.imgs = {};
      this._loadImg('bg', './assets/pb_layer_bg.jpg');
      this._loadImg('board', './assets/pb_layer_board.png');
      this._loadImg('pegs', './assets/pb_layer_pegs.png');
      this._loadImg('sign', './assets/pb_signboard.png');
      this._loadImg('plaque', './assets/pb_plaque_slots.png');
      this._loadImg('gauge', './assets/pb_power_gauge.png');
      this._loadImg('spring', './assets/pb_plunger_spring.png');
      this._loadImg('knob', './assets/pb_plunger_knob.png');
      for (let i = 1; i <= 4; i++) {
        this._loadImg('m' + i, `./assets/pb_marble_${i}.png`);
      }
      for (let i = 0; i < 7; i++) {
        this._loadImg('slot' + i, `./assets/pb_slot_${i}.png`);
      }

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
      this.litSlots = Array(7).fill(false);
      this.phase = 'ready'; // 'ready' | 'charging' | 'dragging' | 'flying' | 'won' | 'failed'
      this.pull = 0;        // 0..1 實際拉桿伸縮量
      this.pullDir = 1;
      this.recoilOffset = 0; // 放開彈射後把手彈回阻尼震盪
      this.recoilVel = 0;
      this.dragStartY = 0;
      this.lastChargeTick = 0;
      this.roundLocked = false;
      this.lastResult = null;
      this.currentTargetRecipe = null;
      this.auntieText = '往下拉動木把手，或長按「發射！」彈出彈珠吧！';

      this.pegs = PEGS_864.map((p) => ({ ...p, hitFlash: 0, scoreCd: 0 }));
      this.ball = null;
      this.trail = [];
      this.particles = [];
      this.floatTexts = [];
      this.flashSlotIdx = -1;
      this.flashSlotTimer = 0;
      this.boardW = 864;
      this.boardH = 1152;
      this.w = 420;
      this.h = 840;
      this.dpr = 1;

      this._bindEvents();
    }

    _loadImg(key, src) {
      const img = new Image();
      const entry = { img, ready: false };
      img.onload = () => { entry.ready = true; };
      img.src = src;
      this.imgs[key] = entry;
    }

    _getBgRect() {
      const iw = this.boardW, ih = this.boardH;
      const scale = Math.max(this.w / iw, this.h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      return { dx: (this.w - dw) * 0.5, dy: (this.h - dh) * 0.5, dw, dh, scale };
    }

    _getImgRect() {
      // 以 fit-width 完整呈現整台彈珠台（7 張卡、右側彈簧、伸縮木把手、力道表 100% 完整在畫面內！）
      const iw = this.boardW, ih = this.boardH;
      const scale = Math.min(this.w / iw, this.h / ih) * 0.99;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.w - dw) * 0.5;
      // 讓木櫃頂緣落於 ~y:334px（剛好在招牌與任務牌下方），底部拉桿伸長也完全不撞到底部按鈕！
      const dy = Math.round(this.h * 0.175);
      return { dx, dy, dw, dh, scale };
    }

    _clientToBoard(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const r = this._getImgRect();
      return {
        x: (clientX - rect.left - r.dx) / r.scale,
        y: (clientY - rect.top - r.dy) / r.scale
      };
    }

    _bindEvents() {
      const launchBtn = document.getElementById('btn-pb-launch');
      if (launchBtn) {
        const startCharge = (e) => {
          e.preventDefault();
          if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
          this.startButtonCharge();
        };
        launchBtn.addEventListener('pointerdown', startCharge);
        launchBtn.addEventListener('pointercancel', () => {
          if (this.running && this.phase === 'charging') this.releaseMarble();
        });
      }

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', (e) => {
          if (!this.running || this.phase !== 'ready' || this.marblesLeft <= 0) return;
          const bp = this._clientToBoard(e.clientX, e.clientY);
          // 直接點擊並拖曳右下方木製拉桿把手（x > 640, y > 760）即可真實往下拉！
          if (bp.x > 630 && bp.y > 760) {
            e.preventDefault();
            if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
            this.phase = 'dragging';
            this.dragStartY = e.clientY;
            this.pull = 0.05;
            this.auntieText = '繼續往下拉！放開把手彈射～';
            this._syncHud();
            if (this.canvas.setPointerCapture) {
              try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
          }
        });

        this.canvas.addEventListener('pointermove', (e) => {
          if (!this.running || this.phase !== 'dragging') return;
          const dy = Math.max(0, e.clientY - this.dragStartY);
          this.pull = Math.max(0.05, Math.min(1.0, dy / 72));
          const now = performance.now();
          if (now - this.lastChargeTick > 95) {
            this.lastChargeTick = now;
            if (window.WokDiner.Audio && window.WokDiner.Audio.pinballTick) {
              window.WokDiner.Audio.pinballTick(this.pull);
            }
          }
        });
      }

      window.addEventListener('pointerup', () => {
        if (this.running && (this.phase === 'charging' || this.phase === 'dragging')) {
          this.releaseMarble();
        }
      });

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
      this.marblesLeft = this.maxMarbles;
      this.score = 0;
      this.litSlots = Array(7).fill(false);
      this.phase = 'ready';
      this.pull = 0;
      this.pullDir = 1;
      this.recoilOffset = 0;
      this.recoilVel = 0;
      this.ball = null;
      this.trail = [];
      this.particles = [];
      this.floatTexts = [];
      this.flashSlotIdx = -1;
      this.flashSlotTimer = 0;
      this.roundLocked = false;
      this.lastResult = null;
      this.currentTargetRecipe = window.WokDiner.State.getNextPinballRecipe();
      this.auntieText = '往下拉右邊木把手（或長按發射），點亮 3 格或達 200 分！';
      this._hideResultCard();
      this._syncHud();
    }

    startButtonCharge() {
      if (this.phase !== 'ready' || this.marblesLeft <= 0) return;
      this.phase = 'charging';
      this.pull = 0.08;
      this.pullDir = 1;
      this.lastChargeTick = 0;
      this.auntieText = '抓好力道～放開手指彈射！';
      this._syncHud();
    }

    releaseMarble() {
      if (this.phase !== 'charging' && this.phase !== 'dragging') return;
      const p = Math.max(0.28, Math.min(1.0, this.pull));
      // 彈射回彈震盪物理
      this.recoilOffset = p;
      this.recoilVel = -p * 18;
      this.pull = 0;

      this.marblesLeft -= 1;
      this.phase = 'flying';
      const marbleIdx = ((this.maxMarbles - this.marblesLeft - 1) % 4) + 1;
      // 彈珠從右側發射道底部沿著木軌向上衝！
      this.ball = {
        x: 706,
        y: 805,
        vx: -210,  // 配合發射道向左傾斜角度
        vy: -(880 + p * 340),
        r: 17,
        spriteKey: 'm' + marbleIdx,
        inLane: true,
        laneT: 0, // 0..1 沿著發射道中心線衝進頂部拱門
        laneSpeed: 1.55 + p * 0.95,
        launchPower: p,
        spin: 0,
        stuckTime: 0,
        flightTime: 0,
        bestY: 450,
        noProgressTime: 0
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
        btn.classList.toggle('is-charging', this.phase === 'charging' || this.phase === 'dragging');
        const mainSpan = btn.querySelector('.pb-btn-main');
        const subSpan = btn.querySelector('.pb-btn-sub');
        if (mainSpan) {
          mainSpan.textContent = (this.phase === 'charging' || this.phase === 'dragging')
            ? '放開彈射！'
            : (this.phase === 'flying' ? '滾動中…' : '長按發射！');
        }
        if (subSpan) subSpan.textContent = `剩餘 ${this.marblesLeft} 顆`;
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
          if (img) { img.src = winRes.recipe.dishImg; img.style.display = 'block'; }
          if (title) title.textContent = `解鎖每週新菜「${winRes.recipe.name}」！`;
          if (sub) sub.textContent = `售價 NT$ ${winRes.recipe.price} ＋ 稀有鑽石 💎 +${winRes.bonusGems}`;
          if (tip) tip.textContent = winRes.recipe.tip || '明晚營業就能看到客人點這道新菜囉！';
        } else {
          if (img) img.style.display = 'none';
          if (title) title.textContent = '週年靈感大豐收！';
          if (sub) sub.textContent = `已集齊全部每週新菜！獎勵 NT$ ${winRes.bonusCash} ＋ 💎 +${winRes.bonusGems}`;
          if (tip) tip.textContent = '老闆娘手藝越來越高深，巷口客人天天排隊期待！';
        }
      } else {
        const failInfo = document.getElementById('pb-fail-info');
        if (failInfo) failInfo.textContent = `這局點亮了 ${this._getLitCount()}/3 格・靈感 ${this.score}/${this.targetScore} 分`;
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

    _spawnSpark(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 145;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
          r: 3.5 + Math.random() * 4
        });
      }
    }

    _addFloatText(x, y, text, color) {
      this.floatTexts.push({ x, y, text, color, life: 1.25 });
    }

    update(dt, now) {
      if (this.flashSlotTimer > 0) this.flashSlotTimer = Math.max(0, this.flashSlotTimer - dt);

      // 把手彈回阻尼彈簧物理
      if (this.phase !== 'charging' && this.phase !== 'dragging') {
        const k = 110, damp = 10;
        const acc = -k * this.recoilOffset - damp * this.recoilVel;
        this.recoilVel += acc * dt;
        this.recoilOffset += this.recoilVel * dt;
        if (Math.abs(this.recoilOffset) < 0.005 && Math.abs(this.recoilVel) < 0.05) {
          this.recoilOffset = 0;
          this.recoilVel = 0;
        }
      }

      // 木釘閃光與得分冷卻
      this.pegs.forEach((p) => {
        if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 3.5);
        if (p.scoreCd > 0) p.scoreCd = Math.max(0, p.scoreCd - dt);
      });

      // 粒子與飄字
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 54 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      if (this.phase === 'charging') {
        this.pull += this.pullDir * dt * 1.15;
        if (this.pull >= 1) { this.pull = 1; this.pullDir = -1; }
        if (this.pull <= 0.1) { this.pull = 0.1; this.pullDir = 1; }
        if (now - this.lastChargeTick > 95) {
          this.lastChargeTick = now;
          if (window.WokDiner.Audio && window.WokDiner.Audio.pinballTick) {
            window.WokDiner.Audio.pinballTick(this.pull);
          }
        }
        return;
      }

      if (this.phase !== 'flying' || !this.ball) return;

      const subSteps = 4;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        this._stepBall(subDt);
        if (!this.ball) break;
      }
    }

    // 盤面左右木壁在指定 y 的內側 x 範圍（配合真實 864×1152 透視木框）
    _getPlayWalls(y) {
      const t = Math.max(0, Math.min(1, (y - 430) / (940 - 430)));
      const left = 250 + (82 - 250) * t;
      const right = 568 + (655 - 568) * t; // 右側為發射道分隔牆內側
      return { left, right };
    }

    _stepBall(dt) {
      const b = this.ball;
      if (!b) return;

      if (b.inLane) {
        // 沿著真實右側發射道中心線 smoothly 衝上頂部木拱門再甩進木釘區上方！
        b.laneT += b.laneSpeed * dt;
        const t = Math.min(1, b.laneT);
        if (t < 0.72) {
          const k = t / 0.72;
          b.x = 716 + (625 - 716) * k;
          b.y = 815 + (468 - 815) * k;
        } else {
          const k = (t - 0.72) / 0.28;
          const ang = -0.18 - k * (1.25 + b.launchPower * 0.72);
          b.x = 432 + Math.cos(ang) * 195;
          b.y = 486 + Math.sin(ang) * 62;
        }
        b.spin -= dt * 16;
        this.trail.push({ x: b.x, y: b.y });
        if (this.trail.length > 18) this.trail.shift();

        if (b.laneT >= 1.0) {
          b.inLane = false;
          // 落點確保在木釘區上方寬敞空間，順著重力俐落彈跳往下滾！
          b.y = Math.min(b.y, 444);
          b.vx = -(90 + b.launchPower * 240) + (Math.random() - 0.5) * 140;
          b.vy = 115 + (Math.random() - 0.5) * 40;
          b.bestY = b.y;
          b.noProgressTime = 0;
        }
        return;
      }

      // 盤面主區自由滾動＋彈跳物理（重力明確、絕不卡球）
      b.flightTime = (b.flightTime || 0) + dt;
      b.vy += 760 * dt;
      b.vx *= Math.pow(0.92, dt * 6);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += b.vx * dt * 0.045;

      if (b.y > b.bestY + 18) {
        b.bestY = b.y;
        b.noProgressTime = 0;
      } else {
        b.noProgressTime = (b.noProgressTime || 0) + dt;
      }

      this.trail.push({ x: b.x, y: b.y });
      if (this.trail.length > 18) this.trail.shift();

      // 頂部拱門碰撞
      if (b.y < 432) {
        b.y = 432;
        b.vy = Math.abs(b.vy) * 0.52 + 45;
      }

      // 左右斜木壁碰撞
      const walls = this._getPlayWalls(b.y);
      if (b.x - b.r < walls.left) {
        b.x = walls.left + b.r;
        b.vx = Math.abs(b.vx) * 0.58 + 50;
      }
      if (b.x + b.r > walls.right) {
        b.x = walls.right - b.r;
        b.vx = -Math.abs(b.vx) * 0.58 - 50;
      }

      // 側面三角擋板簡化反彈
      if (b.y > 600 && b.y < 705) {
        if (b.x < 226 && b.x > 165) {
          b.vx = Math.abs(b.vx) * 0.65 + 120;
          b.vy = Math.max(b.vy, 95);
        } else if (b.x > 572 && b.x < 632) {
          b.vx = -Math.abs(b.vx) * 0.65 - 120;
          b.vy = Math.max(b.vy, 95);
        }
      }

      // 58 顆精準鐵釘與 7 根厚木柱碰撞（單柱 0.45s 得分冷卻，杜絕無限洗分！）
      for (const peg of this.pegs) {
        const dx = b.x - peg.x;
        const dy = b.y - peg.y;
        const dist = Math.hypot(dx, dy);
        const minDist = b.r + peg.r;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = peg.x + nx * (minDist + 1.5);
          b.y = peg.y + ny * (minDist + 1.5);

          const dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            const rest = peg.post ? 0.58 : 0.48;
            b.vx = b.vx - (1 + rest) * dot * nx + (Math.random() - 0.5) * 48;
            b.vy = b.vy - (1 + rest) * dot * ny;
            // 若彈球剛好停在木釘正頂端，順勢推向左／右斜下方滑落
            if (ny < -0.55 && Math.abs(b.vy) < 120) {
              b.vx += (Math.random() < 0.5 ? -95 : 95);
              b.vy += 85;
            }
          }

          if (peg.hitFlash < 0.25) {
            peg.hitFlash = 1.0;
            if (peg.post && peg.scoreCd <= 0) {
              peg.scoreCd = 0.45;
              this.score += 15;
              this._spawnSpark(peg.x, peg.y - 10, '#fde047', 12);
              this._addFloatText(peg.x, peg.y - 24, '+15 ✨', '#fef08a');
              this._syncHud();
            } else {
              this._spawnSpark(peg.x, peg.y, '#fff7ed', 4);
            }
            if (window.WokDiner.Audio && window.WokDiner.Audio.pinballPeg) {
              window.WokDiner.Audio.pinballPeg(peg.post);
            }
          }
        }
      }

      // 6 根底部木分隔牆微反彈
      if (b.y >= 820 && b.y < 915) {
        for (const dv of SLOT_DIVIDERS_TOP) {
          if (Math.abs(b.x - dv.x) < b.r * 0.78) {
            b.vx = b.x < dv.x ? -Math.abs(b.vx) - 55 : Math.abs(b.vx) + 55;
            b.vy = Math.max(b.vy, 110);
          }
        }
      }

      // 防卡球保險（低速超過 0.25s 或停留同一高度超過 1.0s 立刻順勢向下推落）
      if (Math.hypot(b.vx, b.vy) < 85 || b.noProgressTime > 1.05 || b.flightTime > 4.2) {
        b.vx = (Math.random() < 0.5 ? -140 : 140);
        b.vy = Math.max(b.vy, 240);
        b.noProgressTime = 0;
        b.flightTime = Math.min(b.flightTime, 3.0);
      }

      // 落入下方 7 格食材卡！
      if (b.y >= 905) {
        let bestIdx = 0;
        let bestDist = Infinity;
        SLOT_RECTS.forEach((sr, idx) => {
          const cx = sr.x + sr.w * 0.5;
          const d = Math.abs(b.x - cx);
          if (d < bestDist) { bestDist = d; bestIdx = idx; }
        });
        this._handleSlotLand(bestIdx);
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
      this.flashSlotTimer = 0.9;

      const sr = SLOT_RECTS[idx];
      const cx = sr.x + sr.w * 0.5;
      this._spawnSpark(cx, sr.y + 30, slot.color, 20);
      this._addFloatText(cx, sr.y - 16, wasLit ? `+${gain}` : `點亮！+${gain}`, wasLit ? '#fde68a' : '#86efac');

      if (window.WokDiner.Audio && window.WokDiner.Audio.pinballSlot) {
        window.WokDiner.Audio.pinballSlot(!wasLit);
      }

      this.ball = null;
      this.trail = [];

      const litCount = this._getLitCount();
      if (litCount >= this.targetSlots || this.score >= this.targetScore) {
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
          if (this.running && this.phase === 'won') this._showResultCard(true, this.lastResult);
        }, 550);
      } else if (this.marblesLeft <= 0) {
        this.phase = 'failed';
        this.auntieText = '差一點點耶～沒關係，免費再打一局就中啦！';
        if (window.WokDiner.Audio && window.WokDiner.Audio.pinballFail) {
          window.WokDiner.Audio.pinballFail();
        }
        this._syncHud();
        window.setTimeout(() => {
          if (this.running && this.phase === 'failed') this._showResultCard(false, null);
        }, 500);
      } else {
        this.phase = 'ready';
        this.auntieText = litCount === 2
          ? '再點亮 1 格就解鎖本週新菜囉！加油！'
          : `打中「${slot.name}」＋${gain} 分！再往下拉把手發射～`;
        this._syncHud();
      }
    }

    _drawLayer(ctx, key, r, x, y, w, h) {
      const e = this.imgs[key];
      if (!e || !e.ready) return;
      ctx.drawImage(e.img, r.dx + x * r.scale, r.dy + y * r.scale, w * r.scale, h * r.scale);
    }

    render(now) {
      if (!this.ctx || !this.canvas) return;
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);

      const bgR = this._getBgRect();
      const r = this._getImgRect();
      ctx.fillStyle = '#24140b';
      ctx.fillRect(0, 0, this.w, this.h);

      // 目前有效的拉桿拉伸比例（蓄力／拖曳＋放開彈回震盪）
      const activePull = Math.max(-0.18, Math.min(1.0, (this.phase === 'charging' || this.phase === 'dragging') ? this.pull : this.recoilOffset));

      // Layer 1: 夜市背景（cover 滿版無黑邊）
      this._drawLayer(ctx, 'bg', bgR, 0, 0, 864, 1152);
      // 柔和漸層暗角讓中央彈珠台更立體突出
      ctx.fillStyle = 'rgba(20, 10, 4, 0.22)';
      ctx.fillRect(0, 0, this.w, this.h);

      // Layer 2: 空彈珠台木框與槽位
      this._drawLayer(ctx, 'board', r, 0, 0, 864, 1152);

      // Layer 3: 7 張手繪食材卡（點亮時動態發光）
      const slotsData = window.WokDiner.Data.PINBALL_SLOTS || [];
      SLOT_RECTS.forEach((sr, i) => {
        const isLit = Boolean(this.litSlots[i]);
        const isFlashing = this.flashSlotIdx === i && this.flashSlotTimer > 0;
        const glowCol = (slotsData[i] && slotsData[i].color) || '#fde047';

        if (isLit) {
          ctx.save();
          ctx.shadowColor = isFlashing ? '#fef08a' : glowCol;
          ctx.shadowBlur = isFlashing ? 28 : 16;
          this._drawLayer(ctx, 'slot' + i, r, sr.x, sr.y, sr.w, sr.h);
          ctx.restore();

          // 亮色微透濾鏡與「點亮!」小標籤
          ctx.save();
          const pulse = 0.22 + 0.14 * Math.sin(now * 0.008 + i);
          ctx.fillStyle = isFlashing ? 'rgba(254,240,138,0.45)' : glowCol;
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.roundRect(r.dx + (sr.x + 8) * r.scale, r.dy + (sr.y + 4) * r.scale, (sr.w - 16) * r.scale, (sr.h - 8) * r.scale, 4);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.font = `bold ${Math.round(11)}px "Noto Sans TC", sans-serif`;
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#4a230b';
          ctx.lineWidth = 3;
          const bx = r.dx + (sr.x + sr.w * 0.5) * r.scale;
          const by = r.dy + (sr.y - 6) * r.scale;
          ctx.strokeText('點亮!', bx, by);
          ctx.fillStyle = '#fef08a';
          ctx.fillText('點亮!', bx, by);
          ctx.restore();
        } else {
          this._drawLayer(ctx, 'slot' + i, r, sr.x, sr.y, sr.w, sr.h);
        }
      });

      // Layer 4: 可壓縮彈簧（錨定底部，隨拉桿伸縮壓縮！）
      const spEntry = this.imgs.spring;
      if (spEntry && spEntry.ready) {
        const spTopY = 810;
        const spBotY = 970;
        const spH = spBotY - spTopY;
        const compScale = Math.max(0.45, 1.0 - activePull * 0.48);
        const drawH = spH * compScale;
        const drawY = spBotY - drawH;
        const shiftX = activePull * 14; // 沿發射道斜軸微幅下移
        ctx.drawImage(
          spEntry.img,
          r.dx + (700 + shiftX) * r.scale,
          r.dy + drawY * r.scale,
          78 * r.scale,
          drawH * r.scale
        );
      }

      // Layer 5: 58 顆手繪鐵釘／木柱／三角擋板／槽位分隔牆
      this._drawLayer(ctx, 'pegs', r, 0, 0, 864, 1152);

      // 厚木加分柱受擊金光
      this.pegs.forEach((peg) => {
        if (!peg.post) return;
        const px = r.dx + peg.x * r.scale;
        const py = r.dy + (peg.y - 10) * r.scale;
        if (peg.hitFlash > 0.05) {
          ctx.save();
          ctx.strokeStyle = `rgba(253, 224, 71, ${peg.hitFlash})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(px, py, (16 + (1 - peg.hitFlash) * 18) * r.scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Layer 6: 真實滾動中的手繪玻璃彈珠＋拖尾光軌
      if (this.ball) {
        for (let i = 0; i < this.trail.length; i++) {
          const t = (i + 1) / this.trail.length;
          const pt = this.trail[i];
          ctx.save();
          ctx.globalAlpha = t * 0.52;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(r.dx + pt.x * r.scale, r.dy + pt.y * r.scale, (5 + t * 8) * r.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        this._drawMarbleSprite(ctx, r, this.ball.x, this.ball.y, this.ball.r, this.ball.spriteKey, this.ball.spin);
      } else if ((this.phase === 'ready' || this.phase === 'charging' || this.phase === 'dragging') && this.marblesLeft > 0) {
        // 待發射彈珠會緊貼著壓縮中的彈簧頂帽一起往下退！
        const mKey = 'm' + (((this.maxMarbles - this.marblesLeft) % 4) + 1);
        const rideY = 815 + activePull * 64;
        const rideX = 716 + activePull * 18;
        this._drawMarbleSprite(ctx, r, rideX, rideY, 17, mKey, activePull * 2);
      }

      // Layer 7: 「食材靈感格」木牌、弧形力道計、真實可伸縮木製拉桿把手、頂部大招牌
      this._drawLayer(ctx, 'plaque', r, 293, 999, 275, 70);

      // 弧形力道計（搭配動態發光提示條）
      this._drawLayer(ctx, 'gauge', r, 720, 574, 138, 226);
      if (activePull > 0.04) {
        ctx.save();
        const gx = r.dx + 790 * r.scale;
        const gy = r.dy + 738 * r.scale;
        const gh = 136 * r.scale * Math.min(1, activePull);
        const grad = ctx.createLinearGradient(0, gy, 0, gy - gh);
        grad.addColorStop(0, 'rgba(74, 222, 128, 0.85)');
        grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.9)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0.95)');
        ctx.fillStyle = grad;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(gx - 7 * r.scale, gy - gh, 14 * r.scale, gh, 999);
        ctx.fill();
        ctx.restore();
      }

      // 真實可伸縮木製拉桿把手（拉越長把手伸越出來，放開彈簧回彈！）
      const pullDist = activePull * 62;
      const knobX = 749 + pullDist * 0.24;
      const knobY = 1009 + pullDist;
      this._drawLayer(ctx, 'knob', r, knobX, knobY, 94, 126);

      // 第一顆球待機時在把手旁顯示輕巧提示
      if (this.phase === 'ready' && this.marblesLeft === this.maxMarbles) {
        const bob = Math.sin(now * 0.007) * 5;
        ctx.save();
        ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#3b1d0c';
        ctx.lineWidth = 3.5;
        const hx = r.dx + 792 * r.scale;
        const hy = r.dy + 995 * r.scale + bob;
        ctx.strokeText('⬇️ 往下拉', hx, hy);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('⬇️ 往下拉', hx, hy);
        ctx.restore();
      }

      // 頂部招牌固定掛於螢幕正上方（配合 cover 背景與下方木台形成完美直式構圖）
      const signEntry = this.imgs.sign;
      if (signEntry && signEntry.ready) {
        const sw = Math.min(this.w * 0.78, 326);
        const sh = sw * (202 / 585);
        ctx.drawImage(signEntry.img, (this.w - sw) * 0.5, 4, sw, sh);
      }

      // Layer 8: 粒子火花與加分飄字
      this.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(r.dx + pt.x * r.scale, r.dy + pt.y * r.scale, pt.r * r.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      this.floatTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
        ctx.font = `bold 15px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#3b1d0c';
        ctx.lineWidth = 3.6;
        ctx.strokeText(ft.text, r.dx + ft.x * r.scale, r.dy + ft.y * r.scale);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, r.dx + ft.x * r.scale, r.dy + ft.y * r.scale);
        ctx.restore();
      });
    }

    _drawMarbleSprite(ctx, r, bx, by, br, key, spin) {
      const e = this.imgs[key];
      const px = r.dx + bx * r.scale;
      const py = r.dy + by * r.scale;
      const rad = br * r.scale;

      ctx.save();
      // 柔和地面陰影
      ctx.fillStyle = 'rgba(20, 10, 4, 0.42)';
      ctx.beginPath();
      ctx.ellipse(px + 3, py + rad * 0.55, rad * 0.95, rad * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(px, py);
      ctx.rotate(spin || 0);
      if (e && e.ready) {
        ctx.drawImage(e.img, -rad, -rad, rad * 2, rad * 2);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.WokDiner.PinballGame = PinballGame;
})();
