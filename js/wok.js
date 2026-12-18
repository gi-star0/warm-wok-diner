(function () {
  window.WokDiner = window.WokDiner || {};

  const foodSpriteCache = new Map();
  function getFoodSprite(path) {
    if (!path) return null;
    let entry = foodSpriteCache.get(path);
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false };
      img.onload = () => { entry.ready = true; };
      img.src = path;
      foodSpriteCache.set(path, entry);
    }
    return entry.ready && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  [
    './assets/food/ing_garlic.png', './assets/food/ing_beef.png',
    './assets/food/ing_sauce.png', './assets/food/ing_scallion.png',
    './assets/food/ing_spinach.png', './assets/food/ing_egg.png',
    './assets/food/ing_chicken.png', './assets/food/ing_chili.png',
    './assets/food/ing_clams.png', './assets/food/ing_ginger.png',
    './assets/food/ing_basil.png', './assets/food/ing_peanut.png',
    './assets/food/dish_scallion_beef.png', './assets/food/dish_shacha_spinach.png',
    './assets/food/dish_caipu_egg.png', './assets/food/dish_sanbei_chicken.png',
    './assets/food/dish_kungpao_chicken.png', './assets/food/dish_ginger_clams.png'
  ].forEach((p) => getFoodSprite(p));

  class WokEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.fireLevel = 0; // 0:關, 1:小, 2:中, 3:大, 4:猛
      this.oilTemp = 0.08; // 0..1
      this.activeOrder = null; // { id, recipe, seatIndex, customerName }
      this.stepIndex = 0; // 0..4 (0=未下鍋, 1=已下爆香, 2=已下主料, 3=已下醬汁, 4=已下點綴)

      this.aromaTime = 0;
      this.aromaQuality = 0.5;
      this.aromaState = 'none'; // none | raw | fragrant | burnt
      this.mainCookTime = 0;
      this.heatScoreAcc = 0;
      this.heatSamples = 0;
      this.waterAcc = 0;
      this.burnLevel = 0; // 0..1
      this.tossCount = 0;
      this.sauceAddedAt = -1;
      this.garnishAddedAt = -1;

      // 物理與視覺粒子
      this.particles = [];
      this.steam = [];
      this.sparks = [];
      this.bubbles = [];
      this.sauceSplash = 0;
      this.wokHeiFlash = 0;

      // 翻鍋彈簧動畫
      this.tossLift = 0;
      this.tossVel = 0;
      this.tossTilt = 0;
      this.wokShakeX = 0;

      // 手勢偵測
      this.pointerActive = false;
      this.pointerStartY = 0;
      this.pointerStartX = 0;
      this.pointerStartTime = 0;
      this.lastTossTime = 0;

      this._bindEvents();
      this.resize();
    }

    _bindEvents() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
        this.pointerActive = true;
        this.pointerStartX = e.clientX;
        this.pointerStartY = e.clientY;
        this.pointerStartTime = performance.now();
        if (c.setPointerCapture) {
          try { c.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      c.addEventListener('pointermove', (e) => {
        if (!this.pointerActive) return;
        const dy = this.pointerStartY - e.clientY;
        const dx = Math.abs(e.clientX - this.pointerStartX);
        const dt = performance.now() - this.pointerStartTime;
        if (dy > 32 && dt < 450 && (dy > dx * 0.7)) {
          this.pointerActive = false;
          this.triggerToss();
        }
      });

      const endPtr = (e) => {
        if (!this.pointerActive) return;
        const dy = this.pointerStartY - e.clientY;
        if (dy > 24) {
          this.triggerToss();
        }
        this.pointerActive = false;
      };
      c.addEventListener('pointerup', endPtr);
      c.addEventListener('pointercancel', () => { this.pointerActive = false; });
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));
      if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w;
      this.h = h;
    }

    setFire(level) {
      const prev = this.fireLevel;
      this.fireLevel = Math.max(0, Math.min(4, level));
      if (prev === 0 && this.fireLevel > 0 && window.WokDiner.Audio) {
        window.WokDiner.Audio.ignite();
      }
      this._notifyStateChange();
    }

    startOrder(order) {
      if (this.activeOrder && this.stepIndex > 0) {
        // 如果正在炒別道菜，只更新目標不清空除非玩家點選重炒；若還沒下料則直接切換
        return false;
      }
      this.activeOrder = order;
      this._resetCookingMetrics();
      this._notifyStateChange();
      return true;
    }

    selectOrderWhenIdle(order) {
      if (this.stepIndex > 0) return false;
      this.activeOrder = order;
      this._resetCookingMetrics();
      this._notifyStateChange();
      return true;
    }

    _resetCookingMetrics() {
      this.stepIndex = 0;
      this.aromaTime = 0;
      this.aromaQuality = 0.5;
      this.aromaState = 'none';
      this.mainCookTime = 0;
      this.heatScoreAcc = 0;
      this.heatSamples = 0;
      this.waterAcc = 0;
      this.burnLevel = 0;
      this.tossCount = 0;
      this.sauceAddedAt = -1;
      this.garnishAddedAt = -1;
      this.particles = [];
      this.steam = [];
      this.sparks = [];
      this.bubbles = [];
      this.sauceSplash = 0;
      this.wokHeiFlash = 0;
    }

    dumpToTrash() {
      if (this.stepIndex === 0 && this.particles.length === 0) return;
      if (window.WokDiner.Audio) window.WokDiner.Audio.dumpTrash();
      this._resetCookingMetrics();
      this._notifyStateChange();
    }

    addStep(idx) {
      if (!this.activeOrder) return false;
      if (idx !== this.stepIndex) return false;

      const recipe = this.activeOrder.recipe;
      const step = recipe.steps[idx];
      const Audio = window.WokDiner.Audio;

      if (idx === 0) {
        // 下爆香料：評油溫
        if (this.oilTemp < 0.28) {
          this.aromaQuality = 0.35; // 冷油下鍋較易不香
        } else if (this.oilTemp <= 0.85) {
          this.aromaQuality = 0.9;
        } else {
          this.aromaQuality = 0.55; // 油太滾容易焦
        }
        this.aromaState = 'raw';
        this._spawnIngredients(step, 14, 0.25);
        if (Audio) Audio.dropIngredient();
      } else if (idx === 1) {
        // 下主料：鎖住爆香狀態
        if (this.aromaState === 'fragrant') {
          this.aromaQuality = Math.min(1, this.aromaQuality + 0.15);
        } else if (this.aromaState === 'raw') {
          this.aromaQuality = Math.max(0.25, this.aromaQuality - 0.25);
        } else if (this.aromaState === 'burnt') {
          this.aromaQuality = 0.2;
          this.burnLevel = Math.max(this.burnLevel, 0.22);
        }
        this._spawnIngredients(step, 20, 0.38);
        if (Audio) Audio.dropIngredient();
      } else if (idx === 2) {
        // 下醬汁／米酒：滋啦冒氣
        this.sauceAddedAt = this.mainCookTime;
        this.sauceSplash = 1.0;
        for (let i = 0; i < 18; i++) {
          this.steam.push({
            x: (Math.random() - 0.5) * 95,
            y: (Math.random() - 0.5) * 26,
            vx: (Math.random() - 0.5) * 26,
            vy: -36 - Math.random() * 44,
            r: 14 + Math.random() * 18,
            alpha: 0.55 + Math.random() * 0.25,
            dark: false
          });
        }
        if (Audio) Audio.sauceSizzle();
      } else if (idx === 3) {
        // 辛香點綴
        this.garnishAddedAt = this.mainCookTime;
        this._spawnIngredients(step, 13, 0.22);
        if (Audio) Audio.dropIngredient();
      }

      this.stepIndex += 1;
      this._notifyStateChange();
      return true;
    }

    _spawnIngredients(step, count, spread) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 68 * (0.4 + spread);
        this.particles.push({
          role: step.role,
          shape: step.shape,
          imgPath: step.img,
          baseColor: step.color,
          cookedColor: step.cookedColor || step.color,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist * 0.58,
          z: 35 + Math.random() * 26,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 18,
          vz: -40 - Math.random() * 30,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          size: step.shape === 'egg' ? 14 + Math.random() * 7 : 7 + Math.random() * 5,
          cook: 0,
          sear: 0,
          char: 0
        });
      }
    }

    needsTossAlert() {
      if (!this.activeOrder || this.stepIndex < 2) return false;
      if (this.burnLevel >= 0.32) return true;
      return this.tossCount < this.activeOrder.recipe.targetToss && this.mainCookTime >= 1.2;
    }

    triggerToss() {
      const now = performance.now();
      if (now - this.lastTossTime < 280) return false;
      if (this.stepIndex === 0) return false;
      this.lastTossTime = now;

      this.tossVel = 360;
      this.tossTilt = 0.24;
      this.tossCount += 1;

      const save = window.WokDiner.State.save;
      const wokData = window.WokDiner.Data.WOK_UPGRADES[save.wokLevel - 1] || window.WokDiner.Data.WOK_UPGRADES[0];

      // 食材拋起、翻面受熱均勻、減少局部沾焦
      this.particles.forEach((p, idx) => {
        const side = (idx % 2 === 0 ? 1 : -1);
        p.vz = 155 + Math.random() * 75;
        p.vx += (Math.random() - 0.5) * 52 + side * 12;
        p.vy += (Math.random() - 0.5) * 32;
        p.vrot = (Math.random() - 0.5) * 14;
        if (this.fireLevel >= 2 && p.role !== 'garnish') {
          p.sear = Math.min(1, p.sear + 0.28 * wokData.heatTransfer);
        }
      });

      // 翻鍋降少許過熱焦化（帶氣散熱）
      this.burnLevel = Math.max(0, this.burnLevel - 0.08 * wokData.nonstick);

      // 大火／猛火翻鍋冒出鍋氣火光
      if (this.fireLevel >= 3 && this.oilTemp > 0.55) {
        this.wokHeiFlash = 1.0;
        for (let i = 0; i < 14; i++) {
          this.sparks.push({
            x: (Math.random() - 0.5) * 110,
            y: -15 - Math.random() * 25,
            vx: (Math.random() - 0.5) * 90,
            vy: -70 - Math.random() * 85,
            life: 0.45 + Math.random() * 0.3,
            maxLife: 0.75
          });
        }
      }

      if (window.WokDiner.Audio) window.WokDiner.Audio.wokToss();
      this._notifyStateChange();
      return true;
    }

    evaluateVisualResult() {
      const recipe = this.activeOrder ? this.activeOrder.recipe : null;
      if (!recipe) return null;

      const cookProgress = Math.min(1.3, this.mainCookTime / recipe.cookTime);
      const avgHeatScore = this.heatSamples > 0 ? (this.heatScoreAcc / this.heatSamples) : 0.4;
      const tossDiff = Math.abs(this.tossCount - recipe.targetToss);
      const tossScore = Math.max(0.25, 1 - tossDiff * 0.22);
      const garnishScore = this.garnishAddedAt >= 0 ? (this.mainCookTime - this.garnishAddedAt <= 4.5 ? 1 : 0.65) : 0.3;

      const wateriness = Math.max(0, Math.min(1,
        (this.waterAcc / Math.max(1, this.heatSamples)) * 0.85 +
        (cookProgress < 0.48 ? 0.35 : 0)
      ));

      const char = Math.max(0, Math.min(1, this.burnLevel));
      const overall =
        this.aromaQuality * 0.24 +
        avgHeatScore * 0.32 +
        tossScore * 0.24 +
        garnishScore * 0.20 -
        char * 0.65 -
        (cookProgress < 0.48 ? 0.22 : 0);

      let tier = 'good';
      if (char >= 0.52) {
        tier = 'burnt';
      } else if (wateriness >= 0.54 || cookProgress < 0.44) {
        tier = 'watery';
      } else if (overall >= 0.72 && char < 0.26) {
        tier = 'perfect';
      } else {
        tier = 'good';
      }

      return {
        tier,
        gloss: tier === 'perfect' ? 0.95 : tier === 'good' ? 0.68 : tier === 'watery' ? 0.22 : 0.3,
        char,
        wateriness,
        garnishFresh: garnishScore,
        steamDensity: tier === 'perfect' ? 1.0 : tier === 'good' ? 0.72 : 0.35
      };
    }

    plateDish() {
      if (!this.activeOrder || this.stepIndex < 3) return null;
      const visual = this.evaluateVisualResult();
      const finished = {
        id: 'plate_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        orderId: this.activeOrder.id,
        seatIndex: this.activeOrder.seatIndex,
        customerName: this.activeOrder.customerName,
        customerId: this.activeOrder.customerId,
        recipe: this.activeOrder.recipe,
        visual
      };
      if (window.WokDiner.Audio) window.WokDiner.Audio.plateServe();
      this.activeOrder = null;
      this._resetCookingMetrics();
      this._notifyStateChange();
      return finished;
    }

    getChefWhisper() {
      if (!this.activeOrder) {
        return '等客人上門點菜，點選上方點單即可開灶熱鍋。';
      }
      if (this.burnLevel >= 0.48) {
        return '鍋邊冒出濃煙了！快轉小火翻鍋，或按「重炒」換一鍋新的。';
      }
      if (this.stepIndex === 0) {
        if (this.fireLevel === 0) return '先點下方「小火」或「中火」把鍋底油溫燒熱。';
        if (this.oilTemp < 0.35) return '油正在升溫中，稍微等油面出現細細波紋…';
        return '油溫剛剛好！輕點第一碗「' + this.activeOrder.recipe.steps[0].name + '」下鍋爆香！';
      }
      if (this.stepIndex === 1) {
        if (this.aromaState === 'raw') return '爆香料正滋滋冒泡…等它轉成金黃微香！';
        if (this.aromaState === 'fragrant') return '就是這股香氣！快放進主料「' + this.activeOrder.recipe.steps[1].name + '」！';
        return '爆香料快焦了，趕快下主料降溫拌炒！';
      }
      if (this.stepIndex === 2) {
        if (this.mainCookTime < 2.2) return '向上滑動炒鍋翻炒！聽食材在熱油裡滋啦翻滾。';
        return '受熱差不多了，倒入「' + this.activeOrder.recipe.steps[2].name + '」嗆出鍋氣！';
      }
      if (this.stepIndex === 3) {
        if (this.tossCount < 2) return '向上滑動翻鍋，讓醬汁均勻裹住每一塊食材！';
        return '最後撒上「' + this.activeOrder.recipe.steps[3].name + '」，準備起鍋！';
      }
      const cookRatio = this.mainCookTime / this.activeOrder.recipe.cookTime;
      if (cookRatio < 0.72) {
        return '再稍微翻炒幾秒，把鍋氣與油亮光澤收進菜裡！';
      }
      return '油亮翠綠、鍋氣十足！點「起鍋」把熱菜端出去吧！';
    }

    _notifyStateChange() {
      if (this.callbacks.onStateChange) {
        this.callbacks.onStateChange();
      }
    }

    update(dt, isKitchenActive) {
      const save = window.WokDiner.State.save;
      const wokData = window.WokDiner.Data.WOK_UPGRADES[save.wokLevel - 1] || window.WokDiner.Data.WOK_UPGRADES[0];
      const burnerData = window.WokDiner.Data.BURNER_UPGRADES[save.burnerLevel - 1] || window.WokDiner.Data.BURNER_UPGRADES[0];

      const effectivePower = (this.fireLevel / 4) * burnerData.power * wokData.heatTransfer;

      // 油溫升降
      const targetTemp = this.fireLevel === 0 ? 0.08 : Math.min(1, 0.22 + effectivePower * 0.68);
      const rate = this.fireLevel === 0 ? 0.14 : 0.24 * burnerData.power;
      this.oilTemp += (targetTemp - this.oilTemp) * Math.min(1, dt * rate);

      // 翻鍋彈簧回復
      this.tossLift += this.tossVel * dt;
      this.tossVel -= 1450 * dt;
      if (this.tossLift < 0) {
        this.tossLift = 0;
        this.tossVel = 0;
      }
      this.tossTilt += (0 - this.tossTilt) * Math.min(1, dt * 10);
      this.sauceSplash = Math.max(0, this.sauceSplash - dt * 1.4);
      this.wokHeiFlash = Math.max(0, this.wokHeiFlash - dt * 2.1);

      if (this.fireLevel >= 3 && this.stepIndex > 0) {
        this.wokShakeX = Math.sin(performance.now() * 0.045) * 0.8;
      } else {
        this.wokShakeX = 0;
      }

      // 烹調階段計時與質感累積
      if (this.activeOrder) {
        const recipe = this.activeOrder.recipe;
        if (this.stepIndex === 1) {
          this.aromaTime += dt * (0.5 + effectivePower * 0.9);
          if (this.aromaTime < 1.8) {
            this.aromaState = 'raw';
          } else if (this.aromaTime < 5.6) {
            if (this.aromaState !== 'fragrant') {
              this.aromaState = 'fragrant';
              this._notifyStateChange();
            }
          } else {
            if (this.aromaState !== 'burnt') {
              this.aromaState = 'burnt';
              this._notifyStateChange();
            }
            this.burnLevel = Math.min(1, this.burnLevel + dt * 0.08 / wokData.nonstick);
          }
        } else if (this.stepIndex >= 2) {
          this.mainCookTime += dt * (0.85 + effectivePower * 0.75);
          this.heatSamples += 1;

          const fireDiff = Math.abs(this.fireLevel - recipe.idealFire);
          const sampleScore = Math.max(0, 1 - fireDiff * 0.28);
          this.heatScoreAcc += sampleScore;

          if (this.fireLevel < recipe.idealFire - 1) {
            this.waterAcc += 1;
          }

          // 過熟焦黑判定
          const overRatio = this.mainCookTime / recipe.cookTime;
          if (overRatio > 1.28 || (this.fireLevel === 4 && overRatio > 0.95 && this.tossCount < 2)) {
            const burnRate = (this.fireLevel >= 3 ? 0.14 : 0.07) / wokData.nonstick;
            this.burnLevel = Math.min(1, this.burnLevel + dt * burnRate);
          }
        }
      }

      // 粒子物理
      const bowlRx = 74;
      const bowlRy = 42;
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vz -= 420 * dt;
        p.rot += p.vrot * dt;

        if (p.z <= 0) {
          p.z = 0;
          p.vz = 0;
          p.vx *= 0.84;
          p.vy *= 0.84;
          p.vrot *= 0.8;
        }
        // 限制在鍋面橢圓內
        const norm = (p.x * p.x) / (bowlRx * bowlRx) + (p.y * p.y) / (bowlRy * bowlRy);
        if (norm > 1) {
          const inv = 1 / Math.sqrt(norm);
          p.x *= inv * 0.97;
          p.y *= inv * 0.97;
          p.vx *= -0.45;
          p.vy *= -0.45;
        }

        // 受熱變色與焦化
        if (this.fireLevel > 0 && p.z < 10) {
          const cookRate = (0.08 + effectivePower * 0.12) * (p.role === 'garnish' ? 0.7 : 1);
          p.cook = Math.min(1, p.cook + dt * cookRate);
          if (this.burnLevel > 0.35) {
            p.char = Math.min(1, this.burnLevel);
          }
        }
      }

      // 油泡與蒸氣粒子
      if (this.fireLevel > 0 && this.oilTemp > 0.3 && this.stepIndex > 0 && Math.random() < 0.35 * this.oilTemp) {
        this.bubbles.push({
          x: (Math.random() - 0.5) * 110,
          y: (Math.random() - 0.5) * 52,
          r: 1.5 + Math.random() * 2.5,
          life: 0.32
        });
      }
      this.bubbles = this.bubbles.filter((b) => {
        b.life -= dt;
        b.r += dt * 7;
        return b.life > 0;
      });

      if (this.stepIndex > 0 && this.oilTemp > 0.38 && Math.random() < (0.18 + this.fireLevel * 0.08)) {
        this.steam.push({
          x: (Math.random() - 0.5) * 95,
          y: (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 14,
          vy: -24 - Math.random() * 28,
          r: 10 + Math.random() * 14,
          alpha: 0.25 + this.oilTemp * 0.2,
          dark: this.burnLevel > 0.45
        });
      }
      this.steam = this.steam.filter((s) => {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += dt * 11;
        s.alpha -= dt * 0.24;
        return s.alpha > 0.02;
      });

      this.sparks = this.sparks.filter((sp) => {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        sp.life -= dt;
        return sp.life > 0;
      });

      if (window.WokDiner.Audio) {
        const act = this.stepIndex > 0 ? (0.35 + (this.tossLift > 2 ? 0.5 : 0) + this.sauceSplash * 0.4) : 0.05;
        window.WokDiner.Audio.updateCookingLoop(this.fireLevel, this.oilTemp, act, isKitchenActive);
      }
    }

    render(time) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + this.wokShakeX;
      const cy = h * 0.67;
      const scale = Math.min(w / 340, h / 250, 1.15);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // 1. 瓦斯爐火光（在炒鍋底下）
      this._drawBurnerFlames(ctx, time);

      // 2. 翻鍋位移動畫
      ctx.save();
      ctx.translate(0, -this.tossLift * 0.38);
      ctx.rotate(-this.tossTilt * 0.14);

      // 鍋底陰影
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 28 + this.tossLift * 0.25, 118, 56, 0, 0, Math.PI * 2);
      ctx.fill();

      // 炒鍋把手（右側木柄）
      this._drawWokHandle(ctx);

      // 大炒鍋鍋身與內壁
      this._drawWokBowl(ctx, time);

      // 油光面與熱度波紋
      this._drawOilPool(ctx, time);

      // 爆香香氣／鍋氣火焰光暈
      if (this.aromaState === 'fragrant' && this.stepIndex === 1) {
        const pulse = 0.25 + 0.15 * Math.sin(time * 0.008);
        const grad = ctx.createRadialGradient(0, -8, 10, 0, -8, 95);
        grad.addColorStop(0, `rgba(255, 200, 90, ${pulse})`);
        grad.addColorStop(1, 'rgba(255, 180, 70, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, -8, 95, 55, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.wokHeiFlash > 0.05) {
        this._drawWokHeiFlames(ctx, time);
      }

      // 油泡
      for (const b of this.bubbles) {
        ctx.strokeStyle = 'rgba(255, 232, 175, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 4, b.r, b.r * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 食材粒子（依高度排序製造立體翻騰感）
      const sorted = [...this.particles].sort((a, b) => (a.y + a.z * 0.1) - (b.y + b.z * 0.1));
      for (const p of sorted) {
        this._drawIngredientParticle(ctx, p);
      }

      // 醬汁波紋閃光
      if (this.sauceSplash > 0.02) {
        ctx.strokeStyle = `rgba(255, 215, 140, ${this.sauceSplash * 0.6})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 2, 30 + (1 - this.sauceSplash) * 62, 18 + (1 - this.sauceSplash) * 34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 火花
      for (const sp of this.sparks) {
        ctx.fillStyle = `rgba(255, 195, 65, ${sp.life / sp.maxLife})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 鍋氣蒸氣層
      for (const s of this.steam) {
        const g = ctx.createRadialGradient(s.x, s.y - 10, 1, s.x, s.y - 10, s.r);
        if (s.dark) {
          g.addColorStop(0, `rgba(65, 58, 55, ${s.alpha})`);
          g.addColorStop(1, 'rgba(65, 58, 55, 0)');
        } else {
          g.addColorStop(0, `rgba(255, 246, 232, ${s.alpha})`);
          g.addColorStop(1, 'rgba(255, 246, 232, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 10, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawBurnerFlames(ctx, time) {
      if (this.fireLevel <= 0) return;
      const tongues = 12 + this.fireLevel * 3;
      const radius = 58 + this.fireLevel * 8;
      const flameH = 12 + this.fireLevel * 9;

      // 暖光倒影在灶台上
      const glow = ctx.createRadialGradient(0, 32, 10, 0, 32, 130);
      glow.addColorStop(0, this.fireLevel >= 3 ? 'rgba(255, 140, 40, 0.45)' : 'rgba(56, 189, 248, 0.28)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 32, 135, 68, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < tongues; i++) {
        const a = (i / tongues) * Math.PI * 2 + time * 0.004;
        const fx = Math.cos(a) * radius;
        const fy = 22 + Math.sin(a) * (radius * 0.48);
        const flicker = 0.8 + 0.3 * Math.sin(time * 0.02 + i * 1.9);
        const h = flameH * flicker;

        const g = ctx.createLinearGradient(fx, fy, fx, fy - h);
        if (this.fireLevel >= 3) {
          g.addColorStop(0, 'rgba(59, 130, 246, 0.88)');
          g.addColorStop(0.45, 'rgba(251, 146, 60, 0.92)');
          g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        } else {
          g.addColorStop(0, 'rgba(37, 99, 235, 0.9)');
          g.addColorStop(0.6, 'rgba(56, 189, 248, 0.82)');
          g.addColorStop(1, 'rgba(186, 230, 253, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(fx - 7, fy);
        ctx.quadraticCurveTo(fx, fy - h * 1.25, fx + 7, fy);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawWokHandle(ctx) {
      // 鉚接鐵柄與溫潤木把手
      ctx.save();
      ctx.translate(106, -4);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(0, -5, 32, 10);
      const woodGrad = ctx.createLinearGradient(28, -9, 28, 9);
      woodGrad.addColorStop(0, '#854d27');
      woodGrad.addColorStop(0.5, '#6b3a1b');
      woodGrad.addColorStop(1, '#43220f');
      ctx.fillStyle = woodGrad;
      ctx.beginPath();
      ctx.roundRect(28, -9, 58, 18, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 200, 140, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    _drawWokBowl(ctx, time) {
      const save = window.WokDiner.State.save;
      const lvl = save.wokLevel;

      // 外鍋壁弧形
      const outerGrad = ctx.createLinearGradient(-115, -20, 115, 55);
      outerGrad.addColorStop(0, lvl >= 3 ? '#2c2927' : '#262626');
      outerGrad.addColorStop(0.5, lvl >= 2 ? '#181512' : '#141414');
      outerGrad.addColorStop(1, '#0c0a09');

      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.ellipse(0, 6, 116, 62, 0, 0, Math.PI);
      ctx.lineTo(-116, -8);
      ctx.closePath();
      ctx.fill();

      // 鍋內底面
      const innerGrad = ctx.createRadialGradient(-18, -14, 15, 0, 0, 120);
      innerGrad.addColorStop(0, lvl === 3 ? '#3b332d' : lvl === 2 ? '#2e2a27' : '#292929');
      innerGrad.addColorStop(0.65, '#191716');
      innerGrad.addColorStop(1, '#0f0d0c');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.ellipse(0, -6, 114, 58, 0, 0, Math.PI * 2);
      ctx.fill();

      // 鍛打鐵紋理（Lv3）
      if (lvl >= 3) {
        ctx.fillStyle = 'rgba(255, 214, 160, 0.04)';
        for (let i = 0; i < 18; i++) {
          const ang = i * 0.35;
          ctx.beginPath();
          ctx.ellipse(Math.cos(ang) * 76, -6 + Math.sin(ang) * 36, 7, 4, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 鍋沿金屬暖光高光
      ctx.strokeStyle = lvl >= 2 ? 'rgba(255, 215, 165, 0.38)' : 'rgba(200, 195, 190, 0.25)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, -6, 114, 58, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 左側小耳把
      ctx.strokeStyle = '#3a3532';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-116, -5, 10, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();
    }

    _drawOilPool(ctx, time) {
      const shimmer = 0.12 + this.oilTemp * 0.26;
      const oilGrad = ctx.createRadialGradient(-10, -2, 8, 0, 4, 72);
      oilGrad.addColorStop(0, `rgba(255, 206, 95, ${shimmer})`);
      oilGrad.addColorStop(0.6, `rgba(217, 132, 34, ${shimmer * 0.7})`);
      oilGrad.addColorStop(1, 'rgba(180, 90, 15, 0)');
      ctx.fillStyle = oilGrad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 76, 38, 0, 0, Math.PI * 2);
      ctx.fill();

      // 油熱波紋
      if (this.oilTemp > 0.34) {
        const wave = Math.sin(time * 0.009) * 2.5;
        ctx.strokeStyle = `rgba(255, 234, 175, ${0.08 + this.oilTemp * 0.15})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(wave, 3, 44, 21, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    _drawWokHeiFlames(ctx, time) {
      const a = this.wokHeiFlash;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + time * 0.01;
        const x = Math.cos(ang) * 78;
        const y = -8 + Math.sin(ang) * 34;
        const g = ctx.createRadialGradient(x, y, 2, x, y - 24, 38);
        g.addColorStop(0, `rgba(255, 238, 160, ${a * 0.75})`);
        g.addColorStop(0.45, `rgba(251, 113, 22, ${a * 0.55})`);
        g.addColorStop(1, 'rgba(251, 113, 22, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 16, 36, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawIngredientParticle(ctx, p) {
      const drawY = p.y + 4 - p.z * 0.85;
      const scale = 1 + p.z * 0.0045;
      const col = lerpHexColor(
        p.baseColor,
        p.cookedColor,
        Math.min(1, p.cook * 0.85 + p.sear * 0.35)
      );
      const finalCol = p.char > 0.25 ? lerpHexColor(col, '#1c1613', (p.char - 0.25) * 1.15) : col;

      // 空中陰影
      if (p.z > 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 6, p.size * 0.8, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(p.x, drawY);
      ctx.rotate(p.rot);
      ctx.scale(scale, scale);

      const spr = p.shape !== 'sauce' ? getFoodSprite(p.imgPath) : null;
      if (spr) {
        const sz = p.size * 2.55;
        ctx.drawImage(spr, -sz / 2, -sz / 2, sz, sz);
        if (p.cook > 0.25 && p.char < 0.4) {
          ctx.fillStyle = `rgba(180, 95, 25, ${p.cook * 0.25})`;
          ctx.beginPath();
          ctx.arc(0, 0, sz * 0.38, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p.char > 0.28) {
          ctx.fillStyle = `rgba(22, 16, 12, ${Math.min(0.75, (p.char - 0.28) * 1.1)})`;
          ctx.beginPath();
          ctx.arc(0, 0, sz * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = finalCol;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      // 油亮高光（熱油炒出油光）
      if (p.char < 0.45 && this.oilTemp > 0.35) {
        ctx.fillStyle = `rgba(255, 248, 220, ${0.22 + p.sear * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(-p.size * 0.25, -p.size * 0.2, p.size * 0.35, p.size * 0.16, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // 共用盤中料理繪製函式（日系水彩料理圖＋即時油光／出水／焦黑視覺）
  function drawPlatedDish(ctx, x, y, radius, recipe, visual, time) {
    const v = visual || { tier: 'perfect', gloss: 0.9, char: 0.08, wateriness: 0.05, garnishFresh: 1, steamDensity: 0.9 };
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.16, radius * 1.04, radius * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    const dishSpr = recipe.dishImg ? getFoodSprite(recipe.dishImg) : null;
    if (dishSpr) {
      const sz = radius * 2.25;
      ctx.drawImage(dishSpr, -sz / 2, -sz * 0.46, sz, sz * 0.86);
    } else {
      ctx.fillStyle = recipe.plateColor || '#f3efe6';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (v.wateriness > 0.35 || v.tier === 'watery') {
      ctx.fillStyle = 'rgba(226, 232, 220, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.78, radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (v.tier === 'burnt') {
      ctx.fillStyle = 'rgba(28, 19, 15, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.76, radius * 0.50, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (v.tier === 'perfect') {
      const pulse = time !== undefined ? (0.65 + 0.35 * Math.sin(time * 0.008)) : 0.85;
      ctx.fillStyle = `rgba(255, 250, 220, ${0.55 * pulse})`;
      [[-radius * 0.28, -radius * 0.14], [radius * 0.22, -radius * 0.08], [0, radius * 0.12]].forEach(([gx, gy]) => {
        ctx.beginPath();
        ctx.ellipse(gx, gy, radius * 0.14, radius * 0.07, -0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (time !== undefined && v.steamDensity > 0.2) {
      const wisps = v.tier === 'perfect' ? 3 : 2;
      for (let i = 0; i < wisps; i++) {
        const phase = ((time * 0.0011 + i * 0.35) % 1);
        const sx = (i - 1) * radius * 0.32 + Math.sin(phase * 6 + i) * 4;
        const sy = -6 - phase * radius * 0.95;
        const alpha = (1 - phase) * 0.42 * v.steamDensity;
        ctx.fillStyle = v.tier === 'burnt'
          ? `rgba(80, 75, 72, ${alpha})`
          : `rgba(255, 246, 232, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + phase * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return; // 結束新繪製，下方保留輔助函式
  }

  function _unusedLegacyStart() {

    // 主菜堆疊顆粒
    const mainStep = recipe.steps[1];
    const garnishStep = recipe.steps[3];
    const baseCol = mainStep.cookedColor || mainStep.color;
    const foodCol = v.tier === 'burnt'
      ? lerpHexColor(baseCol, '#1c1512', 0.72)
      : v.tier === 'watery'
        ? lerpHexColor(baseCol, '#9c9b88', 0.38)
        : baseCol;

    const count = mainStep.shape === 'egg' ? 7 : 12;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996;
      const dist = Math.sqrt(i / count) * radius * 0.52;
      const px = Math.cos(a) * dist;
      const py = Math.sin(a) * dist * 0.55 - 2;
      const sz = mainStep.shape === 'egg' ? radius * 0.32 : radius * 0.22;

      ctx.fillStyle = foodCol;
      ctx.beginPath();
      if (mainStep.shape === 'leaf') {
        ctx.ellipse(px, py, sz * 1.15, sz * 0.45, a, 0, Math.PI * 2);
      } else {
        ctx.ellipse(px, py, sz, sz * 0.68, a * 0.5, 0, Math.PI * 2);
      }
      ctx.fill();

      // 完美邊緣微焦＋油亮光澤
      if (v.gloss > 0.45) {
        ctx.fillStyle = `rgba(255, 245, 210, ${v.gloss * 0.42})`;
        ctx.beginPath();
        ctx.ellipse(px - sz * 0.25, py - sz * 0.2, sz * 0.36, sz * 0.16, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (v.tier === 'perfect' && i % 3 === 0) {
        ctx.strokeStyle = 'rgba(72, 28, 10, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // 翠綠蔥花 / 九層塔 / 蒜酥點綴
    const gCol = v.tier === 'burnt' ? '#3a3428' : v.tier === 'watery' ? '#586e4c' : garnishStep.color;
    for (let i = 0; i < 6; i++) {
      const gx = Math.cos(i * 1.2 + 0.4) * radius * 0.34;
      const gy = Math.sin(i * 1.4) * radius * 0.2 - 3;
      ctx.fillStyle = gCol;
      ctx.beginPath();
      ctx.ellipse(gx, gy, radius * 0.11, radius * 0.06, i, 0, Math.PI * 2);
      ctx.fill();
    }

    // 動態上升鍋氣蒸氣
    if (time !== undefined && v.steamDensity > 0.2) {
      const wisps = v.tier === 'perfect' ? 3 : 2;
      for (let i = 0; i < wisps; i++) {
        const phase = ((time * 0.0011 + i * 0.35) % 1);
        const sx = (i - 1) * radius * 0.32 + Math.sin(phase * 6 + i) * 4;
        const sy = -6 - phase * radius * 0.95;
        const alpha = (1 - phase) * 0.38 * v.steamDensity;
        ctx.fillStyle = v.tier === 'burnt'
          ? `rgba(80, 75, 72, ${alpha})`
          : `rgba(255, 245, 230, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 4 + phase * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function lerpHexColor(hexA, hexB, t) {
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(a.r + (b.r - a.r) * k);
    const g = Math.round(a.g + (b.g - a.g) * k);
    const bl = Math.round(a.b + (b.b - a.b) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function parseHex(hex) {
    const clean = (hex || '#ffffff').replace('#', '');
    const n = parseInt(clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  window.WokDiner.WokEngine = WokEngine;
  window.WokDiner.drawPlatedDish = drawPlatedDish;
})();
