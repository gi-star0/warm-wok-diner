(function () {
  window.WokDiner = window.WokDiner || {};

  class DiningEngine {
    constructor(diningCanvas, windowCanvas, callbacks) {
      this.canvas = diningCanvas;
      this.ctx = diningCanvas.getContext('2d');
      this.winCanvas = windowCanvas;
      this.winCtx = windowCanvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.seats = [null, null]; // max 2 seats
      this.readyTray = []; // plated dishes waiting to be served
      this.selectedTrayId = null;

      this.totalGuestsTonight = 4;
      this.spawnedGuests = 0;
      this.completedGuests = 0;
      this.nextSpawnTimer = 0.8;
      this.recentCustomerIds = [];

      // 門口木拉門動畫
      this.doorOpen = 0; // 0..1

      // 背景與吧台前緣遮罩（統一由 canvas 同座標系繪製，確保表弟／表妹確實站在吧台裡面）
      this.bgImg = new Image();
      this.bgReady = false;
      this.bgImg.onload = () => { this.bgReady = true; };
      this.bgImg.src = './assets/bg_dining.jpg';

      this.counterImg = new Image();
      this.counterReady = false;
      this.counterImg.onload = () => { this.counterReady = true; };
      this.counterImg.src = './assets/bg_dining_counter.png';

      // 親戚小孩幫手外場動態（站在吧台中央後方，活動範圍限制在吧台內側）
      this.helpers = [
        { id: 'akai', xNorm: 0.37, targetXNorm: 0.37, bubble: '', bubbleTimer: 0, workingSeat: -1, teaTargetSeat: -1 },
        { id: 'xiaozhen', xNorm: 0.56, targetXNorm: 0.56, bubble: '', bubbleTimer: 0, workingSeat: -1, teaTargetSeat: -1 }
      ];

      this.spotlight = null; // 第一口 PERFECT 驚豔特寫演出
      this.cameraFlash = 0;  // 部落客暗訪夜閃光燈
      this.rainDrops = Array.from({ length: 28 }, () => ({
        x: Math.random(),
        y: Math.random(),
        len: 10 + Math.random() * 14,
        speed: 0.75 + Math.random() * 0.55
      }));

      this.floatingTexts = [];
      this._bindEvents();
      this.resize();
    }

    _getCoverRect(img, w, h) {
      const iw = img.naturalWidth || 756;
      const ih = img.naturalHeight || 1344;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const offX = (w - dw) * 0.5;
      const offY = (h - dh) * 0.5;
      return { offX, offY, dw, dh, scale, iw, ih };
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        const seatXs = [this.w * 0.27, this.w * 0.73];
        const hitSeat = seatXs.findIndex((sx) => Math.abs(px - sx) < this.w * 0.22 && py > this.h * 0.30);
        if (hitSeat !== -1) {
          this.tryServeSeat(hitSeat);
        }
      });
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));
      if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w;
      this.h = h;

      const wRect = this.winCanvas.getBoundingClientRect();
      const ww = Math.max(200, Math.round(wRect.width));
      const wh = Math.max(80, Math.round(wRect.height));
      if (this.winCanvas.width !== ww * dpr || this.winCanvas.height !== wh * dpr) {
        this.winCanvas.width = ww * dpr;
        this.winCanvas.height = wh * dpr;
      }
      this.winCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ww = ww;
      this.wh = wh;
    }

    startNight(guestCount, storyNightObjOrBool) {
      this.seats = [null, null];
      this.readyTray = [];
      this.selectedTrayId = null;
      this.spawnedGuests = 0;
      this.completedGuests = 0;
      if (storyNightObjOrBool && typeof storyNightObjOrBool === 'object' && storyNightObjOrBool.isStoryNight && Array.isArray(storyNightObjOrBool.storyGuests)) {
        this.isStoryNight = true;
        this.storyChapter = storyNightObjOrBool;
        this.storyQueue = storyNightObjOrBool.storyGuests.slice();
        this.totalGuestsTonight = this.storyQueue.length;
        this.isBonusDay10 = storyNightObjOrBool.night === 10;
        this.bonusQueue = [];
      } else {
        this.isStoryNight = false;
        this.storyChapter = null;
        this.storyQueue = [];
        this.totalGuestsTonight = guestCount;
        this.isBonusDay10 = Boolean(storyNightObjOrBool);
        this.bonusQueue = this.isBonusDay10 ? ['teacher', 'principal', 'star', 'president'] : [];
      }
      this.nextSpawnTimer = this.isStoryNight ? 0.35 : 0.7;
      const State = window.WokDiner.State;
      const isDay1Uncle = Boolean(State.save.night === 1 && !State.save.day1UncleDone && !this.isStoryNight);
      this.day1UnclePending = isDay1Uncle;
      this.day1UncleHoldOthers = isDay1Uncle;
      this.day1HideAkai = isDay1Uncle;
      if (isDay1Uncle) this.nextSpawnTimer = 0.25;
      this.recentCustomerIds = [];
      this.doorOpen = 0;
      this.floatingTexts = [];
      this.helpers[0].xNorm = 0.37;
      this.helpers[0].targetXNorm = 0.37;
      this.helpers[0].workingSeat = -1;
      this.helpers[0].teaTargetSeat = -1;
      this.helpers[0].bubble = '';
      this.helpers[1].xNorm = 0.56;
      this.helpers[1].targetXNorm = 0.56;
      this.helpers[1].workingSeat = -1;
      this.helpers[1].teaTargetSeat = -1;
      this.helpers[1].bubble = '';
      this.spotlight = null;
      this.cameraFlash = 0;
      this._emitChange();
    }

    addPlatedDish(dish) {
      this.readyTray.push(dish);
      this.selectedTrayId = dish.id;
      this._emitChange();
    }

    selectTrayDish(dishId) {
      this.selectedTrayId = dishId;
      this._emitChange();
    }

    discardTrayDish(dishId) {
      const idx = this.readyTray.findIndex((d) => d.id === dishId);
      if (idx === -1) return false;
      this.readyTray.splice(idx, 1);
      if (this.selectedTrayId === dishId) {
        this.selectedTrayId = this.readyTray.length ? this.readyTray[0].id : null;
      }
      if (window.WokDiner.Audio) window.WokDiner.Audio.dumpTrash();
      this._emitChange();
      return true;
    }

    isDishOrphaned(dish) {
      return !this.seats.some(
        (s) => s && s.phase === 'waiting_food' && s.recipe.id === dish.recipe.id
      );
    }

    getPendingOrders() {
      const orders = [];
      this.seats.forEach((s, idx) => {
        if (s && s.phase === 'waiting_food') {
          const alreadyPlated = this.readyTray.some(
            (d) => d.seatIndex === idx && d.recipe.id === s.recipe.id
          );
          if (!alreadyPlated) {
            orders.push({
              id: s.orderId,
              seatIndex: idx,
              customerId: s.customer.id,
              customerName: s.customer.name,
              isRegular: s.customer.isRegular,
              recipe: s.recipe,
              isSpecial: Boolean(s.currentDish && s.currentDish.isSpecial),
              dishIndex: (s.currentDishIndex || 0) + 1,
              totalDishes: (s.orderQueue && s.orderQueue.length) || 1,
              customRequest: s.customRequest || null,
              infinitePatience: Boolean(s.infinitePatience),
              patienceRatio: s.infinitePatience ? 1 : (s.maxPatience > 0 ? Math.max(0, s.patience / s.maxPatience) : 1),
              patienceSec: s.infinitePatience ? null : Math.ceil(s.patience)
            });
          }
        }
      });
      return orders;
    }

    isNightFinished() {
      return (
        this.completedGuests >= this.totalGuestsTonight &&
        this.seats[0] === null &&
        this.seats[1] === null
      );
    }

    tryServeSeat(seatIndex) {
      const seat = this.seats[seatIndex];
      if (!seat || seat.phase !== 'waiting_food') return false;
      if (this.readyTray.length === 0) return false;

      // 確實端出玩家所選的盤子（若未選中才取第一盤），送錯餐會讓客人直接生氣離開！
      let dishIdx = this.readyTray.findIndex((d) => d.id === this.selectedTrayId);
      if (dishIdx === -1) dishIdx = 0;

      const dish = this.readyTray.splice(dishIdx, 1)[0];
      this.selectedTrayId = this.readyTray.length ? this.readyTray[0].id : null;

      if (dish.recipe.id !== seat.recipe.id) {
        this._triggerAngryDeparture(seat, 'wrong_dish');
        return true;
      }

      seat.servedDish = dish;
      seat.phase = 'seeing';
      seat.phaseTimer = 1.2;
      const tier = dish.visual.tier;
      const wrongList = (dish.visual.wrongIngredients || []).join('、');
      if (tier === 'mismatched') {
        seat.bubble = wrongList
          ? `呃…老闆，加了「${wrongList}」這盤神秘料理…是暗黑實驗菜嗎💦`
          : '呃…這盤料理看起來有點神秘…真的是我要點的菜嗎💦';
      } else if (dish.visual.creativeTwist && wrongList) {
        seat.bubble = `咦？多了一股「${wrongList}」的意外香氣，挺特別的耶！`;
      } else {
        seat.bubble = this._pickLine(seat.customer.lines.seeing[tier] || seat.customer.lines.seeing.watery);
      }

      if (window.WokDiner.Audio) window.WokDiner.Audio.plateServe();
      this._emitChange();
      return true;
    }

    _triggerAngryDeparture(seat, reason) {
      seat.phase = 'leaving_angry';
      seat.leaveReason = reason;
      seat.phaseTimer = 1.45;
      seat.servedDish = null;
      seat.bubble = reason === 'wrong_dish'
        ? '咦？我點的不是這道耶…不吃了！'
        : '等太久了，我先走了！';

      if (window.WokDiner.Audio && window.WokDiner.Audio.angryLeave) {
        window.WokDiner.Audio.angryLeave();
      }

      const sx = seat.seatIndex === 0 ? this.w * 0.27 : this.w * 0.73;
      const cov = this._getCoverRect(this.bgImg, this.w, this.h);
      const custY = Math.min(this.h * 0.96, cov.offY + 1118 * cov.scale);
      const charScale = Math.min(this.w / 410, 1.0);
      this.floatingTexts.push({
        x: sx,
        y: Math.min(this.h * 0.74, custY - 96 * charScale),
        text: reason === 'wrong_dish' ? '💢 送錯餐・生氣離開' : '⏰ 等太久・離開了',
        color: '#fca5a5',
        life: 1.9
      });
      if (this.callbacks.onSeatAbandoned) {
        this.callbacks.onSeatAbandoned(seat, reason);
      }
      this._emitChange();
    }

    _spawnCustomer() {
      const freeSeat = this.seats[0] === null ? 0 : (this.seats[1] === null ? 1 : -1);
      if (freeSeat === -1 || this.spawnedGuests >= this.totalGuestsTonight) return;

      const Data = window.WokDiner.Data;
      const State = window.WokDiner.State;
      const unlocked = State.getUnlockedRecipeObjects();

      let customer = null;
      let recipe = null;
      let forcedArriveLine = null;
      let infinitePatience = false;

      if (this.day1UnclePending) {
        this.day1UnclePending = false;
        customer = Data.getCustomer('uncle');
        recipe = Data.getRecipe('scallion_beef') || unlocked[0];
        forcedArriveLine = '開業大吉！叔叔我不趕時間，慢慢炒喔～';
        infinitePatience = true;
      } else if (this.isStoryNight && this.storyQueue && this.storyQueue.length > 0) {
        const entry = this.storyQueue.shift();
        customer = Data.getCustomer(entry.customerId);
        recipe = Data.getRecipe(entry.recipeId) || unlocked[0];
        forcedArriveLine = entry.arriveLine || null;
      } else if (this.isBonusDay10 && this.bonusQueue && this.bonusQueue.length > 0) {
        const vipId = this.bonusQueue.shift();
        customer = Data.getCustomer(vipId);
        recipe = Data.getRecipe(customer.bonusRecipeId) || unlocked[0];
        if (this.callbacks.onVipStory && customer.bonusStory) {
          this.callbacks.onVipStory(customer);
        }
      } else {
        const occupiedIds = this.seats.filter(Boolean).map((s) => s.customer.id);
        let pool = Data.CUSTOMERS.slice();
        if (State.save.unlockedVips && State.save.unlockedVips.length > 0) {
          State.save.unlockedVips.forEach((vid) => {
            const vc = Data.getCustomer(vid);
            if (vc) pool.push(vc);
          });
        }
        let filtered = pool.filter(
          (c) => !occupiedIds.includes(c.id) && !this.recentCustomerIds.includes(c.id)
        );
        if (filtered.length === 0) {
          filtered = pool.filter((c) => !occupiedIds.includes(c.id));
        }
        customer = filtered[Math.floor(Math.random() * filtered.length)];
        this.recentCustomerIds.push(customer.id);
        if (this.recentCustomerIds.length > 4) this.recentCustomerIds.shift();

        const favUnlocked = unlocked.filter((r) => customer.favorites.includes(r.id));
        const hiddenUnlocked = unlocked.filter((r) => r.unlockType === 'hidden');
        const weeklyLatest = State.save.latestWeeklyRecipeId ? Data.getRecipe(State.save.latestWeeklyRecipeId) : null;
        const highPriceUnlocked = unlocked.filter((r) => r.price >= 180);
        const decorBuffs = State.getActiveDecorBuffs();

        const pickOneDish = (excludeId) => {
          const specialId = State.hasSkill && State.hasSkill(20) ? State.save.dailySpecialId : null;
          const specialObj = specialId ? unlocked.find((r) => r.id === specialId && r.id !== excludeId) : null;
          const cand = unlocked.filter((r) => r.id !== excludeId);
          const pool = cand.length ? cand : unlocked;

          if (specialObj && Math.random() < 0.55) {
            return { recipe: specialObj, isSpecial: true };
          }
          if (weeklyLatest && pool.some((r) => r.id === weeklyLatest.id) && Math.random() < 0.25) {
            return { recipe: weeklyLatest, isSpecial: false };
          }
          if (decorBuffs.highPriceBias > 0 && highPriceUnlocked.length > 0 && Math.random() < decorBuffs.highPriceBias) {
            const hp = highPriceUnlocked.filter((r) => r.id !== excludeId);
            if (hp.length) return { recipe: hp[Math.floor(Math.random() * hp.length)], isSpecial: false };
          }
          if (hiddenUnlocked.length > 0 && Math.random() < 0.32) {
            const hd = hiddenUnlocked.filter((r) => r.id !== excludeId);
            if (hd.length) return { recipe: hd[Math.floor(Math.random() * hd.length)], isSpecial: false };
          }
          if (favUnlocked.length > 0 && Math.random() < 0.6) {
            const fv = favUnlocked.filter((r) => r.id !== excludeId);
            if (fv.length) return { recipe: fv[Math.floor(Math.random() * fv.length)], isSpecial: false };
          }
          return { recipe: pool[Math.floor(Math.random() * pool.length)], isSpecial: false };
        };

        const d1 = pickOneDish(null);
        recipe = d1.recipe;
        var orderQueue = [{ recipe: d1.recipe, isSpecial: d1.isSpecial }];
        // 第 20 天起：熟客有 80% 機率一次連點兩道菜！（特別故事夜除外）
        if (State.save.night >= 20 && !this.isStoryNight && customer.isRegular && unlocked.length >= 2 && Math.random() < 0.80) {
          const d2 = pickOneDish(d1.recipe.id);
          orderQueue.push({ recipe: d2.recipe, isSpecial: d2.isSpecial });
        }
      }

      if (typeof orderQueue === 'undefined') {
        var orderQueue = [{ recipe, isSpecial: false }];
      }

      const diff = window.WokDiner.State.getDifficultyConfig();
      const maxPatience = diff.patienceSeconds || 45;

      // 第 3 天起偶爾會有客製化微調要求，達成額外領賞金（特別故事夜與第 1 天叔叔除外）
      let customRequest = null;
      if (!infinitePatience && !this.isBonusDay10 && !this.isStoryNight && State.save.night >= 3 && Data.CUSTOM_REQUESTS && Math.random() < 0.30) {
        customRequest = Data.CUSTOM_REQUESTS[Math.floor(Math.random() * Data.CUSTOM_REQUESTS.length)];
      }

      this.seats[freeSeat] = {
        seatIndex: freeSeat,
        orderId: 'ord_' + Date.now() + '_' + freeSeat,
        customer,
        orderQueue,
        currentDishIndex: 0,
        currentDish: orderQueue[0],
        recipe,
        customRequest,
        infinitePatience,
        teaServed: false,
        phase: 'entering', // entering -> waiting_food -> seeing -> eating -> feedback -> waiting_cleanup | leaving_angry
        phaseTimer: 1.05,
        enterProgress: 0,
        maxPatience,
        patience: maxPatience,
        leaveReason: null,
        bubble: forcedArriveLine || this._pickLine(customer.lines.arrive),
        servedDish: null
      };

      this.spawnedGuests += 1;
      this.doorOpen = 1.0;
      if (window.WokDiner.Audio) window.WokDiner.Audio.doorChime();
      this._emitChange();
    }

    _pickLine(arr) {
      if (!arr || arr.length === 0) return '';
      return arr[Math.floor(Math.random() * arr.length)];
    }

    update(dt) {
      this.doorOpen = Math.max(0, this.doorOpen - dt * 0.9);
      this.cameraFlash = Math.max(0, this.cameraFlash - dt * 2.2);

      // 更新第一口 PERFECT 驚豔特寫
      if (this.spotlight) {
        this.spotlight.elapsed += dt;
        if (this.spotlight.elapsed >= this.spotlight.duration) {
          this.spotlight = null;
        }
      }

      // 更新雨夜窗外雨滴
      this.rainDrops.forEach((d) => {
        d.y += d.speed * dt;
        d.x -= d.speed * 0.14 * dt;
        if (d.y > 1.05 || d.x < -0.05) {
          d.y = -0.06;
          d.x = Math.random() * 1.1;
        }
      });

      // 隨天數加速來客節奏（第 10 天 Bonus 一次穩穩接待一位故事貴賓）
      const diff = window.WokDiner.State.getDifficultyConfig();
      const occupiedCount = (this.seats[0] ? 1 : 0) + (this.seats[1] ? 1 : 0);
      const maxSimultaneous = this.isStoryNight ? 2 : (this.isBonusDay10 ? 1 : 2);
      const holdForUncle = Boolean(this.day1UncleHoldOthers && this.spawnedGuests >= 1);
      if (!holdForUncle && occupiedCount < maxSimultaneous && this.spawnedGuests < this.totalGuestsTonight) {
        this.nextSpawnTimer -= dt;
        if (this.nextSpawnTimer <= 0) {
          this._spawnCustomer();
          this.nextSpawnTimer = diff.spawnMin + Math.random() * (diff.spawnMax - diff.spawnMin);
        }
      }

      // 更新每位客人狀態
      for (let i = 0; i < 2; i++) {
        const seat = this.seats[i];
        if (!seat) continue;

        if (seat.phase === 'entering') {
          seat.enterProgress = Math.min(1, seat.enterProgress + dt * 1.15);
          seat.phaseTimer -= dt;
          if (seat.phaseTimer <= 0) {
            seat.phase = 'waiting_food';
            const dishTag = (seat.orderQueue && seat.orderQueue.length > 1) ? `（1/${seat.orderQueue.length}）` : '';
            const spTag = (seat.currentDish && seat.currentDish.isSpecial) ? '⭐今日特餐・' : '';
            seat.bubble = seat.customRequest
              ? `老闆，${spTag}「${seat.recipe.name}」${dishTag}！${seat.customRequest.label}`
              : `老闆，${spTag}一份「${seat.recipe.name}」${dishTag}！`;
            this._emitChange();
          }
        } else if (seat.phase === 'waiting_food') {
          if (!seat.infinitePatience) {
            seat.patience = Math.max(0, seat.patience - dt);
            if (seat.patience <= 0) {
              this._triggerAngryDeparture(seat, 'timeout');
            }
          }
        } else if (seat.phase === 'leaving_angry') {
          seat.phaseTimer -= dt;
          if (seat.phaseTimer <= 0) {
            this.seats[i] = null;
            this.completedGuests += 1;
            const State = window.WokDiner.State;
            State.evening.lostCount = (State.evening.lostCount || 0) + 1;
            this._emitChange();
          }
        } else if (seat.phase === 'seeing') {
          seat.phaseTimer -= dt;
          if (seat.phaseTimer <= 0) {
            seat.phase = 'eating';
            seat.phaseTimer = 2.0;
            const tier = seat.servedDish.visual.tier;
            if (tier === 'mismatched') {
              seat.bubble = '嗚哇！這味道超衝擊…下次還是照正常菜譜炒吧哈哈💦';
            } else if (seat.servedDish.visual.creativeTwist) {
              seat.bubble = '嗯～跟平常不太一樣，但熱呼呼的也別有一番風味啦！';
            } else {
              seat.bubble = this._pickLine(seat.customer.lines.eating[tier] || seat.customer.lines.eating.watery);
            }
            if (window.WokDiner.Audio) {
              window.WokDiner.Audio.chopsticks();
              if (tier === 'perfect') {
                const ev = window.WokDiner.State.getTonightEvent();
                if (ev && ev.visual === 'flash') this.cameraFlash = 1.0;
                this.spotlight = {
                  customer: seat.customer,
                  recipe: seat.recipe,
                  text: seat.servedDish.visual.wokHeiBonus ? '🔥 鍋氣爆棚・神級第一口！' : '✨ 喔喔喔！就是這個台味！',
                  elapsed: 0,
                  duration: 1.45
                };
                window.setTimeout(() => {
                  if (window.WokDiner.Audio.perfectFanfare) window.WokDiner.Audio.perfectFanfare();
                  else window.WokDiner.Audio.delighted();
                }, 180);
              }
            }
            this._emitChange();
          }
        } else if (seat.phase === 'eating') {
          seat.phaseTimer -= dt;
          if (seat.phaseTimer <= 0) {
            this._finishEating(seat);
          }
        } else if (seat.phase === 'feedback') {
          seat.phaseTimer -= dt;
          if (seat.phaseTimer <= 0) {
            seat.phase = 'waiting_cleanup';
            this._assignHelperCleanup(i, seat);
          }
        }
      }

      // 更新親戚小孩幫手收桌＋表妹小蓁主動奉熱茶補耐心動作
      const unlockedHelpers = window.WokDiner.State.save.unlockedHelpers;

      // 小蓁偵測耐心低於 45% 的等待客人，主動端熱麥茶補回 +12 秒！
      const xz = this.helpers[1];
      if (unlockedHelpers.includes('xiaozhen') && xz.workingSeat === -1 && xz.teaTargetSeat === -1) {
        const needy = this.seats.find(
          (s) => s && s.phase === 'waiting_food' && !s.teaServed && s.maxPatience > 0 && (s.patience / s.maxPatience) < 0.45 && s.patience > 2.0
        );
        if (needy) {
          xz.teaTargetSeat = needy.seatIndex;
          xz.targetXNorm = needy.seatIndex === 0 ? 0.34 : 0.58;
          xz.bubble = '先喝杯熱麥茶暖暖胃喔🍵';
          xz.bubbleTimer = 2.0;
        }
      }

      this.helpers.forEach((h, hIdx) => {
        if (!unlockedHelpers.includes(h.id)) return;
        const step = dt * 1.15;
        if (Math.abs(h.xNorm - h.targetXNorm) > 0.01) {
          h.xNorm += Math.sign(h.targetXNorm - h.xNorm) * Math.min(step, Math.abs(h.targetXNorm - h.xNorm));
        } else if (h.teaTargetSeat !== -1) {
          const seat = this.seats[h.teaTargetSeat];
          if (seat && seat.phase === 'waiting_food' && !seat.teaServed) {
            seat.teaServed = true;
            seat.patience = Math.min(seat.maxPatience, seat.patience + 12);
            seat.bubble = '謝謝小蓁的熱茶～我不急啦！';
            if (window.WokDiner.Audio && window.WokDiner.Audio.teaPour) {
              window.WokDiner.Audio.teaPour();
            }
            const sx = seat.seatIndex === 0 ? this.w * 0.27 : this.w * 0.73;
            this.floatingTexts.push({
              x: sx,
              y: this.h * 0.50,
              text: '🍵 熱茶奉上 +12s',
              color: '#86efac',
              life: 1.9
            });
            this._emitChange();
          }
          h.teaTargetSeat = -1;
          h.targetXNorm = hIdx === 0 ? 0.37 : 0.56;
        } else if (h.workingSeat !== -1) {
          const seat = this.seats[h.workingSeat];
          if (seat && seat.phase === 'waiting_cleanup') {
            this._completeCheckout(h, seat, hIdx);
          }
          h.workingSeat = -1;
          h.targetXNorm = hIdx === 0 ? 0.37 : 0.56;
        }
        if (h.bubbleTimer > 0) {
          h.bubbleTimer -= dt;
          if (h.bubbleTimer <= 0) h.bubble = '';
        }
      });

      // 飄浮金額字
      this.floatingTexts = this.floatingTexts.filter((ft) => {
        ft.y -= dt * 26;
        ft.life -= dt;
        return ft.life > 0;
      });
    }

    _finishEating(seat) {
      const State = window.WokDiner.State;
      const tier = seat.servedDish.visual.tier;
      if (seat.customer && seat.customer.id === 'uncle' && !seat.uncleStoryPlayed) {
        seat.uncleStoryPlayed = true;
        if (this.callbacks.onDay1UncleFinished) {
          this.callbacks.onDay1UncleFinished(seat);
          return;
        }
      }
      if (seat.customer && seat.customer.isVip && State.recordVipVisit) {
        State.recordVipVisit(seat.customer.id);
      }
      const triggered = State.recordRegularVisit(seat.customer.id, tier);

      if (triggered) {
        seat.phase = 'feedback';
        seat.phaseTimer = 2.4;
        seat.bubble = seat.customer.feedbackQuote;
        if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
        this._emitChange();
      } else {
        seat.phase = 'waiting_cleanup';
        this._assignHelperCleanup(seat.seatIndex, seat);
      }
    }

    _assignHelperCleanup(seatIndex, seat) {
      const State = window.WokDiner.State;
      const unlocked = State.save.unlockedHelpers;
      const candidates = this.helpers.filter((h) => unlocked.includes(h.id) && h.workingSeat === -1);
      const chosen = candidates[0] || this.helpers[0];
      chosen.workingSeat = seatIndex;
      chosen.targetXNorm = seatIndex === 0 ? 0.30 : 0.58;
      chosen.bubble = chosen.id === 'akai' ? '我來收盤子囉！' : '辛苦老闆，這桌我來整理～';
      chosen.bubbleTimer = 1.6;
      seat.bubble = '吃得好滿足，慢走再見～';
      this._emitChange();
    }

    _completeCheckout(helper, seat) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const dish = seat.servedDish;
      const tier = dish.visual.tier;
      const outcome = State.recordDishOutcome ? State.recordDishOutcome(tier) : { streakGemBonus: 0 };
      const burnerData = Data.BURNER_UPGRADES[State.save.burnerLevel - 1] || Data.BURNER_UPGRADES[0];
      const decorBuffs = State.getActiveDecorBuffs();
      const ev = State.getTonightEvent();
      const burnerTip = burnerData.tipBonus || 0;
      const decorTip = decorBuffs.tipBonus || 0;
      const evTip = ev ? (ev.tipBonus || 0) : 0;
      const wokHeiExtra = dish.visual.wokHeiBonus ? 0.08 : 0;

      // 燒焦菜收半價，不對應實驗菜僅收 35% 材料費（不給小費）
      const base = tier === 'mismatched'
        ? Math.round(dish.recipe.price * 0.35)
        : (tier === 'burnt' ? Math.round(dish.recipe.price * 0.5) : dish.recipe.price);

      let tip = 0;
      if (tier === 'perfect') {
        tip = Math.round(dish.recipe.price * (0.28 + (seat.customer.vipTipBonus || 0) + burnerTip + decorTip + evTip + wokHeiExtra));
        if (ev && ev.perfectFlatBonus) tip += ev.perfectFlatBonus;
        State.evening.perfectCount = (State.evening.perfectCount || 0) + 1;
      } else if (tier === 'good') {
        tip = Math.random() < 0.65 ? Math.round(dish.recipe.price * (0.12 + (seat.customer.vipTipBonus || 0) * 0.4 + burnerTip * 0.5 + decorTip + evTip * 0.5)) : 0;
      }

      // 食材盤風味小偏差：溫和減扣小費（每偏差 1 次 -15% 小費）
      const dev = dish.visual.flavorDeviation || 0;
      if (dev > 0 && tip > 0) {
        tip = Math.max(0, Math.round(tip * Math.max(0.25, 1 - dev * 0.15)));
      }

      const sx = seat.seatIndex === 0 ? this.w * 0.27 : this.w * 0.73;

      // 客製化微調額外賞金
      if (seat.customRequest && seat.customRequest.check(dish)) {
        tip += seat.customRequest.bonus;
        this.floatingTexts.push({
          x: sx,
          y: this.h * 0.50,
          text: `🔥 客製好評 +NT$${seat.customRequest.bonus}`,
          color: '#fdba74',
          life: 2.0
        });
      }

      // 美食部落客暗訪夜目標達成獎金
      if (ev && ev.bloggerGoal && State.evening.perfectCount === ev.bloggerGoal && State.evening.eventBonusEarned === 0) {
        State.addCash(ev.bloggerBonus);
        State.evening.eventBonusEarned = ev.bloggerBonus;
        State.evening.eventName = ev.name;
        this.floatingTexts.push({
          x: this.w * 0.5,
          y: this.h * 0.28,
          text: `📸 部落客好評賞 +NT$${ev.bloggerBonus}！`,
          color: '#fef08a',
          life: 2.6
        });
      }

      const total = base + tip;
      State.addCash(total);
      const expGain = tier === 'perfect' ? 22 : 12;
      const expRes = State.addExp ? State.addExp(expGain) : { leveledUp: false };
      State.evening.servedCount += 1;
      State.evening.baseEarned += base;
      State.evening.tipsEarned += tip;
      State.evening.dishesCooked.push({
        recipeId: dish.recipe.id,
        tier,
        customerName: seat.customer.name,
        missReason: dish.visual.missReason || ''
      });

      this.floatingTexts.push({
        x: sx,
        y: this.h * 0.58,
        text: tier === 'mismatched'
          ? `🧪 走味實驗菜 +NT$${base}`
          : (tier === 'burnt'
            ? `+NT$${base} (燒焦半價)`
            : (tip > 0 ? `+NT$${base} (+小費 ${tip})` : `+NT$${base}`)),
        color: tier === 'mismatched' ? '#d8b4fe' : (tier === 'burnt' ? '#fca5a5' : (tip > 0 ? '#fde047' : '#a7f3d0')),
        life: 1.8
      });

      if (expRes && expRes.leveledUp) {
        this.floatingTexts.push({
          x: this.w * 0.5,
          y: this.h * 0.34,
          text: `🎉 主理人升至 LV.${expRes.newLevel}！`,
          color: '#fde047',
          life: 2.8
        });
      }

      if (outcome.streakGemBonus > 0) {
        this.floatingTexts.push({
          x: sx,
          y: this.h * 0.43,
          text: `💎 +${outcome.streakGemBonus} 五連完美鑽石！`,
          color: '#7dd3fc',
          life: 2.3
        });
      }

      // 第 20 天熟客連點第 2 道菜：先收第 1 道餐費，再無縫切換下一道並重給耐心條！
      if (seat.orderQueue && seat.currentDishIndex + 1 < seat.orderQueue.length) {
        seat.currentDishIndex += 1;
        seat.currentDish = seat.orderQueue[seat.currentDishIndex];
        seat.recipe = seat.currentDish.recipe;
        seat.orderId = 'ord_' + Date.now() + '_' + seat.seatIndex + '_' + (seat.currentDishIndex + 1);
        seat.phase = 'waiting_food';
        seat.patience = seat.maxPatience;
        seat.servedDish = null;
        seat.teaServed = false;
        seat.bubble = `這道好讚！再幫我加點「${seat.recipe.name}」（${seat.currentDishIndex + 1}/${seat.orderQueue.length}）！`;
        helper.bubble = `收下第 1 道 NT$${total}～再加點喔！`;
        helper.bubbleTimer = 2.0;
        if (window.WokDiner.Audio) {
          window.WokDiner.Audio.coinTip();
          window.WokDiner.Audio.doorChime();
        }
        this.floatingTexts.push({
          x: sx,
          y: this.h * 0.49,
          text: `🍽️ 加點第 ${seat.currentDishIndex + 1} 道！`,
          color: '#fed7aa',
          life: 2.1
        });
        this._emitChange();
        return;
      }

      helper.bubble = tip > 0 ? `收齊 NT$${total} 還多留了小費！` : `NT$${total} 入帳啦～`;
      helper.bubbleTimer = 2.0;

      if (window.WokDiner.Audio) window.WokDiner.Audio.coinTip();

      this.seats[seat.seatIndex] = null;
      this.completedGuests += 1;
      this._emitChange();
    }

    _emitChange() {
      if (this.callbacks.onChange) this.callbacks.onChange();
    }

    render(time) {
      this._renderDiningRoom(time);
      this._renderKitchenWindow(time);
    }

    _renderKitchenWindow(time) {
      const ctx = this.winCtx;
      const w = this.ww;
      const h = this.wh;
      ctx.clearRect(0, 0, w, h);

      // 暖光氛圍透入磨砂玻璃
      const ev = window.WokDiner.State.getTonightEvent();
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.5, w * 0.65);
      if (ev && ev.visual === 'rain') {
        glow.addColorStop(0, `rgba(125, 185, 255, ${0.24 + this.doorOpen * 0.14})`);
        glow.addColorStop(1, 'rgba(15, 24, 42, 0.26)');
      } else {
        glow.addColorStop(0, `rgba(255, 175, 80, ${0.22 + this.doorOpen * 0.14})`);
        glow.addColorStop(1, 'rgba(30, 14, 6, 0.12)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      if (ev && ev.visual === 'rain') {
        ctx.strokeStyle = 'rgba(200, 228, 255, 0.35)';
        ctx.lineWidth = 1.2;
        this.rainDrops.forEach((d) => {
          const rx = d.x * w;
          const ry = d.y * h;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 2, ry + d.len * 0.7);
          ctx.stroke();
        });
      }

      // 模糊人影（走進或入座）
      const Chars = window.WokDiner.Characters;
      for (let i = 0; i < 2; i++) {
        const s = this.seats[i];
        if (!s) continue;
        const targetX = i === 0 ? w * 0.28 : w * 0.72;
        const x = s.phase === 'entering'
          ? w * 0.5 + (targetX - w * 0.5) * s.enterProgress
          : targetX;
        const y = h * 0.88;
        const alpha = s.phase === 'entering' ? 0.35 + s.enterProgress * 0.3 : 0.65;
        Chars.drawFrostedSilhouette(ctx, x, y, 0.85, alpha, time);
      }
    }

    _renderDiningRoom(time) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      ctx.clearRect(0, 0, w, h);

      const save = window.WokDiner.State.save;
      const Data = window.WokDiner.Data;
      const Chars = window.WokDiner.Characters;

      // 依已集齊 13/13 的外場大場景設定動態切換背景與吧台前景層
      const sceneId = (save.activeDiningScene && (save.activeDiningScene === 'classic' || (save.completedSets || []).includes(save.activeDiningScene)))
        ? save.activeDiningScene
        : 'classic';
      const sceneTheme = (Data.SHOP_THEMES || []).find((t) => t.id === sceneId) || Data.SHOP_THEMES[0];
      const activeBgImg = (sceneTheme && sceneTheme.diningBg && Chars.getSprite(sceneTheme.diningBg)) || (this.bgReady ? this.bgImg : null);
      const activeCounterImg = (sceneTheme && sceneTheme.diningCounter && Chars.getSprite(sceneTheme.diningCounter)) || (this.counterReady ? this.counterImg : null);

      const cov = this._getCoverRect(activeBgImg || this.bgImg, w, h);

      // 0. 繪製外場背景（與前景吧台共用相同 cover 座標，保證 100% 像素對齊）
      if (activeBgImg) {
        ctx.drawImage(activeBgImg, cov.offX, cov.offY, cov.dw, cov.dh);
      } else {
        ctx.fillStyle = '#1d1109';
        ctx.fillRect(0, 0, w, h);
      }

      // 1. 門拉開時的暖流光影與特殊夜晚氛圍（梅雨夜窗外雨絲／十日祭金點）
      const ev = window.WokDiner.State.getTonightEvent();
      if (ev && ev.visual === 'rain') {
        const dx = cov.offX + 145 * cov.scale;
        const dy = cov.offY + 382 * cov.scale;
        const dw = 278 * cov.scale;
        const dh = 328 * cov.scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(dx, dy, dw, dh);
        ctx.clip();
        ctx.fillStyle = 'rgba(30, 58, 95, 0.24)';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.strokeStyle = 'rgba(210, 232, 255, 0.55)';
        ctx.lineWidth = 1.3;
        this.rainDrops.forEach((d) => {
          const rx = dx + d.x * dw;
          const ry = dy + d.y * dh;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 2.6, ry + d.len * cov.scale);
          ctx.stroke();
        });
        ctx.restore();
      }
      if (this.doorOpen > 0.04) {
        ctx.fillStyle = `rgba(147, 197, 253, ${this.doorOpen * 0.16})`;
        ctx.fillRect(cov.offX + 165 * cov.scale, cov.offY + 380 * cov.scale, 130 * cov.scale * this.doorOpen, 320 * cov.scale);
      }

      // 2. 背景牆面裝飾與客製看板
      this._drawActiveDecor(ctx, cov, save.activeDecor, time, 'back');
      this._drawWallSignboard(ctx, cov.offX + 560 * cov.scale, cov.offY + 412 * cov.scale, save.signboard);

      // 3. 吧台裡面的表弟／表妹幫手（圖層在背景之上、前景吧台之下）
      const counterTopY = cov.offY + 716 * cov.scale;
      const hScale = Math.min(w / 420, 1.0);
      const helperBubbles = [];

      this.helpers.forEach((hObj) => {
        if (!save.unlockedHelpers.includes(hObj.id)) return;
        if (this.day1HideAkai && hObj.id === 'akai') return;
        const hData = Data.HELPERS.find((x) => x.id === hObj.id);
        const outfitId = save.equippedOutfits[hObj.id];
        const outfit = (Data.OUTFITS[hObj.id] || []).find((o) => o.id === outfitId);
        const clampedX = Math.max(0.24, Math.min(0.62, hObj.xNorm));
        const hx = cov.offX + cov.dw * clampedX;
        // 腳底稍微落於吧台緣下方，讓腰身以下自然被前景吧台遮住
        const hy = counterTopY + 78 * hScale;
        Chars.drawHelper(ctx, hx, hy, hScale, hData, outfit, hObj.workingSeat !== -1, time, false);
        if (hObj.bubble) {
          helperBubbles.push({
            x: hx,
            y: Math.max(46, hy - 166 * hScale),
            text: hObj.bubble
          });
        }
      });

      // 4. 前景吧台層（遮住幫手下半身，讓表弟／表妹真正站在櫃檯裡面）
      if (activeCounterImg) {
        ctx.drawImage(activeCounterImg, cov.offX, cov.offY, cov.dw, cov.dh);
      }

      // 4.5 吧台桌面裝飾（招財貓／小盆栽）
      this._drawActiveDecor(ctx, cov, save.activeDecor, time, 'front');

      // 4.6 若已套用 13/13 專屬外場大場景，保持原圖氛圍；否則依單品部位同步輕微氛圍與椅墊
      if (sceneId === 'classic') {
        const style = save.shopStyle || {};
        const themeList = (Data && Data.SHOP_THEMES) || [];
        const wallTheme = themeList.find((t) => t.id === (style.wallpaper || style.theme));
        const tableTheme = themeList.find((t) => t.id === (style.counter || style.table || style.theme));
        const lightTheme = themeList.find((t) => t.id === (style.lights || style.theme));
        const leftChairId = style.chair_4 && style.chair_4 !== 'classic' ? style.chair_4 : (style.chair_1 || style.chair || style.theme);
        const rightChairId = style.chair_5 && style.chair_5 !== 'classic' ? style.chair_5 : (style.chair_2 || style.chair || style.theme);
        const leftChairTheme = themeList.find((t) => t.id === leftChairId);
        const rightChairTheme = themeList.find((t) => t.id === rightChairId);

        if (wallTheme && wallTheme.colors && wallTheme.colors.diningWash && wallTheme.id !== 'classic') {
          ctx.fillStyle = wallTheme.colors.diningWash;
          ctx.fillRect(0, 0, w, h);
        }
        if (lightTheme && lightTheme.id !== 'classic' && lightTheme.colors) {
          const lg = ctx.createLinearGradient(0, 0, 0, h * 0.42);
          lg.addColorStop(0, lightTheme.colors.lampGlow || 'rgba(255,220,170,0.22)');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = lg;
          ctx.fillRect(0, 0, w, h * 0.42);
        }
        if (tableTheme && tableTheme.id !== 'classic') {
          ctx.fillStyle = tableTheme.colors.tableTop;
          ctx.globalAlpha = 0.24;
          ctx.fillRect(cov.offX, cov.offY + 716 * cov.scale, 514 * cov.scale, 26 * cov.scale);
          ctx.globalAlpha = 1;
        }
        [
          { sx: cov.offX + 185 * cov.scale, th: leftChairTheme },
          { sx: cov.offX + 558 * cov.scale, th: rightChairTheme }
        ].forEach(({ sx, th }) => {
          if (th && th.colors && th.colors.chairCushion) {
            const sy = cov.offY + 1046 * cov.scale;
            ctx.fillStyle = th.colors.chairCushion;
            ctx.strokeStyle = 'rgba(0,0,0,0.28)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(sx, sy, 86 * cov.scale, 28 * cov.scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        });
      }

      // 4.7 鑽石限定「星光暖燈氛圍」
      if ((save.activeDiamondItems || []).includes('gem_starlight')) {
        for (let i = 0; i < 14; i++) {
          const sx = ((i * 73 + 28) % Math.max(100, w - 24)) + 12;
          const sy = ((i * 59) % Math.max(80, Math.round(h * 0.42))) + 18;
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0028 + i * 1.7));
          ctx.fillStyle = `rgba(254, 240, 138, ${tw * 0.8})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8 + (i % 2) * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. 兩位吧台客人（已縮小約 1 倍）與前景料理盤、耐心倒數條
      const seatXs = [w * 0.27, w * 0.73];
      const custY = Math.min(h * 0.96, cov.offY + 1118 * cov.scale);
      const plateY = Math.min(h * 0.80, cov.offY + 838 * cov.scale);
      const charScale = Math.min(w / 410, 1.0);

      for (let i = 0; i < 2; i++) {
        const seat = this.seats[i];
        if (!seat) continue;

        const sx = seatXs[i];
        const curX = seat.phase === 'entering'
          ? w * 0.44 + (sx - w * 0.44) * seat.enterProgress
          : sx;
        const curY = seat.phase === 'entering'
          ? h * 0.76 + (custY - h * 0.76) * seat.enterProgress
          : custY;

        let mood = 'waiting';
        if (seat.phase === 'leaving_angry') {
          mood = 'angry';
        } else if (seat.phase === 'waiting_food' && seat.maxPatience > 0 && seat.patience / seat.maxPatience < 0.28) {
          mood = 'impatient';
        } else if (seat.phase === 'seeing' && seat.servedDish) {
          mood = 'seeing_' + seat.servedDish.visual.tier;
        } else if ((seat.phase === 'eating' || seat.phase === 'feedback') && seat.servedDish) {
          mood = 'eating_' + seat.servedDish.visual.tier;
        }

        const plateX = sx + (i === 0 ? 48 : -48);
        if (seat.phase === 'waiting_food' && this.readyTray.length > 0) {
          const pulse = 0.35 + 0.22 * Math.sin(time * 0.007);
          ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(plateX, plateY, 32, 16, 0, 0, Math.PI * 2);
          ctx.stroke();

          // 第一天新手引導：在可上菜的盤位正上方畫清晰跳動提示（避開客人對話氣泡）
          if (window.WokDiner.State.save.night === 1 && !window.WokDiner.State.save.tutorialDone) {
            const bob = Math.sin(time * 0.008) * 5;
            ctx.save();
            ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fef08a';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 3.5;
            ctx.strokeText('👇 點這裡上菜！', plateX, plateY - 26 + bob);
            ctx.fillText('👇 點這裡上菜！', plateX, plateY - 26 + bob);
            ctx.restore();
          }
        }

        Chars.drawCustomer(ctx, curX, curY, charScale, seat.customer, mood, time);

        if (seat.servedDish && (seat.phase === 'seeing' || seat.phase === 'eating' || seat.phase === 'feedback')) {
          window.WokDiner.drawPlatedDish(ctx, plateX, plateY, 28, seat.servedDish.recipe, seat.servedDish.visual, time);
        }

        // 若小蓁奉過熱麥茶，吧台旁畫一杯冒熱氣的小茶杯
        if (seat.teaServed && seat.phase !== 'leaving_angry') {
          this._drawHotTeacup(ctx, sx + (i === 0 ? 64 : -64), plateY + 12, time);
        }

        // 等候耐心倒數條（第 1 天叔叔顯示不限時暖心標籤）
        const headTopY = curY - 215 * charScale;
        if (seat.phase === 'waiting_food' && seat.infinitePatience) {
          ctx.save();
          ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          const pillW = 72;
          const px = curX - pillW / 2;
          const py = headTopY - 20;
          ctx.fillStyle = 'rgba(120, 53, 15, 0.88)';
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(px, py, pillW, 18, 9) : ctx.rect(px, py, pillW, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.fillText('∞ 不限時', curX, py + 12.5);
          ctx.restore();
        } else if (seat.phase === 'waiting_food' && seat.maxPatience > 0) {
          const ratio = Math.max(0, Math.min(1, seat.patience / seat.maxPatience));
          this._drawPatienceBar(ctx, curX, headTopY - 8, ratio, Math.ceil(seat.patience), time);
        }

        // 對話氣泡略微朝左右外側錯開，留出中央給表弟／表妹阿凱
        if (seat.bubble) {
          const isFeedback = seat.phase === 'feedback';
          const isAngry = seat.phase === 'leaving_angry';
          const bubbleX = curX + (i === 0 ? -14 : 14);
          const bubbleY = seat.phase === 'waiting_food'
            ? Math.max(52, headTopY - 26)
            : Math.max(52, headTopY - 10);
          this._drawSpeechBubble(
            ctx,
            bubbleX,
            bubbleY,
            seat.bubble,
            isAngry ? '#fee2e2' : (isFeedback ? '#fef3c7' : '#faf0de'),
            isAngry ? '#991b1b' : (isFeedback ? '#9a3412' : '#352417'),
            154
          );
        }
      }

      // 5.5 幫手氣泡置頂於吧台之上避免被遮擋
      helperBubbles.forEach((hb) => {
        this._drawSpeechBubble(ctx, hb.x, hb.y, hb.text, '#fff7ed', '#7c2d12', 152);
      });

      // 6. 飄浮入帳金額／離開提示
      for (const ft of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life);
        ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 7. 第一口 PERFECT 驚豔特寫橫幅（不阻斷操作點擊）
      if (this.spotlight) {
        this._drawPerfectSpotlight(ctx, w, h, this.spotlight, time);
      }

      // 8. 美食部落客暗訪夜相機閃光
      if (this.cameraFlash > 0.03) {
        ctx.fillStyle = `rgba(255, 250, 225, ${this.cameraFlash * 0.45})`;
        ctx.fillRect(0, 0, w, h);
      }

      // 9. 十日祭前夜暖金微粒氛圍
      if (ev && ev.visual === 'festive') {
        for (let i = 0; i < 10; i++) {
          const mx = ((i * 97 + time * 0.014) % w);
          const my = h * 0.14 + Math.sin(time * 0.002 + i * 1.4) * 28 + (i % 3) * 35;
          ctx.fillStyle = 'rgba(253, 224, 71, 0.42)';
          ctx.beginPath();
          ctx.arc(mx, my, 2 + (i % 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    _drawHotTeacup(ctx, x, y, time) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#573620';
      ctx.strokeStyle = '#2a180d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-7, -8, 14, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(0, -7, 5.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      const ph = (time * 0.0018) % 1;
      ctx.strokeStyle = `rgba(255, 248, 225, ${(1 - ph) * 0.65})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.sin(ph * 6) * 2, -10 - ph * 10);
      ctx.lineTo(Math.sin(ph * 6 + 1.5) * 2.5, -16 - ph * 10);
      ctx.stroke();
      ctx.restore();
    }

    _drawPerfectSpotlight(ctx, w, h, sp, time) {
      const u = sp.elapsed / sp.duration;
      const alpha = u < 0.15 ? u / 0.15 : (u > 0.78 ? (1 - u) / 0.22 : 1);
      const slide = u < 0.16 ? (1 - u / 0.16) * 18 : 0;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const bw = Math.min(w - 28, 300);
      const bh = 46;
      const bx = (w - bw) * 0.5;
      const by = 18 - slide;

      const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      grad.addColorStop(0, '#9a3412');
      grad.addColorStop(0.5, '#d97706');
      grad.addColorStop(1, '#9a3412');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fffef0';
      ctx.font = 'bold 14px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${sp.customer.name}：${sp.text}`, w * 0.5, by + bh * 0.5 + 0.5);
      ctx.restore();
    }

    _drawPatienceBar(ctx, cx, y, ratio, secLeft, time) {
      const bw = 88;
      const bh = 13;
      const bx = cx - bw / 2;
      const by = y - bh;
      const urgent = ratio < 0.28;
      const warn = ratio < 0.55 && !urgent;

      ctx.save();
      if (urgent) {
        ctx.globalAlpha = 0.76 + 0.24 * Math.sin(time * 0.015);
      }
      ctx.fillStyle = 'rgba(20, 12, 8, 0.88)';
      ctx.strokeStyle = urgent ? '#fca5a5' : 'rgba(255, 224, 178, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 6.5);
      ctx.fill();
      ctx.stroke();

      const fillW = Math.max(3, (bw - 3) * ratio);
      ctx.fillStyle = urgent ? '#ef4444' : (warn ? '#f59e0b' : '#22c55e');
      ctx.beginPath();
      ctx.roundRect(bx + 1.5, by + 1.5, fillW, bh - 3, 5);
      ctx.fill();

      ctx.font = 'bold 9.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillText(`${secLeft}s`, cx + 0.6, by + bh * 0.5 + 0.8);
      ctx.fillStyle = '#fffef0';
      ctx.fillText(`${secLeft}s`, cx, by + bh * 0.5);
      ctx.restore();
    }

    _drawWallSignboard(ctx, cx, cy, sign) {
      ctx.save();
      ctx.translate(cx, cy);

      const pw = 122;
      const ph = 48;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(-pw / 2 + 3, -ph / 2 + 4, pw, ph, 8);
      ctx.fill();

      if (sign.frame === 'frame-lantern') {
        ctx.fillStyle = '#6b220d';
        ctx.strokeStyle = '#fb923c';
      } else if (sign.frame === 'frame-terrazzo') {
        ctx.fillStyle = '#e5dccb';
        ctx.strokeStyle = '#7c5c3e';
      } else if (sign.frame === 'frame-brass') {
        ctx.fillStyle = '#18120e';
        ctx.strokeStyle = '#eab308';
      } else {
        ctx.fillStyle = '#3b2112';
        ctx.strokeStyle = '#b87b3d';
      }

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = '18px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign.emblem || '🏮', -pw / 2 + 8, 0);

      ctx.fillStyle = sign.frame === 'frame-terrazzo' ? '#2c1b0e' : '#fff3dc';
      ctx.font = 'bold 11.5px "Noto Serif TC", serif';
      ctx.fillText((sign.name || '阿暖深夜快炒').slice(0, 7), -pw / 2 + 32, -6);

      ctx.fillStyle = sign.frame === 'frame-terrazzo' ? '#6b4728' : '#f3c88b';
      ctx.font = '9px "Noto Sans TC", sans-serif';
      ctx.fillText((sign.tagline || '').slice(0, 10), -pw / 2 + 32, 10);
      ctx.restore();
    }

    _drawActiveDecor(ctx, cov, activeDecor, time, layer) {
      if (!activeDecor || activeDecor.length === 0) return;
      const getSp = window.WokDiner.Characters.getSprite;
      const s = cov.scale;

      if (layer !== 'front' && activeDecor.includes('wood_menu')) {
        const sp = getSp('./assets/decor_wood_menu.png');
        if (sp) {
          const dw = 152 * s;
          const dh = dw * (sp.naturalHeight / sp.naturalWidth);
          ctx.drawImage(sp, cov.offX + 492 * s, cov.offY + 462 * s, dw, dh);
        }
      }

      if (layer !== 'front' && activeDecor.includes('lanterns')) {
        const sp = getSp('./assets/decor_lanterns.png');
        if (sp) {
          const sway = Math.sin(time * 0.0022) * 3.5;
          const dw = 158 * s;
          const dh = dw * (sp.naturalHeight / sp.naturalWidth);
          ctx.drawImage(sp, cov.offX + 188 * s + sway * 0.3, cov.offY + 266 * s, dw, dh);
        }
      }

      if (layer !== 'back' && activeDecor.includes('maneki')) {
        const sp = getSp('./assets/decor_maneki.png');
        if (sp) {
          const bob = Math.sin(time * 0.004) * 1.1;
          const dw = 72 * s;
          const dh = dw * (sp.naturalHeight / sp.naturalWidth);
          // 擺在中央前景木頭桌面，完全不擋住阿凱與客人
          ctx.drawImage(sp, cov.offX + 344 * s, cov.offY + 840 * s - dh + bob, dw, dh);
        }
      }

      if (layer !== 'back' && activeDecor.includes('plant')) {
        const sp = getSp('./assets/decor_plant.png');
        if (sp) {
          const dw = 84 * s;
          const dh = dw * (sp.naturalHeight / sp.naturalWidth);
          ctx.drawImage(sp, cov.offX + 586 * s, cov.offY + 738 * s - dh, dw, dh);
        }
      }

      if (layer !== 'front' && activeDecor.includes('retro_fan')) {
        const sp = getSp('./assets/decor_retro_fan.png');
        if (sp) {
          const dw = 82 * s;
          const dh = dw * (sp.naturalHeight / sp.naturalWidth);
          ctx.drawImage(sp, cov.offX + 528 * s, cov.offY + 678 * s - dh, dw, dh);
        }
      }
    }

    _drawSpeechBubble(ctx, x, y, text, bgColor, textColor, maxWidth) {
      ctx.save();
      ctx.font = '11.5px "Noto Sans TC", sans-serif';
      const lines = wrapText(ctx, text, maxWidth - 24);
      const lineH = 15.5;
      const bw = Math.min(this.w - 16, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24);
      const bh = lines.length * lineH + 12;

      const bx = Math.max(8, Math.min(this.w - bw - 8, x - bw / 2));
      const by = Math.max(8, y - bh);

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = '#c68642';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      // 小尾巴
      const tailX = Math.max(bx + 12, Math.min(bx + bw - 12, x));
      ctx.beginPath();
      ctx.moveTo(tailX - 5, by + bh);
      ctx.lineTo(tailX, by + bh + 6);
      ctx.lineTo(tailX + 5, by + bh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      lines.forEach((line, idx) => {
        ctx.fillText(line, bx + 9, by + 6 + idx * lineH);
      });
      ctx.restore();
    }
  }

  function wrapText(ctx, str, maxW) {
    const noStartPunct = '！。？，、：；」』）~～';
    const lines = [];
    let current = '';
    for (const ch of str) {
      if (ctx.measureText(current + ch).width > maxW && current.length > 0 && !noStartPunct.includes(ch)) {
        lines.push(current);
        current = ch;
      } else {
        current += ch;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  window.WokDiner.DiningEngine = DiningEngine;
})();
