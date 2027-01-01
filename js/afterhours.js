(function () {
  window.WokDiner = window.WokDiner || {};

  class AfterHoursUI {
    constructor(callbacks) {
      this.callbacks = callbacks || {};
      this.activeModal = null; // 'settlement' | 'notebook' | 'shop' | null
      this.notebookSubTab = 'recipes';

      // 房間背景粒子與主角休息動畫
      this.roomCanvas = document.getElementById('room-canvas');
      this.roomCtx = this.roomCanvas ? this.roomCanvas.getContext('2d') : null;
      this.roomRaf = null;
      this.dustMotes = Array.from({ length: 18 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.2 + Math.random() * 1.8,
        speed: 0.015 + Math.random() * 0.025,
        phase: Math.random() * Math.PI * 2
      }));

      // 鏡子換裝／創角控制器
      this.mirrorMode = 'create'; // 'create' | 'wardrobe'
      this.mirrorRole = 'protagonist'; // 'protagonist' | 'akai' | 'xiaozhen'
      this.mirrorCat = 'hairStyle'; // 'hairStyle' | 'hairColor' | 'top' | 'bottom' | 'accessory'
      this.mirrorDrawerCollapsed = false;
      this.mirrorRaf = null;
      this.onMirrorDone = null;

      // 2D 手繪／3D 旋轉微縮店面模型與逐件裝潢採買工坊
      this.diorama = new window.WokDiner.Diorama3DEngine(document.getElementById('diorama-canvas'));
      this.dioramaTab = 'style'; // 'style' | 'decor' | 'kitchen' | 'signboard'
      this.selectedThemeTab = 'girly'; // 預設展示少女粉甜風分件清單，引導長期存錢目標
      this.dioramaCollapsed = false;

      this._bindRoomEvents();
      this._bindStoryLoungeEvents();
      this._bindMirrorEvents();
      this._bindDioramaEvents();
    }

    _bindRoomEvents() {
      document.getElementById('hotspot-mirror').addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.openMirror('wardrobe');
      });

      document.getElementById('hotspot-desk').addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.notebookSubTab = 'regulars';
        this.openModal('notebook');
      });

      document.getElementById('hotspot-model').addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.openDioramaStudio();
      });

      document.getElementById('hotspot-bed').addEventListener('click', () => {
        if (this.callbacks.onSleepNextNight) {
          this.callbacks.onSleepNextNight();
        }
      });

      document.getElementById('btn-room-receipt').addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.openModal('settlement');
      });

      const questBtn = document.getElementById('btn-room-quests');
      if (questBtn) {
        questBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.openModal('quests');
        });
      }

      const dockStoryBtn = document.getElementById('btn-dock-story');
      if (dockStoryBtn) {
        dockStoryBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.openStoryLounge();
        });
      }

      const pinballBtn = document.getElementById('btn-room-pinball');
      if (pinballBtn) {
        pinballBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          if (this.callbacks.onOpenPinball) {
            this.callbacks.onOpenPinball(window.WokDiner.State.getPendingPinballWeek() || Math.max(1, Math.floor(window.WokDiner.State.save.night / 7)));
          }
        });
      }

      const dockBtn = document.querySelector('[data-dock="kitchen"]');
      void dockBtn;

      document.querySelectorAll('[data-dock]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          const dock = btn.dataset.dock;
          if (dock === 'kitchen') {
            this.openModal('dock_kitchen');
          } else if (dock === 'recipes') {
            this.openModal('dock_recipes');
          } else if (dock === 'style') {
            this.openModal('dock_decor');
          } else if (dock === 'staff') {
            this.openModal('dock_staff');
          } else if (dock === 'pass') {
            this.openPassModal();
          }
        });
      });

      document.getElementById('btn-ah-modal-close').addEventListener('click', () => {
        this.closeModal();
      });

      document.getElementById('btn-modal-ok').addEventListener('click', () => {
        this.closeModal();
      });

      document.getElementById('ah-modal').addEventListener('click', (e) => {
        if (e.target.id === 'ah-modal') this.closeModal();
      });

      const passClose = document.getElementById('btn-pass-close');
      if (passClose) passClose.addEventListener('click', () => this.closePassModal());
      const passModal = document.getElementById('pass-modal');
      if (passModal) {
        passModal.addEventListener('click', (e) => {
          if (e.target.id === 'pass-modal') this.closePassModal();
        });
      }
    }

    _bindMirrorEvents() {
      document.getElementById('btn-mirror-toggle').addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.mirrorDrawerCollapsed = !this.mirrorDrawerCollapsed;
        this._syncMirrorDrawerState();
      });

      document.getElementById('btn-mirror-confirm').addEventListener('click', () => {
        const State = window.WokDiner.State;
        if (this.mirrorMode === 'create') {
          State.completeCharacterCreation();
        }
        this.closeMirror();
        if (this.onMirrorDone) {
          const cb = this.onMirrorDone;
          this.onMirrorDone = null;
          cb();
        }
      });

      document.querySelectorAll('[data-mrole]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.mirrorRole = btn.dataset.mrole;
          this.renderMirror();
        });
      });
    }

    // ==================== 房間主循環 ====================
    openRoom(showSettlementFirst) {
      this.refreshRoomHud();
      this._startRoomLoop();
      if (showSettlementFirst) {
        this.openModal('settlement');
      } else {
        this.closeModal();
      }
    }

    closeRoom() {
      this.closeModal();
      this.closeStoryLounge();
      this.closeDioramaStudio();
      if (this.roomRaf) {
        cancelAnimationFrame(this.roomRaf);
        this.roomRaf = null;
      }
    }

    // ==================== 深夜會客室・故事交流場景 ====================
    _bindStoryLoungeEvents() {
      this.loungeGuestId = 'protag';
      this.loungeDrawerOpen = true;
      this.loungeSelectedCh = 1;

      const backBtn = document.getElementById('btn-lounge-back');
      if (backBtn) backBtn.addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.closeStoryLounge();
      });

      const toggleBtn = document.getElementById('btn-lounge-drawer-toggle');
      if (toggleBtn) toggleBtn.addEventListener('click', () => {
        if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
        this.loungeDrawerOpen = !this.loungeDrawerOpen;
        this._syncLoungeDrawer();
      });

      const mClose = document.getElementById('btn-lounge-memoir-close');
      const mModal = document.getElementById('lounge-memoir-modal');
      if (mClose && mModal) {
        mClose.addEventListener('click', () => mModal.classList.add('hidden'));
        mModal.addEventListener('click', (e) => { if (e.target.id === 'lounge-memoir-modal') mModal.classList.add('hidden'); });
      }
    }

    _syncLoungeDrawer() {
      const drawer = document.getElementById('lounge-drawer');
      const arrow = document.getElementById('lounge-handle-arrow');
      if (drawer) drawer.classList.toggle('is-collapsed', !this.loungeDrawerOpen);
      if (arrow) arrow.textContent = this.loungeDrawerOpen ? '›' : '‹';
    }

    _clearLoungeTimers() {
      if (this._loungeWalkTimer) { clearTimeout(this._loungeWalkTimer); this._loungeWalkTimer = null; }
      if (this._loungeDialogTimer) { clearTimeout(this._loungeDialogTimer); this._loungeDialogTimer = null; }
    }

    _drawLoungeHost() {
      const canvas = document.getElementById('lounge-host-canvas');
      if (!canvas || !window.WokDiner.Characters) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const doDraw = () => {
        ctx.clearRect(0, 0, w, h);
        const cfg = { ...(window.WokDiner.State.save.protagonist || {}), hidePropBadge: true };
        window.WokDiner.Characters.drawProtagonist(ctx, w * 0.5, h * 1.025, 2.94, cfg, 0);
      };
      doDraw();
      // 若圖檔剛開始預載，短暫補畫一次確保呈現完整靜態立繪
      window.setTimeout(doDraw, 220);
      window.setTimeout(doDraw, 650);
    }

    openStoryLounge(initialGuestId) {
      this.closeModal();
      this._clearLoungeTimers();
      const overlay = document.getElementById('story-lounge-overlay');
      if (!overlay) return;
      if (initialGuestId) this.loungeGuestId = initialGuestId;
      this.loungeDrawerOpen = true;
      overlay.classList.remove('hidden');
      this._syncLoungeDrawer();
      this._drawLoungeHost();
      this._renderStoryLounge(false);
    }

    closeStoryLounge() {
      this._clearLoungeTimers();
      const overlay = document.getElementById('story-lounge-overlay');
      if (overlay) overlay.classList.add('hidden');
      const mModal = document.getElementById('lounge-memoir-modal');
      if (mModal) mModal.classList.add('hidden');
      this.refreshRoomHud();
    }

    _renderLoungeMemoir() {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const mModal = document.getElementById('lounge-memoir-modal');
      const body = document.getElementById('lounge-memoir-body');
      if (!mModal || !body) return;

      const nights = [10, 20, 30].filter((n) => Data.CHAPTER_STORIES && Data.CHAPTER_STORIES[n]);
      body.innerHTML = `
        <div class="story-vip-card">
          <div class="story-ch-row" style="margin-top:0;">
            <div class="story-ch-meta">
              <strong>🎬 開場故事動畫・深夜加班到點燈開灶</strong>
              <small>重溫女主角離開辦公室、點亮爺爺奶奶老店紅燈籠的序章動畫</small>
            </div>
            <button type="button" class="story-ch-btn is-replay" id="btn-memoir-intro">▶ 重看</button>
          </div>
        </div>
      ` + nights.map((n) => {
        const ch = Data.CHAPTER_STORIES[n];
        const done = State.isChapterCompleted(n);
        return `
          <div class="story-vip-card">
            <div class="story-ch-row" style="margin-top:0;">
              <div class="story-ch-meta">
                <strong>${ch.title}</strong>
                <small>${done ? '已完成・可重溫開場與結尾完整劇情' : `營業至第 ${n} 天自動解鎖`}</small>
              </div>
              <button type="button" class="story-ch-btn is-replay" data-memoir-day="${n}" ${done ? '' : 'disabled'}>${done ? '▶ 重溫' : '未解鎖 🔒'}</button>
            </div>
          </div>
        `;
      }).join('');

      const introBtn = body.querySelector('#btn-memoir-intro');
      if (introBtn) {
        introBtn.addEventListener('click', () => {
          mModal.classList.add('hidden');
          if (window.WokDiner.playIntroCutscene) {
            window.WokDiner.playIntroCutscene(() => this._renderStoryLounge());
          }
        });
      }
      body.querySelectorAll('[data-memoir-day]').forEach((b) => {
        b.addEventListener('click', () => {
          const n = Number(b.dataset.memoirDay);
          const ch = Data.CHAPTER_STORIES && Data.CHAPTER_STORIES[n];
          if (ch && window.WokDiner.playStory) {
            mModal.classList.add('hidden');
            const fullLines = [...(ch.intro || []), ...(ch.outro || [])];
            window.WokDiner.playStory(fullLines, () => this._renderStoryLounge(), { finishLabel: '回到會客室 ▶' });
          }
        });
      });

      mModal.classList.remove('hidden');
    }

    _getLoungeProtagSprite() {
      const p = window.WokDiner.State.save.protagonist || {};
      const cust = window.WokDiner.Data.PROTAGONIST_CUSTOMIZATION || {};
      if (p.top && p.top !== 'classic') {
        const t = (cust.tops || []).find((x) => x.id === p.top);
        if (t && t.femaleFullSprite) return t.femaleFullSprite;
      }
      const hs = (cust.femaleHairStyles || []).find((x) => x.id === p.hairStyle);
      return (hs && hs.sprite) || './assets/char_protag_female.png';
    }

    _renderStoryLounge(animateEntrance) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const cashEl = document.getElementById('lounge-cash');
      if (cashEl) cashEl.textContent = (State.save.cash || 0).toLocaleString();
      this._drawLoungeHost();

      const castIds = ['star', 'teacher', 'principal', 'wubo', 'xiaoqing', 'kenta'];
      if (this.loungeGuestId !== 'protag' && !castIds.includes(this.loungeGuestId)) {
        this.loungeGuestId = 'protag';
      }

      const greetingMap = {
        protag: '「忙了一整天，坐下來喝杯熱茶聊聊天吧！想聽聽什麼故事呢？」',
        star: '「呼…終於躲過閃光燈溜進來了。老闆，今晚有空聽我說一個藏了好久的秘密嗎？」',
        teacher: '「老闆，謝謝這盞暖燈。改完作業就想坐這裡喝杯熱茶、說說當年的選秀故事呢。」',
        principal: '「呵呵，喝口熱茶真舒服呀。翻出了學生時代的舊鐵盒，好想跟妳分享老哥倆的往事。」',
        wubo: '「小掌櫃坐吧～老夫這輩子最珍貴的剪報和老故事，就在這杯茶香裡慢慢說給妳聽。」',
        xiaoqing: '「剛畫完圖衝過來喝茶！老闆快看我的速寫本，裡面滿滿都是滿月老站的故事喔！」',
        kenta: '「こんばんは！下雨的晚上坐在這間暖木會客室，最讓人想聊聊東京與台北之間的記憶了。」'
      };

      // 右側可拉開抽屜角色卡
      const castEl = document.getElementById('lounge-cast-list');
      const protagSrc = this._getLoungeProtagSprite();
      const protagCard = `
        <button type="button" class="lounge-cast-card ${this.loungeGuestId === 'protag' ? 'active' : ''}" data-lounge-pick="protag">
          <div class="lcc-frame">
            <img src="${protagSrc}" alt="老闆娘林知暖">
          </div>
          <span class="lcc-name">林知暖</span>
        </button>
      `;

      const guestCards = castIds.map((vid) => {
        const v = Data.getCustomer(vid);
        if (!v) return '';
        const st = State.getVipStoryStatus(vid);
        const isUnlocked = st.dayUnlocked && st.prereqMet;
        const doneCount = st.chapters.filter((c) => c.unlocked).length;
        return `
          <button type="button" class="lounge-cast-card ${this.loungeGuestId === vid ? 'active' : ''} ${isUnlocked ? '' : 'is-locked'}" data-lounge-pick="${vid}">
            <div class="lcc-frame">
              <img src="${v.sprite}" alt="${v.name}">
              ${isUnlocked ? '' : '<span class="lcc-lock-ov"><b>🔒</b><small>未解鎖</small></span>'}
            </div>
            <span class="lcc-name">${v.name}${isUnlocked ? ` <i class="lcc-cnt">${doneCount}/3</i>` : ''}</span>
          </button>
        `;
      }).join('');

      if (castEl) {
        castEl.innerHTML = protagCard + guestCards;
        castEl.querySelectorAll('[data-lounge-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            const id = btn.dataset.loungePick;
            this._clearLoungeTimers();
            this.loungeGuestId = id;
            if (id !== 'protag') {
              const st = State.getVipStoryStatus(id);
              const nextPlayable = st.chapters.find((c) => !c.unlocked && c.canUnlock) || st.chapters[0];
              this.loungeSelectedCh = nextPlayable ? nextPlayable.chNum : 1;
              // 參考影片互動：點擊角色後右側抽屜自動滑開收合 → 客人從右側優雅走入沙發就座 → 對話框溫柔浮現
              this.loungeDrawerOpen = false;
              this._syncLoungeDrawer();
              this._renderStoryLounge(true);
            } else {
              this._renderStoryLounge(false);
            }
          });
        });
      }

      // 更新沙發角色立繪與底部對話框
      const seatWrap = document.getElementById('lounge-seat-wrap');
      const seatImg = document.getElementById('lounge-seated-img');
      const lockTag = document.getElementById('lounge-lock-tag');
      const speakerEl = document.getElementById('lounge-speaker-name');
      const quoteEl = document.getElementById('lounge-quote-text');
      const pillsEl = document.getElementById('lounge-chapter-pills');
      const actionsEl = document.getElementById('lounge-action-row');
      const dialogCard = document.querySelector('.lounge-dialog-card');

      const updateGuestSeatAndDialog = () => {
        if (this.loungeGuestId === 'protag') {
          const sum = State.getStoryCollectionSummary();
          if (seatWrap) seatWrap.classList.add('hidden');
          if (lockTag) lockTag.classList.add('hidden');
          if (speakerEl) speakerEl.textContent = '老闆娘・林知暖';
          if (quoteEl) quoteEl.textContent = greetingMap.protag;
          if (pillsEl) { pillsEl.classList.add('hidden'); pillsEl.innerHTML = ''; }
          if (actionsEl) {
            actionsEl.innerHTML = `
              <button type="button" class="lounge-btn-primary" id="btn-lounge-start-pick">✨ 故事進度 ${sum.unlockedCount}/${sum.totalCount}</button>
              <button type="button" class="lounge-btn-sub" id="btn-lounge-memoir">回憶錄</button>
            `;
            actionsEl.querySelector('#btn-lounge-start-pick').addEventListener('click', () => {
              this.loungeDrawerOpen = true;
              this._syncLoungeDrawer();
            });
            actionsEl.querySelector('#btn-lounge-memoir').addEventListener('click', () => {
              if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
              this._renderLoungeMemoir();
            });
          }
          if (dialogCard) {
            dialogCard.classList.remove('is-waiting');
            dialogCard.classList.remove('is-entering');
            void dialogCard.offsetWidth;
            dialogCard.classList.add('is-entering');
          }
          return;
        }

        const v = Data.getCustomer(this.loungeGuestId);
        const st = State.getVipStoryStatus(this.loungeGuestId);
        const unlockedGuest = st.dayUnlocked && st.prereqMet;
        if (speakerEl) speakerEl.textContent = unlockedGuest ? `${v.name}・${v.title}` : `${v.name}（尚未解鎖）`;

        const chList = st.chapters || [];
        if (!chList.some((c) => c.chNum === this.loungeSelectedCh)) this.loungeSelectedCh = 1;
        const selCh = chList.find((c) => c.chNum === this.loungeSelectedCh) || chList[0];

        if (!unlockedGuest) {
          if (quoteEl) quoteEl.textContent = `🔒 ${selCh ? selCh.lockedReason : '完成指定主線故事夜後即可邀請入座聊天！'}`;
          if (pillsEl) { pillsEl.classList.add('hidden'); pillsEl.innerHTML = ''; }
          if (actionsEl) {
            actionsEl.innerHTML = `
              <button type="button" class="lounge-btn-primary" disabled>尚未解鎖</button>
              <button type="button" class="lounge-btn-sub" id="btn-lounge-memoir">回憶錄</button>
            `;
            actionsEl.querySelector('#btn-lounge-memoir').addEventListener('click', () => this._renderLoungeMemoir());
          }
        } else {
          if (pillsEl) {
            pillsEl.classList.remove('hidden');
            pillsEl.innerHTML = chList.map((ch) => {
              const isSel = ch.chNum === this.loungeSelectedCh;
              const tag = ch.unlocked ? '✓' : (ch.canUnlock ? '🪙' : '🔒');
              return `<button type="button" class="lounge-ch-pill ${isSel ? 'active' : ''} ${ch.unlocked ? 'is-done' : ''}" data-lch="${ch.chNum}" title="${ch.title}">${tag} 第 ${ch.chNum} 章</button>`;
            }).join('');
            pillsEl.querySelectorAll('[data-lch]').forEach((b) => {
              b.addEventListener('click', () => {
                if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
                this.loungeSelectedCh = Number(b.dataset.lch);
                this._renderStoryLounge(false);
              });
            });
          }

          if (quoteEl && selCh) {
            quoteEl.textContent = `${greetingMap[this.loungeGuestId] || ''}\n【第 ${selCh.chNum} 章・${selCh.title}】`;
          }

          if (actionsEl && selCh) {
            const afford = State.save.cash >= selCh.cost;
            if (selCh.unlocked) {
              actionsEl.innerHTML = `
                <button type="button" class="lounge-btn-primary" id="btn-lounge-play">▶ 重溫第 ${selCh.chNum} 章</button>
                <button type="button" class="lounge-btn-sub" id="btn-lounge-memoir">回憶錄</button>
              `;
              actionsEl.querySelector('#btn-lounge-play').addEventListener('click', () => {
                if (window.WokDiner.playStory) {
                  window.WokDiner.playStory(selCh.lines, () => this._renderStoryLounge(false), { finishLabel: '回到會客室 ▶' });
                }
              });
            } else if (selCh.canUnlock) {
              actionsEl.innerHTML = `
                <button type="button" class="lounge-btn-primary" id="btn-lounge-unlock" ${afford ? '' : 'disabled'}>🪙 NT$ ${selCh.cost.toLocaleString()} 解鎖劇情</button>
                <button type="button" class="lounge-btn-sub" id="btn-lounge-memoir">回憶錄</button>
              `;
              actionsEl.querySelector('#btn-lounge-unlock').addEventListener('click', () => {
                const res = State.unlockVipStoryChapter(this.loungeGuestId, selCh.chNum);
                if (res && res.ok && res.chapter) {
                  if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
                  this.refreshRoomHud();
                  this._renderStoryLounge(false);
                  if (window.WokDiner.playStory) {
                    window.WokDiner.playStory(res.chapter.lines, () => {
                      this.refreshRoomHud();
                      this._renderStoryLounge(false);
                    }, { finishLabel: '回到會客室 ▶' });
                  }
                }
              });
            } else {
              actionsEl.innerHTML = `
                <button type="button" class="lounge-btn-primary" disabled>🔒 ${selCh.lockedReason}</button>
                <button type="button" class="lounge-btn-sub" id="btn-lounge-memoir">回憶錄</button>
              `;
            }
            const memBtn = actionsEl.querySelector('#btn-lounge-memoir');
            if (memBtn) memBtn.addEventListener('click', () => this._renderLoungeMemoir());
          }
        }

        if (dialogCard) {
          dialogCard.classList.remove('is-waiting');
          dialogCard.classList.remove('is-entering');
          void dialogCard.offsetWidth;
          dialogCard.classList.add('is-entering');
        }
      };

      if (this.loungeGuestId === 'protag') {
        updateGuestSeatAndDialog();
        return;
      }

      const v = Data.getCustomer(this.loungeGuestId);
      const st = State.getVipStoryStatus(this.loungeGuestId);
      const unlockedGuest = st.dayUnlocked && st.prereqMet;

      if (animateEntrance) {
        if (seatWrap) {
          seatWrap.classList.add('hidden');
          seatWrap.classList.remove('lounge-seat-walk-in');
          seatWrap.classList.remove('lounge-seat-pop');
        }
        if (dialogCard) dialogCard.classList.add('is-waiting');
        // 抽屜滑出後約 160ms，客人從畫面右側優雅步入沙發就座
        this._loungeWalkTimer = window.setTimeout(() => {
          if (seatImg) {
            seatImg.src = v.sprite;
            seatImg.classList.toggle('is-sil', !unlockedGuest);
          }
          if (lockTag) lockTag.classList.toggle('hidden', unlockedGuest);
          if (seatWrap) {
            seatWrap.classList.remove('hidden');
            seatWrap.classList.remove('lounge-seat-walk-in');
            void seatWrap.offsetWidth;
            seatWrap.classList.add('lounge-seat-walk-in');
          }
        }, 160);
        // 客人坐定位後，對話框柔和浮現
        this._loungeDialogTimer = window.setTimeout(() => {
          updateGuestSeatAndDialog();
        }, 760);
      } else {
        if (seatImg) {
          seatImg.src = v.sprite;
          seatImg.classList.toggle('is-sil', !unlockedGuest);
        }
        if (lockTag) lockTag.classList.toggle('hidden', unlockedGuest);
        if (seatWrap) seatWrap.classList.remove('hidden');
        updateGuestSeatAndDialog();
      }
    }

    // ==================== 2D 手繪微縮店面模型工坊（13 部位混搭＋鑽石特區） ====================
    _bindDioramaEvents() {
      const backBtn = document.getElementById('btn-diorama-back');
      if (backBtn) {
        backBtn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.closeDioramaStudio();
        });
      }

      const reset2dBtn = document.getElementById('btn-dio-reset');
      if (reset2dBtn) {
        reset2dBtn.addEventListener('click', () => {
          if (this.diorama) this.diorama.reset2DView();
        });
      }

      const zoomInBtn = document.getElementById('btn-dio-zoom-in');
      if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => {
          if (this.diorama) this.diorama.stepZoom(0.25);
        });
      }

      const zoomOutBtn = document.getElementById('btn-dio-zoom-out');
      if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => {
          if (this.diorama) this.diorama.stepZoom(-0.25);
        });
      }

      const toggleBtn = document.getElementById('btn-diorama-toggle');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          this.dioramaCollapsed = !this.dioramaCollapsed;
          document.getElementById('diorama-drawer').classList.toggle('collapsed', this.dioramaCollapsed);
          toggleBtn.textContent = this.dioramaCollapsed ? '顯示選單' : '收起面板';
          window.setTimeout(() => { if (this.diorama) this.diorama.resize(); }, 280);
        });
      }

      document.querySelectorAll('[data-dtab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.dioramaTab = btn.dataset.dtab;
          document.querySelectorAll('[data-dtab]').forEach((b) => b.classList.toggle('active', b === btn));
          this._renderDioramaBody();
        });
      });
    }

    openDioramaStudio() {
      const roomStage = document.getElementById('room-stage');
      if (roomStage) roomStage.classList.add('room-diving');
      window.setTimeout(() => {
        this.dioramaCollapsed = false;
        document.getElementById('diorama-drawer').classList.remove('collapsed');
        const toggleBtn = document.getElementById('btn-diorama-toggle');
        if (toggleBtn) toggleBtn.textContent = '收起面板';

        document.getElementById('diorama-overlay').classList.add('active');
        this.refreshRoomHud();
        this._syncDioramaCash();
        document.querySelectorAll('[data-dtab]').forEach((b) => {
          b.classList.toggle('active', b.dataset.dtab === this.dioramaTab);
        });
        this._renderDioramaBody();
        if (this.diorama) {
          this.diorama.start();
          this.diorama.startDiveIn();
        }
        if (roomStage) roomStage.classList.remove('room-diving');
      }, 240);
    }

    closeDioramaStudio() {
      const overlay = document.getElementById('diorama-overlay');
      if (overlay) overlay.classList.remove('active');
      if (this.diorama) this.diorama.stop();
      this.refreshRoomHud();
    }

    _syncDioramaCash() {
      this.refreshRoomHud();
      const el = document.getElementById('diorama-cash');
      if (el) el.textContent = window.WokDiner.State.save.cash;
      const gEl = document.getElementById('diorama-gems');
      if (gEl) gEl.textContent = window.WokDiner.State.save.gems || 0;
    }

    _renderDioramaBody() {
      const el = document.getElementById('diorama-body');
      if (!el) return;
      this._syncDioramaCash();

      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;

      if (this.dioramaTab === 'style') {
        const themes = Data.SHOP_THEMES || [];
        const parts = Data.SHOP_PARTS || [];
        const curStyle = save.shopStyle || {};
        if (!themes.some((t) => t.id === this.selectedThemeTab)) this.selectedThemeTab = 'girly';
        const activeTheme = themes.find((t) => t.id === this.selectedThemeTab) || themes[0];
        const prog = State.getThemeProgress(activeTheme.id);

        const themeTabsHtml = themes.map((t) => {
          const tp = State.getThemeProgress(t.id);
          const isAct = t.id === activeTheme.id;
          return `<button class="dio-theme-tab ${isAct ? 'active' : ''} ${tp.completed ? 'is-complete' : ''}" data-pick-theme="${t.id}">
            <span>${t.icon} ${t.name.slice(0, 2)}</span>
            <small>${tp.completed ? '✨齊' : `${tp.owned}/${tp.total}`}</small>
          </button>`;
        }).join('');

        const totalSetCost = activeTheme.id === 'classic'
          ? 0
          : parts.reduce((sum, p) => sum + (Data.getPartPrice ? Data.getPartPrice(activeTheme.id, p.id) : p.basePrice), 0);

        const activeScene = save.activeDiningScene || 'classic';
        const isSceneActive = activeScene === activeTheme.id;
        const rewardThumbSrc = activeTheme.setRewardFemaleImg || null;
        const rewardCardHtml = activeTheme.id === 'classic'
          ? `
            <div class="ah-card set-reward-card">
              <div class="set-reward-head">
                <div class="set-reward-thumb"><span style="font-size:28px;">🏮</span></div>
                <div style="flex:1;">
                  <h4 style="margin:0;color:#fef3c7;font-size:13.5px;">台味暖光・經典預設全套</h4>
                  <p style="margin:3px 0 0;font-size:11.5px;color:#e7c9a1;">已永久擁有所有 13 個部位與經典外場場景，隨時可自由混搭！</p>
                </div>
              </div>
              <div class="set-reward-actions">
                <button class="btn-buy" data-apply-owned="classic">套用全部經典部位</button>
                <button class="btn-buy ${isSceneActive ? 'owned' : ''}" data-set-scene="classic" ${isSceneActive ? 'disabled' : ''}>${isSceneActive ? '外場使用中' : '🏠 套用經典外場'}</button>
              </div>
            </div>
          `
          : `
            <div class="ah-card set-reward-card">
              <div class="set-reward-head">
                <div class="set-reward-thumb ${prog.completed ? '' : 'locked'}">
                  ${rewardThumbSrc ? `<img src="${rewardThumbSrc}" alt="${activeTheme.setRewardLabel}" style="object-position:center top;">` : '<span style="font-size:24px;">🎁</span>'}
                  ${prog.completed ? '' : '<span class="set-reward-lock">🔒</span>'}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <h4 style="margin:0;color:#fde68a;font-size:13px;">${activeTheme.icon} ${activeTheme.name}</h4>
                    <span style="font-size:11.5px;font-weight:800;color:${prog.completed ? '#86efac' : '#fde047'};">${prog.owned}/${prog.total}</span>
                  </div>
                  <div class="set-progress-track"><div class="set-progress-fill" style="width:${Math.round((prog.owned / prog.total) * 100)}%;"></div></div>
                  <p style="margin:2px 0 0;font-size:11px;color:#f3d9b5;line-height:1.4;">
                    ${prog.completed
                      ? `🎉 已集齊全套！解鎖「<b>${activeTheme.setRewardLabel}</b>」與<b>專屬外場大場景</b>！`
                      : `集齊 13 件解鎖 <b>${activeTheme.setRewardLabel}</b> ＋ <b>專屬外場大場景</b>（總值 NT$ ${totalSetCost.toLocaleString()}）`}
                  </p>
                </div>
              </div>
              <div class="set-reward-actions">
                ${prog.owned > 0 ? `<button class="btn-buy" data-apply-owned="${activeTheme.id}">套用已購部位 (${prog.owned})</button>` : ''}
                ${prog.completed ? `<button class="btn-buy ${isSceneActive ? 'owned' : ''}" data-set-scene="${activeTheme.id}" ${isSceneActive ? 'disabled' : ''}>${isSceneActive ? '外場使用中' : '🏠 套用外場大場景'}</button>` : ''}
                ${prog.completed ? `<button class="btn-buy owned" id="btn-try-reward-top">🪞 試穿店長服</button>` : ''}
              </div>
            </div>
          `;

        const renderPartRow = (p) => {
          const owned = State.hasShopPart(activeTheme.id, p.id);
          const equipped = (curStyle[p.id] || 'classic') === activeTheme.id;
          const price = Data.getPartPrice ? Data.getPartPrice(activeTheme.id, p.id) : p.basePrice;
          const swatchBg = p.category === 'chair'
            ? activeTheme.colors.chairTop
            : (p.id === 'wallpaper' ? activeTheme.colors.wallMain
              : (p.id === 'floor' ? activeTheme.colors.floorA
                : (p.id === 'lights' ? activeTheme.colors.lampBody
                  : (p.id === 'door' ? activeTheme.colors.doorFrame
                    : (p.id === 'wok_station' ? activeTheme.colors.riceCooker : activeTheme.colors.tableTop)))));
          const curThemeName = (themes.find((t) => t.id === (curStyle[p.id] || 'classic')) || themes[0]).name;

          return `
            <div class="shop-row part-row ${equipped ? 'is-equipped' : ''}">
              <div class="part-swatch" style="background:${swatchBg};">${p.icon}</div>
              <div class="shop-row-info">
                <h4 style="font-size:13px;">${p.name}</h4>
                <p style="font-size:11px;">${equipped ? '目前擺設中' : (owned ? `已購入（目前使用：${curThemeName}）` : p.desc)}</p>
              </div>
              ${owned
                ? `<button class="btn-buy ${equipped ? 'owned' : ''}" data-equip-part="${p.id}:${activeTheme.id}" ${equipped ? 'disabled' : ''}>${equipped ? '套用中' : '換上'}</button>`
                : `<button class="btn-buy" data-buy-part="${p.id}:${activeTheme.id}" ${save.cash < price ? 'disabled' : ''}>NT$ ${price.toLocaleString()}</button>`
              }
            </div>
          `;
        };

        const archHtml = parts.filter((p) => p.category === 'arch').map(renderPartRow).join('');
        const chairHtml = parts.filter((p) => p.category === 'chair').map(renderPartRow).join('');

        el.innerHTML = `
          <div class="dio-theme-tabs">${themeTabsHtml}</div>
          ${rewardCardHtml}
          <div class="ah-card">
            <div class="ah-card-title"><span>🏛️ 店面硬裝（6 件分開購買）</span></div>
            ${archHtml}
          </div>
          <div class="ah-card">
            <div class="ah-card-title"><span>🪑 吧台高腳椅（7 張逐張購買）</span></div>
            ${chairHtml}
          </div>
        `;

        el.querySelectorAll('[data-pick-theme]').forEach((b) => {
          b.addEventListener('click', () => {
            this.selectedThemeTab = b.dataset.pickTheme;
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            this._renderDioramaBody();
          });
        });

        el.querySelectorAll('[data-apply-owned]').forEach((b) => {
          b.addEventListener('click', () => {
            const tid = b.dataset.applyOwned;
            State.equipAllOwnedForTheme(tid);
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            if (this.diorama) this.diorama.triggerSparkle(20);
            this._renderDioramaBody();
          });
        });

        el.querySelectorAll('[data-set-scene]').forEach((b) => {
          b.addEventListener('click', () => {
            if (State.setActiveDiningScene(b.dataset.setScene)) {
              if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
              if (this.diorama) this.diorama.triggerSparkle(22);
              this._renderDioramaBody();
            }
          });
        });

        const tryBtn = el.querySelector('#btn-try-reward-top');
        if (tryBtn) {
          tryBtn.addEventListener('click', () => {
            this.closeDioramaStudio();
            this.openMirror('wardrobe');
            this.mirrorRole = 'protagonist';
            this.mirrorCat = 'top';
            this.renderMirror();
          });
        }

        el.querySelectorAll('[data-buy-part]').forEach((b) => {
          b.addEventListener('click', () => {
            const [partId, tid] = b.dataset.buyPart.split(':');
            const res = State.buyShopPart(tid, partId);
            if (res.ok) {
              if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
              if (this.diorama) {
                this.diorama.highlightPart(partId);
                this.diorama.triggerSparkle(res.setCompleted ? 36 : 18);
              }
              if (res.setCompleted) {
                this._showSetUnlockBanner(activeTheme, res.rewardTop);
              }
              this._renderDioramaBody();
            }
          });
        });

        el.querySelectorAll('[data-equip-part]').forEach((b) => {
          b.addEventListener('click', () => {
            const [partId, tid] = b.dataset.equipPart.split(':');
            if (State.equipShopPart(partId, tid)) {
              if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
              if (this.diorama) {
                this.diorama.highlightPart(partId);
                this.diorama.triggerSparkle(10);
              }
              this._renderDioramaBody();
            }
          });
        });
      } else if (this.dioramaTab === 'diamond') {
        this._renderDiamondShop(el);
      } else {
        this._renderShop(el, this.dioramaTab);
      }
    }

    _showSetUnlockBanner(theme, rewardTop) {
      const existing = document.getElementById('set-banner-toast');
      if (existing) existing.remove();
      const previewImg = rewardTop && rewardTop.femaleFullSprite ? rewardTop.femaleFullSprite : null;
      const div = document.createElement('div');
      div.id = 'set-banner-toast';
      div.className = 'set-banner-toast';
      div.innerHTML = `
        ${previewImg ? `<img src="${previewImg}" style="width:46px;height:62px;object-fit:cover;object-position:center top;background:#fff4df;border-radius:8px;padding:1px;" alt="">` : '<span style="font-size:28px;">🎉</span>'}
        <div style="flex:1;">
          <div style="font-weight:800;color:#fde047;font-size:13.5px;">🎊 集齊「${theme.name}」13/13 全套！</div>
          <div style="font-size:12px;margin-top:2px;">已解鎖「<b>${rewardTop ? rewardTop.name : theme.setRewardLabel}</b>」＋<b>專屬外場大場景</b>（已自動套用）！</div>
        </div>
      `;
      document.body.appendChild(div);
      window.setTimeout(() => { if (div.parentNode) div.remove(); }, 5400);
    }

    _renderDiamondShop(el) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;
      const gems = save.gems || 0;
      const unlockedUIs = save.unlockedKitchenUIs || ['classic'];
      const activeUI = save.activeKitchenUI || 'classic';

      const uiRows = (Data.KITCHEN_UI_SKINS || []).map((kui) => {
        const own = unlockedUIs.includes(kui.id);
        const eq = activeUI === kui.id;
        return `
          <div class="shop-row kui-row ${eq ? 'is-equipped' : ''}">
            ${kui.thumb
              ? `<img src="${kui.thumb}" alt="${kui.name}" class="kui-thumb">`
              : `<div class="kui-thumb kui-thumb-classic">${kui.icon}</div>`
            }
            <div class="shop-row-info">
              <h4>${kui.icon} ${kui.name} <span class="buff-pill">${kui.buffLabel}</span></h4>
              <p>${kui.desc}</p>
            </div>
            ${own
              ? `<button class="btn-buy ${eq ? 'owned' : ''}" data-equip-kui="${kui.id}" ${eq ? 'disabled' : ''}>${eq ? '套用中' : '換上介面'}</button>`
              : `<button class="btn-buy btn-gem" data-buy-kui="${kui.id}" ${gems < kui.gemCost ? 'disabled' : ''}>💎 ${kui.gemCost}</button>`
            }
          </div>
        `;
      }).join('');

      const exRows = (Data.DIAMOND_EXCHANGES || []).map((p) => `
        <div class="shop-row">
          <div class="part-swatch" style="background:linear-gradient(135deg,#e0f2fe,#7dd3fc);"><img src="./assets/ui_coin.png" style="width:24px;height:24px;object-fit:contain;" alt=""></div>
          <div class="shop-row-info">
            <h4>兌換 NT$ ${p.cash.toLocaleString()}</h4>
            <p>${p.label}</p>
          </div>
          <button class="btn-buy btn-gem" data-ex-gem="${p.id}" ${gems < p.gems ? 'disabled' : ''}>💎 ${p.gems}</button>
        </div>
      `).join('');

      const slotRows = (Data.DIAMOND_DECOR_SLOTS || []).map((s) => {
        const own = (save.unlockedDiamondItems || []).includes(s.id);
        const act = (save.activeDiamondItems || []).includes(s.id);
        return `
          <div class="shop-row ${act ? 'is-equipped' : ''}">
            <div class="part-swatch" style="background:linear-gradient(135deg,#dbeafe,#93c5fd);">${s.icon}</div>
            <div class="shop-row-info">
              <h4>${s.name} <span class="buff-pill">${s.buffLabel}</span></h4>
              <p>${s.desc}</p>
            </div>
            ${own
              ? `<button class="btn-buy ${act ? 'owned' : ''}" data-toggle-gem-slot="${s.id}">${act ? '啟用中' : '已收起'}</button>`
              : `<button class="btn-buy btn-gem" data-buy-gem-slot="${s.id}" ${gems < s.gemCost ? 'disabled' : ''}>💎 ${s.gemCost}</button>`
            }
          </div>
        `;
      }).join('');

      el.innerHTML = `
        <div class="ah-card kui-shop-card">
          <div class="ah-card-title"><span>💎 鑽石限定・內場 UI 介面造型</span><span style="font-size:11px;color:#bae6fd;">僅限鑽石購買</span></div>
          <p style="font-size:11.5px;color:#e0f2fe;margin:0 0 8px;">目前持有：<b>💎 ${gems}</b>。完成「待辦任務」或炒出「<b>3 連擊 PERFECT</b>」皆可累積鑽石！</p>
          ${uiRows}
        </div>
        <div class="ah-card set-reward-card" style="border-color:#7dd3fc !important;">
          <div class="ah-card-title"><span>✨ 鑽石限定特區</span></div>
          ${slotRows}
        </div>
        <div class="ah-card">
          <div class="ah-card-title"><span>🪙 鑽石兌換金幣</span></div>
          ${exRows}
        </div>
      `;

      el.querySelectorAll('[data-buy-kui]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.buyKitchenUI(b.dataset.buyKui)) {
            if (window.WokDiner.applyKitchenUISkin) window.WokDiner.applyKitchenUISkin();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            if (this.diorama) this.diorama.triggerSparkle(28);
            this._syncDioramaCash();
            this._renderDiamondShop(el);
          }
        });
      });

      el.querySelectorAll('[data-equip-kui]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.equipKitchenUI(b.dataset.equipKui)) {
            if (window.WokDiner.applyKitchenUISkin) window.WokDiner.applyKitchenUISkin();
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            if (this.diorama) this.diorama.triggerSparkle(16);
            this._renderDiamondShop(el);
          }
        });
      });

      el.querySelectorAll('[data-ex-gem]').forEach((b) => {
        b.addEventListener('click', () => {
          const pack = State.exchangeGemsForCash(b.dataset.exGem);
          if (pack) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.coinTip();
            if (this.diorama) this.diorama.triggerSparkle(18);
            this._syncDioramaCash();
            this._renderDiamondShop(el);
          }
        });
      });

      el.querySelectorAll('[data-buy-gem-slot]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.buyDiamondSlot(b.dataset.buyGemSlot)) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            if (this.diorama) this.diorama.triggerSparkle(24);
            this._syncDioramaCash();
            this._renderDiamondShop(el);
          }
        });
      });

      el.querySelectorAll('[data-toggle-gem-slot]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.toggleDiamondSlot(b.dataset.toggleGemSlot)) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            this._renderDiamondShop(el);
          }
        });
      });
    }

    refreshRoomHud() {
      const State = window.WokDiner.State;
      const month = ((Math.floor((State.save.night - 1) / 30)) % 12) + 1;
      const monthEl = document.getElementById('room-cal-month');
      if (monthEl) monthEl.textContent = `${month}月`;
      const nightEl = document.getElementById('room-cal-night');
      if (nightEl) nightEl.textContent = `第 ${State.save.night} 晚`;
      document.getElementById('ah-title').textContent = `第 ${State.save.night} 晚・回房休息`;
      document.getElementById('ah-cash').textContent = State.save.cash;
      const gEl = document.getElementById('ah-gems');
      if (gEl) gEl.textContent = State.save.gems || 0;
      const hudCash = document.getElementById('hud-cash');
      if (hudCash) hudCash.textContent = State.save.cash;
      const hudGems = document.getElementById('hud-gems');
      if (hudGems) hudGems.textContent = State.save.gems || 0;
      document.getElementById('badge-notebook').classList.toggle('hidden', !State.hasPendingHiddenFeedback());
      const qBadge = document.getElementById('badge-quests');
      if (qBadge) qBadge.classList.toggle('hidden', !(State.hasUnclaimedQuests && State.hasUnclaimedQuests()));
      const pbBtn = document.getElementById('btn-room-pinball');
      if (pbBtn) pbBtn.classList.toggle('hidden', State.getPendingPinballWeek() === null);
      const passBadge = document.getElementById('badge-pass');
      if (passBadge) passBadge.classList.toggle('hidden', !(State.hasUnclaimedLevelRewards && State.hasUnclaimedLevelRewards()));
      const storiesBadge = document.getElementById('badge-stories');
      if (storiesBadge && State.getStoryCollectionSummary) {
        const sum = State.getStoryCollectionSummary();
        storiesBadge.textContent = `${sum.unlockedCount}/${sum.totalCount}`;
      }
    }

    // ==================== 木質竹節「主理人等級與技能」介面 ====================
    openPassModal() {
      this.refreshRoomHud();
      const modal = document.getElementById('pass-modal');
      if (modal) modal.classList.remove('hidden');
      this._renderPassModal();
    }

    closePassModal() {
      const modal = document.getElementById('pass-modal');
      if (modal) modal.classList.add('hidden');
      this.refreshRoomHud();
    }

    _getProtagAvatarSrc() {
      const p = window.WokDiner.State.save.protagonist || {};
      const cust = window.WokDiner.Data.PROTAGONIST_CUSTOMIZATION || {};
      if (p.top && p.top.startsWith('set_')) {
        const t = (cust.tops || []).find((x) => x.id === p.top);
        if (t && t.femaleFullSprite) return t.femaleFullSprite;
      }
      const hs = (cust.femaleHairStyles || []).find((x) => x.id === p.hairStyle);
      return (hs && hs.sprite) || './assets/char_protag_female.png';
    }

    _renderPassModal() {
      const body = document.getElementById('pass-body');
      if (!body) return;
      const State = window.WokDiner.State;
      const st = State.getLevelStatus();
      const unlockedRecipes = State.getUnlockedRecipeObjects();
      const avatarSrc = this._getProtagAvatarSrc();

      const skillImgs = {
        10: './assets/ui_skill_lv10.png',
        20: './assets/ui_skill_lv20.png',
        30: './assets/ui_skill_lv30.png'
      };
      const skillTint = {
        10: 'sk-tint-10',
        20: 'sk-tint-20',
        30: 'sk-tint-30'
      };

      const skillsHtml = st.skills.map((sk) => {
        let extra = '';
        if (sk.level === 20 && sk.unlocked) {
          const opts = unlockedRecipes.map((r) =>
            `<option value="${r.id}" ${st.dailySpecialId === r.id ? 'selected' : ''}>${r.name}（NT$${r.price}）</option>`
          ).join('');
          extra = `
            <div class="lv-special-picker">
              <span style="font-size:10.5px;font-weight:800;color:#7c2d12;">今日特餐：</span>
              <select id="select-daily-special" class="lv-special-select">
                <option value="">不指定</option>
                ${opts}
              </select>
            </div>
          `;
        }
        return `
          <div class="lv-skill-card ${sk.unlocked ? 'unlocked' : ''}">
            <div class="lv-skill-ico-box ${skillTint[sk.level] || ''}">
              ${skillImgs[sk.level]
                ? `<img class="lv-skill-ico-img" src="${skillImgs[sk.level]}" alt="${sk.name}">`
                : `<span>${sk.icon}</span>`}
            </div>
            <div class="lv-skill-meta">
              <h4>LV.${sk.level}・${sk.name}</h4>
              <p>${sk.desc}</p>
              ${extra}
            </div>
            <span class="lv-skill-badge">${sk.unlocked ? '✓ 已啟動' : `LV.${sk.level} 解鎖 🔒`}</span>
          </div>
        `;
      }).join('');

      // 排序：可領取 → 未解鎖（第一張標註「下一階段」）→ 已領取
      const readyRewards = st.rewards.filter((r) => r.ready);
      const lockedRewards = st.rewards.filter((r) => !r.unlocked && !r.claimed);
      const claimedRewards = st.rewards.filter((r) => r.claimed);
      const ordered = [...readyRewards, ...lockedRewards, ...claimedRewards];

      const nextLockedLevel = lockedRewards.length ? lockedRewards[0].level : null;
      const cardsHtml = ordered.map((r) => {
        const cls = r.claimed ? 'is-claimed' : (r.ready ? 'is-ready' : 'is-locked');
        const label = r.claimed ? '已領取' : (r.ready ? '可領取' : '未解鎖');
        const ribbon = r.ready
          ? '<span class="lv-gold-ribbon">可領取</span>'
          : (r.level === nextLockedLevel ? '<span class="lv-gold-ribbon is-next">下一階段</span>' : '');
        return `
          <button type="button" class="lv-gold-card ${cls}" data-lv-claim="${r.level}" ${r.ready ? '' : 'disabled'}>
            ${ribbon}
            <div class="lv-gold-lv">LV.${r.level}</div>
            <div class="lv-gold-loot">
              <div class="lv-loot-item">
                <img src="./assets/ui_coin.png" alt="金幣">
                <span>${r.coin}</span>
              </div>
              <div class="lv-loot-item">
                <img src="./assets/ui_gem.png" alt="鑽石">
                <span>${r.gem}</span>
              </div>
            </div>
            <div class="lv-gold-status">${label}</div>
          </button>
        `;
      }).join('');

      body.innerHTML = `
        <div class="lv-hero-card">
          <div class="lv-avatar-frame">
            <img src="${avatarSrc}" alt="女店長頭像">
          </div>
          <div class="lv-hero-right">
            <div class="lv-hero-top">
              <span class="lv-level-pill">👩‍🍳 目前等級：<b>LV.${st.level}</b></span>
              <span class="lv-exp-text">EXP ${st.exp} / ${st.need}</span>
            </div>
            <div class="lv-exp-bar-row">
              <div class="lv-exp-bar">
                <div class="lv-exp-fill" style="width:${st.pct}%"></div>
                <span class="lv-exp-tick" style="left:82%;" aria-hidden="true"></span>
              </div>
              <span class="lv-preview-label">升級獎勵預告</span>
            </div>
          </div>
        </div>

        <div class="lv-skill-list">${skillsHtml}</div>

        <div class="lv-reward-section-head">
          <span>🎁 下一階段可領取獎勵</span>
        </div>
        <div class="lv-reward-scroller">
          <div class="lv-reward-strip">${cardsHtml}</div>
        </div>
      `;

      const sel = body.querySelector('#select-daily-special');
      if (sel) {
        sel.addEventListener('change', () => {
          State.setDailySpecial(sel.value || null);
          if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
        });
      }

      body.querySelectorAll('[data-lv-claim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (State.claimLevelReward(Number(btn.dataset.lvClaim))) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            this.refreshRoomHud();
            this._renderPassModal();
          }
        });
      });
    }

    _startRoomLoop() {
      if (!this.roomCanvas || !this.roomCtx) return;
      if (this.roomRaf) cancelAnimationFrame(this.roomRaf);

      const draw = (t) => {
        const rect = this.roomCanvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(240, Math.round(rect.width));
        const h = Math.max(360, Math.round(rect.height));
        if (this.roomCanvas.width !== w * dpr || this.roomCanvas.height !== h * dpr) {
          this.roomCanvas.width = w * dpr;
          this.roomCanvas.height = h * dpr;
        }
        const ctx = this.roomCtx;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // 檯燈與模型微弱暖光呼吸
        const pulse = 0.16 + 0.06 * Math.sin(t * 0.0025);
        const lampGlow = ctx.createRadialGradient(w * 0.67, h * 0.34, 4, w * 0.67, h * 0.34, w * 0.25);
        lampGlow.addColorStop(0, `rgba(255, 190, 90, ${pulse})`);
        lampGlow.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.fillStyle = lampGlow;
        ctx.fillRect(0, 0, w, h);

        // 女店長站在休息室右下角（平時維持經典神情，三種新表情僅於故事對話出現）
        const cfg = window.WokDiner.State.save.protagonist || {};
        const scale = Math.min(w / 355, 1.15);
        window.WokDiner.Characters.drawProtagonist(ctx, w * 0.81, h * 0.905, scale, cfg, t);

        // 溫暖浮塵微光
        ctx.fillStyle = 'rgba(255, 224, 160, 0.38)';
        for (const m of this.dustMotes) {
          const mx = (m.x + Math.sin(t * 0.0007 + m.phase) * 0.03) * w;
          const my = ((m.y - (t * 0.00001 * m.speed * 100)) % 1 + 1) % 1 * h;
          ctx.beginPath();
          ctx.arc(mx, my, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        this.roomRaf = requestAnimationFrame(draw);
      };
      this.roomRaf = requestAnimationFrame(draw);
    }

    // ==================== 房間彈出視窗（結算／筆記本／採買） ====================
    openModal(kind) {
      this.activeModal = kind;
      this.refreshRoomHud();

      const modal = document.getElementById('ah-modal');
      const titleEl = document.getElementById('ah-modal-title');
      const footerEl = document.getElementById('ah-modal-footer');
      const container = document.getElementById('afterhours-content');

      modal.classList.remove('hidden');
      footerEl.classList.toggle('hidden', kind !== 'settlement');

      if (kind === 'settlement') {
        titleEl.textContent = `🧾 第 ${window.WokDiner.State.save.night} 晚營業結算`;
        this._renderSettlement(container);
      } else if (kind === 'quests') {
        titleEl.textContent = '📜 每日待辦任務・賺金幣與鑽石';
        this._renderQuests(container);
      } else if (kind === 'dock_kitchen') {
        titleEl.textContent = '🥬 食材採買與灶台廚具';
        this._renderDockKitchen(container);
      } else if (kind === 'dock_recipes') {
        titleEl.textContent = '📖 手寫菜譜圖鑑';
        container.innerHTML = '<div id="dock-nb-recipes" class="notebook-paper"></div>';
        this._renderRecipesNotebook(container.querySelector('#dock-nb-recipes'));
      } else if (kind === 'dock_decor') {
        titleEl.textContent = '🏮 風格裝潢・店面加成小物';
        this._renderDockDecor(container);
      } else if (kind === 'dock_staff') {
        titleEl.textContent = '👧 店員幫手管理';
        this._renderDockStaff(container);
      } else if (kind === 'notebook') {
        titleEl.textContent = '📖 書桌・熟客日記';
        this._renderNotebook(container);
      } else if (kind === 'shop') {
        titleEl.textContent = '🏮 小店模型・店面與採買';
        this._renderShop(container);
      } else if (kind === 'story_mode') {
        titleEl.textContent = '📖 特別顧客故事模式';
        this._renderStoryMode(container);
      }
    }

    _renderStoryMode(el) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      if (!this.storyModeTab) this.storyModeTab = 'vips';
      const sum = State.getStoryCollectionSummary();
      const pct = sum.totalCount > 0 ? Math.round((sum.unlockedCount / sum.totalCount) * 100) : 0;

      const tabsHtml = `
        <div class="ah-subtabs" style="margin-bottom:8px;">
          <button type="button" class="ah-subtab ${this.storyModeTab === 'vips' ? 'active' : ''}" data-smtab="vips">🎭 特別顧客故事 (${sum.unlockedCount}/${sum.totalCount})</button>
          <button type="button" class="ah-subtab ${this.storyModeTab === 'main' ? 'active' : ''}" data-smtab="main">🏮 主線故事夜回顧</button>
        </div>
      `;

      let bodyHtml = '';
      if (this.storyModeTab === 'vips') {
        const metaMap = Data.VIP_STORY_META || {};
        const groups = [
          { day: 10, title: '🏮 第 10 天後續・巷口歌聲與鹹湯圓', ids: ['star', 'teacher'] },
          { day: 20, title: '🏮 第 20 天後續・分岔夢想與豬腳飯', ids: ['principal', 'wubo'] },
          { day: 30, title: '🌕 第 30 天後續・滿月老站與月見炒麵', ids: ['xiaoqing', 'kenta'] }
        ];
        bodyHtml = groups.map((grp) => {
          const dayDone = State.isChapterCompleted(grp.day);
          const cardsHtml = grp.ids.map((vid) => {
            const v = (Data.VIP_CUSTOMERS || []).find((x) => x.id === vid);
            if (!v || !Data.VIP_STORY_CHAPTERS || !Data.VIP_STORY_CHAPTERS[vid]) return '';
            const st = State.getVipStoryStatus(vid);
            const meta = metaMap[vid] || {};
            const isDimmed = !st.dayUnlocked || !st.prereqMet;
            let badgeText = meta.arcTag || '';
            let badgeCls = 'story-link-pill';
            if (st.completed) {
              badgeText = '✨ 路線已完食・可隨時重溫';
              badgeCls += ' is-done';
            } else if (!st.dayUnlocked) {
              badgeText = `🔒 完成第 ${grp.day} 天故事夜後開啟`;
              badgeCls += ' is-locked';
            } else if (!st.prereqMet) {
              const pCust = meta.prerequisiteVip ? Data.getCustomer(meta.prerequisiteVip) : null;
              badgeText = `🔒 跑完【${pCust ? pCust.name : ''}】路線後解鎖${v.name}視角`;
              badgeCls += ' is-locked';
            }
            const chRows = st.chapters.map((ch) => {
              if (ch.unlocked) {
                return `
                  <div class="story-ch-row">
                    <div class="story-ch-meta">
                      <strong>第 ${ch.chNum} 章・${ch.title}</strong>
                      <small style="color:#15803d;">✅ 已解鎖・隨時可重溫</small>
                    </div>
                    <button type="button" class="story-ch-btn is-replay" data-sm-replay="${v.id}:${ch.chNum}">▶ 重溫本章</button>
                  </div>
                `;
              }
              const afford = State.save.cash >= ch.cost;
              const disabled = !ch.canUnlock || !afford;
              const sub = ch.canUnlock
                ? (afford ? '使用金幣門票即可解鎖本章暖心對話' : `金幣不足（尚缺 NT$ ${(ch.cost - State.save.cash).toLocaleString()}）`)
                : ch.lockedReason;
              return `
                <div class="story-ch-row">
                  <div class="story-ch-meta">
                    <strong>第 ${ch.chNum} 章・${ch.title}</strong>
                    <small>${sub}</small>
                  </div>
                  <button type="button" class="story-ch-btn" data-sm-unlock="${v.id}:${ch.chNum}" ${disabled ? 'disabled' : ''}>🪙 NT$ ${ch.cost.toLocaleString()}</button>
                </div>
              `;
            }).join('');
            return `
              <div class="story-vip-card ${isDimmed ? 'is-dimmed' : ''}">
                <div class="story-vip-head">
                  <img src="${v.sprite}" alt="${v.name}">
                  <div style="flex:1;min-width:0;">
                    <h4>${v.name} <small style="font-size:10.5px;color:#9a3412;font-weight:700;">${st.dayUnlocked ? (st.prereqMet ? '已開啟' : '待解鎖視角') : `第 ${grp.day} 天解鎖`}</small></h4>
                    <p>${v.title}</p>
                    ${badgeText ? `<span class="${badgeCls}">${badgeText}</span>` : ''}
                  </div>
                </div>
                ${chRows}
              </div>
            `;
          }).join('');
          return `
            <div class="story-arc-group">
              <div class="story-arc-group-head">
                <span>${grp.title}</span>
                <small class="${dayDone ? 'is-open' : ''}">${dayDone ? '已開啟 ✓' : `完成第 ${grp.day} 天解鎖`}</small>
              </div>
              ${cardsHtml}
            </div>
          `;
        }).join('');
      } else {
        const nights = [10, 20, 30].filter((n) => Data.CHAPTER_STORIES && Data.CHAPTER_STORIES[n]);
        const introCard = `
          <div class="story-vip-card">
            <div class="story-ch-row" style="margin-top:0;">
              <div class="story-ch-meta">
                <strong>🎬 開場故事動畫・深夜加班到點燈開灶</strong>
                <small>重溫女主角離開辦公室、點亮爺爺奶奶老店紅燈籠的序章動畫</small>
              </div>
              <button type="button" class="story-ch-btn is-replay" data-sm-intro="1">▶ 重看開場動畫</button>
            </div>
          </div>
        `;
        bodyHtml = introCard + nights.map((n) => {
          const ch = Data.CHAPTER_STORIES[n];
          const isDone = State.isChapterCompleted(n);
          return `
            <div class="story-vip-card">
              <div class="story-ch-row" style="margin-top:0;">
                <div class="story-ch-meta">
                  <strong>${ch.title}</strong>
                  <small>${isDone ? '已完成・可重溫開場與結尾完整劇情' : `營業至第 ${n} 天自動解鎖`}</small>
                </div>
                <button type="button" class="story-ch-btn is-replay" data-sm-main="${n}" ${isDone ? '' : 'disabled'}>${isDone ? '▶ 重溫' : '未解鎖 🔒'}</button>
              </div>
            </div>
          `;
        }).join('');
      }

      el.innerHTML = `
        <div class="story-mode-head">
          <div class="story-mode-head-top">
            <span>📖 特別顧客故事收藏：${sum.unlockedCount} / ${sum.totalCount} 章</span>
            <span>🪙 NT$ ${State.save.cash.toLocaleString()}</span>
          </div>
          <div class="story-mode-bar"><div class="story-mode-fill" style="width:${pct}%"></div></div>
          ${sum.allCompleted ? '<div class="story-all-done-banner">🏆 全特別顧客故事已圓滿收藏・剩餘金幣就是小店最驕傲的老本！</div>' : ''}
        </div>
        ${tabsHtml}
        ${bodyHtml}
      `;

      el.querySelectorAll('[data-smtab]').forEach((b) => {
        b.addEventListener('click', () => {
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this.storyModeTab = b.dataset.smtab;
          this._renderStoryMode(el);
        });
      });

      el.querySelectorAll('[data-sm-intro]').forEach((b) => {
        b.addEventListener('click', () => {
          if (window.WokDiner.playIntroCutscene) {
            window.WokDiner.playIntroCutscene(() => {
              this.refreshRoomHud();
            });
          }
        });
      });

      el.querySelectorAll('[data-sm-unlock]').forEach((b) => {
        b.addEventListener('click', () => {
          const [vid, chStr] = b.dataset.smUnlock.split(':');
          const res = State.unlockVipStoryChapter(vid, Number(chStr));
          if (res && res.ok && res.chapter) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            this.refreshRoomHud();
            this._renderStoryMode(el);
            if (window.WokDiner.playStory) {
              window.WokDiner.playStory(res.chapter.lines, () => {
                this.refreshRoomHud();
                this._renderStoryMode(el);
              }, { finishLabel: '收進故事集 ▶' });
            }
          }
        });
      });

      el.querySelectorAll('[data-sm-replay]').forEach((b) => {
        b.addEventListener('click', () => {
          const [vid, chStr] = b.dataset.smReplay.split(':');
          const st = State.getVipStoryStatus(vid);
          const ch = st.chapters.find((c) => c.chNum === Number(chStr));
          if (ch && window.WokDiner.playStory) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            window.WokDiner.playStory(ch.lines, () => {
              this._renderStoryMode(el);
            }, { finishLabel: '回到故事模式 ▶' });
          }
        });
      });

      el.querySelectorAll('[data-sm-main]').forEach((b) => {
        b.addEventListener('click', () => {
          const n = Number(b.dataset.smMain);
          const ch = Data.CHAPTER_STORIES && Data.CHAPTER_STORIES[n];
          if (ch && window.WokDiner.playStory) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            const fullLines = [...(ch.intro || []), ...(ch.outro || [])];
            window.WokDiner.playStory(fullLines, () => {
              this._renderStoryMode(el);
            }, { finishLabel: '回到故事模式 ▶' });
          }
        });
      });
    }

    _renderDockKitchen(el) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;
      const rerender = () => { this.refreshRoomHud(); this._renderDockKitchen(el); };

      const shopRecipes = Data.RECIPES.filter((r) => r.unlockType === 'shop');
      const recipeRows = shopRecipes.map((r) => {
        const owned = save.unlockedRecipes.includes(r.id);
        return `
          <div class="shop-row shop-visual-row ${owned ? 'is-equipped' : ''}">
            <div class="shop-thumb-box dish">
              <img src="${r.dishImg}" alt="${r.name}">
              <span class="shop-thumb-badge">$${r.price}</span>
            </div>
            <div class="shop-row-info">
              <h4>${r.name}</h4>
              <p class="shop-short-desc">${r.shortDesc || r.unlockDesc}</p>
            </div>
            <button class="btn-buy ${owned ? 'owned' : ''}" data-dk-recipe="${r.id}" ${owned || save.cash < r.unlockCost ? 'disabled' : ''}>
              ${owned ? '已上架' : `NT$ ${r.unlockCost}`}
            </button>
          </div>
        `;
      }).join('');

      const nextWok = Data.WOK_UPGRADES.find((w) => w.level === save.wokLevel + 1);
      const curWok = Data.WOK_UPGRADES[save.wokLevel - 1];
      const showWok = nextWok || curWok;
      const nextBurner = Data.BURNER_UPGRADES.find((b) => b.level === save.burnerLevel + 1);
      const curBurner = Data.BURNER_UPGRADES[save.burnerLevel - 1];
      const showBurner = nextBurner || curBurner;

      el.innerHTML = `
        <div class="ah-card">
          <div class="ah-card-title"><span>🥬 解鎖新菜單</span><span style="font-size:11px;color:#fde68a;">🪙 ${save.cash}</span></div>
          ${recipeRows}
        </div>
        <div class="ah-card">
          <div class="ah-card-title"><span>🔥 炒鍋與爐具升級</span></div>
          <div class="shop-row shop-visual-row">
            <div class="shop-thumb-box equip">
              <img src="${showWok.img}" alt="${showWok.name}">
              <span class="shop-thumb-badge">Lv.${showWok.level}</span>
            </div>
            <div class="shop-row-info">
              <h4>${showWok.name}</h4>
              <p class="shop-short-desc">${nextWok ? nextWok.shortDesc : '已達最高手打鍛造鐵鍋'}</p>
            </div>
            ${nextWok ? `<button class="btn-buy" id="dk-up-wok" ${save.cash < nextWok.cost ? 'disabled' : ''}>NT$ ${nextWok.cost}</button>` : '<button class="btn-buy owned" disabled>已滿級</button>'}
          </div>
          <div class="shop-row shop-visual-row">
            <div class="shop-thumb-box equip">
              <img src="${showBurner.img}" alt="${showBurner.name}">
              <span class="shop-thumb-badge">Lv.${showBurner.level}</span>
            </div>
            <div class="shop-row-info">
              <h4>${showBurner.name}</h4>
              <p class="shop-short-desc">${nextBurner ? nextBurner.shortDesc : '已達最高快速猛火爐'}</p>
            </div>
            ${nextBurner ? `<button class="btn-buy" id="dk-up-burner" ${save.cash < nextBurner.cost ? 'disabled' : ''}>NT$ ${nextBurner.cost}</button>` : '<button class="btn-buy owned" disabled>已滿級</button>'}
          </div>
        </div>
      `;

      el.querySelectorAll('[data-dk-recipe]').forEach((b) => {
        b.addEventListener('click', () => {
          const r = Data.getRecipe(b.dataset.dkRecipe);
          if (r && State.spendCash(r.unlockCost)) {
            save.unlockedRecipes.push(r.id);
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      });
      const upWok = el.querySelector('#dk-up-wok');
      if (upWok && nextWok) {
        upWok.addEventListener('click', () => {
          if (State.spendCash(nextWok.cost)) {
            save.wokLevel = nextWok.level;
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      }
      const upBurner = el.querySelector('#dk-up-burner');
      if (upBurner && nextBurner) {
        upBurner.addEventListener('click', () => {
          if (State.spendCash(nextBurner.cost)) {
            save.burnerLevel = nextBurner.level;
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      }
    }

    _renderDockDecor(el) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;
      const rerender = () => { this.refreshRoomHud(); this._renderDockDecor(el); };

      const decorRows = Data.DECOR_ITEMS.map((d) => {
        const owned = save.unlockedDecor.includes(d.id);
        const active = save.activeDecor.includes(d.id);
        return `
          <div class="shop-row ${active ? 'is-equipped' : ''}">
            ${d.img ? `<img src="${d.img}" alt="${d.name}" class="shop-decor-thumb">` : ''}
            <div class="shop-row-info">
              <h4>${d.icon} ${d.name} <span class="buff-pill">✨ ${d.buffLabel}</span></h4>
              <p>${d.desc}</p>
            </div>
            ${owned
              ? `<button class="btn-buy ${active ? 'owned' : ''}" data-dd-toggle="${d.id}">${active ? '擺設中' : '已收起'}</button>`
              : `<button class="btn-buy" data-dd-buy="${d.id}" ${save.cash < d.cost ? 'disabled' : ''}>NT$ ${d.cost}</button>`
            }
          </div>
        `;
      }).join('');

      const gemRows = (Data.DIAMOND_DECOR_SLOTS || []).map((s) => {
        const own = (save.unlockedDiamondItems || []).includes(s.id);
        const act = (save.activeDiamondItems || []).includes(s.id);
        return `
          <div class="shop-row ${act ? 'is-equipped' : ''}">
            <div class="part-swatch" style="background:linear-gradient(135deg,#dbeafe,#93c5fd);">${s.icon}</div>
            <div class="shop-row-info">
              <h4>${s.name} <span class="buff-pill">${s.buffLabel}</span></h4>
              <p>${s.desc}</p>
            </div>
            ${own
              ? `<button class="btn-buy ${act ? 'owned' : ''}" data-dd-gtoggle="${s.id}">${act ? '啟用中' : '已收起'}</button>`
              : `<button class="btn-buy btn-gem" data-dd-gbuy="${s.id}" ${(save.gems || 0) < s.gemCost ? 'disabled' : ''}>💎 ${s.gemCost}</button>`
            }
          </div>
        `;
      }).join('');

      el.innerHTML = `
        <div class="ah-card">
          <div class="ah-card-title"><span>🏮 加成小物（擺設即生效）</span><span style="font-size:11px;color:#fde68a;">🪙 ${save.cash}</span></div>
          <p style="font-size:11px;color:#e7c9a1;margin:0 0 8px;">小店 13 部位硬裝與鑽石內場 UI 請點房間內的「<b>模型・店面採購</b>」。</p>
          ${decorRows}
        </div>
        <div class="ah-card set-reward-card" style="border-color:#7dd3fc !important;">
          <div class="ah-card-title"><span>✨ 稀有鑽石加成小物</span><span style="font-size:11px;color:#bae6fd;">💎 ${save.gems || 0}</span></div>
          ${gemRows}
        </div>
      `;

      el.querySelectorAll('[data-dd-buy]').forEach((b) => {
        b.addEventListener('click', () => {
          const d = Data.DECOR_ITEMS.find((x) => x.id === b.dataset.ddBuy);
          if (d && State.spendCash(d.cost)) {
            save.unlockedDecor.push(d.id);
            save.activeDecor.push(d.id);
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      });
      el.querySelectorAll('[data-dd-toggle]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.ddToggle;
          const idx = save.activeDecor.indexOf(id);
          if (idx >= 0) save.activeDecor.splice(idx, 1);
          else save.activeDecor.push(id);
          State.persist();
          rerender();
        });
      });
      el.querySelectorAll('[data-dd-gbuy]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.buyDiamondSlot(b.dataset.ddGbuy)) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      });
      el.querySelectorAll('[data-dd-gtoggle]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.toggleDiamondSlot(b.dataset.ddGtoggle)) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
            rerender();
          }
        });
      });
    }

    _renderDockStaff(el) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;
      const rerender = () => { this.refreshRoomHud(); this._renderDockStaff(el); };

      const cards = Data.HELPERS.map((h) => {
        const hired = save.unlockedHelpers.includes(h.id);
        const outfits = Data.OUTFITS[h.id] || [];
        const ownedOutfits = save.unlockedOutfits[h.id] || [];
        const eqOutfit = save.equippedOutfits[h.id];
        const eqObj = outfits.find((o) => o.id === eqOutfit) || outfits[0];

        const outfitRows = hired ? outfits.map((o) => {
          const own = ownedOutfits.includes(o.id);
          const eq = eqOutfit === o.id;
          return `
            <div class="shop-row ${eq ? 'is-equipped' : ''}" style="padding:7px 9px;">
              <div class="shop-row-info"><h4 style="font-size:12.5px;">${o.name}</h4></div>
              ${own
                ? `<button class="btn-buy ${eq ? 'owned' : ''}" data-ds-eq="${h.id}:${o.id}" ${eq ? 'disabled' : ''}>${eq ? '穿戴中' : '換上'}</button>`
                : `<button class="btn-buy" data-ds-buy="${h.id}:${o.id}" ${save.cash < o.cost ? 'disabled' : ''}>NT$ ${o.cost}</button>`
              }
            </div>
          `;
        }).join('') : '';

        return `
          <div class="ah-card">
            <div class="staff-card">
              <img class="staff-portrait" src="${eqObj && eqObj.sprite ? eqObj.sprite : h.sprite}" alt="${h.name}">
              <div style="flex:1;min-width:0;">
                <h4 style="margin:0;color:#fde68a;font-size:14px;">${h.name}・<small style="color:#e7c9a1;font-weight:500;">${h.relation}</small></h4>
                ${h.buffLabel ? `<span class="buff-pill" style="margin-top:3px;display:inline-block;">${h.buffLabel}</span>` : ''}
                <p style="font-size:11.5px;color:#f3d9b5;margin:5px 0 6px;line-height:1.45;">${h.desc}</p>
                ${!hired
                  ? `<button class="btn-buy" id="ds-hire-${h.id}" ${save.cash < h.unlockCost ? 'disabled' : ''}>紅包 NT$ ${h.unlockCost} 邀請幫忙</button>`
                  : `<span style="font-size:11px;color:#86efac;font-weight:700;">✅ 店內幫忙中</span>`
                }
              </div>
            </div>
            ${hired ? `<div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;">${outfitRows}</div>` : ''}
          </div>
        `;
      }).join('');

      el.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px;">${cards}</div>`;

      const hireXz = el.querySelector('#ds-hire-xiaozhen');
      if (hireXz) {
        const xz = Data.HELPERS.find((x) => x.id === 'xiaozhen');
        hireXz.addEventListener('click', () => {
          if (xz && State.spendCash(xz.unlockCost)) {
            save.unlockedHelpers.push('xiaozhen');
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      }
      el.querySelectorAll('[data-ds-eq]').forEach((b) => {
        b.addEventListener('click', () => {
          const [hid, oid] = b.dataset.dsEq.split(':');
          save.equippedOutfits[hid] = oid;
          State.persist();
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          rerender();
        });
      });
      el.querySelectorAll('[data-ds-buy]').forEach((b) => {
        b.addEventListener('click', () => {
          const [hid, oid] = b.dataset.dsBuy.split(':');
          const o = (Data.OUTFITS[hid] || []).find((x) => x.id === oid);
          if (o && State.spendCash(o.cost)) {
            save.unlockedOutfits[hid].push(oid);
            save.equippedOutfits[hid] = oid;
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      });
    }

    _renderQuests(el) {
      const State = window.WokDiner.State;
      const { daily } = State.getQuestsStatus();

      const renderRow = (kind, q) => {
        const pct = Math.round((q.value / q.target) * 100);
        return `
          <div class="shop-row quest-row ${q.ready ? 'is-equipped' : ''}">
            <div class="shop-row-info">
              <h4>${q.title}</h4>
              <div class="set-progress-track" style="margin:5px 0 3px;"><div class="set-progress-fill" style="width:${pct}%;"></div></div>
              <p style="font-size:11px;display:flex;gap:8px;align-items:center;">
                <span>進度 ${q.value}/${q.target}</span>
                <span style="color:#fde047;font-weight:700;">🪙 ${q.coinReward}</span>
                <span style="color:#7dd3fc;font-weight:700;">💎 ${q.gemReward}</span>
              </p>
            </div>
            ${q.claimed
              ? `<button class="btn-buy owned" disabled>已領取</button>`
              : (q.ready
                ? `<button class="btn-buy" data-claim-q="${kind}:${q.id}">領取獎勵</button>`
                : `<button class="btn-buy owned" disabled style="opacity:0.55;">進行中</button>`)
            }
          </div>
        `;
      };

      el.innerHTML = `
        <div class="ah-card">
          <div class="ah-card-title"><span>🌙 今晚每日待辦</span><span style="font-size:11px;color:#fde68a;">連續 5 道 PERFECT 再送 💎 +1</span></div>
          ${daily.map((q) => renderRow('daily', q)).join('')}
        </div>
      `;

      el.querySelectorAll('[data-claim-q]').forEach((b) => {
        b.addEventListener('click', () => {
          const [kind, id] = b.dataset.claimQ.split(':');
          const res = State.claimQuest(kind, id);
          if (res) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            this.refreshRoomHud();
            this._renderQuests(el);
          }
        });
      });
    }

    closeModal() {
      const wasSettlement = this.activeModal === 'settlement';
      this.activeModal = null;
      document.getElementById('ah-modal').classList.add('hidden');
      this.refreshRoomHud();
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      if (
        wasSettlement &&
        State.save.night === 1 &&
        !State.save.day1RestMonologueDone &&
        Data.DAY1_STORIES &&
        Data.DAY1_STORIES.restMonologue &&
        window.WokDiner.playStory
      ) {
        State.save.day1RestMonologueDone = true;
        State.persist();
        window.WokDiner.playStory(Data.DAY1_STORIES.restMonologue, () => {
          this.refreshRoomHud();
        }, { finishLabel: '開始整理房間 ▶' });
      }
    }

    _renderSettlement(el) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const ev = State.evening;
      const total = ev.baseEarned + ev.tipsEarned;

      const tierText = {
        perfect: '油亮鍋氣・客人驚豔',
        good: '暖胃家常・順口滿足',
        watery: '火候偏溫・稍微出水',
        burnt: '燒焦半價・下回慢點',
        mismatched: '🧪 暗黑實驗菜・客人嚇一跳'
      };

      // 依菜品彙整出餐次數，避免後期帳單太長
      let dishesHtml = '';
      if (!ev.dishesCooked || ev.dishesCooked.length === 0) {
        dishesHtml = '<p style="font-size:13px;color:#785337;">今晚早早歇息，爐火還沒開呢。</p>';
      } else {
        const countMap = new Map();
        ev.dishesCooked.forEach((d) => {
          countMap.set(d.recipeId, (countMap.get(d.recipeId) || 0) + 1);
        });
        dishesHtml = Array.from(countMap.entries()).map(([rid, cnt]) => {
          const r = Data.getRecipe(rid);
          return `<div class="receipt-row">
            <span>${r ? r.name : rid}</span>
            <span style="font-size:12.5px;font-weight:800;color:#7c2d12;">× ${cnt} 次</span>
          </div>`;
        }).join('');
      }

      let feedbackBanner = '';
      if (State.hasPendingHiddenFeedback()) {
        feedbackBanner = `
          <div class="ah-card" style="border-color:#fbbf24;background:rgba(120,53,15,0.5);">
            <div class="ah-card-title"><span>📖 熟客留下了口味建議！</span></div>
            <p style="font-size:12.5px;color:#fde68a;line-height:1.5;">
              今晚有熟客給你寫了新靈感，記得到書桌的「手寫筆記本 → 熟客日記」解鎖隱藏菜單！
            </p>
            <button id="btn-go-notebook" class="btn-buy">現在翻開筆記本</button>
          </div>
        `;
      }

      let pinballBanner = '';
      const pendingWeek = State.getPendingPinballWeek();
      if (pendingWeek !== null) {
        const nextR = State.getNextPinballRecipe();
        pinballBanner = `
          <div class="ah-card weekly-pinball-banner">
            <div class="ah-card-title"><span>🎉 滿第 ${pendingWeek} 週・夜市彈珠台登場！</span></div>
            <p style="font-size:12.5px;color:#fef3c7;line-height:1.5;margin-bottom:8px;">
              辛苦一週啦！去巷口玩「<b>古早味夜市彈珠台</b>」，免費無限重玩，${nextR ? `解鎖本週新菜「<b>${nextR.name}</b>」` : '領取週年大獎'}＋稀有鑽石 💎！
            </p>
            <button id="btn-settle-pinball" class="btn-warm-primary" style="padding:10px 12px;font-size:13.5px;">🔴 立刻去打彈珠解鎖新菜！</button>
          </div>
        `;
      }

      const startLv = ev.startLevel || State.save.level || 1;
      const startExp = typeof ev.startExp === 'number' ? ev.startExp : (State.save.exp || 0);
      const endLv = State.save.level || 1;
      const endExp = State.save.exp || 0;
      const needStart = State.expForLevel ? State.expForLevel(startLv) : 40;
      const needEnd = State.expForLevel ? State.expForLevel(endLv) : 40;
      const targetTotal = total + (ev.eventBonusEarned || 0);
      const shouldAnimate = !ev.settlementAnimPlayed;

      el.innerHTML = `
        ${pinballBanner}
        <div class="notebook-paper">
          <div class="nb-heading">
            <span>🏮 第 ${State.save.night} 晚營業帳本</span>
            <span style="font-size:12px;font-weight:400;">共招待 ${ev.servedCount} 位客人</span>
          </div>
          <div class="receipt-row"><span>料理基本餐費</span><span>NT$ ${ev.baseEarned}</span></div>
          <div class="receipt-row"><span>客人稱讚小費</span><span>NT$ ${ev.tipsEarned}</span></div>
          ${ev.eventBonusEarned > 0 ? `<div class="receipt-row" style="color:#b45309;"><span>特殊夜晚獎勵（${ev.eventName}）</span><span>NT$ ${ev.eventBonusEarned}</span></div>` : ''}
          ${ev.lostCount > 0 ? `<div class="receipt-row" style="color:#b91c1c;"><span>超時／送錯餐離開</span><span>${ev.lostCount} 位</span></div>` : ''}
          <div class="receipt-row total vfx-total-pop"><span>今晚總收入</span><span id="settle-total-num">NT$ ${shouldAnimate ? '0' : targetTotal.toLocaleString()}</span></div>
        </div>

        <div class="settle-exp-card">
          <div class="settle-exp-top">
            <span class="settle-lv-wrap">👩‍🍳 主理人 <b id="settle-lv-num">LV.${shouldAnimate ? startLv : endLv}</b> <span id="settle-lvup-badge" class="settle-lvup-badge ${(!shouldAnimate && endLv > startLv) ? 'show' : ''}">🎉 升級！</span></span>
            <span class="settle-exp-delta">+${ev.expEarned || 0} EXP</span>
          </div>
          <div class="settle-exp-track">
            <div id="settle-exp-fill" class="settle-exp-fill" style="width:${Math.min(100, ((shouldAnimate ? startExp : endExp) / Math.max(1, shouldAnimate ? needStart : needEnd)) * 100).toFixed(1)}%"></div>
          </div>
          <div class="settle-exp-foot">
            <span id="settle-exp-text">EXP ${shouldAnimate ? startExp : endExp} / ${shouldAnimate ? needStart : needEnd}</span>
          </div>
        </div>

        ${feedbackBanner}
        <div class="notebook-paper">
          <div class="nb-heading">
            <span>🔥 今晚料理出餐統計</span>
            <span style="font-size:12px;font-weight:400;">共 ${ev.dishesCooked.length} 盤</span>
          </div>
          ${dishesHtml}
        </div>
      `;

      // 結算專屬動畫：金幣增加特效＋總收入數字滾動＋經驗值進度條推進與升級慶祝
      if (shouldAnimate) {
        ev.settlementAnimPlayed = true;
        const totalEl = el.querySelector('#settle-total-num');
        if (totalEl) {
          if (targetTotal <= 0) {
            totalEl.textContent = 'NT$ 0';
          } else {
            if (window.WokDiner.emitRewardVfx) {
              window.WokDiner.emitRewardVfx({ type: 'cash', amount: targetTotal });
            }
            const startTs = performance.now();
            const dur = 760;
            const stepNum = (nowTs) => {
              const p = Math.min(1, (nowTs - startTs) / dur);
              const eased = 1 - Math.pow(1 - p, 3);
              totalEl.textContent = `NT$ ${Math.round(targetTotal * eased).toLocaleString()}`;
              if (p < 1) requestAnimationFrame(stepNum);
            };
            requestAnimationFrame(stepNum);
          }
        }

        const fillEl = el.querySelector('#settle-exp-fill');
        const lvEl = el.querySelector('#settle-lv-num');
        const txtEl = el.querySelector('#settle-exp-text');
        const badgeEl = el.querySelector('#settle-lvup-badge');
        if (fillEl && lvEl && txtEl && (ev.expEarned || 0) > 0) {
          let curLv = startLv;
          let curExp = startExp;
          let remaining = ev.expEarned || 0;
          const stepNext = () => {
            const need = State.expForLevel ? State.expForLevel(curLv) : 40;
            const toLevelUp = need - curExp;
            if (remaining >= toLevelUp && curLv < 99) {
              fillEl.style.transition = 'width 0.55s cubic-bezier(0.22, 0.9, 0.3, 1)';
              fillEl.style.width = '100%';
              txtEl.textContent = `EXP ${need} / ${need}`;
              remaining -= toLevelUp;
              window.setTimeout(() => {
                curLv += 1;
                curExp = 0;
                lvEl.textContent = `LV.${curLv}`;
                if (badgeEl) {
                  badgeEl.classList.remove('show');
                  void badgeEl.offsetWidth;
                  badgeEl.classList.add('show');
                }
                if (window.WokDiner.Audio && window.WokDiner.Audio.levelUpCue) {
                  window.WokDiner.Audio.levelUpCue();
                }
                if (window.WokDiner.emitRewardVfx) {
                  window.WokDiner.emitRewardVfx({ type: 'settlement_levelup', newLevel: curLv });
                }
                fillEl.style.transition = 'none';
                fillEl.style.width = '0%';
                const nextNeed = State.expForLevel ? State.expForLevel(curLv) : 40;
                txtEl.textContent = `EXP 0 / ${nextNeed}`;
                void fillEl.offsetWidth;
                window.setTimeout(stepNext, 140);
              }, 580);
            } else {
              curExp = Math.min(need, curExp + remaining);
              fillEl.style.transition = 'width 0.65s cubic-bezier(0.22, 0.9, 0.3, 1)';
              fillEl.style.width = `${Math.min(100, (curExp / Math.max(1, need)) * 100).toFixed(1)}%`;
              txtEl.textContent = `EXP ${Math.round(curExp)} / ${need}`;
            }
          };
          window.setTimeout(stepNext, 320);
        }
      }

      const pbGo = el.querySelector('#btn-settle-pinball');
      if (pbGo) {
        pbGo.addEventListener('click', () => {
          this.closeModal();
          if (this.callbacks.onOpenPinball) this.callbacks.onOpenPinball(pendingWeek);
        });
      }

      const goBtn = el.querySelector('#btn-go-notebook');
      if (goBtn) {
        goBtn.addEventListener('click', () => {
          this.notebookSubTab = 'regulars';
          this.openModal('notebook');
        });
      }
    }

    _renderNotebook(el) {
      // 依玩家需求移除書桌筆記本中的「手寫菜譜」（已獨立於下方工具列），僅保留「熟客日記」
      el.innerHTML = `<div id="nb-subcontent" class="notebook-paper"></div>`;
      const sub = el.querySelector('#nb-subcontent');
      this._renderRegularsNotebook(sub);
    }

    _renderRecipesNotebook(sub) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const shards = State.save.inspirationShards || 0;

      if (!this.recipeBookTab) this.recipeBookTab = 'unlocked';
      if (typeof this.recipeBookPage !== 'number') this.recipeBookPage = 0;

      const unlockedList = Data.RECIPES.filter((r) => State.save.unlockedRecipes.includes(r.id));
      const lockedList = Data.RECIPES.filter((r) => !State.save.unlockedRecipes.includes(r.id));
      const list = this.recipeBookTab === 'unlocked' ? unlockedList : lockedList;
      const pageSize = 3;
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      this.recipeBookPage = Math.max(0, Math.min(totalPages - 1, this.recipeBookPage));
      const slice = list.slice(this.recipeBookPage * pageSize, (this.recipeBookPage + 1) * pageSize);

      const itemsHtml = slice.length === 0
        ? '<p style="font-size:12.5px;color:#785337;text-align:center;padding:18px 0;">全部菜色都已收進妳的菜譜裡囉！</p>'
        : slice.map((r) => {
          if (this.recipeBookTab === 'locked') {
            const hint = r.unlockType === 'day'
              ? `營業滿第 ${r.unlockDay} 天自動解鎖（或 3 靈感碎片搶先解鎖）`
              : (r.unlockType === 'story'
                ? `完成第 ${r.storyDay} 天特別劇情夜解鎖（或 3 靈感碎片搶先解鎖）`
                : (r.unlockType === 'hidden'
                  ? `熟客「${Data.getCustomer(r.fromRegular).name}」吃開心會分享`
                  : (r.unlockType === 'weekly'
                    ? `第 ${r.weekIndex * 7} 晚夜市彈珠台解鎖`
                    : `食材廚具進貨 NT$ ${r.unlockCost}`)));
            const canShard = shards >= 3;
            return `
              <div class="recipe-nb-item">
                <img class="silhouette-img" src="${r.dishImg}" alt="未解鎖菜譜">
                <div class="recipe-nb-meta" style="flex:1;min-width:0;">
                  <h4>靈感剪影・${r.unlockType === 'day' ? `第${r.unlockDay}天菜色` : (r.unlockType === 'story' ? `第${r.storyDay}天故事限定` : (r.unlockType === 'weekly' ? `第${r.weekIndex}週新菜` : '私房秘方'))}</h4>
                  <p>${hint}</p>
                  <button type="button" class="btn-buy" data-shard-unlock="${r.id}" style="margin-top:4px;min-height:30px;padding:4px 9px;font-size:11px;" ${canShard ? '' : 'disabled'}>✨ 3 靈感碎片解鎖</button>
                </div>
              </div>
            `;
          }
          const badge = r.unlockType === 'hidden'
            ? '<span class="tag-hidden">隱藏</span>'
            : (r.unlockType === 'story'
              ? '<span class="tag-story">故事</span>'
              : (r.unlockType === 'weekly' ? '<span class="tag-weekly">每週</span>' : ''));
          return `
            <div class="recipe-nb-item">
              <canvas class="nb-dish-thumb" data-recipe="${r.id}" width="116" height="116"></canvas>
              <div class="recipe-nb-meta">
                <h4>${r.name} ${badge} <span style="font-size:11.5px;color:#9a3412;">NT$ ${r.price}</span></h4>
                <p style="font-weight:700;color:#78350f;">🔥 建議：${r.preferredHeat ? r.preferredHeat.label : '大火'}｜${r.stepsHint || r.steps.map((s) => s.name).join(' → ')}</p>
                <p>${r.storyNote || r.tip}</p>
              </div>
            </div>
          `;
        }).join('');

      sub.innerHTML = `
        <div class="nb-heading">
          <span>📒 手寫菜譜</span>
          <span class="nb-shard-pill">✨ 靈感碎片：${shards}</span>
        </div>
        <div class="ah-subtabs" style="margin-bottom:8px;">
          <button type="button" class="ah-subtab ${this.recipeBookTab === 'unlocked' ? 'active' : ''}" data-rbtab="unlocked">📖 已解鎖 (${unlockedList.length})</button>
          <button type="button" class="ah-subtab ${this.recipeBookTab === 'locked' ? 'active' : ''}" data-rbtab="locked">✨ 靈感剪影 (${lockedList.length})</button>
        </div>
        ${itemsHtml}
        <div class="nb-pager">
          <button type="button" class="nb-pager-btn" id="btn-rb-prev" ${this.recipeBookPage <= 0 ? 'disabled' : ''}>◀ 上一頁</button>
          <span style="font-size:11.5px;font-weight:800;color:#6b2d12;">第 ${this.recipeBookPage + 1} / ${totalPages} 頁</span>
          <button type="button" class="nb-pager-btn" id="btn-rb-next" ${this.recipeBookPage >= totalPages - 1 ? 'disabled' : ''}>下一頁 ▶</button>
        </div>
      `;

      sub.querySelectorAll('[data-rbtab]').forEach((b) => {
        b.addEventListener('click', () => {
          this.recipeBookTab = b.dataset.rbtab;
          this.recipeBookPage = 0;
          if (window.WokDiner.Audio) window.WokDiner.Audio.notebookFlip();
          this._renderRecipesNotebook(sub);
        });
      });

      const prevBtn = sub.querySelector('#btn-rb-prev');
      const nextBtn = sub.querySelector('#btn-rb-next');
      if (prevBtn) prevBtn.addEventListener('click', () => { this.recipeBookPage -= 1; this._renderRecipesNotebook(sub); });
      if (nextBtn) nextBtn.addEventListener('click', () => { this.recipeBookPage += 1; this._renderRecipesNotebook(sub); });

      sub.querySelectorAll('[data-shard-unlock]').forEach((b) => {
        b.addEventListener('click', () => {
          if (State.unlockRecipeWithShards(b.dataset.shardUnlock, 3)) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            this.recipeBookTab = 'unlocked';
            this.recipeBookPage = 0;
            this._renderRecipesNotebook(sub);
          }
        });
      });

      sub.querySelectorAll('.nb-dish-thumb').forEach((c) => {
        const r = Data.getRecipe(c.dataset.recipe);
        if (!r) return;
        const ctx = c.getContext('2d');
        window.WokDiner.drawPlatedDish(ctx, 58, 62, 42, r, {
          tier: 'perfect', gloss: 0.95, char: 0.05, wateriness: 0, garnishFresh: 1, steamDensity: 0
        });
      });
    }

    _renderRegularsNotebook(sub) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const regulars = Data.CUSTOMERS.filter((c) => c.isRegular);

      const cardsHtml = regulars.map((c) => {
        const reg = State.save.regulars[c.id] || { visits: 0, satisfied: 0, feedbackGiven: false, hiddenClaimed: false };
        const favNames = c.favorites
          .filter((fid) => State.save.unlockedRecipes.includes(fid))
          .map((fid) => Data.getRecipe(fid).name)
          .join('、') || '店內家常菜';

        let quoteHtml = '';
        if (reg.feedbackGiven && !reg.hiddenClaimed) {
          const hiddenR = Data.getRecipe(c.hiddenRecipeId);
          quoteHtml = `
            <div class="reg-quote">${c.feedbackQuote}</div>
            <button class="btn-claim-hidden" data-claim="${c.id}">
              ✨ 記進筆記本！解鎖隱藏菜色「${hiddenR.name}」
            </button>
          `;
        } else if (reg.hiddenClaimed) {
          const hiddenR = Data.getRecipe(c.hiddenRecipeId);
          quoteHtml = `<div class="reg-quote">已記下私房建議 → 解鎖了「<b>${hiddenR.name}</b>」（現在所有客人都可能點這道！）</div>`;
        } else {
          quoteHtml = `<p style="font-size:11.5px;color:#785337;margin-top:5px;">再多讓${c.name}吃得滿意幾次，也許會分享他心中的私房口味喔。</p>`;
        }

        return `
          <div class="regular-card" style="display:flex;gap:10px;align-items:flex-start;">
            <img src="${c.sprite}" alt="${c.name}" style="width:52px;height:68px;object-fit:contain;border-radius:8px;background:#f7ead3;border:1px solid #c99d66;flex-shrink:0;">
            <div style="flex:1;min-width:0;">
              <div class="reg-head">
                <span>${c.name}・<small style="font-weight:400;color:#6b4728;">${c.title}</small></span>
                <span class="reg-visits">來過 ${reg.visits} 晚</span>
              </div>
              <p style="font-size:12px;margin-top:4px;color:#4a301c;">${c.bio}</p>
              <p style="font-size:11.5px;margin-top:3px;color:#9a3412;">常點偏好：${favNames}</p>
              ${quoteHtml}
            </div>
          </div>
        `;
      }).join('');

      let vipSection = '';
      if (State.save.unlockedVips && State.save.unlockedVips.length > 0) {
        const vipCards = State.save.unlockedVips.map((vid) => {
          const vc = Data.getCustomer(vid);
          if (!vc) return '';
          return `
            <div class="regular-card" style="display:flex;gap:10px;align-items:flex-start;border-color:#d97706;background:#fff8eb;">
              <img src="${vc.sprite}" alt="${vc.name}" style="width:52px;height:68px;object-fit:contain;border-radius:8px;background:#fde68a;border:1px solid #d97706;flex-shrink:0;">
              <div style="flex:1;min-width:0;">
                <div class="reg-head">
                  <span>⭐ ${vc.name}・<small style="font-weight:400;color:#92400e;">${vc.title}</small></span>
                  <span class="reg-visits" style="background:#f59e0b;color:#fff;">特別貴賓</span>
                </div>
                <p style="font-size:12px;margin-top:4px;color:#4a301c;">${vc.bio}</p>
              </div>
            </div>
          `;
        }).join('');
        vipSection = `<div class="nb-heading" style="margin-top:12px;"><span>⭐ 第十日解鎖・特別貴賓</span></div>${vipCards}`;
      } else {
        vipSection = `<p style="font-size:11.5px;color:#785337;margin-top:10px;text-align:center;">💡 營業滿第 10 天將開啟「十日祭 Bonus 故事關卡」，解鎖神祕特別顧客！</p>`;
      }

      sub.innerHTML = `<div class="nb-heading"><span>🏮 巷弄熟客記憶</span></div>${cardsHtml}${vipSection}`;

      sub.querySelectorAll('[data-claim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const recipe = State.claimHiddenRecipe(btn.dataset.claim);
          if (recipe) {
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            this.refreshRoomHud();
            this._renderRegularsNotebook(sub);
          }
        });
      });
    }

    _renderShop(el, onlySection) {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;
      const rerender = () => {
        this._syncDioramaCash();
        if (this.diorama) this.diorama.triggerSparkle(16);
        this._renderShop(el, onlySection);
      };

      const shopRecipes = Data.RECIPES.filter((r) => r.unlockType === 'shop');
      const recipeRows = shopRecipes.map((r) => {
        const owned = save.unlockedRecipes.includes(r.id);
        return `
          <div class="shop-row">
            <div class="shop-row-info">
              <h4>${r.name}（售價 NT$ ${r.price}）</h4>
              <p>${r.unlockDesc}</p>
            </div>
            <button class="btn-buy ${owned ? 'owned' : ''}" data-buy-recipe="${r.id}" ${owned || save.cash < r.unlockCost ? 'disabled' : ''}>
              ${owned ? '已上架' : `NT$ ${r.unlockCost}`}
            </button>
          </div>
        `;
      }).join('');

      const nextWok = Data.WOK_UPGRADES.find((w) => w.level === save.wokLevel + 1);
      const curWok = Data.WOK_UPGRADES[save.wokLevel - 1];
      const nextBurner = Data.BURNER_UPGRADES.find((b) => b.level === save.burnerLevel + 1);
      const curBurner = Data.BURNER_UPGRADES[save.burnerLevel - 1];

      const kitchenRows = `
        <div class="shop-row">
          <div class="shop-row-info">
            <h4>炒鍋：${curWok.name}</h4>
            <p>${nextWok ? `下一階「${nextWok.name}」：${nextWok.desc}` : '已達最高手打鍛造鐵鍋！'}</p>
          </div>
          ${nextWok ? `<button class="btn-buy" id="btn-up-wok" ${save.cash < nextWok.cost ? 'disabled' : ''}>NT$ ${nextWok.cost}</button>` : '<button class="btn-buy owned" disabled>已滿級</button>'}
        </div>
        <div class="shop-row">
          <div class="shop-row-info">
            <h4>爐具：${curBurner.name}</h4>
            <p>${nextBurner ? `下一階「${nextBurner.name}」：${nextBurner.desc}` : '已達最高快速猛火爐！'}</p>
          </div>
          ${nextBurner ? `<button class="btn-buy" id="btn-up-burner" ${save.cash < nextBurner.cost ? 'disabled' : ''}>NT$ ${nextBurner.cost}</button>` : '<button class="btn-buy owned" disabled>已滿級</button>'}
        </div>
      `;

      const xz = Data.HELPERS.find((h) => h.id === 'xiaozhen');
      const xzOwned = save.unlockedHelpers.includes('xiaozhen');
      const decorRows = Data.DECOR_ITEMS.map((d) => {
        const owned = save.unlockedDecor.includes(d.id);
        const active = save.activeDecor.includes(d.id);
        return `
          <div class="shop-row">
            ${d.img ? `<img src="${d.img}" alt="${d.name}" class="shop-decor-thumb">` : ''}
            <div class="shop-row-info">
              <h4>${d.icon} ${d.name} <span class="buff-pill">✨ ${d.buffLabel}</span></h4>
              <p>${d.desc}</p>
            </div>
            ${owned
              ? `<button class="btn-buy ${active ? 'owned' : ''}" data-toggle-decor="${d.id}">${active ? '擺設中' : '已收起'}</button>`
              : `<button class="btn-buy" data-buy-decor="${d.id}" ${save.cash < d.cost ? 'disabled' : ''}>NT$ ${d.cost}</button>`
            }
          </div>
        `;
      }).join('');

      const sign = save.signboard;
      const framePills = Data.SIGNBOARD_FRAMES.map((f) =>
        `<button class="choice-pill ${sign.frame === f.id ? 'active' : ''}" data-sign-frame="${f.id}">${f.name}</button>`
      ).join('');
      const emblemPills = Data.SIGNBOARD_EMBLEMS.map((em) =>
        `<button class="choice-pill ${sign.emblem === em ? 'active' : ''}" data-sign-emblem="${em}">${em}</button>`
      ).join('');

      let htmlOut = '';
      if (!onlySection || onlySection === 'kitchen') {
        htmlOut += `
          <div class="ah-card">
            <div class="ah-card-title"><span>🥬 採買新食材・拓展菜單</span></div>
            ${recipeRows}
          </div>
          <div class="ah-card">
            <div class="ah-card-title"><span>🔥 灶台與大炒鍋升級</span></div>
            ${kitchenRows}
          </div>
        `;
      }
      if (!onlySection || onlySection === 'decor') {
        htmlOut += `
          <div class="ah-card">
            <div class="ah-card-title"><span>🏮 親戚幫手與 3D 店面裝飾</span></div>
            <div class="shop-row">
              <div class="shop-row-info">
                <h4>👧 請表妹「${xz.name}」來幫忙 <span class="buff-pill">${xz.buffLabel || '🍵 奉茶 +12s 耐心'}</span></h4>
                <p>${xz.desc}</p>
              </div>
              <button class="btn-buy ${xzOwned ? 'owned' : ''}" id="btn-hire-xz" ${xzOwned || save.cash < xz.unlockCost ? 'disabled' : ''}>
                ${xzOwned ? '店內幫忙中' : `紅包 NT$ ${xz.unlockCost}`}
              </button>
            </div>
            ${decorRows}
          </div>
        `;
      }
      if (!onlySection || onlySection === 'signboard') {
        htmlOut += `
          <div class="ah-card">
            <div class="ah-card-title"><span>🪵 自己設計小店招牌</span></div>
            <div style="display:flex;justify-content:center;padding:4px 0;">
              <div id="shop-sign-preview" class="signboard-plaque ${sign.frame}">
                <span class="sign-emblem">${sign.emblem}</span>
                <div class="sign-text-wrap">
                  <div class="sign-name">${escapeHtml(sign.name)}</div>
                  <div class="sign-tagline">${escapeHtml(sign.tagline)}</div>
                </div>
              </div>
            </div>
            <div class="sign-editor-grid">
              <input id="input-sign-name" class="sign-input" maxlength="10" value="${escapeHtml(sign.name)}" placeholder="店名（最多10字）">
              <input id="input-sign-tag" class="sign-input" maxlength="16" value="${escapeHtml(sign.tagline)}" placeholder="暖心副標（最多16字）">
              <div class="pill-choices">${framePills}</div>
              <div class="pill-choices">${emblemPills}</div>
            </div>
          </div>
        `;
      }
      el.innerHTML = htmlOut;

      el.querySelectorAll('[data-buy-recipe]').forEach((b) => {
        b.addEventListener('click', () => {
          const r = Data.getRecipe(b.dataset.buyRecipe);
          if (r && State.spendCash(r.unlockCost)) {
            save.unlockedRecipes.push(r.id);
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      });

      const upWok = el.querySelector('#btn-up-wok');
      if (upWok && nextWok) {
        upWok.addEventListener('click', () => {
          if (State.spendCash(nextWok.cost)) {
            save.wokLevel = nextWok.level;
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      }

      const upBurner = el.querySelector('#btn-up-burner');
      if (upBurner && nextBurner) {
        upBurner.addEventListener('click', () => {
          if (State.spendCash(nextBurner.cost)) {
            save.burnerLevel = nextBurner.level;
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      }

      const hireXz = el.querySelector('#btn-hire-xz');
      if (hireXz && !xzOwned) {
        hireXz.addEventListener('click', () => {
          if (State.spendCash(xz.unlockCost)) {
            save.unlockedHelpers.push('xiaozhen');
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      }

      el.querySelectorAll('[data-buy-decor]').forEach((b) => {
        b.addEventListener('click', () => {
          const d = Data.DECOR_ITEMS.find((x) => x.id === b.dataset.buyDecor);
          if (d && State.spendCash(d.cost)) {
            save.unlockedDecor.push(d.id);
            save.activeDecor.push(d.id);
            State.persist();
            if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
            rerender();
          }
        });
      });

      el.querySelectorAll('[data-toggle-decor]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.toggleDecor;
          const idx = save.activeDecor.indexOf(id);
          if (idx >= 0) save.activeDecor.splice(idx, 1);
          else save.activeDecor.push(id);
          State.persist();
          rerender();
        });
      });

      const nameIn = el.querySelector('#input-sign-name');
      const tagIn = el.querySelector('#input-sign-tag');
      const refreshSign = () => {
        save.signboard.name = nameIn.value.trim() || '暖心快炒店';
        save.signboard.tagline = tagIn.value.trim() || '一盞暖燈・一鍋好味';
        State.persist();
        if (this.callbacks.onSignboardChange) this.callbacks.onSignboardChange();
        const prev = el.querySelector('#shop-sign-preview');
        if (prev) {
          prev.className = `signboard-plaque ${save.signboard.frame}`;
          prev.querySelector('.sign-emblem').textContent = save.signboard.emblem;
          prev.querySelector('.sign-name').textContent = save.signboard.name;
          prev.querySelector('.sign-tagline').textContent = save.signboard.tagline;
        }
      };
      if (nameIn) nameIn.addEventListener('input', refreshSign);
      if (tagIn) tagIn.addEventListener('input', refreshSign);

      el.querySelectorAll('[data-sign-frame]').forEach((b) => {
        b.addEventListener('click', () => {
          save.signboard.frame = b.dataset.signFrame;
          State.persist();
          if (this.callbacks.onSignboardChange) this.callbacks.onSignboardChange();
          rerender();
        });
      });

      el.querySelectorAll('[data-sign-emblem]').forEach((b) => {
        b.addEventListener('click', () => {
          save.signboard.emblem = b.dataset.signEmblem;
          State.persist();
          if (this.callbacks.onSignboardChange) this.callbacks.onSignboardChange();
          rerender();
        });
      });
    }

    // ==================== 全身鏡換裝／創角介面 ====================
    openMirror(mode, onDone) {
      this.mirrorMode = mode || 'wardrobe';
      this.mirrorRole = 'protagonist';
      this.mirrorDrawerCollapsed = false;
      this.onMirrorDone = onDone || null;

      document.getElementById('mirror-overlay').classList.add('active');
      this._syncMirrorDrawerState();
      this.renderMirror();
      this._startMirrorLoop();
    }

    closeMirror() {
      document.getElementById('mirror-overlay').classList.remove('active');
      if (this.mirrorRaf) {
        cancelAnimationFrame(this.mirrorRaf);
        this.mirrorRaf = null;
      }
    }

    _syncMirrorDrawerState() {
      const drawer = document.getElementById('mirror-drawer');
      drawer.classList.toggle('collapsed', this.mirrorDrawerCollapsed);
      document.getElementById('mirror-toggle-text').textContent =
        this.mirrorDrawerCollapsed ? '展開換裝' : '收起面板';
    }

    renderMirror() {
      const State = window.WokDiner.State;
      const Data = window.WokDiner.Data;
      const save = State.save;
      const isCreate = this.mirrorMode === 'create';

      document.getElementById('mirror-kicker').textContent = isCreate
        ? '開灶前先照照鏡子'
        : '打烊休息室・鏡前梳妝';
      document.getElementById('mirror-title').textContent = isCreate
        ? '打造你的快炒女店長'
        : '更換女店長與幫手服裝';
      document.getElementById('btn-mirror-confirm').textContent = isCreate
        ? '就這樣出發・點燈開灶！'
        : '換好了・回房休息';

      const roleTabs = document.getElementById('mirror-role-tabs');
      roleTabs.classList.toggle('hidden', isCreate);
      const xzUnlocked = save.unlockedHelpers.includes('xiaozhen');
      document.getElementById('mrole-xz').classList.toggle('hidden', !xzUnlocked);
      if (this.mirrorRole === 'xiaozhen' && !xzUnlocked) {
        this.mirrorRole = 'protagonist';
      }

      document.querySelectorAll('[data-mrole]').forEach((b) => {
        b.classList.toggle('active', b.dataset.mrole === this.mirrorRole);
      });

      const body = document.getElementById('mirror-drawer-body');
      const labelEl = document.getElementById('mirror-char-label');
      const mirrorCash = document.getElementById('mirror-cash');
      if (mirrorCash) mirrorCash.textContent = (save.cash || 0).toLocaleString();

      if (this.mirrorRole === 'protagonist') {
        const p = save.protagonist;
        const cust = Data.PROTAGONIST_CUSTOMIZATION;
        labelEl.textContent = '林知暖・主理人';

        const cats = [
          { id: 'hairStyle', label: '髮型頭飾' },
          { id: 'hairColor', label: '髮色' },
          { id: 'top', label: '服裝' },
          { id: 'accessory', label: '配件道具' }
        ];
        if (!cats.some((c) => c.id === this.mirrorCat)) this.mirrorCat = 'hairStyle';

        const catTabsHtml = cats.map((c) =>
          `<button class="mcat-tab ${this.mirrorCat === c.id ? 'active' : ''}" data-mcat="${c.id}">${c.label}</button>`
        ).join('');

        let optsHtml = '';
        const unlockedHairs = save.unlockedProtagHairs || ['classic', 'short', 'curl'];
        const unlockedTops = save.unlockedProtagTops || ['classic', 'floral', 'craft'];
        const unlockedAccs = save.unlockedProtagAccessories || ['classic', 'cap', 'towel'];

        const renderPartCard = (catKey, item, currentVal, isOwned) => {
          const isActive = currentVal === item.id;
          const afford = (save.cash || 0) >= (item.cost || 0);
          if (item.icon) {
            if (!isOwned) {
              return `<button type="button" class="mopt-card is-for-sale ${afford ? '' : 'is-too-expensive'}" data-buy-p="${catKey}:${item.id}:${item.cost || 0}" ${afford ? '' : 'disabled'}>
                <span class="mopt-card-img"><img src="${item.icon}" alt="${item.name}"></span>
                <span class="mopt-card-name">${item.name}</span>
                <span class="mopt-card-price">🪙 NT$ ${(item.cost || 0).toLocaleString()}</span>
              </button>`;
            }
            return `<button type="button" class="mopt-card ${isActive ? 'active' : ''}" data-set-p="${catKey}:${item.id}">
              <span class="mopt-card-img"><img src="${item.icon}" alt="${item.name}"></span>
              <span class="mopt-card-name">${item.name}</span>
              <span class="mopt-card-price is-owned">${isActive ? '✓ 穿戴中' : '已擁有'}</span>
            </button>`;
          }
          return `<button type="button" class="mopt-pill ${isActive ? 'active' : ''}" data-set-p="${catKey}:${item.id}">${item.name}</button>`;
        };

        if (this.mirrorCat === 'hairStyle') {
          optsHtml = cust.femaleHairStyles.map((item) =>
            renderPartCard('hairStyle', item, p.hairStyle, !item.cost || unlockedHairs.includes(item.id))
          ).join('');
        } else if (this.mirrorCat === 'hairColor') {
          optsHtml = cust.hairColors.map((item) =>
            `<button class="mopt-pill ${p.hairColor === item.id ? 'active' : ''}" data-set-p="hairColor:${item.id}">
              <span class="color-swatch" style="background:${item.id};"></span>${item.name}
            </button>`
          ).join('');
        } else if (this.mirrorCat === 'top') {
          optsHtml = cust.tops.map((item) => {
            if (item.setReward && !unlockedTops.includes(item.id)) {
              const prog = item.unlockTheme ? State.getThemeProgress(item.unlockTheme) : null;
              const themeObj = item.unlockTheme ? Data.SHOP_THEMES.find((t) => t.id === item.unlockTheme) : null;
              return `<button class="mopt-pill is-locked" disabled title="集齊全套裝潢解鎖">
                🔒 ${item.name}
                <span class="mopt-lock-sub">集齊「${themeObj ? themeObj.name : ''}」${prog ? `${prog.owned}/${prog.total}` : ''}</span>
              </button>`;
            }
            if (item.setReward) {
              return `<button class="mopt-pill ${p.top === item.id ? 'active' : ''} is-reward" data-set-p="top:${item.id}">✨ ${item.name}</button>`;
            }
            return renderPartCard('top', item, p.top, !item.cost || unlockedTops.includes(item.id));
          }).join('');
        } else if (this.mirrorCat === 'accessory') {
          optsHtml = cust.accessories.map((item) =>
            renderPartCard('accessory', item, p.accessory, !item.cost || unlockedAccs.includes(item.id))
          ).join('');
        }

        const isCardTab = (this.mirrorCat === 'hairStyle' || this.mirrorCat === 'top' || this.mirrorCat === 'accessory');
        body.innerHTML = `
          <div class="mirror-cat-tabs" style="grid-template-columns:repeat(4,1fr);">${catTabsHtml}</div>
          <div class="mirror-options-grid ${isCardTab ? 'has-cards' : ''}">${optsHtml}</div>
        `;

        body.querySelectorAll('[data-mcat]').forEach((b) => {
          b.addEventListener('click', () => {
            this.mirrorCat = b.dataset.mcat;
            this.renderMirror();
          });
        });

        body.querySelectorAll('[data-set-p]').forEach((b) => {
          b.addEventListener('click', () => {
            const [key, val] = b.dataset.setP.split(':');
            State.updateProtagonist({ [key]: val });
            this.renderMirror();
          });
        });

        body.querySelectorAll('[data-buy-p]').forEach((b) => {
          b.addEventListener('click', () => {
            const [key, val, costStr] = b.dataset.buyP.split(':');
            const ok = State.buyProtagPart(key, val, Number(costStr) || 0);
            if (ok) {
              if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
              this.refreshRoomHud();
              this.renderMirror();
            }
          });
        });
      } else {
        // 幫手阿凱 / 小蓁換裝
        const hData = Data.HELPERS.find((h) => h.id === this.mirrorRole);
        labelEl.textContent = `${hData.name}・${hData.relation}`;
        const outfits = Data.OUTFITS[this.mirrorRole] || [];
        const unlockedList = save.unlockedOutfits[this.mirrorRole] || [];
        const equippedId = save.equippedOutfits[this.mirrorRole];

        body.innerHTML = outfits.map((o) => {
          const owned = unlockedList.includes(o.id);
          const equipped = equippedId === o.id;
          return `
            <div class="shop-row">
              <div class="shop-row-info">
                <h4>${o.name}</h4>
                <p>${equipped ? '目前穿著中' : owned ? '已放在衣櫃' : '全新工作服'}</p>
              </div>
              ${owned
                ? `<button class="btn-buy ${equipped ? 'owned' : ''}" data-hequip="${o.id}" ${equipped ? 'disabled' : ''}>${equipped ? '穿戴中' : '換上這套'}</button>`
                : `<button class="btn-buy" data-hbuy="${o.id}" ${save.cash < o.cost ? 'disabled' : ''}>NT$ ${o.cost}</button>`
              }
            </div>
          `;
        }).join('');

        body.querySelectorAll('[data-hequip]').forEach((b) => {
          b.addEventListener('click', () => {
            save.equippedOutfits[this.mirrorRole] = b.dataset.hequip;
            State.persist();
            this.renderMirror();
          });
        });

        body.querySelectorAll('[data-hbuy]').forEach((b) => {
          b.addEventListener('click', () => {
            const item = outfits.find((o) => o.id === b.dataset.hbuy);
            if (item && State.spendCash(item.cost)) {
              save.unlockedOutfits[this.mirrorRole].push(item.id);
              save.equippedOutfits[this.mirrorRole] = item.id;
              State.persist();
              if (window.WokDiner.Audio) window.WokDiner.Audio.stampUnlock();
              this.refreshRoomHud();
              this.renderMirror();
            }
          });
        });
      }
    }

    _startMirrorLoop() {
      const canvas = document.getElementById('mirror-canvas');
      if (!canvas) return;
      if (this.mirrorRaf) cancelAnimationFrame(this.mirrorRaf);
      const ctx = canvas.getContext('2d');

      const draw = (t) => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(180, Math.round(rect.width));
        const h = Math.max(180, Math.round(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const State = window.WokDiner.State;
        const Data = window.WokDiner.Data;
        const scale = Math.min(w / 145, h / 195);

        if (this.mirrorRole === 'protagonist') {
          window.WokDiner.Characters.drawProtagonist(ctx, w * 0.5, h * 0.90, scale * 1.12, State.save.protagonist, t);
        } else {
          const hData = Data.HELPERS.find((x) => x.id === this.mirrorRole);
          const outfits = Data.OUTFITS[this.mirrorRole] || [];
          const curOutfit = outfits.find((o) => o.id === State.save.equippedOutfits[this.mirrorRole]) || outfits[0];
          window.WokDiner.Characters.drawHelper(ctx, w * 0.5, h * 0.90, scale * 1.32, hData, curOutfit, false, t, true);
        }

        this.mirrorRaf = requestAnimationFrame(draw);
      };
      this.mirrorRaf = requestAnimationFrame(draw);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.WokDiner.AfterHoursUI = AfterHoursUI;
})();
