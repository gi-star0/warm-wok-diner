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

      // 親戚小孩幫手外場動態（站在吧台中央後方，不與左右座位重疊）
      this.helpers = [
        { id: 'akai', xNorm: 0.48, targetXNorm: 0.48, bubble: '', bubbleTimer: 0, workingSeat: -1 },
        { id: 'xiaozhen', xNorm: 0.58, targetXNorm: 0.58, bubble: '', bubbleTimer: 0, workingSeat: -1 }
      ];

      this.floatingTexts = [];
      this._bindEvents();
      this.resize();
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.ensureContext();
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        const seatXs = [this.w * 0.28, this.w * 0.72];
        const hitSeat = seatXs.findIndex((sx) => Math.abs(px - sx) < this.w * 0.23 && py > this.h * 0.34);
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

    startNight(guestCount, isBonusDay10) {
      this.seats = [null, null];
      this.readyTray = [];
      this.selectedTrayId = null;
      this.totalGuestsTonight = guestCount;
      this.spawnedGuests = 0;
      this.completedGuests = 0;
      this.isBonusDay10 = Boolean(isBonusDay10);
      this.bonusQueue = isBonusDay10 ? ['teacher', 'principal', 'star', 'president'] : [];
      this.nextSpawnTimer = 0.7;
      this.recentCustomerIds = [];
      this.doorOpen = 0;
      this.floatingTexts = [];
      this.helpers[0].xNorm = 0.48;
      this.helpers[0].targetXNorm = 0.48;
      this.helpers[0].workingSeat = -1;
      this.helpers[0].bubble = '';
      this.helpers[1].xNorm = 0.58;
      this.helpers[1].targetXNorm = 0.58;
      this.helpers[1].workingSeat = -1;
      this.helpers[1].bubble = '';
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

    getPendingOrders() {
      const orders = [];
      this.seats.forEach((s, idx) => {
        if (s && s.phase === 'waiting_food') {
          const alreadyPlated = this.readyTray.some((d) => d.seatIndex === idx);
          if (!alreadyPlated) {
            orders.push({
              id: s.orderId,
              seatIndex: idx,
              customerId: s.customer.id,
              customerName: s.customer.name,
              isRegular: s.customer.isRegular,
              recipe: s.recipe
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

      // 優先配對選中菜色；若未選或選別道，貼心優先抓對應客人那道，若沒有也不罰款，直接溫暖端上！
      let dishIdx = this.readyTray.findIndex((d) => d.id === this.selectedTrayId);
      if (dishIdx === -1) {
        dishIdx = this.readyTray.findIndex((d) => d.seatIndex === seatIndex);
      }
      if (dishIdx === -1) dishIdx = 0;

      const dish = this.readyTray.splice(dishIdx, 1)[0];
      this.selectedTrayId = this.readyTray.length ? this.readyTray[0].id : null;

      seat.servedDish = dish;
      seat.phase = 'seeing';
      seat.phaseTimer = 1.75;
      seat.bubble = this._pickLine(seat.customer.lines.seeing[dish.visual.tier]);

      if (window.WokDiner.Audio) window.WokDiner.Audio.plateServe();
      this._emitChange();
      return true;
    }

    _spawnCustomer() {
      const freeSeat = this.seats[0] === null ? 0 : (this.seats[1] === null ? 1 : -1);
      if (freeSeat === -1 || this.spawnedGuests >= this.totalGuestsTonight) return;

      const Data = window.WokDiner.Data;
      const State = window.WokDiner.State;
      const unlocked = State.getUnlockedRecipeObjects();

      let customer = null;
      let recipe = null;

      if (this.isBonusDay10 && this.bonusQueue && this.bonusQueue.length > 0) {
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
        if (hiddenUnlocked.length > 0 && Math.random() < 0.36) {
          recipe = hiddenUnlocked[Math.floor(Math.random() * hiddenUnlocked.length)];
        } else if (favUnlocked.length > 0 && Math.random() < 0.65) {
          recipe = favUnlocked[Math.floor(Math.random() * favUnlocked.length)];
        } else {
          recipe = unlocked[Math.floor(Math.random() * unlocked.length)];
        }
      }

      this.seats[freeSeat] = {
        seatIndex: freeSeat,
        orderId: 'ord_' + Date.now() + '_' + freeSeat,
        customer,
        recipe,
        phase: 'entering', // entering -> waiting_food -> seeing -> eating -> feedback -> waiting_cleanup
        phaseTimer: 1.05,
        enterProgress: 0,
        bubble: this._pickLine(customer.lines.arrive),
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

      // 隨天數加速來客節奏（第 10 天 Bonus 一次穩穩接待一位故事貴賓）
      const diff = window.WokDiner.State.getDifficultyConfig();
      const occupiedCount = (this.seats[0] ? 1 : 0) + (this.seats[1] ? 1 : 0);
      const maxSimultaneous = this.isBonusDay10 ? 1 : 2;
      if (occupiedCount < maxSimultaneous && this.spawnedGuests < this.totalGuestsTonight) {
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
            seat.bubble = `老闆，一份「${seat.recipe.name}」！`;
            this._emitChange();
          }
        } else if (seat.phase === 'seeing') {
          seat.phaseTimer -= dt;
          if (seat.phaseTimer <= 0) {
            seat.phase = 'eating';
            seat.phaseTimer = 3.1;
            const tier = seat.servedDish.visual.tier;
            seat.bubble = this._pickLine(seat.customer.lines.eating[tier]);
            if (window.WokDiner.Audio) {
              window.WokDiner.Audio.chopsticks();
              if (tier === 'perfect') {
                window.setTimeout(() => window.WokDiner.Audio.delighted(), 240);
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

      // 更新親戚小孩幫手收桌動作
      const unlockedHelpers = window.WokDiner.State.save.unlockedHelpers;
      this.helpers.forEach((h, hIdx) => {
        if (!unlockedHelpers.includes(h.id)) return;
        const step = dt * 0.55;
        if (Math.abs(h.xNorm - h.targetXNorm) > 0.01) {
          h.xNorm += Math.sign(h.targetXNorm - h.xNorm) * Math.min(step, Math.abs(h.targetXNorm - h.xNorm));
        } else if (h.workingSeat !== -1) {
          const seat = this.seats[h.workingSeat];
          if (seat && seat.phase === 'waiting_cleanup') {
            this._completeCheckout(h, seat, hIdx);
          }
          h.workingSeat = -1;
          h.targetXNorm = hIdx === 0 ? 0.48 : 0.58;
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
      const triggered = State.recordRegularVisit(seat.customer.id, tier);

      if (triggered) {
        seat.phase = 'feedback';
        seat.phaseTimer = 3.2;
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
      chosen.targetXNorm = seatIndex === 0 ? 0.30 : 0.70;
      chosen.bubble = chosen.id === 'akai' ? '我來收盤子囉！' : '辛苦老闆，這桌我來整理～';
      chosen.bubbleTimer = 1.6;
      seat.bubble = '吃得好滿足，慢走再見～';
      this._emitChange();
    }

    _completeCheckout(helper, seat) {
      const State = window.WokDiner.State;
      const dish = seat.servedDish;
      const tier = dish.visual.tier;
      const base = dish.recipe.price;

      let tip = 0;
      if (tier === 'perfect') {
        tip = Math.round(base * (0.28 + (seat.customer.vipTipBonus || 0)));
      } else if (tier === 'good') {
        tip = Math.random() < 0.6 ? Math.round(base * (0.12 + (seat.customer.vipTipBonus || 0) * 0.4)) : 0;
      }

      const total = base + tip;
      State.addCash(total);
      State.evening.servedCount += 1;
      State.evening.baseEarned += base;
      State.evening.tipsEarned += tip;
      State.evening.dishesCooked.push({
        recipeId: dish.recipe.id,
        tier,
        customerName: seat.customer.name
      });

      const sx = seat.seatIndex === 0 ? this.w * 0.28 : this.w * 0.72;
      this.floatingTexts.push({
        x: sx,
        y: this.h * 0.58,
        text: tip > 0 ? `+NT$${base} (+小費 ${tip})` : `+NT$${base}`,
        color: tip > 0 ? '#fde047' : '#a7f3d0',
        life: 1.8
      });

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
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.5, w * 0.65);
      glow.addColorStop(0, `rgba(255, 175, 80, ${0.22 + this.doorOpen * 0.14})`);
      glow.addColorStop(1, 'rgba(30, 14, 6, 0.12)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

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
      const Chars = window.WokDiner.Characters;

      // 1. 門拉開時的暖流光影（對應 bg_dining 門位置）
      if (this.doorOpen > 0.04) {
        ctx.fillStyle = `rgba(147, 197, 253, ${this.doorOpen * 0.16})`;
        ctx.fillRect(w * 0.28, h * 0.27, w * 0.14 * this.doorOpen, h * 0.28);
      }

      // 2. 已購買並啟用的店面裝飾
      this._drawActiveDecor(ctx, w, h, save.activeDecor, time);

      // 3. 客製設計看板（掛在背景右上方木牆）
      this._drawWallSignboard(ctx, w * 0.74, h * 0.35, save.signboard);

      // 4. 吧台後方的表弟／表妹幫手（等比放大）
      const Data = window.WokDiner.Data;
      this.helpers.forEach((hObj) => {
        if (!save.unlockedHelpers.includes(hObj.id)) return;
        const hData = Data.HELPERS.find((x) => x.id === hObj.id);
        const outfitId = save.equippedOutfits[hObj.id];
        const outfit = (Data.OUTFITS[hObj.id] || []).find((o) => o.id === outfitId);
        const hx = w * hObj.xNorm;
        const hy = h * 0.72;
        const hScale = Math.min(w / 420, 1.0);
        Chars.drawHelper(ctx, hx, hy, hScale, hData, outfit, hObj.workingSeat !== -1, time, false);
        if (hObj.bubble) {
          this._drawSpeechBubble(ctx, hx, Math.max(12, hy - 258 * hScale), hObj.bubble, '#fff7ed', '#7c2d12', 160);
        }
      });

      // 5. 兩位吧台客人（放大至 2.5 倍親密近景）與前景料理盤
      const seatXs = [w * 0.23, w * 0.77];
      const custY = h * 1.01;
      const plateY = h * 0.89;
      const charScale = Math.min(w / 410, 1.02);

      for (let i = 0; i < 2; i++) {
        const seat = this.seats[i];
        if (!seat) continue;

        const sx = seatXs[i];
        const curX = seat.phase === 'entering'
          ? w * 0.42 + (sx - w * 0.42) * seat.enterProgress
          : sx;
        const curY = seat.phase === 'entering'
          ? h * 0.78 + (custY - h * 0.78) * seat.enterProgress
          : custY;

        let mood = 'waiting';
        if (seat.phase === 'seeing' && seat.servedDish) {
          mood = 'seeing_' + seat.servedDish.visual.tier;
        } else if ((seat.phase === 'eating' || seat.phase === 'feedback') && seat.servedDish) {
          mood = 'eating_' + seat.servedDish.visual.tier;
        }

        const plateX = sx + (i === 0 ? 44 : -44);
        if (seat.phase === 'waiting_food' && this.readyTray.length > 0) {
          const pulse = 0.3 + 0.2 * Math.sin(time * 0.007);
          ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(plateX, plateY, 36, 19, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        Chars.drawCustomer(ctx, curX, curY, charScale, seat.customer, mood, time);

        if (seat.servedDish && (seat.phase === 'seeing' || seat.phase === 'eating' || seat.phase === 'feedback')) {
          window.WokDiner.drawPlatedDish(ctx, plateX, plateY, 32, seat.servedDish.recipe, seat.servedDish.visual, time);
        }

        // 對話氣泡固定於畫面上方清透區，避免遮住 2.5× 放大臉部
        if (seat.bubble) {
          const isFeedback = seat.phase === 'feedback';
          const bubbleY = Math.max(46, Math.min(h * 0.22, curY - 365 * charScale));
          this._drawSpeechBubble(
            ctx,
            curX,
            bubbleY,
            seat.bubble,
            isFeedback ? '#fef3c7' : '#faf0de',
            isFeedback ? '#9a3412' : '#352417',
            182
          );
        }
      }

      // 6. 飄浮入帳金額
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

    _drawActiveDecor(ctx, w, h, activeDecor, time) {
      if (!activeDecor || activeDecor.length === 0) return;

      if (activeDecor.includes('wood_menu')) {
        // 牆上毛筆木牌菜單
        const labels = ['牛肉', '菜脯', '三杯'];
        labels.forEach((lbl, i) => {
          const x = w * 0.59 + i * 24;
          const y = h * 0.45;
          ctx.fillStyle = '#4a2b17';
          ctx.strokeStyle = '#a36b38';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x - 9, y - 22, 18, 44, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde6c4';
          ctx.font = '10px "Noto Serif TC", serif';
          ctx.textAlign = 'center';
          ctx.fillText(lbl[0], x, y - 7);
          ctx.fillText(lbl[1], x, y + 7);
        });
      }

      if (activeDecor.includes('maneki')) {
        // 吧台角落招財貓
        const mx = w * 0.14;
        const my = h * 0.59;
        ctx.save();
        ctx.translate(mx, my);
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -13, 9, 0, Math.PI * 2);
        ctx.fill();
        // 舉起的手手
        const wave = Math.sin(time * 0.005) * 3;
        ctx.beginPath();
        ctx.arc(9, -12 + wave, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-7, -5, 14, 3);
        ctx.restore();
      }

      if (activeDecor.includes('lanterns')) {
        // 額外兩盞低垂暖燈籠
        [w * 0.22, w * 0.80].forEach((lx, idx) => {
          const ly = h * 0.23 + Math.sin(time * 0.002 + idx) * 2;
          const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 38);
          g.addColorStop(0, 'rgba(255, 175, 70, 0.55)');
          g.addColorStop(1, 'rgba(255, 140, 40, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(lx, ly, 38, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.ellipse(lx, ly, 12, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (activeDecor.includes('plant')) {
        const px = w * 0.88;
        const py = h * 0.54;
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.roundRect(px - 10, py, 20, 16, 3);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        [-6, 0, 6].forEach((dx, i) => {
          ctx.beginPath();
          ctx.ellipse(px + dx, py - 10 - (i % 2) * 4, 4, 13, dx * 0.04, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (activeDecor.includes('retro_fan')) {
        const fx = w * 0.90;
        const fy = h * 0.42;
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(fx, fy, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(time * 0.012);
        ctx.fillStyle = 'rgba(110, 231, 183, 0.55)';
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.ellipse(5, 0, 5, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _drawSpeechBubble(ctx, x, y, text, bgColor, textColor, maxWidth) {
      ctx.save();
      ctx.font = '11.5px "Noto Sans TC", sans-serif';
      const lines = wrapText(ctx, text, maxWidth - 18);
      const lineH = 15.5;
      const bw = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18);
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
