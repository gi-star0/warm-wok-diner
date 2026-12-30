(function () {
  window.WokDiner = window.WokDiner || {};

  class MainApp {
    constructor() {
      this.currentScreen = 'title';
      this.activeView = 'kitchen';
      this.lastTime = performance.now();
      this.bannerTimer = null;
      this.toastTimer = null;
      this.storyQueue = [];
      this.storyOnDone = null;
      this.storyFinishLabel = '開始料理！';
      this.coachDismissed = false;
      this.coachCelebrateUntil = 0;
      this.coachFirstDishServed = false;
      this.pinballSkippedWeek = null;
      this.pantryCategory = 'aroma';
      this._lastPantryCat = null;
      this._pantrySuppressClick = false;
      this.pantryCollapsed = false;

      this.wok = new window.WokDiner.WokEngine(document.getElementById('wok-canvas'), {
        onStateChange: () => this.syncKitchenUI(),
        onFlavorDeviation: (ing, msg) => this.showToast(`⚠️ ${msg}`)
      });

      this.dining = new window.WokDiner.DiningEngine(
        document.getElementById('dining-canvas'),
        document.getElementById('window-canvas'),
        {
          onChange: () => this.syncAllPlayUI(),
          onSeatAbandoned: (seat) => {
            if (this.wok.activeOrder && this.wok.activeOrder.id === seat.orderId) {
              if (this.wok.stepIndex === 0) {
                this.wok.activeOrder = null;
              } else {
                this.wok.activeOrder.abandoned = true;
                this.showToast(`⚠️ ${seat.customer.name}已離座，可按「🗑️ 重炒」清空或留給下位客人`);
              }
              this.syncKitchenUI();
            }
          },
          onVipStory: (vip) => {
            if (vip && vip.bonusStory) {
              this.playStorySequence(vip.bonusStory);
            }
          },
          onDay1UncleFinished: (seat) => this._handleDay1UncleFinished(seat)
        }
      );

      this.afterHours = new window.WokDiner.AfterHoursUI({
        onSignboardChange: () => this.syncSignboards(),
        onSleepNextNight: () => this.startNextDayFromBed(),
        onOpenPinball: (weekNum) => this.openWeeklyPinball(weekNum)
      });

      this.pinball = new window.WokDiner.PinballGame(document.getElementById('pinball-canvas'), {
        onClose: () => {
          this.afterHours.refreshRoomHud();
        },
        onWinClaimed: () => {
          window.WokDiner.State.addExp(80);
          this.afterHours.refreshRoomHud();
          this.showToast('🎉 新菜已收進手寫菜譜，＋80 EXP！');
        }
      });

      this._bindUI();
      this.syncSignboards();
      this._syncAudioSettings();
      this.applyKitchenUISkin();
      window.WokDiner.applyKitchenUISkin = () => this.applyKitchenUISkin();
      window.WokDiner.emitRewardVfx = (payload) => this.emitRewardVfx(payload);
      window.WokDiner.playStory = (lines, onDone, opts) => this.playStorySequence(lines, onDone, opts);
      window.WokDiner.playIntroCutscene = (onDone) => this.playIntroCutscene(onDone);
      this._initIntroCutscene();

      window.addEventListener('resize', () => {
        this.wok.resize();
        this.dining.resize();
      });

      requestAnimationFrame((t) => this._loop(t));
    }

    applyKitchenUISkin() {
      const screen = document.getElementById('screen-play');
      if (!screen) return;
      screen.classList.remove('ui-skin-classic', 'ui-skin-minimal', 'ui-skin-industrial', 'ui-skin-girly');
      const skin = (window.WokDiner.State && window.WokDiner.State.save.activeKitchenUI) || 'classic';
      screen.classList.add(`ui-skin-${skin}`);
    }

    _bindUI() {
      const State = window.WokDiner.State;
      const Audio = window.WokDiner.Audio;

      const startBtn = document.getElementById('btn-start-game');
      const resetBtn = document.getElementById('btn-reset-save');
      const syncResetBtn = () => {
        const isFresh = State.save.night === 1 && !State.save.characterCreated && State.save.cash === 150 && State.save.unlockedRecipes.length === 1;
        resetBtn.classList.toggle('hidden', isFresh);
      };
      if (State.save.night > 1 || State.save.characterCreated) {
        startBtn.textContent = `點燈開灶・第 ${State.save.night} 天營業`;
      }
      syncResetBtn();
      startBtn.addEventListener('click', () => {
        Audio.ensureContext();
        this.enterFullscreen();
        if (!State.save.characterCreated || (State.save.night === 1 && !State.save.introWatched)) {
          this.playIntroCutscene(() => {
            State.save.introWatched = true;
            State.persist();
            if (!State.save.characterCreated) {
              this.afterHours.openMirror('create', () => {
                Audio.shutterOpen();
                this.startEvening();
              });
            } else {
              Audio.shutterOpen();
              this.startEvening();
            }
          });
        } else {
          Audio.shutterOpen();
          this.startEvening();
        }
      });

      resetBtn.addEventListener('click', () => {
        if (window.confirm('確定要清除所有營業進度、主角外觀、菜譜與熟客紀錄，從第 1 天重新開始嗎？')) {
          State.resetAll();
          this.syncSignboards();
          startBtn.textContent = '點燈開灶・今晚營業';
          syncResetBtn();
        }
      });

      document.getElementById('btn-story-next').addEventListener('click', () => {
        Audio.ensureContext();
        Audio.notebookFlip();
        this._advanceStory();
      });

      // 翻頁式「實際畫面」新手教學本（大箭頭翻頁＋左右滑動＋5 頁含每 7 晚夜市彈珠台）
      const guideModal = document.getElementById('guide-modal');
      this.guidePage = 0;
      const totalGuidePages = 5;
      const setGuidePage = (idx) => {
        this.guidePage = (idx + totalGuidePages) % totalGuidePages;
        guideModal.querySelectorAll('.guide-page').forEach((p) => {
          p.classList.toggle('active', Number(p.dataset.gpage) === this.guidePage);
        });
        guideModal.querySelectorAll('.gd-dot').forEach((d) => {
          d.classList.toggle('active', Number(d.dataset.gd) === this.guidePage);
        });
        const cnt = document.getElementById('guide-page-counter');
        if (cnt) cnt.textContent = `${this.guidePage + 1} / ${totalGuidePages}`;
      };
      const openGuide = () => {
        Audio.ensureContext();
        Audio.notebookFlip();
        setGuidePage(0);
        guideModal.classList.remove('hidden');
      };
      document.getElementById('btn-guide').addEventListener('click', openGuide);
      document.getElementById('btn-room-guide').addEventListener('click', openGuide);
      document.getElementById('btn-guide-close').addEventListener('click', () => guideModal.classList.add('hidden'));
      const gPrev = document.getElementById('btn-guide-prev');
      const gNext = document.getElementById('btn-guide-next');
      if (gPrev) gPrev.addEventListener('click', () => { Audio.notebookFlip(); setGuidePage(this.guidePage - 1); });
      if (gNext) gNext.addEventListener('click', () => { Audio.notebookFlip(); setGuidePage(this.guidePage + 1); });
      guideModal.querySelectorAll('.gd-dot').forEach((d) => {
        d.addEventListener('click', () => { Audio.notebookFlip(); setGuidePage(Number(d.dataset.gd)); });
      });
      const gStage = guideModal.querySelector('.guide-flip-stage');
      if (gStage) {
        let gStartX = 0;
        gStage.addEventListener('pointerdown', (e) => { gStartX = e.clientX; });
        gStage.addEventListener('pointerup', (e) => {
          const dx = e.clientX - gStartX;
          if (dx < -40) { Audio.notebookFlip(); setGuidePage(this.guidePage + 1); }
          else if (dx > 40) { Audio.notebookFlip(); setGuidePage(this.guidePage - 1); }
        });
      }
      guideModal.addEventListener('click', (e) => {
        if (e.target.id === 'guide-modal') guideModal.classList.add('hidden');
      });

      // 設定彈窗
      const settingsModal = document.getElementById('settings-modal');
      const openSettings = () => {
        Audio.ensureContext();
        this._syncAudioSettings();
        const badge = document.getElementById('settings-pause-badge');
        if (badge) badge.classList.toggle('hidden', this.currentScreen !== 'play');
        if (this.currentScreen === 'play') Audio.updateCookingLoop(0, 0, 0, false);
        settingsModal.classList.remove('hidden');
      };
      document.getElementById('btn-settings').addEventListener('click', openSettings);
      document.getElementById('btn-title-settings').addEventListener('click', openSettings);
      document.getElementById('btn-room-settings').addEventListener('click', openSettings);
      document.getElementById('btn-settings-close').addEventListener('click', () => settingsModal.classList.add('hidden'));
      settingsModal.addEventListener('click', (e) => {
        if (e.target.id === 'settings-modal') settingsModal.classList.add('hidden');
      });

      document.getElementById('set-bgm-toggle').addEventListener('click', () => {
        Audio.ensureContext();
        State.save.audio.bgmEnabled = !State.save.audio.bgmEnabled;
        State.persist();
        this._syncAudioSettings();
      });

      document.getElementById('set-bgm-vol').addEventListener('input', (e) => {
        Audio.ensureContext();
        State.save.audio.bgmVolume = Number(e.target.value) / 100;
        State.persist();
        this._syncAudioSettings();
      });

      document.querySelectorAll('[data-station]').forEach((btn) => {
        btn.addEventListener('click', () => {
          Audio.ensureContext();
          State.save.audio.station = btn.dataset.station;
          State.persist();
          Audio.setRadioStation(btn.dataset.station);
          this._syncAudioSettings();
        });
      });

      document.getElementById('set-sfx-toggle').addEventListener('click', () => {
        Audio.ensureContext();
        State.save.audio.sfxMuted = !State.save.audio.sfxMuted;
        State.persist();
        this._syncAudioSettings();
      });

      document.getElementById('set-sfx-vol').addEventListener('input', (e) => {
        Audio.ensureContext();
        State.save.audio.sfxVolume = Number(e.target.value) / 100;
        State.persist();
        this._syncAudioSettings();
      });

      document.getElementById('btn-test-sound').addEventListener('click', () => {
        Audio.testAudio();
      });

      const fsBtn = document.getElementById('btn-toggle-fullscreen');
      if (fsBtn) {
        fsBtn.addEventListener('click', () => {
          this.toggleFullscreen();
        });
      }

      document.addEventListener('fullscreenchange', () => {
        const isFs = Boolean(document.fullscreenElement);
        document.body.classList.toggle('game-fullscreen', isFs || this.fsPreferred);
        requestAnimationFrame(() => {
          this.wok.resize();
          this.dining.resize();
          if (this.pinball && this.pinball.running) this.pinball.resize();
          if (this.afterHours && this.afterHours.diorama) this.afterHours.diorama.resize();
        });
      });

      this._bindViewSwitch();

      document.getElementById('kitchen-ready-pill').addEventListener('click', () => {
        this.switchView('dining');
      });

      document.querySelectorAll('.fire-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          Audio.ensureContext();
          this.wok.setFire(Number(btn.dataset.fire));
        });
      });

      document.getElementById('btn-toss-assist').addEventListener('click', () => {
        Audio.ensureContext();
        this.wok.triggerToss();
      });

      document.getElementById('btn-plate-dish').addEventListener('click', () => {
        Audio.ensureContext();
        const plated = this.wok.plateDish();
        if (plated) {
          this.dining.addPlatedDish(plated);
          this.syncAllPlayUI();
        }
      });

      document.getElementById('btn-trash-wok').addEventListener('click', () => {
        Audio.ensureContext();
        this.wok.dumpToTrash();
      });

      document.getElementById('btn-close-shop').addEventListener('click', () => {
        this.closeShopForNight();
      });

      const coachSkip = document.getElementById('btn-coach-skip');
      if (coachSkip) {
        coachSkip.addEventListener('click', () => {
          this.coachDismissed = true;
          this._clearCoachHighlights();
          const el = document.getElementById('boss-coach');
          if (el) el.classList.add('hidden');
          this.syncKitchenUI();
        });
      }

      // 四分類食材盤橫向滑動互動（最多顯示 3 種，支援手指滑動／桌機拖曳／左右箭頭）
      document.querySelectorAll('.pantry-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          Audio.ensureContext();
          this.pantryCategory = tab.dataset.pcat;
          this._renderPantry();
        });
      });
      const pProps = document.getElementById('pantry-props');
      const pPrev = document.getElementById('pantry-scroll-prev');
      const pNext = document.getElementById('pantry-scroll-next');
      if (pPrev && pProps) {
        pPrev.addEventListener('click', (e) => {
          e.stopPropagation();
          pProps.scrollBy({ left: -Math.round(pProps.clientWidth * 0.72), behavior: 'smooth' });
        });
      }
      if (pNext && pProps) {
        pNext.addEventListener('click', (e) => {
          e.stopPropagation();
          pProps.scrollBy({ left: Math.round(pProps.clientWidth * 0.72), behavior: 'smooth' });
        });
      }
      if (pProps) {
        let dragDown = false;
        let dragX = 0;
        let dragScrollLeft = 0;
        pProps.addEventListener('scroll', () => {
          const showHint = (State.hasSkill && State.hasSkill(10)) || (State.save.night === 1 && !State.save.tutorialDone && !this.coachDismissed);
          const missingIds = showHint ? this.wok.getMissingRequiredIds() : [];
          this._updatePantryScrollArrows(missingIds);
        }, { passive: true });
        pProps.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'touch') return; // 觸控使用原生流暢滑動
          dragDown = true;
          this._pantrySuppressClick = false;
          dragX = e.clientX;
          dragScrollLeft = pProps.scrollLeft;
        });
        window.addEventListener('pointermove', (e) => {
          if (!dragDown) return;
          const dx = e.clientX - dragX;
          if (Math.abs(dx) > 8) {
            this._pantrySuppressClick = true;
            pProps.classList.add('is-dragging');
            pProps.scrollLeft = dragScrollLeft - dx;
          }
        });
        const endPantryDrag = () => {
          if (!dragDown) return;
          dragDown = false;
          pProps.classList.remove('is-dragging');
          if (this._pantrySuppressClick) {
            window.setTimeout(() => { this._pantrySuppressClick = false; }, 120);
          }
        };
        window.addEventListener('pointerup', endPantryDrag);
        window.addEventListener('pointercancel', endPantryDrag);
      }
      const pCol = document.getElementById('btn-pantry-collapse');
      if (pCol) {
        pCol.addEventListener('click', () => {
          this.pantryCollapsed = !this.pantryCollapsed;
          document.getElementById('pantry-body').classList.toggle('collapsed', this.pantryCollapsed);
          pCol.textContent = this.pantryCollapsed ? '▲' : '▼';
          requestAnimationFrame(() => this.wok.resize());
        });
      }
      const mrcBtn = document.getElementById('btn-mini-recipe');
      const mrcCard = document.getElementById('mini-recipe-card');
      const mrcClose = document.getElementById('btn-mrc-close');
      if (mrcBtn && mrcCard) {
        mrcBtn.addEventListener('click', () => {
          mrcCard.classList.toggle('hidden');
          this._syncMiniRecipeCard();
        });
      }
      if (mrcClose && mrcCard) {
        mrcClose.addEventListener('click', () => mrcCard.classList.add('hidden'));
      }

      // LV.30 小幫手神助攻遞料按鈕（點一下直接入鍋免切分頁）
      const helperHandBtn = document.getElementById('helper-hand-pass');
      if (helperHandBtn) {
        helperHandBtn.addEventListener('click', () => {
          const ingId = helperHandBtn.dataset.ingId;
          if (!ingId) return;
          Audio.ensureContext();
          this.wok.addIngredientById(ingId);
          helperHandBtn.classList.remove('hhp-pop');
          void helperHandBtn.offsetWidth;
          helperHandBtn.classList.add('hhp-pop');
          this.syncAllPlayUI();
        });
      }

      // 開發測試與跳天面板（設定頁按鈕＋Ctrl+Shift+D）
      const devModal = document.getElementById('dev-panel-modal');
      const openDev = () => {
        if (!devModal) return;
        document.getElementById('settings-modal').classList.add('hidden');
        this._updateDevStatus();
        devModal.classList.remove('hidden');
      };
      const devOpenBtn = document.getElementById('btn-open-dev-panel');
      if (devOpenBtn) devOpenBtn.addEventListener('click', openDev);
      const devClose = document.getElementById('btn-dev-close');
      if (devClose) devClose.addEventListener('click', () => devModal.classList.add('hidden'));
      if (devModal) {
        devModal.addEventListener('click', (e) => {
          if (e.target.id === 'dev-panel-modal') devModal.classList.add('hidden');
        });
      }
      document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
          e.preventDefault();
          if (devModal && devModal.classList.contains('hidden')) openDev();
          else if (devModal) devModal.classList.add('hidden');
        }
      });

      document.querySelectorAll('[data-dev-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const day = Number(btn.dataset.devDay);
          State.save.night = day;
          State.save.tutorialDone = day > 1;
          if (day === 1) {
            State.save.day1UncleDone = false;
            State.save.day1RestMonologueDone = false;
          }
          if (day === 10) State.save.bonusDay10Completed = false;
          State.save.completedChapters = (State.save.completedChapters || []).filter((n) => n !== day);
          if (day >= 30) {
            const cyc = `${Math.floor(day / 30)}`;
            State.save.completedWorries = (State.save.completedWorries || []).filter((k) => k !== cyc);
          }
          if (day >= 7 && day % 7 === 0) {
            const wk = Math.floor(day / 7);
            State.save.weeklyPinballCompletedWeeks = (State.save.weeklyPinballCompletedWeeks || []).filter((w) => w !== wk);
          }
          State.persist();
          devModal.classList.add('hidden');
          const setM = document.getElementById('settings-modal');
          if (setM) setM.classList.add('hidden');
          const ahM = document.getElementById('ah-modal');
          if (ahM) ahM.classList.add('hidden');
          this.showToast(`🛠️ 已跳至第 ${day} 天！`);
          this.startEvening();
        });
      });

      document.querySelectorAll('[data-dev-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.devAct;
          if (act === 'cash') { State.addCash(2000); this.showToast('🛠️ +NT$ 2,000'); }
          else if (act === 'gems') { State.addGems(30); this.showToast('🛠️ +💎 30'); }
          else if (act === 'exp') { State.addExp(400); this.showToast('🛠️ +400 EXP'); }
          else if (act === 'lv10' || act === 'lv20' || act === 'lv30') {
            const target = Number(act.slice(2));
            State.save.level = Math.max(State.save.level || 1, target);
            State.save.exp = 0;
            State.persist();
            this.showToast(`🛠️ 已升至 LV.${State.save.level}！`);
          } else if (act === 'shards') {
            State.addInspirationShards(3);
            this.showToast('🛠️ +3 靈感碎片');
          } else if (act === 'pinball') {
            devModal.classList.add('hidden');
            this.openWeeklyPinball(Math.max(1, Math.floor(State.save.night / 7)));
          } else if (act === 'worry') {
            devModal.classList.add('hidden');
            this.afterHours.openWorryModal();
          } else if (act === 'cycleskin') {
            const order = ['classic', 'minimal', 'industrial', 'girly'];
            const names = { classic: '🏮 經典暖木', minimal: '🌿 日系簡約', industrial: '⚙️ 復古工業', girly: '🎀 可愛甜美' };
            const curIdx = order.indexOf(State.save.activeKitchenUI || 'classic');
            const nextSkin = order[(curIdx + 1) % order.length];
            if (!Array.isArray(State.save.unlockedKitchenUIs)) State.save.unlockedKitchenUIs = ['classic'];
            if (!State.save.unlockedKitchenUIs.includes(nextSkin)) State.save.unlockedKitchenUIs.push(nextSkin);
            State.save.activeKitchenUI = nextSkin;
            State.persist();
            this.applyKitchenUISkin();
            this.showToast(`🎨 已切換內場皮膚：${names[nextSkin]}`);
          } else if (act === 'cycledining') {
            const order = ['classic', 'minimal', 'industrial', 'girly'];
            const names = { classic: '🏮 經典暖木外場', minimal: '🌿 日系簡約外場', industrial: '⚙️ 復古工業外場', girly: '🎀 可愛甜美外場' };
            const curIdx = order.indexOf(State.save.activeDiningScene || 'classic');
            const nextScene = order[(curIdx + 1) % order.length];
            if (nextScene !== 'classic') {
              if (!Array.isArray(State.save.completedSets)) State.save.completedSets = [];
              if (!State.save.completedSets.includes(nextScene)) State.save.completedSets.push(nextScene);
            }
            State.save.activeDiningScene = nextScene;
            State.persist();
            this.showToast(`🏠 已切換外場風格：${names[nextScene]}`);
          } else if (act === 'unlockvips') {
            if (!Array.isArray(State.save.unlockedVips)) State.save.unlockedVips = [];
            (window.WokDiner.Data.VIP_CUSTOMERS || []).forEach((v) => {
              if (!State.save.unlockedVips.includes(v.id)) State.save.unlockedVips.push(v.id);
              if (State.recordVipVisit) State.recordVipVisit(v.id);
            });
            State.save.completedChapters = [10, 20, 30];
            State.save.bonusDay10Completed = true;
            State.persist();
            this.showToast('🛠️ 已結識全部 8 位特別顧客並解鎖第 10/20/30 天線！');
          } else if (act === 'storymode') {
            devModal.classList.add('hidden');
            this._showScreen('afterhours');
            this.afterHours.openRoom(false);
            this.afterHours.openModal('story_mode');
          } else if (act === 'intro') {
            devModal.classList.add('hidden');
            this.playIntroCutscene(() => {
              this.afterHours.refreshRoomHud();
            });
          } else if (act === 'endnight') {
            devModal.classList.add('hidden');
            this.closeShopForNight();
          }
          this.syncAllPlayUI();
          this.afterHours.refreshRoomHud();
          this._updateDevStatus();
        });
      });
    }

    _updateDevStatus() {
      const el = document.getElementById('dev-status-line');
      if (!el) return;
      const s = window.WokDiner.State.save;
      el.textContent = `目前：第 ${s.night} 天 ｜ LV.${s.level} (${s.exp} EXP) ｜ 碎片 ${s.inspirationShards || 0} ｜ 快捷鍵 Ctrl+Shift+D`;
    }

    getKitchenGameState() {
      if (this.dining.isNightFinished()) return 'CLOSING';
      if (this.dining.readyTray.length > 0 && !this.wok.activeOrder) return 'SERVING';
      if (!this.wok.activeOrder) return 'IDLE';
      if (this.wok.stepIndex < 4) return 'PREPPING';
      const ps = this.wok.getProgressState();
      if (ps.inPerfect || ps.overcooked) return 'READY_TO_PLATE';
      return 'COOKING';
    }

    _syncStateMachineUI() {
      const gstate = this.getKitchenGameState();
      const screen = document.getElementById('screen-play');
      if (screen && screen.dataset.gstate !== gstate) {
        screen.dataset.gstate = gstate;
      }
      const pill = document.getElementById('state-action-pill');
      if (pill) {
        const labels = {
          IDLE: '💡 等待客人點單…',
          PREPPING: this.wok.fireLevel === 0
            ? '💡 先點下方爐火熱鍋，再依序加入食材！'
            : `💡 繼續下料（已放 ${this.wok.addedIngredientIds.length}/4 樣）`,
          COOKING: '💡 拖動鍋內攪拌或「翻鍋」，抓住黃金出鍋區！',
          READY_TO_PLATE: '✨ 正好在 PERFECT 黃金出鍋區！快按「起鍋」！',
          SERVING: '🛎️ 菜出鍋囉！切換至「外場・吧台」端上桌！',
          CLOSING: '🌙 招待完畢・切換外場拉下鐵門打烊'
        };
        const txt = labels[gstate] || '';
        if (pill.textContent !== txt) pill.textContent = txt;
      }
      // 五步驟膠囊列高亮
      const stepBar = document.getElementById('cook-steps-bar');
      if (stepBar) {
        const ps = this.wok.getProgressState();
        stepBar.classList.toggle('hidden', ps.active);
        let activeIdx = 0;
        if (!this.wok.activeOrder || this.wok.fireLevel === 0) activeIdx = 0;
        else if (this.wok.stepIndex === 0) activeIdx = 1;
        else if (this.wok.stepIndex < 4) activeIdx = 2;
        else if (ps.inPerfect || ps.overcooked) activeIdx = 4;
        else activeIdx = 3;
        stepBar.querySelectorAll('.cs-pill').forEach((el) => {
          const i = Number(el.dataset.cstep);
          el.classList.toggle('is-active', i === activeIdx);
          el.classList.toggle('is-done', i < activeIdx);
        });
      }
      const heatEl = document.getElementById('heat-feel-pill');
      if (heatEl) {
        const hf = this.wok.getHeatFeedback();
        heatEl.textContent = hf.label;
        heatEl.className = `heat-feel-pill tone-${hf.tone}`;
      }
    }

    _syncMiniRecipeCard() {
      const card = document.getElementById('mini-recipe-card');
      if (!card || card.classList.contains('hidden')) return;
      const ord = this.wok.activeOrder;
      if (!ord || !ord.recipe) {
        document.getElementById('mrc-title').textContent = '尚未點單';
        document.getElementById('mrc-heat').textContent = '';
        document.getElementById('mrc-steps').textContent = '等客人入座後會自動顯示食材配方！';
        document.getElementById('mrc-tip').textContent = '';
        return;
      }
      const r = ord.recipe;
      document.getElementById('mrc-title').textContent = `📋 ${r.name}`;
      document.getElementById('mrc-heat').textContent = `🔥 建議火力：${r.preferredHeat ? r.preferredHeat.label : '大火'}`;
      document.getElementById('mrc-steps').textContent = r.stepsHint || '';
      document.getElementById('mrc-tip').textContent = r.storyNote || r.tip || '';
    }

    _renderPantry() {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const propsEl = document.getElementById('pantry-props');
      const sceneEl = document.getElementById('pantry-scene');
      const sceneBg = document.getElementById('pantry-scene-bg');
      const sceneTag = document.getElementById('pantry-scene-tag');
      const inWok = document.getElementById('pantry-in-wok');
      if (!propsEl || !inWok) return;

      const added = this.wok.addedIngredientIds || [];
      const wrongIds = this.wok.wrongIngredientIds || [];
      if (added.length === 0) {
        inWok.innerHTML = '<span class="piw-empty">鍋內：尚未下料</span>';
      } else {
        inWok.innerHTML = '<span class="piw-label">鍋內：</span>' + added.map((id) => {
          const ing = Data.getIngredient(id);
          const isW = wrongIds.includes(id);
          return `<span class="piw-chip ${isW ? 'is-wrong' : ''}">${isW ? '⚠️' : ''}${ing ? ing.icon + ing.name : id}</span>`;
        }).join('');
      }
      // 更新右側 4 格膠囊進度槽與 0/4 計數
      const slotsEl = document.getElementById('pantry-slots');
      if (slotsEl) {
        slotsEl.querySelectorAll('.pslot').forEach((sp, i) => {
          sp.classList.toggle('filled', i < added.length);
        });
      }
      const countEl = document.getElementById('pantry-count');
      if (countEl) countEl.textContent = `${Math.min(4, added.length)}/4`;

      const showHint = (State.hasSkill && State.hasSkill(10)) || (State.save.night === 1 && !State.save.tutorialDone && !this.coachDismissed);
      const recCats = showHint ? this.wok.getRecommendedCategories() : [];
      const missingIds = showHint ? this.wok.getMissingRequiredIds() : [];

      document.querySelectorAll('.pantry-tab').forEach((tab) => {
        const cat = tab.dataset.pcat;
        tab.classList.toggle('active', cat === this.pantryCategory);
        tab.classList.toggle('has-rec', recCats.includes(cat));
      });

      const catObj = (Data.INGREDIENT_CATEGORIES || []).find((c) => c.id === this.pantryCategory) || { id: 'aroma', bg: './assets/pantry_bg_aroma.jpg', sceneLabel: '老木砧板切料檯' };
      if (sceneEl && sceneEl.dataset.scene !== catObj.id) {
        sceneEl.dataset.scene = catObj.id;
        sceneEl.classList.remove('scene-swap');
        void sceneEl.offsetWidth;
        sceneEl.classList.add('scene-swap');
      }
      if (sceneBg && catObj.bg) {
        const targetBg = `url("${catObj.bg}")`;
        if (sceneBg.style.backgroundImage !== targetBg) sceneBg.style.backgroundImage = targetBg;
      }
      if (sceneTag) sceneTag.textContent = catObj.sceneLabel || '';

      const list = (Data.INGREDIENTS || []).filter((i) => i.category === this.pantryCategory);
      const keepScroll = this._lastPantryCat === catObj.id;
      const savedScrollLeft = keepScroll ? propsEl.scrollLeft : 0;
      this._lastPantryCat = catObj.id;

      propsEl.dataset.scene = catObj.id;
      propsEl.innerHTML = list.map((ing) => {
        const isAdded = added.includes(ing.id);
        const isWrongAdded = isAdded && wrongIds.includes(ing.id);
        const isRec = missingIds.includes(ing.id);
        return `
          <button type="button" class="pantry-prop-btn ${isAdded ? 'is-added' : ''} ${isWrongAdded ? 'is-wrong-added' : ''} ${isRec ? 'is-rec' : ''}" data-ing-id="${ing.id}" ${!this.wok.activeOrder ? 'disabled' : ''}>
            <div class="prop-sprite-wrap">
              <img src="${ing.img}" alt="${ing.name}">
              ${isAdded ? `<span class="prop-check">${isWrongAdded ? '⚠️' : '✓'}</span>` : ''}
            </div>
            <span class="prop-tag">${ing.name}</span>
          </button>
        `;
      }).join('');

      propsEl.scrollLeft = savedScrollLeft;
      requestAnimationFrame(() => this._updatePantryScrollArrows(missingIds));

      propsEl.querySelectorAll('[data-ing-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this._pantrySuppressClick) return;
          window.WokDiner.Audio.ensureContext();
          this.wok.addIngredientById(btn.dataset.ingId);
          this.syncAllPlayUI();
        });
      });
    }

    _updatePantryScrollArrows(missingIds) {
      const propsEl = document.getElementById('pantry-props');
      const prevBtn = document.getElementById('pantry-scroll-prev');
      const nextBtn = document.getElementById('pantry-scroll-next');
      if (!propsEl || !prevBtn || !nextBtn) return;

      const maxScroll = Math.max(0, propsEl.scrollWidth - propsEl.clientWidth);
      const hasOverflow = maxScroll > 6;
      const canLeft = propsEl.scrollLeft > 6;
      const canRight = propsEl.scrollLeft < maxScroll - 6;

      // 3 種以下（例如青菜配料）隱藏兩側箭頭；超過 3 種時固定在外側留白軌道，滑到底改為 disabled 不消失，避免連點誤觸第 3 格食材
      prevBtn.classList.toggle('hidden', !hasOverflow);
      nextBtn.classList.toggle('hidden', !hasOverflow);
      prevBtn.disabled = !canLeft;
      nextBtn.disabled = !canRight;

      let recLeft = false;
      let recRight = false;
      const mList = Array.isArray(missingIds) ? missingIds : [];
      if (mList.length > 0 && (canLeft || canRight)) {
        const viewL = propsEl.scrollLeft;
        const viewR = viewL + propsEl.clientWidth;
        propsEl.querySelectorAll('.pantry-prop-btn').forEach((b) => {
          if (!mList.includes(b.dataset.ingId)) return;
          const bl = b.offsetLeft;
          const br = bl + b.offsetWidth;
          if (br <= viewL + 8) recLeft = true;
          else if (bl >= viewR - 8) recRight = true;
        });
      }
      prevBtn.classList.toggle('has-rec-offscreen', recLeft);
      nextBtn.classList.toggle('has-rec-offscreen', recRight);
    }

    enterFullscreen() {
      this.fsPreferred = true;
      document.body.classList.add('game-fullscreen');
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req && !document.fullscreenElement) {
        try {
          const p = req.call(el);
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {}
      }
      requestAnimationFrame(() => {
        this.wok.resize();
        this.dining.resize();
        if (this.pinball && this.pinball.running) this.pinball.resize();
        if (this.afterHours && this.afterHours.diorama) this.afterHours.diorama.resize();
      });
    }

    toggleFullscreen() {
      if (document.fullscreenElement) {
        this.fsPreferred = false;
        document.body.classList.remove('game-fullscreen');
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      } else if (document.body.classList.contains('game-fullscreen') && !document.fullscreenElement) {
        this.fsPreferred = false;
        document.body.classList.remove('game-fullscreen');
      } else {
        this.enterFullscreen();
      }
      requestAnimationFrame(() => {
        this.wok.resize();
        this.dining.resize();
        if (this.pinball && this.pinball.running) this.pinball.resize();
        if (this.afterHours && this.afterHours.diorama) this.afterHours.diorama.resize();
      });
    }

    openWeeklyPinball(weekNum) {
      if (!this.pinball) return;
      this.pinballSkippedWeek = weekNum;
      this.pinball.open(weekNum);
    }

    playStorySequence(lines, onDone, opts) {
      if (!lines || lines.length === 0) {
        if (onDone) onDone();
        return;
      }
      this.storyQueue = lines.slice();
      this.storyOnDone = onDone || null;
      this.storyFinishLabel = (opts && opts.finishLabel) || '開始料理！';
      document.getElementById('story-overlay').classList.remove('hidden');
      this._advanceStory();
    }

    _advanceStory() {
      const choicesEl = document.getElementById('story-choices');
      const dishBox = document.getElementById('story-dish-preview');
      const dishImg = document.getElementById('story-dish-img');
      const dishLabel = document.getElementById('story-dish-label');
      const nextBtn = document.getElementById('btn-story-next');
      if (choicesEl) { choicesEl.innerHTML = ''; choicesEl.classList.add('hidden'); }
      if (dishBox) dishBox.classList.add('hidden');

      if (this.storyQueue.length === 0) {
        document.getElementById('story-overlay').classList.add('hidden');
        const cb = this.storyOnDone;
        this.storyOnDone = null;
        if (cb) cb();
        return;
      }
      const State = window.WokDiner.State;
      const Audio = window.WokDiner.Audio;
      const line = this.storyQueue.shift();

      if (line.unlockRecipeId && State.unlockRecipeById) {
        const unlocked = State.unlockRecipeById(line.unlockRecipeId);
        if (unlocked) {
          if (Audio && Audio.delighted) Audio.delighted();
          this.showToast(`✨ 靈感閃現！解鎖「${unlocked.name}」`);
        }
      }

      const speakerEl = document.getElementById('story-speaker');
      speakerEl.textContent = line.speaker || '故事';
      const isProtagLine = Boolean(line.isProtag || line.sprite === 'PROTAGONIST');
      speakerEl.classList.toggle('is-protag', isProtagLine);
      document.getElementById('story-text').textContent = line.text || '';
      const img = document.getElementById('story-portrait');
      const resolvedSprite = line.sprite === 'PROTAGONIST'
        ? this._getCoachPortraitSrc(line.expr || this._inferProtagExpr(line.text))
        : line.sprite;
      if (resolvedSprite) {
        img.src = resolvedSprite;
        img.style.visibility = 'visible';
      } else {
        img.style.visibility = 'hidden';
      }

      if (line.dishImg && dishBox && dishImg) {
        dishImg.src = line.dishImg;
        if (dishLabel) dishLabel.textContent = line.dishLabel || '✨ 靈感料理';
        dishBox.classList.remove('hidden');
      }

      if (Array.isArray(line.choices) && line.choices.length > 0 && choicesEl) {
        nextBtn.classList.add('hidden');
        choicesEl.classList.remove('hidden');
        line.choices.forEach((ch) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'story-choice-btn';
          btn.textContent = ch.label;
          btn.addEventListener('click', () => {
            if (Audio && Audio.notebookFlip) Audio.notebookFlip();
            const protagBeat = {
              speaker: '我（店長）',
              sprite: 'PROTAGONIST',
              isProtag: true,
              text: ch.label
            };
            const follow = (Array.isArray(ch.replyLines) && ch.replyLines.length > 0)
              ? ch.replyLines
              : (ch.reply ? [{ speaker: line.speaker, sprite: line.sprite, text: ch.reply }] : []);
            this.storyQueue = [protagBeat, ...follow, ...this.storyQueue];
            this._advanceStory();
          });
          choicesEl.appendChild(btn);
        });
      } else {
        nextBtn.classList.remove('hidden');
        nextBtn.textContent = this.storyQueue.length > 0 ? '繼續 ▶' : (this.storyFinishLabel || '開始料理！');
      }
    }

    _bindViewSwitch() {
      const Audio = window.WokDiner.Audio;
      const switchEl = document.getElementById('view-switch');
      let dragStartX = 0;
      let isDragging = false;

      document.querySelectorAll('.switch-side').forEach((btn) => {
        btn.addEventListener('click', () => {
          Audio.ensureContext();
          this.switchView(btn.dataset.view);
        });
      });

      switchEl.addEventListener('pointerdown', (e) => {
        isDragging = true;
        dragStartX = e.clientX;
      });

      switchEl.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartX;
        if (dx > 26 && this.activeView !== 'dining') {
          isDragging = false;
          Audio.ensureContext();
          this.switchView('dining');
        } else if (dx < -26 && this.activeView !== 'kitchen') {
          isDragging = false;
          Audio.ensureContext();
          this.switchView('kitchen');
        }
      });

      const stopDrag = () => { isDragging = false; };
      switchEl.addEventListener('pointerup', stopDrag);
      switchEl.addEventListener('pointercancel', stopDrag);
    }

    _syncAudioSettings() {
      const audio = window.WokDiner.State.save.audio;
      const Audio = window.WokDiner.Audio;
      const bgmVol = typeof audio.bgmVolume === 'number' ? audio.bgmVolume : 0.65;
      const sfxVol = typeof audio.sfxVolume === 'number' ? audio.sfxVolume : 0.85;
      const station = audio.station || 'fm1988';

      Audio.setBgmEnabled(audio.bgmEnabled);
      Audio.setBgmVolume(bgmVol);
      Audio.setSfxMuted(audio.sfxMuted);
      Audio.setSfxVolume(sfxVol);
      Audio.station = station;

      const bgmBtn = document.getElementById('set-bgm-toggle');
      if (bgmBtn) {
        bgmBtn.textContent = audio.bgmEnabled ? '開啟中' : '已關閉';
        bgmBtn.classList.toggle('owned', audio.bgmEnabled);
      }
      const sfxBtn = document.getElementById('set-sfx-toggle');
      if (sfxBtn) {
        sfxBtn.textContent = !audio.sfxMuted ? '開啟中' : '已靜音';
        sfxBtn.classList.toggle('owned', !audio.sfxMuted);
      }
      const bgmSlider = document.getElementById('set-bgm-vol');
      if (bgmSlider) bgmSlider.value = Math.round(bgmVol * 100);
      const sfxSlider = document.getElementById('set-sfx-vol');
      if (sfxSlider) sfxSlider.value = Math.round(sfxVol * 100);

      document.querySelectorAll('[data-station]').forEach((b) => {
        b.classList.toggle('active', b.dataset.station === station);
      });
    }

    syncSignboards() {
      const sign = window.WokDiner.State.save.signboard;
      const titlePlaque = document.getElementById('title-signboard');
      titlePlaque.className = `signboard-plaque ${sign.frame}`;
      document.getElementById('title-sign-emblem').textContent = sign.emblem;
      document.getElementById('title-sign-name').textContent = sign.name;
      document.getElementById('title-sign-tagline').textContent = sign.tagline;

      document.getElementById('hud-sign-emblem').textContent = sign.emblem;
      document.getElementById('hud-sign-name').textContent = sign.name;
    }

    _showScreen(name) {
      this.currentScreen = name;
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      document.getElementById(`screen-${name}`).classList.add('active');
    }

    emitRewardVfx(payload) {
      if (!payload || !payload.amount || payload.amount <= 0) return;
      const layer = document.getElementById('reward-vfx-layer');
      const frame = document.getElementById('game-shell') || document.body;
      if (!layer || !frame) return;
      const fRect = frame.getBoundingClientRect();
      if (fRect.width < 100) return;

      const pickVisibleEl = (ids) => {
        for (const id of ids) {
          const el = document.getElementById(id);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && r.bottom > fRect.top && r.top < fRect.bottom) return el;
        }
        return null;
      };

      const startX = fRect.width * 0.5;
      const startY = fRect.height * 0.54;
      const type = payload.type;

      const spawnFloatPill = (label, cls, x, y) => {
        const pill = document.createElement('div');
        pill.className = `vfx-float-pill ${cls}`;
        pill.textContent = label;
        pill.style.left = `${x}px`;
        pill.style.top = `${y}px`;
        layer.appendChild(pill);
        const rm = () => { if (pill.parentNode) pill.parentNode.removeChild(pill); };
        pill.addEventListener('animationend', rm, { once: true });
        window.setTimeout(rm, 1500);
      };

      const popTarget = (el) => {
        if (!el) return;
        const box = el.closest('.hud-currency-pill, .cozy-currency-pill, .diorama-cash-pill') || el;
        box.classList.remove('vfx-pill-pop');
        void box.offsetWidth;
        box.classList.add('vfx-pill-pop');
        window.setTimeout(() => box.classList.remove('vfx-pill-pop'), 460);
      };

      if (type === 'cash' || type === 'gem') {
        const isCash = type === 'cash';
        const targetEl = pickVisibleEl(isCash
          ? ['hud-cash', 'ah-cash', 'diorama-cash']
          : ['hud-gems', 'ah-gems', 'diorama-gems']);
        let tx = isCash ? fRect.width * 0.62 : fRect.width * 0.74;
        let ty = 26;
        if (targetEl) {
          const tRect = targetEl.getBoundingClientRect();
          tx = tRect.left - fRect.left + tRect.width / 2;
          ty = tRect.top - fRect.top + tRect.height / 2;
        }
        const iconSrc = isCash ? './assets/ui_coin.png' : './assets/ui_gem.png';
        const count = Math.min(7, Math.max(3, isCash ? Math.round(Math.log10(payload.amount + 10) * 2.2) : Math.min(6, payload.amount + 1)));
        for (let i = 0; i < count; i++) {
          const img = document.createElement('img');
          img.src = iconSrc;
          img.className = 'vfx-fly-icon';
          img.alt = '';
          const sx = startX + (Math.random() - 0.5) * 70;
          const sy = startY + (Math.random() - 0.5) * 44;
          const mx = (Math.random() - 0.5) * 90;
          const my = -24 - Math.random() * 48;
          img.style.left = `${sx}px`;
          img.style.top = `${sy}px`;
          img.style.setProperty('--mx', `${mx}px`);
          img.style.setProperty('--my', `${my}px`);
          img.style.setProperty('--tx', `${tx - sx}px`);
          img.style.setProperty('--ty', `${ty - sy}px`);
          img.style.animationDelay = `${i * 45}ms`;
          layer.appendChild(img);
          const rm = () => { if (img.parentNode) img.parentNode.removeChild(img); };
          img.addEventListener('animationend', rm, { once: true });
          window.setTimeout(rm, 1100 + i * 50);
        }
        spawnFloatPill(
          isCash ? `+NT$ ${payload.amount.toLocaleString()}` : `+💎 ${payload.amount}`,
          isCash ? 'is-cash' : 'is-gem',
          startX + (isCash ? -28 : 28),
          startY - (isCash ? 16 : 42)
        );
        window.setTimeout(() => popTarget(targetEl), 520);
      } else if (type === 'settlement_levelup' && payload.newLevel) {
        const banner = document.createElement('div');
        banner.className = 'vfx-levelup-banner';
        banner.textContent = `🎉 LEVEL UP! LV.${payload.newLevel}`;
        layer.appendChild(banner);
        const rmB = () => { if (banner.parentNode) banner.parentNode.removeChild(banner); };
        banner.addEventListener('animationend', rmB, { once: true });
        window.setTimeout(rmB, 2250);

        const icons = ['✨', '⭐', '🌟', '🎉', '✨', '⭐'];
        for (let i = 0; i < 10; i++) {
          const sp = document.createElement('span');
          sp.className = 'vfx-spark';
          sp.textContent = icons[i % icons.length];
          sp.style.left = `${startX}px`;
          sp.style.top = `${fRect.height * 0.25}px`;
          const ang = (Math.PI * 2 * i) / 10;
          const dist = 68 + Math.random() * 58;
          sp.style.setProperty('--sx', `${Math.round(Math.cos(ang) * dist)}px`);
          sp.style.setProperty('--sy', `${Math.round(Math.sin(ang) * dist)}px`);
          layer.appendChild(sp);
          const rmS = () => { if (sp.parentNode) sp.parentNode.removeChild(sp); };
          sp.addEventListener('animationend', rmS, { once: true });
          window.setTimeout(rmS, 1250);
        }
      }
    }

    showToast(msg) {
      const el = document.getElementById('game-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.remove('hidden');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        el.classList.add('hidden');
      }, 2200);
    }

    _showDayBanner(storyChapter) {
      const State = window.WokDiner.State;
      const sign = State.save.signboard;
      const isStory = Boolean(storyChapter && storyChapter.isStoryNight);
      const ev = isStory ? null : State.getTonightEvent();
      const banner = document.getElementById('day-banner');
      if (isStory) {
        document.getElementById('day-banner-sub').textContent = storyChapter.bannerSub || `第 ${State.save.night} 天・特別故事夜`;
        document.getElementById('day-banner-title').textContent = storyChapter.bannerTitle || `⭐ 第 ${State.save.night} 天故事夜`;
        document.getElementById('day-banner-tagline').textContent = storyChapter.bannerTag || '今晚專屬接待特別貴賓！';
      } else if (ev) {
        document.getElementById('day-banner-sub').textContent = `第 ${State.save.night} 天特別夜・${ev.bannerSub}`;
        document.getElementById('day-banner-title').textContent = ev.name;
        document.getElementById('day-banner-tagline').textContent = ev.bannerTag;
      } else {
        document.getElementById('day-banner-sub').textContent = `${sign.name}・點燈開灶`;
        document.getElementById('day-banner-title').textContent = `🏮 第 ${State.save.night} 天營業`;
        document.getElementById('day-banner-tagline').textContent = sign.tagline || '一盞暖燈・一鍋好味';
      }

      banner.classList.remove('hidden');
      banner.style.animation = 'none';
      void banner.offsetWidth;
      banner.style.animation = '';

      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.bannerTimer = window.setTimeout(() => {
        banner.classList.add('hidden');
      }, 2350);
    }

    startEvening() {
      const State = window.WokDiner.State;
      const storyCh = State.getActiveStoryNight ? State.getActiveStoryNight() : null;
      const isBonus = Boolean(storyCh && storyCh.night === 10);
      State.resetEveningStats();
      this.coachFirstDishServed = false;
      this.coachCelebrateUntil = 0;
      this.pantryCategory = 'aroma';
      const newRecipes = State.checkDailyRecipeUnlocks ? State.checkDailyRecipeUnlocks() : [];
      this.wok.activeOrder = null;
      this.wok.setFire(0);
      this.wok._resetCookingMetrics();
      this.dining.startNight(State.getGuestsPerNight(), storyCh || isBonus);

      this.applyKitchenUISkin();
      this._showScreen('play');
      this.switchView('kitchen');
      this._showDayBanner(storyCh);
      if (newRecipes.length > 0) {
        window.setTimeout(() => {
          this.showToast(`🎉 新菜上架！解鎖「${newRecipes.map((r) => r.name).join('、')}」`);
        }, 2500);
      }

      const pendingChapter = storyCh || (State.getPendingChapter ? State.getPendingChapter() : null);
      const day1Stories = window.WokDiner.Data && window.WokDiner.Data.DAY1_STORIES;
      if (pendingChapter && pendingChapter.intro) {
        window.setTimeout(() => {
          this.playStorySequence(pendingChapter.intro);
        }, 1200);
      } else if (State.save.night === 1 && !State.save.day1UncleDone && day1Stories && day1Stories.uncleIntro) {
        window.setTimeout(() => {
          this.playStorySequence(day1Stories.uncleIntro, () => {
            this.syncAllPlayUI();
          }, { finishLabel: '開火招待叔叔！' });
        }, 850);
      }

      requestAnimationFrame(() => {
        this.wok.resize();
        this.dining.resize();
        this.syncAllPlayUI();
      });
    }

    switchView(view) {
      this.activeView = view;
      document.querySelectorAll('.play-view').forEach((v) => v.classList.remove('active'));
      document.getElementById(`view-${view}`).classList.add('active');

      const switchEl = document.getElementById('view-switch');
      switchEl.classList.toggle('state-kitchen', view === 'kitchen');
      switchEl.classList.toggle('state-dining', view === 'dining');

      document.querySelectorAll('.switch-side').forEach((b) => {
        const isAct = b.dataset.view === view;
        b.classList.toggle('active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });

      requestAnimationFrame(() => {
        if (view === 'kitchen') this.wok.resize();
        else this.dining.resize();
        this.syncAllPlayUI();
      });
    }

    _handleDay1UncleFinished(seat) {
      const State = window.WokDiner.State;
      const Audio = window.WokDiner.Audio;
      const story = (window.WokDiner.Data.DAY1_STORIES && window.WokDiner.Data.DAY1_STORIES.uncleAfterEat) || [];
      if (Audio && Audio.delighted) Audio.delighted();
      this.playStorySequence(story, () => {
        State.save.day1UncleDone = true;
        State.persist();
        this.dining.day1HideAkai = false;
        this.dining.day1UncleHoldOthers = false;
        this.dining.nextSpawnTimer = 1.1;
        seat.phase = 'waiting_cleanup';
        this.dining._assignHelperCleanup(seat.seatIndex, seat);
        this.syncAllPlayUI();
      }, { finishLabel: '繼續招待客人 ▶' });
    }

    closeShopForNight() {
      const State = window.WokDiner.State;
      const Audio = window.WokDiner.Audio;
      Audio.updateCookingLoop(0, 0, 0, false);

      const finishClosing = () => {
        Audio.shutterClose();
        this._playShutterTransition('鐵門拉下・今日辛苦了', () => {
          if (State.evening.servedCount > 0) {
            let nightExp = 45;
            if (State.evening.lostCount === 0) {
              State.save.stats.cleanNights = (State.save.stats.cleanNights || 0) + 1;
              nightExp += 30;
            }
            if (State.addExp) State.addExp(nightExp);
            State.persist();
          }
          this._showScreen('afterhours');
          this.afterHours.openRoom(true);
        });
      };

      const pendingChapter = State.getPendingChapter ? State.getPendingChapter() : null;
      if (pendingChapter) {
        State.completeChapter(pendingChapter.night);
        Audio.delighted();
        this.playStorySequence(pendingChapter.outro, finishClosing, { finishLabel: '前往結算 ▶' });
      } else if (this.dining.isBonusDay10 && !State.save.bonusDay10Completed) {
        State.completeBonusDay10();
        Audio.delighted();
        this.playStorySequence(window.WokDiner.Data.BONUS_DAY10_STORY.outro, finishClosing, { finishLabel: '前往結算 ▶' });
      } else {
        finishClosing();
      }
    }

    startNextDayFromBed() {
      const State = window.WokDiner.State;
      const Audio = window.WokDiner.Audio;
      Audio.ensureContext();
      const pendingWeek = State.getPendingPinballWeek();
      if (pendingWeek !== null && this.pinballSkippedWeek !== pendingWeek) {
        this.openWeeklyPinball(pendingWeek);
        return;
      }
      State.save.night += 1;
      State.save.tutorialDone = true;
      State.persist();
      this.afterHours.closeRoom();
      this._playShutterTransition('明晚點燈・拉起鐵門', () => {
        Audio.shutterOpen();
        this.startEvening();
      });
    }

    _playShutterTransition(label, onClosed) {
      const overlay = document.getElementById('shutter-overlay');
      document.getElementById('shutter-label').textContent = label;
      overlay.classList.remove('hidden', 'closed');
      void overlay.offsetWidth;
      overlay.classList.add('closed');

      window.setTimeout(() => {
        if (onClosed) onClosed();
        window.setTimeout(() => {
          overlay.classList.remove('closed');
          window.setTimeout(() => {
            overlay.classList.add('hidden');
          }, 720);
        }, 280);
      }, 760);
    }

    syncAllPlayUI() {
      this._syncHud();
      this.syncKitchenUI();
      this._syncDiningUI();
    }

    _syncHud() {
      const State = window.WokDiner.State;
      const activeStory = State.getActiveStoryNight ? State.getActiveStoryNight() : null;
      document.getElementById('hud-night-label').textContent = activeStory
        ? `⭐第${activeStory.night}天`
        : `第 ${State.save.night} 天`;
      document.getElementById('hud-cash').textContent = State.save.cash;
      const gEl = document.getElementById('hud-gems');
      if (gEl) gEl.textContent = State.save.gems || 0;

      const evPill = document.getElementById('hud-event-pill');
      if (evPill) {
        const ev = State.getTonightEvent();
        evPill.classList.toggle('hidden', !ev);
        if (ev) evPill.textContent = ev.hudTag;
      }

      const total = this.dining.totalGuestsTonight;
      const done = this.dining.completedGuests;
      const active = (this.dining.seats[0] ? 1 : 0) + (this.dining.seats[1] ? 1 : 0);

      const dotsEl = document.getElementById('hud-lanterns');
      let html = '';
      for (let i = 0; i < total; i++) {
        let cls = 'lantern-dot';
        if (i < done) cls += ' done';
        else if (i < done + active) cls += ' active';
        html += `<span class="${cls}"></span>`;
      }
      dotsEl.innerHTML = html;

      const pendingOrders = this.dining.getPendingOrders();
      const bKitchen = document.getElementById('badge-kitchen');
      if (pendingOrders.length > 0 && this.activeView !== 'kitchen') {
        bKitchen.textContent = pendingOrders.length;
        bKitchen.classList.remove('hidden');
      } else {
        bKitchen.classList.add('hidden');
      }

      const bDining = document.getElementById('badge-dining');
      const readyCount = this.dining.readyTray.length;
      if ((readyCount > 0 || this.dining.isNightFinished()) && this.activeView !== 'dining') {
        bDining.textContent = readyCount > 0 ? readyCount : '打烊';
        bDining.classList.remove('hidden');
      } else {
        bDining.classList.add('hidden');
      }
    }

    syncKitchenUI() {
      const State = window.WokDiner.State;
      const pendingOrders = this.dining.getPendingOrders();

      if (this.wok.stepIndex === 0 && this.wok.activeOrder && !pendingOrders.some((o) => o.id === this.wok.activeOrder.id)) {
        this.wok.activeOrder = null;
      }

      if (!this.wok.activeOrder && pendingOrders.length > 0) {
        this.wok.selectOrderWhenIdle(pendingOrders[0]);
      }

      const Data = window.WokDiner.Data;
      const winOrdersEl = document.getElementById('window-orders');
      winOrdersEl.innerHTML = pendingOrders.map((ord) => {
        const isSel = this.wok.activeOrder && this.wok.activeOrder.id === ord.id;
        const isInf = Boolean(ord.infinitePatience);
        const pct = isInf ? 100 : Math.max(0, Math.min(100, (ord.patienceRatio || 1) * 100));
        const pCls = isInf ? '' : (ord.patienceRatio < 0.28 ? 'urgent' : (ord.patienceRatio < 0.55 ? 'warn' : ''));
        const timerText = isInf ? '∞ 不限時' : `${ord.patienceSec}s`;
        const cust = Data.getCustomer(ord.customerId);
        const avatarSrc = (cust && cust.sprite) || './assets/char_cust_meifeng.png';
        return `
          <button class="order-bubble ${isSel ? 'selected' : ''}" data-pick-order="${ord.id}">
            <span class="ob-clip" aria-hidden="true"></span>
            <div class="ob-main-row">
              <div class="ob-avatar-wrap">
                <img class="ob-avatar" src="${avatarSrc}" alt="${ord.customerName}">
              </div>
              <div class="ob-info-col">
                <div class="ob-top">
                  <span>${ord.seatIndex === 0 ? '左座' : '右座'}・${ord.customerName}</span>
                </div>
                <div class="ob-bar-row">
                  <div class="ob-patience-track">
                    <div class="ob-patience-fill ${pCls}" data-order-patience="${ord.id}" style="width:${pct}%"></div>
                  </div>
                  <span class="ob-timer ${pCls}" data-order-sec="${ord.id}">${timerText}</span>
                </div>
              </div>
            </div>
            <div class="ob-dish">${ord.recipe.name}${ord.totalDishes > 1 ? ` <small>(${ord.dishIndex}/${ord.totalDishes})</small>` : ''}</div>
            ${ord.isSpecial ? '<span class="ob-custom-tag" style="background:#b45309;">⭐ 今日特餐</span>' : ''}
            ${ord.customRequest ? `<span class="ob-custom-tag">${ord.customRequest.label}</span>` : ''}
            ${ord.recipe.unlockType === 'hidden' ? '<span class="ob-tag">隱藏菜單</span>' : (ord.recipe.unlockType === 'story' ? '<span class="ob-tag" style="background:#be123c;color:#fff;">故事限定</span>' : '')}
          </button>
        `;
      }).join('');

      // 更新左下「正在製作：菜名」木牌＋常駐 4 料小清單（新手免硬背菜譜）
      const dishPlaque = document.getElementById('active-dish-plaque');
      const dishTitle = document.getElementById('active-dish-title');
      const recipeStrip = document.getElementById('dish-recipe-strip');
      if (dishPlaque) {
        if (this.wok.activeOrder && this.wok.activeOrder.recipe) {
          const r = this.wok.activeOrder.recipe;
          if (dishTitle) dishTitle.textContent = `正在製作：${r.name}`;
          if (recipeStrip) {
            const req = r.requiredIngredients || [];
            const added = this.wok.addedIngredientIds || [];
            recipeStrip.innerHTML = req.map((iid) => {
              const ing = Data.getIngredient(iid);
              const done = added.includes(iid);
              return `<span class="drs-item ${done ? 'done' : ''}">${ing ? ing.icon + ing.name : iid}${done ? ' ✓' : ''}</span>`;
            }).join('');
          }
          dishPlaque.classList.remove('hidden');
        } else {
          dishPlaque.classList.add('hidden');
        }
      }

      // 更新 LV.30 小幫手神助攻遞料
      this._syncHelperHandPass();

      winOrdersEl.querySelectorAll('[data-pick-order]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = pendingOrders.find((o) => o.id === btn.dataset.pickOrder);
          if (!found) return;
          if (this.wok.stepIndex > 0 && this.wok.activeOrder && this.wok.activeOrder.id !== found.id) {
            this.showToast('🍳 鍋裡還在炒菜喔！請先起鍋或按「重炒」再換單');
            return;
          }
          if (this.wok.selectOrderWhenIdle(found)) {
            this.syncKitchenUI();
          }
        });
      });

      const stripEl = document.getElementById('kitchen-order-strip');
      if (pendingOrders.length === 0 && !this.wok.activeOrder) {
        stripEl.innerHTML = '<span style="font-size:11px;color:#bda386;padding:2px 4px;">等候客人入座…</span>';
      } else {
        const list = [...pendingOrders];
        if (this.wok.activeOrder && !list.some((o) => o.id === this.wok.activeOrder.id)) {
          list.unshift(this.wok.activeOrder);
        }
        stripEl.innerHTML = list.map((ord) => {
          const isSel = this.wok.activeOrder && this.wok.activeOrder.id === ord.id;
          const isAbandoned = Boolean(ord.abandoned);
          return `
            <button class="cook-pick-chip ${isSel ? 'active' : ''}" data-chip-order="${ord.id}">
              <span class="chip-seat">${ord.customerName}${isAbandoned ? '·已離座' : ''}</span>
              <span>${ord.recipe.name}${ord.customRequest ? '★' : ''}</span>
            </button>
          `;
        }).join('');
        stripEl.querySelectorAll('[data-chip-order]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const found = pendingOrders.find((o) => o.id === btn.dataset.chipOrder);
            if (this.wok.stepIndex > 0 && this.wok.activeOrder && this.wok.activeOrder.id !== btn.dataset.chipOrder) {
              this.showToast('🍳 鍋裡還在炒菜喔！請先起鍋或按「重炒」再換單');
              return;
            }
            if (found && this.wok.selectOrderWhenIdle(found)) {
              this.syncKitchenUI();
            }
          });
        });
      }

      document.querySelectorAll('.fire-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.fire) === this.wok.fireLevel);
      });

      this._renderPantry();
      this._syncMiniRecipeCard();
      this._syncStateMachineUI();

      document.getElementById('btn-toss-assist').disabled = this.wok.stepIndex === 0;
      document.getElementById('btn-plate-dish').disabled = !this.wok.activeOrder || this.wok.stepIndex < 3;
      document.getElementById('btn-trash-wok').disabled = this.wok.stepIndex === 0;

      // 改用第一天「女老闆娘」螢幕實戰手把手教學，隱藏舊的純文字提示條
      const whisperWrap = document.getElementById('chef-whisper-wrap');
      const showLegacyWhisper = State.save.night === 1 && !this._isBossCoachActive();
      whisperWrap.classList.toggle('hidden', !showLegacyWhisper);
      if (showLegacyWhisper) {
        document.getElementById('chef-whisper').textContent = this.wok.getChefWhisper();
      }
      this._updateBossCoach();

      this._syncTossPrompt();
      this._syncCookProgress();

      const readyCount = this.dining.readyTray.length;
      const readyPill = document.getElementById('kitchen-ready-pill');
      readyPill.classList.toggle('hidden', readyCount === 0);
      document.getElementById('kitchen-ready-count').textContent = readyCount;
    }

    _syncHelperHandPass() {
      const btn = document.getElementById('helper-hand-pass');
      if (!btn) return;
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const unlocked = State.hasSkill && State.hasSkill(30);
      const missing = (this.wok.activeOrder && this.wok.getMissingRequiredIds)
        ? this.wok.getMissingRequiredIds()
        : [];
      if (!unlocked || !this.wok.activeOrder || missing.length === 0 || (this.wok.addedIngredientIds && this.wok.addedIngredientIds.length >= 4)) {
        btn.classList.add('hidden');
        btn.dataset.ingId = '';
        return;
      }
      const nextId = missing[0];
      const ing = Data.getIngredient ? Data.getIngredient(nextId) : null;
      if (!ing) {
        btn.classList.add('hidden');
        return;
      }
      const imgEl = document.getElementById('hhp-ing-img');
      const nameEl = document.getElementById('hhp-ing-name');
      if (imgEl && imgEl.getAttribute('src') !== ing.img) imgEl.src = ing.img;
      if (nameEl) nameEl.textContent = ing.name;
      btn.dataset.ingId = nextId;
      btn.classList.remove('hidden');
    }

    _syncCookProgress() {
      const wrap = document.getElementById('cook-progress-wrap');
      const ps = this.wok.getProgressState();
      wrap.classList.toggle('hidden', !ps.active);
      if (!ps.active) return;

      const zone = document.getElementById('cp-perfect-zone');
      zone.style.left = `${ps.perfectMin * 100}%`;
      zone.style.width = `${(ps.perfectMax - ps.perfectMin) * 100}%`;

      document.getElementById('cp-fill').style.width = `${ps.progress * 100}%`;
      document.getElementById('cp-cursor').style.left = `${ps.progress * 100}%`;

      const status = document.getElementById('cp-status');
      status.classList.remove('is-perfect', 'is-over');
      if (ps.inPerfect) {
        status.textContent = '✨ PERFECT 黃金出鍋區！';
        status.classList.add('is-perfect');
      } else if (ps.overcooked) {
        status.textContent = '⚠️ 快焦了・快起鍋！';
        status.classList.add('is-over');
      } else {
        status.textContent = '攪拌加熱中…';
      }
    }

    _syncTossPrompt() {
      const swipeHint = document.getElementById('swipe-hint-pill');
      const needs = this.wok.needsTossAlert();
      swipeHint.classList.toggle('hidden', !needs);
      if (needs) {
        swipeHint.textContent = this.wok.burnLevel >= 0.32
          ? '⚠️ 快向上滑動翻鍋！快燒焦囉'
          : '🔥 趁熱向上滑動翻鍋！';
      }
    }

    _syncDiningUI() {
      const trayEl = document.getElementById('serving-tray');
      const tray = this.dining.readyTray;

      if (tray.length === 0) {
        trayEl.innerHTML = '<div class="tray-empty">目前沒有待送的熱炒，回內場掌勺炒菜吧！</div>';
      } else {
        trayEl.innerHTML = tray.map((d) => {
          const sel = this.dining.selectedTrayId === d.id;
          const orphan = this.dining.isDishOrphaned(d);
          const isMis = Boolean(d.visual && d.visual.isMismatched);
          const displayName = isMis ? `🧪 ${d.visual.customDishName || '神秘實驗炒菜'}` : d.recipe.name;
          const displayHint = orphan
            ? '客人已離座・可倒掉'
            : (isMis ? `原單：${d.recipe.name}（可倒掉或端看反應）` : `給 ${d.customerName}（點座位上菜）`);
          return `
            <div class="tray-dish-card ${sel ? 'selected' : ''} ${orphan ? 'orphaned' : ''} ${isMis ? 'is-mismatched' : ''}" data-tray-id="${d.id}" role="button" tabindex="0">
              <canvas class="tray-thumb" data-dish-id="${d.id}" width="84" height="84"></canvas>
              <div class="tray-dish-info">
                <span class="tray-dish-name">${displayName}</span>
                <span class="tray-dish-hint">${displayHint}</span>
              </div>
              <button type="button" class="tray-discard-btn" data-discard-dish="${d.id}" title="倒掉這盤料理" aria-label="倒掉${d.recipe.name}">🗑️</button>
            </div>
          `;
        }).join('');

        trayEl.querySelectorAll('.tray-thumb').forEach((c) => {
          const dish = tray.find((x) => x.id === c.dataset.dishId);
          if (!dish) return;
          const ctx = c.getContext('2d');
          window.WokDiner.drawPlatedDish(ctx, 42, 46, 30, dish.recipe, dish.visual);
        });

        trayEl.querySelectorAll('[data-tray-id]').forEach((card) => {
          card.addEventListener('click', () => {
            this.dining.selectTrayDish(card.dataset.trayId);
          });
        });

        trayEl.querySelectorAll('[data-discard-dish]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.dining.discardTrayDish(btn.dataset.discardDish);
          });
        });
      }

      const closeBtn = document.getElementById('btn-close-shop');
      closeBtn.classList.toggle('hidden', !this.dining.isNightFinished());
    }

    _syncOrderPatienceBars() {
      const pending = this.dining.getPendingOrders();
      pending.forEach((ord) => {
        const fill = document.querySelector(`[data-order-patience="${ord.id}"]`);
        const sec = document.querySelector(`[data-order-sec="${ord.id}"]`);
        const isInf = Boolean(ord.infinitePatience);
        const ratio = isInf ? 1 : (ord.patienceRatio != null ? ord.patienceRatio : 1);
        const pct = Math.max(0, Math.min(100, ratio * 100));
        const pCls = isInf ? '' : (ratio < 0.28 ? 'urgent' : (ratio < 0.55 ? 'warn' : ''));
        if (fill) {
          fill.style.width = `${pct}%`;
          fill.className = `ob-patience-fill ${pCls}`;
        }
        if (sec) {
          sec.textContent = isInf ? '∞ 不限時' : `${ord.patienceSec}s`;
          sec.className = `ob-timer ${pCls}`;
        }
      });
    }

    _loop(now) {
      const dt = Math.min(0.12, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.currentScreen === 'play') {
        const isModalPaused =
          !document.getElementById('story-overlay').classList.contains('hidden') ||
          !document.getElementById('settings-modal').classList.contains('hidden') ||
          !document.getElementById('guide-modal').classList.contains('hidden') ||
          !document.getElementById('dev-panel-modal').classList.contains('hidden');
        if (!isModalPaused) {
          this.wok.update(dt, this.activeView === 'kitchen');
          this.dining.update(dt);
        } else if (window.WokDiner.Audio) {
          window.WokDiner.Audio.updateCookingLoop(0, 0, 0, false);
        }

        if (this.activeView === 'kitchen') {
          this.wok.render(now);
          this._syncCookProgress();
          this._syncTossPrompt();
          this._syncStateMachineUI();
          this._syncOrderPatienceBars();
          if (window.WokDiner.State.save.night === 1 && !this._isBossCoachActive()) {
            document.getElementById('chef-whisper').textContent = this.wok.getChefWhisper();
          }
        }
        this._updateBossCoach(now);
        this.dining.render(now);
      }

      requestAnimationFrame((t) => this._loop(t));
    }

    _isBossCoachActive() {
      const State = window.WokDiner.State;
      if (this.currentScreen !== 'play') return false;
      if (State.save.night !== 1 || State.save.tutorialDone) return false;
      if (this.coachDismissed) return false;
      if (this.coachCelebrateUntil > 0) return true;
      return !this.coachFirstDishServed;
    }

    _clearCoachHighlights() {
      document.querySelectorAll('.coach-pulse-target').forEach((el) => {
        el.classList.remove('coach-pulse-target');
      });
    }

    _inferProtagExpr(text) {
      if (!text) return 'classic';
      if (/難過|抱歉|對不起|遺憾|擔心|哭|眼淚|焦/.test(text)) return 'sad';
      if (/加油|開火|決心|馬上|努力|衝|一定會/.test(text)) return 'effort';
      if (/開心|幸運|謝謝|太棒|耶|慶祝|歡迎|哈哈|喜歡/.test(text)) return 'happy';
      return 'classic';
    }

    _getCoachPortraitSrc(exprOpt) {
      const p = window.WokDiner.State.save.protagonist || {};
      const cust = window.WokDiner.Data.PROTAGONIST_CUSTOMIZATION || {};
      const desiredExpr = (exprOpt && ['happy', 'effort', 'sad'].includes(exprOpt))
        ? exprOpt
        : (p.expression && ['happy', 'effort', 'sad'].includes(p.expression) ? p.expression : null);
      if (desiredExpr && exprOpt !== 'classic') {
        const ex = (cust.expressions || []).find((x) => x.id === desiredExpr);
        if (ex && ex.sprite) return ex.sprite;
      }
      if (p.top && p.top.startsWith('set_')) {
        const t = (cust.tops || []).find((x) => x.id === p.top);
        if (t && t.femaleFullSprite) return t.femaleFullSprite;
      }
      const hs = (cust.femaleHairStyles || []).find((x) => x.id === p.hairStyle);
      return (hs && hs.sprite) || './assets/char_protag_female.png';
    }

    _updateBossCoach(nowOpt) {
      const box = document.getElementById('boss-coach');
      if (!box) return;
      const now = nowOpt || performance.now();
      const State = window.WokDiner.State;
      const storyOpen = !document.getElementById('story-overlay').classList.contains('hidden');

      // 偵測第一盤菜是否已經順利送到客人手中
      if (!this.coachFirstDishServed && State.save.night === 1) {
        const anyServed = this.dining.seats.some((s) => s && (s.phase === 'seeing' || s.phase === 'eating' || s.phase === 'feedback'))
          || State.evening.servedCount > 0;
        if (anyServed) {
          this.coachFirstDishServed = true;
          this.coachCelebrateUntil = now + 3400;
        }
      }
      if (this.coachCelebrateUntil > 0 && now > this.coachCelebrateUntil) {
        this.coachCelebrateUntil = 0;
      }

      if (!this._isBossCoachActive() || storyOpen) {
        box.classList.add('hidden');
        this._clearCoachHighlights();
        return;
      }

      const portrait = document.getElementById('coach-portrait');
      let coachExpr = null;
      if (this.coachCelebrateUntil > 0) {
        coachExpr = 'happy';
      } else if (this.wok.activeOrder && this.wok.stepIndex >= 4) {
        const psCheck = this.wok.getProgressState();
        if (psCheck && psCheck.overcooked) coachExpr = 'sad';
        else if (psCheck && psCheck.inPerfect) coachExpr = 'happy';
        else coachExpr = 'effort';
      } else if (this.wok.activeOrder) {
        coachExpr = 'effort';
      }
      const src = this._getCoachPortraitSrc(coachExpr);
      if (portrait && portrait.getAttribute('src') !== src) portrait.src = src;

      const stepEl = document.getElementById('coach-step-badge');
      const textEl = document.getElementById('coach-text');
      let stepLabel = '';
      let msg = '';
      let targetEl = null;
      let pos = 'pos-top';

      if (this.coachCelebrateUntil > 0) {
        stepLabel = '老闆娘認證 ✨';
        msg = '做得超棒！看客人開心的表情～後面就交給妳自由發揮囉！';
        pos = 'pos-top';
      } else if (this.dining.readyTray.length > 0) {
        if (this.activeView === 'kitchen') {
          stepLabel = '教學 7/8';
          msg = '菜出鍋啦！快點底部「外場・吧台」去端給客人吧！';
          targetEl = document.getElementById('tab-dining');
          pos = 'pos-top';
        } else {
          stepLabel = '教學 8/8';
          const selected = this.dining.selectedTrayId;
          if (!selected) {
            msg = '先點一下出餐口的盤子，再點客人座位上菜！';
            targetEl = document.querySelector('#serving-tray [data-tray-id]');
          } else {
            msg = '最後一步！輕點盤位上方「👇 點這裡上菜！」把熱炒端給客人吧！';
          }
          pos = 'pos-bottom';
        }
      } else if (!this.wok.activeOrder) {
        stepLabel = '準備開灶';
        msg = '歡迎開張！客人正在推門進來，稍微等一下下喔～';
        pos = 'pos-top';
      } else if (this.activeView === 'dining') {
        stepLabel = '教學 1/8';
        msg = '有客人點單囉！快切回「內場・掌勺」開火炒菜吧！';
        targetEl = document.getElementById('tab-kitchen');
        pos = 'pos-top';
      } else if (this.wok.fireLevel === 0) {
        const ideal = this.wok.activeOrder.recipe.idealFire || 3;
        stepLabel = '教學 1/8';
        msg = `先按下方「${['關','小火','中火','大火','猛火'][ideal]}」開火熱鍋吧！`;
        targetEl = document.querySelector(`.fire-btn[data-fire="${ideal}"]`);
        pos = 'pos-top';
      } else if (this.wok.stepIndex < 4) {
        const missing = this.wok.getMissingRequiredIds();
        const nextId = missing[0];
        const ing = nextId ? window.WokDiner.Data.getIngredient(nextId) : null;
        stepLabel = `教學 ${2 + this.wok.stepIndex}/8`;
        if (ing) {
          const catObj = (window.WokDiner.Data.INGREDIENT_CATEGORIES || []).find((c) => c.id === ing.category);
          const catLabel = catObj ? catObj.label : '備料';
          if (this.pantryCategory !== ing.category) {
            msg = `先切到「${catLabel}」檯面，拿出「${ing.name}」！`;
            targetEl = document.querySelector(`.pantry-tab[data-pcat="${ing.category}"]`);
          } else {
            msg = ing.isLiquid
              ? `點「${ing.name}」下鍋，會繞 3 圈淋下去喔！`
              : `點「${ing.name}」下鍋！`;
            targetEl = document.querySelector(`.pantry-prop-btn[data-ing-id="${ing.id}"]`);
          }
        } else {
          msg = '點亮框的食材下鍋！';
        }
        pos = 'pos-top';
      } else {
        const ps = this.wok.getProgressState();
        if (ps.inPerfect || ps.overcooked) {
          stepLabel = '教學 6/8';
          msg = ps.inPerfect
            ? '✨ 進到金色 PERFECT 區啦！快按「起鍋」裝盤！'
            : '⚠️ 快焦了！趕快按「起鍋」救回這道菜！';
          targetEl = document.getElementById('btn-plate-dish');
          pos = 'pos-top';
        } else {
          stepLabel = '教學 5/8';
          msg = '在鍋內畫圈攪拌，再點「翻鍋」（或向上滑）逼出鍋氣！';
          targetEl = document.getElementById('btn-toss-assist');
          pos = 'pos-top';
        }
      }

      box.classList.remove('hidden', 'pos-top', 'pos-bottom');
      box.classList.add(pos);
      if (stepEl && stepEl.textContent !== stepLabel) stepEl.textContent = stepLabel;
      if (textEl && textEl.textContent !== msg) textEl.textContent = msg;

      this._clearCoachHighlights();
      if (targetEl) targetEl.classList.add('coach-pulse-target');
    }

    _initIntroCutscene() {
      this._introOnDone = null;
      this._introEnding = false;
      this._introSubs = [
        { start: 0.0,   end: 6.10,  text: '深夜十一點，辦公室只剩螢幕冷光，和一杯涼掉的咖啡。' },
        { start: 6.10,  end: 11.40, text: '加班到第幾個夜晚？沉重的眼皮，慢慢合了起來。' },
        { start: 11.40, end: 13.30, text: '「小心燙喔，端好碗！」' },
        { start: 13.30, end: 18.85, text: '夢裡飄來熟悉的蔥蒜鍋氣，那是爺奶的深夜快炒店。' },
        { start: 18.85, end: 24.45, text: '驚醒時手機亮起——巷口老店拉下鐵門，貼出頂讓公告。' },
        { start: 24.45, end: 30.30, text: '這一次不想再錯過。關掉報表，我下定決心。' },
        { start: 30.30, end: 35.80, text: '抱著紙箱和手寫菜譜，迎著陽光大步走出大樓。' },
        { start: 35.80, end: 99.0,  text: '重新點亮紅燈籠，繫上圍裙。今晚，換我煮一鍋暖心的菜。' }
      ];
      const video = document.getElementById('intro-video');
      const skipBtn = document.getElementById('btn-intro-skip');
      const muteBtn = document.getElementById('btn-intro-mute');
      const subEl = document.getElementById('intro-subtitle');
      const fillEl = document.getElementById('intro-progress-fill');
      if (!video) return;

      const finish = () => {
        if (this._introEnding) return;
        this._introEnding = true;
        const overlay = document.getElementById('intro-cutscene-overlay');
        try { video.pause(); } catch (e) {}
        if (overlay) {
          overlay.classList.add('is-fading');
          setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.classList.remove('is-fading');
            const cb = this._introOnDone;
            this._introOnDone = null;
            this._introEnding = false;
            if (typeof cb === 'function') cb();
          }, 420);
        } else {
          const cb = this._introOnDone;
          this._introOnDone = null;
          this._introEnding = false;
          if (typeof cb === 'function') cb();
        }
      };

      video.addEventListener('timeupdate', () => {
        const t = video.currentTime || 0;
        const dur = video.duration || 42;
        if (fillEl) fillEl.style.width = `${Math.min(100, (t / dur) * 100).toFixed(1)}%`;
        if (subEl) {
          const line = this._introSubs.find((s) => t >= s.start && t < s.end) || this._introSubs[this._introSubs.length - 1];
          if (line && subEl.textContent !== line.text) subEl.textContent = line.text;
        }
      });
      video.addEventListener('ended', finish);
      video.addEventListener('error', () => {
        if (this._introOnDone) finish();
      });
      if (skipBtn) skipBtn.addEventListener('click', finish);
      if (muteBtn) {
        muteBtn.addEventListener('click', () => {
          video.muted = !video.muted;
          muteBtn.textContent = video.muted ? '🔇' : '🔊';
        });
      }
    }

    playIntroCutscene(onDone) {
      const overlay = document.getElementById('intro-cutscene-overlay');
      const video = document.getElementById('intro-video');
      const muteBtn = document.getElementById('btn-intro-mute');
      const subEl = document.getElementById('intro-subtitle');
      const fillEl = document.getElementById('intro-progress-fill');
      if (!overlay || !video) {
        if (typeof onDone === 'function') onDone();
        return;
      }
      this._introOnDone = onDone || null;
      this._introEnding = false;
      if (subEl && this._introSubs && this._introSubs[0]) subEl.textContent = this._introSubs[0].text;
      if (fillEl) fillEl.style.width = '0%';
      overlay.classList.remove('hidden', 'is-fading');
      if (window.WokDiner.Audio) window.WokDiner.Audio.updateCookingLoop(0, 0, 0, false);
      try {
        video.currentTime = 0;
        video.muted = false;
        if (muteBtn) muteBtn.textContent = '🔊';
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            video.muted = true;
            if (muteBtn) muteBtn.textContent = '🔇';
            const p2 = video.play();
            if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
          });
        }
      } catch (e) {
        // 保持畫面與略過按鈕可用
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.WokDiner.app = new MainApp();
  });
})();
