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
    './assets/wok_hero.png',
    './assets/food/ing_garlic.png', './assets/food/ing_beef.png',
    './assets/food/ing_sauce.png', './assets/food/ing_scallion.png',
    './assets/food/ing_spinach.png', './assets/food/ing_egg.png',
    './assets/food/ing_chicken.png', './assets/food/ing_chili.png',
    './assets/food/ing_clams.png', './assets/food/ing_ginger.png',
    './assets/food/ing_basil.png', './assets/food/ing_peanut.png',
    './assets/food/ing_shrimp.png', './assets/food/ing_squid.png',
    './assets/food/ing_tangyuan.png', './assets/food/ing_pork_knuckle.png', './assets/food/ing_noodles.png',
    './assets/food/prop_soy_wine.png', './assets/food/prop_shacha.png',
    './assets/food/prop_vinegar.png', './assets/food/prop_sesame_oil.png',
    './assets/food/prop_sweet_chili.png',
    './assets/food/dish_hakka_tangyuan.png', './assets/food/dish_pork_knuckle_rice.png',
    './assets/food/dish_fullmoon_noodles.png',
    './assets/food/dish_scallion_beef.png', './assets/food/dish_shacha_spinach.png',
    './assets/food/dish_caipu_egg.png', './assets/food/dish_sanbei_chicken.png',
    './assets/food/dish_kungpao_chicken.png', './assets/food/dish_ginger_clams.png',
    './assets/food/dish_pickled_beef.png', './assets/food/dish_garlic_spicy_spinach.png',
    './assets/food/dish_basil_caipu_egg.png', './assets/food/dish_sesame_sanbei.png',
    './assets/food/dish_weekly_tofu.png', './assets/food/dish_weekly_shrimp.png',
    './assets/food/dish_weekly_hakka.png', './assets/food/dish_weekly_century_egg.png',
    './assets/food/dish_weekly_squid.png', './assets/food/dish_weekly_pork.png'
  ].forEach((p) => getFoodSprite(p));

  class WokEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.fireLevel = 0; // 0:關, 1:小, 2:中, 3:大, 4:猛
      this.oilTemp = 0.08;
      this.activeOrder = null;
      this.stepIndex = 0;

      this.aromaTime = 0;
      this.aromaQuality = 0.5;
      this.aromaState = 'none';
      this.mainCookTime = 0;
      this.cookProgress = 0; // 0..1.18 炒菜進度條
      this.heatScoreAcc = 0;
      this.heatSamples = 0;
      this.waterAcc = 0;
      this.burnLevel = 0;
      this.tossCount = 0;
      this.stirEnergy = 0;
      this.totalStir = 0;
      this.tossAlertCooldown = 0;
      this.sauceAddedAt = -1;
      this.garnishAddedAt = -1;
      this.addedIngredientIds = [];
      this.wrongIngredients = [];
      this.wrongIngredientIds = [];
      this.flavorDeviation = 0;
      this.perfectChimed = false;

      // 液體繞 3 圈倒下動畫
      this.liquidPour = null; // { elapsed, duration, color, turns, trail: [], role, step }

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

      // 手指／滑鼠攪拌與翻鍋手勢
      this.pointerActive = false;
      this.pointerStartY = 0;
      this.pointerStartX = 0;
      this.pointerLastX = 0;
      this.pointerLastY = 0;
      this.pointerStartTime = 0;
      this.lastTossTime = 0;
      this.stirCursor = null; // { x, y } 鍋內相對座標

      this._bindEvents();
      this.resize();
    }

    _toWokLocal(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const cx = this.w * 0.5;
      const cy = this.h * 0.65;
      const scale = Math.min(this.w / 340, this.h / 250, 1.15);
      return {
        x: (px - cx) / scale,
        y: (py - cy) / scale
      };
    }

    _bindEvents() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
        this.pointerActive = true;
        this.pointerStartX = e.clientX;
        this.pointerStartY = e.clientY;
        this.pointerLastX = e.clientX;
        this.pointerLastY = e.clientY;
        this.pointerStartTime = performance.now();
        this.stirCursor = this._toWokLocal(e.clientX, e.clientY);
        if (c.setPointerCapture) {
          try { c.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      c.addEventListener('pointermove', (e) => {
        if (!this.pointerActive) return;
        const dxScreen = e.clientX - this.pointerLastX;
        const dyScreen = e.clientY - this.pointerLastY;
        this.pointerLastX = e.clientX;
        this.pointerLastY = e.clientY;

        const local = this._toWokLocal(e.clientX, e.clientY);
        this.stirCursor = local;

        // 順著手指／鼠標移動攪拌食材
        const speed = Math.hypot(dxScreen, dyScreen);
        if (this.stepIndex > 0 && speed > 2) {
          this._stirIngredients(local.x, local.y, dxScreen * 1.35, dyScreen * 1.0);
        }

        // 快速向上猛甩觸發翻鍋
        const totalDy = this.pointerStartY - e.clientY;
        const totalDx = Math.abs(e.clientX - this.pointerStartX);
        const dt = performance.now() - this.pointerStartTime;
        if (totalDy > 58 && dt < 290 && totalDy > totalDx * 1.15) {
          this.pointerActive = false;
          this.stirCursor = null;
          this.triggerToss();
        }
      });

      const endPtr = () => {
        this.pointerActive = false;
        this.stirCursor = null;
      };
      c.addEventListener('pointerup', endPtr);
      c.addEventListener('pointercancel', endPtr);
    }

    _stirIngredients(lx, ly, vx, vy) {
      let movedAny = false;
      for (const p of this.particles) {
        const dist = Math.hypot(p.x - lx, p.y - ly);
        if (dist < 62) {
          const factor = 1 - dist / 62;
          p.vx += vx * 0.45 * factor;
          p.vy += vy * 0.4 * factor;
          p.vrot += (vx - vy) * 0.04 * factor;
          if (this.fireLevel > 0) {
            p.sear = Math.min(1, p.sear + 0.015 * factor);
          }
          movedAny = true;
        }
      }
      if (movedAny) {
        this.stirEnergy = Math.min(1.0, this.stirEnergy + 0.035);
        this.totalStir += 0.045;
        this.burnLevel = Math.max(0, this.burnLevel - 0.008);
        if (this.stepIndex >= 2 && this.fireLevel > 0) {
          this.cookProgress = Math.min(1.18, this.cookProgress + 0.0065);
        }
        if (window.WokDiner.Audio) window.WokDiner.Audio.stirTick();
      }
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
      if (window.WokDiner.Audio) {
        if (prev === 0 && this.fireLevel > 0) window.WokDiner.Audio.ignite();
        else if (prev > 0 && this.fireLevel === 0) window.WokDiner.Audio.gasOff();
      }
      this._notifyStateChange();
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
      this.cookProgress = 0;
      this.heatScoreAcc = 0;
      this.heatSamples = 0;
      this.waterAcc = 0;
      this.burnLevel = 0;
      this.tossCount = 0;
      this.stirEnergy = 0;
      this.totalStir = 0;
      this.tossAlertCooldown = 0;
      this.sauceAddedAt = -1;
      this.garnishAddedAt = -1;
      this.addedIngredientIds = [];
      this.wrongIngredients = [];
      this.wrongIngredientIds = [];
      this.flavorDeviation = 0;
      this.perfectChimed = false;
      this.liquidPour = null;
      this.particles = [];
      this.steam = [];
      this.sparks = [];
      this.bubbles = [];
      this.sauceSplash = 0;
      this.wokHeiFlash = 0;
      this.stirCursor = null;
    }

    dumpToTrash() {
      if (this.stepIndex === 0 && this.particles.length === 0) return;
      if (window.WokDiner.Audio) window.WokDiner.Audio.dumpTrash();
      this._resetCookingMetrics();
      this._notifyStateChange();
    }

    getMissingRequiredIds() {
      if (!this.activeOrder || !this.activeOrder.recipe) return [];
      const req = this.activeOrder.recipe.requiredIngredients || [];
      return req.filter((id) => !this.addedIngredientIds.includes(id));
    }

    getRecommendedCategories() {
      const Data = window.WokDiner.Data;
      const missing = this.getMissingRequiredIds();
      const set = new Set();
      missing.forEach((id) => {
        const ing = Data.getIngredient ? Data.getIngredient(id) : null;
        if (ing) set.add(ing.category);
      });
      return Array.from(set);
    }

    getHeatFeedback() {
      if (this.fireLevel === 0) {
        return { state: 'off', label: '🔥 尚未開火', tone: 'off' };
      }
      if (!this.activeOrder || !this.activeOrder.recipe) {
        return { state: 'warm', label: `火力：${['關','小','中','大','猛'][this.fireLevel]}火`, tone: 'ideal' };
      }
      const ideal = this.activeOrder.recipe.idealFire || 3;
      const diff = this.fireLevel - ideal;
      if (this.burnLevel >= 0.35) {
        return { state: 'burn', label: '⚠️ 快焦了！翻鍋／起鍋', tone: 'burn' };
      }
      if (diff === 0) {
        return { state: 'ideal', label: `✨ 火力剛剛好（${['關','小','中','大','猛'][ideal]}火）`, tone: 'ideal' };
      }
      if (diff < 0) {
        return { state: 'low', label: `❄️ 火力偏小（建議${['關','小','中','大','猛'][ideal]}火）`, tone: 'low' };
      }
      return { state: 'high', label: `🔥 火力偏猛（小心燒焦）`, tone: 'high' };
    }

    addIngredientById(ingId) {
      if (!this.activeOrder || !this.activeOrder.recipe) return { ok: false, reason: 'no_order' };
      const Data = window.WokDiner.Data;
      const ing = Data.getIngredient ? Data.getIngredient(ingId) : null;
      if (!ing) return { ok: false, reason: 'unknown' };
      const Audio = window.WokDiner.Audio;
      const recipe = this.activeOrder.recipe;
      const req = recipe.requiredIngredients || [];

      const isRequired = req.includes(ingId);
      const alreadyAdded = this.addedIngredientIds.includes(ingId);

      // 鍋內最多放滿 4 樣食材；重複下料溫和提示不佔格
      if (alreadyAdded) {
        if (Audio && Audio.wrongIngCue) Audio.wrongIngCue();
        const reason = `「${ing.name}」已經放過囉`;
        if (this.callbacks.onFlavorDeviation) this.callbacks.onFlavorDeviation(ing, reason);
        this._notifyStateChange();
        return { ok: false, reason: 'duplicate', message: reason };
      }
      if (this.addedIngredientIds.length >= 4) {
        if (Audio && Audio.wrongIngCue) Audio.wrongIngCue();
        const reason = '🍳 鍋裡已放滿 4 樣食材囉！請起鍋或按重炒';
        if (this.callbacks.onFlavorDeviation) this.callbacks.onFlavorDeviation(ing, reason);
        this._notifyStateChange();
        return { ok: false, reason: 'full', message: reason };
      }

      // 允許不對應的食材真的下鍋炒製，記為風味走偏／實驗料理
      if (!isRequired) {
        this.flavorDeviation += 1;
        this.wrongIngredients.push(ing.name);
        this.wrongIngredientIds.push(ingId);
        if (Audio && Audio.wrongIngCue) Audio.wrongIngCue();
        const reason = `🧪 放入非配方「${ing.name}」— 風味正在走偏…`;
        if (this.callbacks.onFlavorDeviation) this.callbacks.onFlavorDeviation(ing, reason);
      }

      const stepPos = isRequired ? req.indexOf(ingId) : this.addedIngredientIds.length;
      const visualStep = (isRequired && recipe.steps && recipe.steps[stepPos]) || {
        role: this.stepIndex === 0 ? 'aroma' : this.stepIndex === 1 ? 'main' : this.stepIndex === 2 ? 'sauce' : 'garnish',
        name: ing.name,
        img: ing.img,
        icon: ing.icon,
        color: ing.color,
        cookedColor: ing.cookedColor || ing.color,
        shape: ing.shape,
        isLiquid: ing.isLiquid,
        liquidColor: ing.liquidColor
      };

      if (visualStep.isLiquid) {
        this.liquidPour = {
          elapsed: 0,
          duration: 1.35,
          turns: 3,
          color: visualStep.liquidColor || visualStep.color || '#f59e0b',
          trail: [],
          role: visualStep.role,
          step: visualStep
        };
        if (Audio) Audio.liquidPour();
      }

      if (this.stepIndex === 0) {
        if (this.oilTemp < 0.28) this.aromaQuality = 0.35;
        else if (this.oilTemp <= 0.86) this.aromaQuality = 0.92;
        else this.aromaQuality = 0.58;
        this.aromaState = 'raw';
        this._spawnIngredients(visualStep, 12, 0.28);
        if (Audio && !visualStep.isLiquid) Audio.dropIngredient();
      } else if (this.stepIndex === 1) {
        if (this.aromaState === 'fragrant') this.aromaQuality = Math.min(1, this.aromaQuality + 0.14);
        else if (this.aromaState === 'burnt') this.burnLevel = Math.max(this.burnLevel, 0.22);
        if (!visualStep.isLiquid) {
          this._spawnIngredients(visualStep, 16, 0.36);
          if (Audio) Audio.dropIngredient();
        }
      } else if (this.stepIndex === 2) {
        this.sauceAddedAt = this.mainCookTime;
        this.sauceSplash = 1.0;
        for (let i = 0; i < 16; i++) {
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
        if (!visualStep.isLiquid) {
          this._spawnIngredients(visualStep, 12, 0.28);
          if (Audio) Audio.sauceSizzle();
        }
      } else {
        this.garnishAddedAt = this.mainCookTime;
        if (!visualStep.isLiquid) {
          this._spawnIngredients(visualStep, 12, 0.26);
          if (Audio) Audio.dropIngredient();
        }
      }

      this.addedIngredientIds.push(ingId);
      this.stepIndex = Math.min(4, this.addedIngredientIds.length);
      this._notifyStateChange();
      return { ok: true, ingredient: ing, stepIndex: this.stepIndex };
    }

    addStep(idx) {
      if (!this.activeOrder || !this.activeOrder.recipe) return false;
      const req = this.activeOrder.recipe.requiredIngredients || [];
      const id = req[idx];
      if (id) {
        return this.addIngredientById(id).ok;
      }
      return false;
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
      if (this.burnLevel >= 0.34) return true;
      if (this.tossAlertCooldown > 0) return false;
      return this.fireLevel > 0 && this.tossCount < 1 && this.mainCookTime >= 1.6;
    }

    getProgressState() {
      const State = window.WokDiner.State;
      const diff = State.getDifficultyConfig();
      const wokData = window.WokDiner.Data.WOK_UPGRADES[State.save.wokLevel - 1] || window.WokDiner.Data.WOK_UPGRADES[0];
      const expand = wokData.perfectExpand || 0;
      const perfectMin = Math.max(0.42, diff.perfectMin - expand * 0.5);
      const perfectMax = Math.min(0.92, diff.perfectMax + expand * 0.5);

      const active = Boolean(this.activeOrder && this.stepIndex >= 2);
      const p = Math.min(1.0, Math.max(0, this.cookProgress));
      const inPerfect = active && p >= perfectMin && p <= perfectMax && this.burnLevel < 0.45;
      const overcooked = active && (p > perfectMax || this.burnLevel >= 0.45);
      return {
        active,
        progress: p,
        perfectMin,
        perfectMax,
        inPerfect,
        overcooked
      };
    }

    triggerToss() {
      const now = performance.now();
      if (now - this.lastTossTime < 280) return false;
      if (this.stepIndex === 0) return false;
      this.lastTossTime = now;

      this.tossVel = 360;
      this.tossTilt = 0.24;
      this.tossCount += 1;
      this.tossAlertCooldown = 2.8;

      const save = window.WokDiner.State.save;
      const wokData = window.WokDiner.Data.WOK_UPGRADES[save.wokLevel - 1] || window.WokDiner.Data.WOK_UPGRADES[0];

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

      this.burnLevel = Math.max(0, this.burnLevel - 0.09 * wokData.nonstick);
      if (this.stepIndex >= 2 && this.fireLevel > 0) {
        this.cookProgress = Math.min(1.18, this.cookProgress + 0.055);
      }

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

      const prog = this.getProgressState();
      const char = Math.max(0, Math.min(1, this.burnLevel));
      const avgHeat = this.heatSamples > 0 ? this.heatScoreAcc / this.heatSamples : 0.6;
      const hasGarnish = this.stepIndex >= 4;
      const hasAction = this.tossCount >= 1 || this.totalStir >= 0.35;
      const aromaOk = this.aromaQuality >= 0.45;
      const fireMatched = avgHeat >= 0.60;

      const wrongCount = (this.wrongIngredientIds || []).length;
      let tier = 'good';
      let missReason = '';
      let isMismatched = false;
      let creativeTwist = false;
      let customDishName = '';

      if (wrongCount >= 2) {
        tier = 'mismatched';
        isMismatched = true;
        customDishName = '神秘實驗炒菜';
        missReason = `不對應食材實驗料理（${this.wrongIngredients.join('、')}）`;
      } else if (char >= 0.52 || prog.progress >= 0.96) {
        tier = 'burnt';
        missReason = '火候過頭燒焦了';
      } else if (prog.progress < prog.perfectMin * 0.78 || (this.fireLevel === 1 && recipe.idealFire >= 3 && avgHeat < 0.55)) {
        tier = 'watery';
        missReason = '火力不足、稍微出水';
      } else if (prog.inPerfect && hasGarnish && hasAction && aromaOk && fireMatched) {
        if (wrongCount === 1) {
          tier = 'good';
          creativeTwist = true;
          missReason = `加入非配方「${this.wrongIngredients[0]}」・風味微偏差`;
        } else {
          tier = this.flavorDeviation > 0 ? 'good' : 'perfect';
          if (this.flavorDeviation > 0) missReason = '有風味小偏差';
        }
      } else {
        tier = 'good';
        if (wrongCount === 1) {
          creativeTwist = true;
          missReason = `加入非配方「${this.wrongIngredients[0]}」・風味微偏差`;
        } else if (this.flavorDeviation > 0) missReason = '有風味小偏差';
        else if (!hasGarnish) missReason = '未放齊 4 樣食材';
        else if (!hasAction) missReason = '記得攪拌或翻鍋';
        else if (!fireMatched) missReason = '火候偏離理想火力';
        else if (!aromaOk) missReason = '爆香油溫差一點';
      }

      const wokHeiBonus = tier === 'perfect' && this.tossCount >= Math.min(2, recipe.targetToss) && avgHeat >= 0.78;

      return {
        tier,
        isMismatched,
        creativeTwist,
        customDishName,
        wokHeiBonus,
        missReason,
        flavorDeviation: this.flavorDeviation,
        wrongIngredients: this.wrongIngredients.slice(),
        tossCount: this.tossCount,
        totalStir: this.totalStir,
        gloss: tier === 'perfect' ? 0.95 : tier === 'good' ? 0.68 : tier === 'watery' ? 0.25 : 0.3,
        char,
        wateriness: tier === 'watery' ? 0.65 : 0.08,
        garnishFresh: hasGarnish ? 1 : 0.5,
        steamDensity: tier === 'perfect' ? 1.0 : tier === 'mismatched' ? 0.92 : tier === 'good' ? 0.72 : 0.35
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
      if (!this.activeOrder) return '等客人入座點單，開火熱鍋吧。';
      if (this.liquidPour) return '液體正繞 3 圈均勻撒入熱鍋中…滋啦！';
      if (this.burnLevel >= 0.45) return '鍋邊冒煙了！快攪拌翻鍋，或按「重炒」重來。';
      if (this.stepIndex === 0) {
        if (this.fireLevel === 0) return '先點下方「中火」或「大火」開啟瓦斯熱鍋！';
        if (this.oilTemp < 0.32) return '油鍋正在升溫，聽油滋滋作響…';
        return '油溫差不多囉！點第 1 碗「' + this.activeOrder.recipe.steps[0].name + '」下鍋爆香！';
      }
      if (this.stepIndex === 1) {
        if (this.fireLevel === 0) return '爐火關著喔！打開爐火才能把爆香料爆出香氣。';
        if (this.aromaState === 'fragrant') return '香氣出來了！快放進第 2 碗「' + this.activeOrder.recipe.steps[1].name + '」！';
        return '爆香料正在滋滋冒泡…可滑動攪拌讓受熱更均勻。';
      }
      const prog = this.getProgressState();
      if (this.stepIndex >= 2 && this.fireLevel === 0) {
        return '爐火關著喔！打開爐火才能繼續加熱拌炒。';
      }
      if (prog.inPerfect && this.stepIndex >= 3) {
        if (this.stepIndex === 3) {
          return '先撒上第 4 碗辛香點綴，再趁熱起鍋就能拿 PERFECT！';
        }
        return '✨ 正好在 PERFECT 黃金出鍋區！快點「起鍋」！';
      }
      if (this.stepIndex === 2) return '拖動滑鼠／手指畫圈攪拌，並倒入第 3 碗醬汁！';
      if (this.stepIndex === 3) return '快好了！撒上第 4 碗辛香點綴，盯緊上方進度條！';
      return '盯緊進度條指針，進入金色 PERFECT 區就立刻起鍋！';
    }

    _notifyStateChange() {
      if (this.callbacks.onStateChange) this.callbacks.onStateChange();
    }

    update(dt, isKitchenActive) {
      const State = window.WokDiner.State;
      const save = State.save;
      const diff = State.getDifficultyConfig();
      const wokData = window.WokDiner.Data.WOK_UPGRADES[save.wokLevel - 1] || window.WokDiner.Data.WOK_UPGRADES[0];
      const burnerData = window.WokDiner.Data.BURNER_UPGRADES[save.burnerLevel - 1] || window.WokDiner.Data.BURNER_UPGRADES[0];

      const effectivePower = (this.fireLevel / 4) * burnerData.power * wokData.heatTransfer;
      const targetTemp = this.fireLevel === 0 ? 0.08 : Math.min(1, 0.24 + effectivePower * 0.72);
      const rate = this.fireLevel === 0 ? 0.14 : 0.28 * (burnerData.preheatMult || burnerData.power);
      this.oilTemp += (targetTemp - this.oilTemp) * Math.min(1, dt * rate);
      this.tossAlertCooldown = Math.max(0, this.tossAlertCooldown - dt);

      this.tossLift += this.tossVel * dt;
      this.tossVel -= 1450 * dt;
      if (this.tossLift < 0) {
        this.tossLift = 0;
        this.tossVel = 0;
      }
      this.tossTilt += (0 - this.tossTilt) * Math.min(1, dt * 10);
      this.sauceSplash = Math.max(0, this.sauceSplash - dt * 1.4);
      this.wokHeiFlash = Math.max(0, this.wokHeiFlash - dt * 2.1);
      this.stirEnergy = Math.max(0, this.stirEnergy - dt * 0.65);

      this.wokShakeX = (this.fireLevel >= 3 && this.stepIndex > 0) ? Math.sin(performance.now() * 0.045) * 0.8 : 0;

      // 更新液體繞 3 圈倒下動畫
      if (this.liquidPour) {
        const lp = this.liquidPour;
        lp.elapsed += dt;
        const u = Math.min(1, lp.elapsed / lp.duration);
        const angle = u * Math.PI * 2 * lp.turns; // 嚴格繞 3 圈 (6π)
        const rad = 22 + u * 44; // 由內向外螺旋撒開
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad * 0.52;
        lp.trail.push({ x: px, y: py, alpha: 0.92, r: lp.step.shape === 'egg' ? 9 : 6 });
        if (lp.trail.length > 75) lp.trail.shift();

        // 若是蛋液，邊繞圈邊生成蛋液熟化粒子
        if (lp.step.shape === 'egg' && Math.random() < 0.55) {
          this.particles.push({
            role: 'main',
            shape: 'egg',
            imgPath: lp.step.img,
            baseColor: '#fbbf24',
            cookedColor: '#f59e0b',
            x: px,
            y: py,
            z: 2,
            vx: 0,
            vy: 0,
            vz: 0,
            rot: Math.random() * Math.PI * 2,
            vrot: 0,
            size: 11 + Math.random() * 4,
            cook: 0.15,
            sear: 0,
            char: 0
          });
        }

        if (u >= 1) {
          this.liquidPour = null;
        }
      }

      if (this.activeOrder) {
        if (this.stepIndex === 1) {
          if (this.fireLevel > 0) {
            this.aromaTime += dt * (0.55 + effectivePower * 0.9);
            this.aromaState = this.aromaTime < 1.6 ? 'raw' : this.aromaTime < 5.8 ? 'fragrant' : 'burnt';
          }
        } else if (this.stepIndex >= 2) {
          // 關火時不再免費偷跑進度條！
          if (this.fireLevel > 0) {
            const cookDt = dt * (0.5 + effectivePower * 0.65) * diff.cookSpeed;
            this.mainCookTime += cookDt;

            const idealDiff = Math.abs(this.fireLevel - this.activeOrder.recipe.idealFire);
            const heatSample = idealDiff === 0 ? 1.0 : idealDiff === 1 ? 0.85 : idealDiff === 2 ? 0.55 : 0.30;
            this.heatScoreAcc += heatSample * dt;
            this.heatSamples += dt;

            // 升級爐具微幅順暢化節奏，不讓指針失控衝焦
            const speedFactor = 1 + (save.burnerLevel - 1) * 0.06;
            const progRate = (0.042 + (this.fireLevel / 4) * 0.082 * speedFactor + this.stirEnergy * 0.032) * diff.cookSpeed;
            this.cookProgress = Math.min(1.05, this.cookProgress + dt * progRate);

            const progState = this.getProgressState();
            if (progState.inPerfect && !this.perfectChimed && this.stepIndex >= 3) {
              this.perfectChimed = true;
              if (window.WokDiner.Audio && window.WokDiner.Audio.perfectReadyCue) {
                window.WokDiner.Audio.perfectReadyCue();
              }
            }
            if (progState.progress > progState.perfectMax + 0.04) {
              const decorBuffs = State.getActiveDecorBuffs();
              const burnMult = Math.max(0.4, 1 - (decorBuffs.burnSlow || 0));
              this.burnLevel = Math.min(1, this.burnLevel + dt * 0.18 * burnMult / wokData.nonstick);
            }
          }
        }
      }

      const bowlRx = 76;
      const bowlRy = 42;
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vz -= 420 * dt;
        p.rot += p.vrot * dt;

        if (p.z <= 0) {
          p.z = 0; p.vz = 0;
          p.vx *= 0.85; p.vy *= 0.85; p.vrot *= 0.82;
        }
        const norm = (p.x * p.x) / (bowlRx * bowlRx) + (p.y * p.y) / (bowlRy * bowlRy);
        if (norm > 1) {
          const inv = 1 / Math.sqrt(norm);
          p.x *= inv * 0.97; p.y *= inv * 0.97;
          p.vx *= -0.45; p.vy *= -0.45;
        }
        if (this.fireLevel > 0 && p.z < 10) {
          p.cook = Math.min(1, p.cook + dt * (0.08 + effectivePower * 0.12));
          if (this.burnLevel > 0.35) p.char = Math.min(1, this.burnLevel);
        }
      }

      if (this.fireLevel > 0 && this.oilTemp > 0.25 && Math.random() < 0.42 * this.oilTemp) {
        this.bubbles.push({
          x: (Math.random() - 0.5) * 110,
          y: (Math.random() - 0.5) * 52,
          r: 1.5 + Math.random() * 2.5,
          life: 0.34
        });
      }
      this.bubbles = this.bubbles.filter((b) => { b.life -= dt; b.r += dt * 7; return b.life > 0; });

      if (this.stepIndex > 0 && this.oilTemp > 0.35 && Math.random() < (0.2 + this.fireLevel * 0.08)) {
        this.steam.push({
          x: (Math.random() - 0.5) * 95,
          y: (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 14,
          vy: -26 - Math.random() * 30,
          r: 10 + Math.random() * 14,
          alpha: 0.28 + this.oilTemp * 0.2,
          dark: this.burnLevel > 0.45
        });
      }
      this.steam = this.steam.filter((s) => {
        s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 11; s.alpha -= dt * 0.24;
        return s.alpha > 0.02;
      });
      this.sparks = this.sparks.filter((sp) => {
        sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 120 * dt; sp.life -= dt;
        return sp.life > 0;
      });

      if (window.WokDiner.Audio) {
        const act = this.stepIndex > 0
          ? (0.38 + (this.tossLift > 2 ? 0.5 : 0) + this.stirEnergy * 0.4 + (this.liquidPour ? 0.55 : 0))
          : (this.oilTemp > 0.3 ? 0.2 : 0.05);
        window.WokDiner.Audio.updateCookingLoop(this.fireLevel, this.oilTemp, act, isKitchenActive);
      }
    }

    render(time) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + this.wokShakeX;
      const cy = h * 0.65;
      const scale = Math.min(w / 340, h / 250, 1.15);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // 1. 瓦斯爐火光
      this._drawBurnerFlames(ctx, time);

      // 2. 翻鍋位移動畫
      ctx.save();
      ctx.translate(0, -this.tossLift * 0.38);
      ctx.rotate(-this.tossTilt * 0.14);

      // 鍋底陰影
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 32 + this.tossLift * 0.25, 118, 52, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. 使用者提供的手繪鐵鍋原圖 (wok_hero.png)
      const wokSpr = getFoodSprite('./assets/wok_hero.png');
      if (wokSpr) {
        const drawW = 300;
        const drawH = drawW * (wokSpr.naturalHeight / wokSpr.naturalWidth);
        ctx.drawImage(wokSpr, -drawW * 0.43, -drawH * 0.56, drawW, drawH);
      }

      // 4. 油光面與熱度波紋＋直覺鍋緣火候光暈
      this._drawOilPool(ctx, time);
      this._drawHeatRimGlow(ctx, time);

      if (this.wokHeiFlash > 0.05) this._drawWokHeiFlames(ctx, time);

      // 油泡
      for (const b of this.bubbles) {
        ctx.strokeStyle = 'rgba(255, 234, 180, 0.62)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 4, b.r, b.r * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 液體繞 3 圈殘影軌跡
      if (this.liquidPour) {
        this._drawLiquidTrail(ctx, this.liquidPour);
      }

      // 食材粒子（依高度排序）
      const sorted = [...this.particles].sort((a, b) => (a.y + a.z * 0.1) - (b.y + b.z * 0.1));
      for (const p of sorted) {
        this._drawIngredientParticle(ctx, p);
      }

      // 液體傾倒流線＋上方碗匙
      if (this.liquidPour) {
        this._drawLiquidPourStream(ctx, this.liquidPour);
      }

      // 醬汁波紋閃光
      if (this.sauceSplash > 0.02) {
        ctx.strokeStyle = `rgba(255, 215, 140, ${this.sauceSplash * 0.6})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 2, 30 + (1 - this.sauceSplash) * 62, 18 + (1 - this.sauceSplash) * 34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 跟著手指／滑鼠攪拌的金屬鍋鏟
      if (this.stirCursor && this.stepIndex > 0) {
        this._drawSpatulaCursor(ctx, this.stirCursor.x, this.stirCursor.y);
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

    _drawLiquidTrail(ctx, lp) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < lp.trail.length; i++) {
        const prev = lp.trail[i - 1];
        const cur = lp.trail[i];
        ctx.strokeStyle = lp.color;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = cur.r;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y + 4);
        ctx.lineTo(cur.x, cur.y + 4);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 250, 225, 0.35)';
        ctx.lineWidth = Math.max(1.5, cur.r * 0.35);
        ctx.beginPath();
        ctx.moveTo(prev.x - 1, prev.y + 2);
        ctx.lineTo(cur.x - 1, cur.y + 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawLiquidPourStream(ctx, lp) {
      if (lp.trail.length === 0) return;
      const head = lp.trail[lp.trail.length - 1];
      const bowlX = head.x + 12;
      const bowlY = head.y - 68;

      ctx.save();
      // 流下的液柱
      ctx.strokeStyle = lp.color;
      ctx.lineWidth = lp.step.shape === 'egg' ? 7 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bowlX - 8, bowlY + 12);
      ctx.quadraticCurveTo(head.x + 4, (bowlY + head.y) * 0.5, head.x, head.y + 4);
      ctx.stroke();

      // 傾倒中的小碗
      ctx.translate(bowlX, bowlY);
      ctx.rotate(-0.65);
      ctx.fillStyle = '#f5ede0';
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawSpatulaCursor(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.55);
      ctx.fillStyle = '#9ca3af';
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -6, 22, 16, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(6, -3, 38, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawBurnerFlames(ctx, time) {
      if (this.fireLevel <= 0) return;
      const tongues = 12 + this.fireLevel * 3;
      const radius = 58 + this.fireLevel * 8;
      const flameH = 12 + this.fireLevel * 9;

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

    _drawHeatRimGlow(ctx, time) {
      if (this.fireLevel <= 0 && !this.activeOrder) return;
      const prog = this.getProgressState();
      const pulse = 0.55 + 0.45 * Math.sin(time * 0.011);
      ctx.save();
      if (this.burnLevel >= 0.35) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 + pulse * 0.42})`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(0, 4, 86, 44, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (prog.inPerfect && this.stepIndex >= 3) {
        ctx.strokeStyle = `rgba(110, 231, 183, ${0.52 + pulse * 0.42})`;
        ctx.lineWidth = 4.5;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, 4, 85, 43, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (this.activeOrder && this.fireLevel === (this.activeOrder.recipe.idealFire || 3)) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.26 + pulse * 0.28})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 4, 84, 42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawOilPool(ctx, time) {
      const shimmer = 0.14 + this.oilTemp * 0.28;
      const oilGrad = ctx.createRadialGradient(-10, -2, 8, 0, 4, 72);
      oilGrad.addColorStop(0, `rgba(255, 206, 95, ${shimmer})`);
      oilGrad.addColorStop(0.6, `rgba(217, 132, 34, ${shimmer * 0.7})`);
      oilGrad.addColorStop(1, 'rgba(180, 90, 15, 0)');
      ctx.fillStyle = oilGrad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 76, 38, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.oilTemp > 0.32) {
        const wave = Math.sin(time * 0.009) * 2.5;
        ctx.strokeStyle = `rgba(255, 234, 175, ${0.1 + this.oilTemp * 0.16})`;
        ctx.lineWidth = 1.3;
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
      const col = lerpHexColor(p.baseColor, p.cookedColor, Math.min(1, p.cook * 0.85 + p.sear * 0.35));
      const finalCol = p.char > 0.25 ? lerpHexColor(col, '#1c1613', (p.char - 0.25) * 1.15) : col;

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

      if (p.char < 0.45 && this.oilTemp > 0.35) {
        ctx.fillStyle = `rgba(255, 248, 220, ${0.24 + p.sear * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(-p.size * 0.25, -p.size * 0.2, p.size * 0.38, p.size * 0.18, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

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
    } else if (v.tier === 'mismatched') {
      ctx.fillStyle = 'rgba(126, 34, 206, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.78, radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      const pulse = time !== undefined ? (0.55 + 0.45 * Math.sin(time * 0.01)) : 0.8;
      ctx.fillStyle = `rgba(216, 180, 254, ${0.85 * pulse})`;
      ctx.font = `bold ${Math.round(radius * 0.42)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('?', -radius * 0.35, -radius * 0.12);
      ctx.fillText('?', radius * 0.32, radius * 0.04);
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
          : (v.tier === 'mismatched'
            ? `rgba(192, 132, 252, ${alpha * 1.15})`
            : `rgba(255, 246, 232, ${alpha})`);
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
    return `rgb(${Math.round(a.r + (b.r - a.r) * k)}, ${Math.round(a.g + (b.g - a.g) * k)}, ${Math.round(a.b + (b.b - a.b) * k)})`;
  }

  function parseHex(hex) {
    const clean = (hex || '#ffffff').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  window.WokDiner.WokEngine = WokEngine;
  window.WokDiner.drawPlatedDish = drawPlatedDish;
})();
