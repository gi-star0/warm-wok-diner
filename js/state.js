(function () {
  window.WokDiner = window.WokDiner || {};

  const SAVE_KEY = 'warm_wok_diner_save_v1';

  const ALL_PART_IDS = [
    'wok_station', 'door', 'lights', 'floor', 'wallpaper', 'counter',
    'chair_1', 'chair_2', 'chair_3', 'chair_4', 'chair_5', 'chair_6', 'chair_7'
  ];

  function createDefaultShopStyle() {
    const s = { theme: 'classic' };
    ALL_PART_IDS.forEach((id) => { s[id] = 'classic'; });
    return s;
  }

  function createDefaultSave() {
    return {
      night: 1,
      cash: 150,
      unlockedRecipes: ['scallion_beef', 'shacha_spinach', 'caipu_egg'],
      wokLevel: 1,
      burnerLevel: 1,
      unlockedDecor: [],
      activeDecor: [],
      unlockedThemes: ['classic'],
      unlockedShopParts: {
        classic: [...ALL_PART_IDS],
        girly: [],
        minimal: [],
        industrial: []
      },
      completedSets: [],
      unlockedProtagTops: ['classic', 'floral', 'craft'],
      shopStyle: createDefaultShopStyle(),
      unlockedHelpers: ['akai'],
      unlockedOutfits: {
        akai: ['akai_classic'],
        xiaozhen: ['xz_classic']
      },
      equippedOutfits: {
        akai: 'akai_classic',
        xiaozhen: 'xz_classic'
      },
      signboard: {
        name: '阿暖深夜快炒',
        tagline: '一盞暖燈・一鍋好味',
        frame: 'frame-wood',
        emblem: '🏮'
      },
      regulars: {
        lin: { visits: 0, satisfied: 0, feedbackGiven: false, hiddenClaimed: false },
        yun: { visits: 0, satisfied: 0, feedbackGiven: false, hiddenClaimed: false },
        zhiming: { visits: 0, satisfied: 0, feedbackGiven: false, hiddenClaimed: false },
        meifeng: { visits: 0, satisfied: 0, feedbackGiven: false, hiddenClaimed: false }
      },
      bonusDay10Completed: false,
      unlockedVips: [],
      tutorialDone: false,
      characterCreated: false,
      protagonist: {
        gender: 'female',
        hairStyle: 'classic',
        hairColor: '#543522',
        top: 'classic',
        accessory: 'classic'
      },
      audio: {
        sfxMuted: false,
        bgmEnabled: true,
        bgmVolume: 0.65,
        sfxVolume: 0.85,
        station: 'fm1988'
      }
    };
  }

  function sanitizeSave(parsed) {
    const def = createDefaultSave();
    const rawParts = parsed.unlockedShopParts || {};
    const unlockedShopParts = {
      classic: [...ALL_PART_IDS],
      girly: Array.isArray(rawParts.girly) ? rawParts.girly.filter((id) => ALL_PART_IDS.includes(id)) : [],
      minimal: Array.isArray(rawParts.minimal) ? rawParts.minimal.filter((id) => ALL_PART_IDS.includes(id)) : [],
      industrial: Array.isArray(rawParts.industrial) ? rawParts.industrial.filter((id) => ALL_PART_IDS.includes(id)) : []
    };

    const rawStyle = parsed.shopStyle || {};
    const shopStyle = { ...def.shopStyle };
    // 相容舊存檔的 table / chair 欄位
    ALL_PART_IDS.forEach((id) => {
      const val = rawStyle[id];
      if (val && unlockedShopParts[val] && unlockedShopParts[val].includes(id)) {
        shopStyle[id] = val;
      } else {
        shopStyle[id] = 'classic';
      }
    });
    if (rawStyle.theme) shopStyle.theme = rawStyle.theme;

    const completedSets = [];
    const unlockedProtagTops = ['classic', 'floral', 'craft'];
    ['girly', 'minimal', 'industrial'].forEach((tid) => {
      if (ALL_PART_IDS.every((pid) => unlockedShopParts[tid].includes(pid))) {
        completedSets.push(tid);
        unlockedProtagTops.push('set_' + tid);
      }
    });

    const merged = {
      ...def,
      ...parsed,
      unlockedOutfits: { ...def.unlockedOutfits, ...(parsed.unlockedOutfits || {}) },
      equippedOutfits: { ...def.equippedOutfits, ...(parsed.equippedOutfits || {}) },
      signboard: { ...def.signboard, ...(parsed.signboard || {}) },
      unlockedShopParts,
      completedSets,
      unlockedProtagTops,
      shopStyle,
      regulars: { ...def.regulars, ...(parsed.regulars || {}) },
      protagonist: { ...def.protagonist, ...(parsed.protagonist || {}) },
      audio: { ...def.audio, ...(parsed.audio || {}) }
    };

    const p = merged.protagonist;
    if (p.gender === 'male') {
      if (!['classic', 'wave', 'buzz'].includes(p.hairStyle)) p.hairStyle = 'classic';
    } else {
      p.gender = 'female';
      if (!['classic', 'short', 'curl'].includes(p.hairStyle)) p.hairStyle = 'classic';
    }
    if (!['#543522', '#1c1917', '#9a3412'].includes(p.hairColor)) p.hairColor = '#543522';
    if (!unlockedProtagTops.includes(p.top)) p.top = 'classic';
    if (!['classic', 'cap', 'towel'].includes(p.accessory)) p.accessory = 'classic';

    if (!['akai_classic', 'akai_khaki', 'akai_school'].includes(merged.equippedOutfits.akai)) {
      merged.equippedOutfits.akai = 'akai_classic';
    }
    if (!['xz_classic', 'xz_khaki', 'xz_school'].includes(merged.equippedOutfits.xiaozhen)) {
      merged.equippedOutfits.xiaozhen = 'xz_classic';
    }
    if (!merged.unlockedOutfits.akai.includes('akai_classic')) merged.unlockedOutfits.akai.unshift('akai_classic');
    if (!merged.unlockedOutfits.xiaozhen.includes('xz_classic')) merged.unlockedOutfits.xiaozhen.unshift('xz_classic');
    if (!Array.isArray(merged.unlockedThemes)) merged.unlockedThemes = ['classic'];
    if (!merged.unlockedThemes.includes('classic')) merged.unlockedThemes.unshift('classic');

    return merged;
  }

  class GameStateManager {
    constructor() {
      this.save = this.load();
      this.evening = this.createEveningStats();
    }

    createEveningStats() {
      return {
        servedCount: 0,
        lostCount: 0,
        baseEarned: 0,
        tipsEarned: 0,
        eventBonusEarned: 0,
        perfectCount: 0,
        eventName: '',
        dishesCooked: [],
        newFeedbacks: []
      };
    }

    resetEveningStats() {
      this.evening = this.createEveningStats();
    }

    load() {
      try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return createDefaultSave();
        return sanitizeSave(JSON.parse(raw));
      } catch (e) {
        return createDefaultSave();
      }
    }

    persist() {
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
      } catch (e) {}
    }

    resetAll() {
      this.save = createDefaultSave();
      this.resetEveningStats();
      this.persist();
    }

    getActiveDecorBuffs() {
      const Data = window.WokDiner.Data;
      const buffs = { tipBonus: 0, patienceBonus: 0, burnSlow: 0, highPriceBias: 0 };
      if (!Data || !Data.DECOR_ITEMS) return buffs;
      (this.save.activeDecor || []).forEach((id) => {
        const item = Data.DECOR_ITEMS.find((d) => d.id === id);
        if (!item || !item.buff) return;
        buffs.tipBonus += item.buff.tipBonus || 0;
        buffs.patienceBonus += item.buff.patienceBonus || 0;
        buffs.burnSlow += item.buff.burnSlow || 0;
        buffs.highPriceBias += item.buff.highPriceBias || 0;
      });
      // 每擺設 1 件非預設單品裝潢，額外 +1% 小費獎勵！
      const style = this.save.shopStyle || {};
      let nonClassicCount = 0;
      ALL_PART_IDS.forEach((pid) => {
        if (style[pid] && style[pid] !== 'classic') nonClassicCount += 1;
      });
      buffs.tipBonus += nonClassicCount * 0.01;

      // 若任一風格已集齊全套 13 件，直接享有該套裝專屬永久加成
      if (Data.SHOP_THEMES && Array.isArray(this.save.completedSets)) {
        this.save.completedSets.forEach((tid) => {
          const themeObj = Data.SHOP_THEMES.find((t) => t.id === tid);
          if (themeObj && themeObj.buff) {
            buffs.tipBonus += themeObj.buff.tipBonus || 0;
            buffs.patienceBonus += themeObj.buff.patienceBonus || 0;
          }
        });
      }
      buffs.burnSlow = Math.min(0.45, buffs.burnSlow);
      return buffs;
    }

    hasShopPart(themeId, partId) {
      if (themeId === 'classic') return true;
      const map = this.save.unlockedShopParts || {};
      return Array.isArray(map[themeId]) && map[themeId].includes(partId);
    }

    getThemeProgress(themeId) {
      if (themeId === 'classic') return { owned: ALL_PART_IDS.length, total: ALL_PART_IDS.length, completed: true };
      const map = this.save.unlockedShopParts || {};
      const list = Array.isArray(map[themeId]) ? map[themeId] : [];
      const owned = ALL_PART_IDS.filter((pid) => list.includes(pid)).length;
      return { owned, total: ALL_PART_IDS.length, completed: owned >= ALL_PART_IDS.length };
    }

    buyShopPart(themeId, partId) {
      const Data = window.WokDiner.Data;
      if (!ALL_PART_IDS.includes(partId) || themeId === 'classic') return { ok: false, setCompleted: false, rewardTop: null };
      if (this.hasShopPart(themeId, partId)) return { ok: false, setCompleted: false, rewardTop: null };

      const price = Data.getPartPrice ? Data.getPartPrice(themeId, partId) : 1000;
      if (!this.spendCash(price)) return { ok: false, setCompleted: false, rewardTop: null };

      if (!this.save.unlockedShopParts) this.save.unlockedShopParts = { classic: [...ALL_PART_IDS], girly: [], minimal: [], industrial: [] };
      if (!Array.isArray(this.save.unlockedShopParts[themeId])) this.save.unlockedShopParts[themeId] = [];
      this.save.unlockedShopParts[themeId].push(partId);
      if (!this.save.unlockedThemes.includes(themeId)) this.save.unlockedThemes.push(themeId);
      this.save.shopStyle[partId] = themeId;

      let setCompleted = false;
      let rewardTop = null;
      const prog = this.getThemeProgress(themeId);
      if (prog.completed && !this.save.completedSets.includes(themeId)) {
        this.save.completedSets.push(themeId);
        const topId = 'set_' + themeId;
        if (!this.save.unlockedProtagTops.includes(topId)) {
          this.save.unlockedProtagTops.push(topId);
        }
        rewardTop = (Data.PROTAGONIST_CUSTOMIZATION.tops || []).find((t) => t.id === topId) || null;
        setCompleted = true;
      }

      this.persist();
      return { ok: true, setCompleted, rewardTop, price };
    }

    equipShopPart(partId, themeId) {
      if (!ALL_PART_IDS.includes(partId)) return false;
      if (!this.hasShopPart(themeId, partId)) return false;
      this.save.shopStyle[partId] = themeId;
      this.persist();
      return true;
    }

    equipAllOwnedForTheme(themeId) {
      let count = 0;
      ALL_PART_IDS.forEach((pid) => {
        if (this.hasShopPart(themeId, pid)) {
          this.save.shopStyle[pid] = themeId;
          count += 1;
        }
      });
      if (themeId === 'classic' || this.getThemeProgress(themeId).completed) {
        this.save.shopStyle.theme = themeId;
      }
      this.persist();
      return count;
    }

    getTonightEvent(nightOpt) {
      const n = nightOpt || this.save.night;
      if (n === 10 && !this.save.bonusDay10Completed) return null;
      return window.WokDiner.Data.getNightEvent ? window.WokDiner.Data.getNightEvent(n) : null;
    }

    isBonusDay10() {
      return this.save.night === 10 && !this.save.bonusDay10Completed;
    }

    getDifficultyConfig(nightOpt) {
      const n = nightOpt || this.save.night;
      const decor = this.getActiveDecorBuffs();
      const ev = this.getTonightEvent(n);
      const patBonus = decor.patienceBonus + (ev ? (ev.patienceBonus || 0) : 0);

      if (n === 10 && !this.save.bonusDay10Completed) {
        return {
          guests: 4,
          spawnMin: 1.4,
          spawnMax: 2.1,
          perfectMin: 0.56,
          perfectMax: 0.84,
          cookSpeed: 1.15,
          patienceSeconds: 55 + Math.max(0, decor.patienceBonus),
          isBonus: true,
          event: null
        };
      }
      if (n === 1) {
        return {
          guests: 3,
          spawnMin: 7.2,
          spawnMax: 9.2,
          perfectMin: 0.52,
          perfectMax: 0.86,
          cookSpeed: 1.0,
          patienceSeconds: 68 + patBonus,
          isBonus: false,
          event: null
        };
      }
      const baseGuests = n === 2 ? 4 : n <= 4 ? 5 : n <= 6 ? 6 : n <= 8 ? 7 : n <= 10 ? 8 : 9;
      const guests = baseGuests + (ev ? (ev.extraGuests || 0) : 0);
      const spawnMin = Math.max(0.85, 3.0 - (n - 2) * 0.30);
      const spawnMax = Math.max(1.45, 4.4 - (n - 2) * 0.38);
      const perfectMin = Math.min(0.60, 0.54 + (n - 1) * 0.008);
      const perfectMax = Math.max(0.79, 0.86 - (n - 1) * 0.008);
      const cookSpeed = Math.min(1.32, 1.0 + (n - 1) * 0.032);
      const basePat = n === 2 ? 50 : n <= 4 ? 44 : n <= 6 ? 38 : n <= 8 ? 34 : 30;
      const patienceSeconds = Math.max(24, basePat + patBonus);
      return { guests, spawnMin, spawnMax, perfectMin, perfectMax, cookSpeed, patienceSeconds, isBonus: false, event: ev };
    }

    getGuestsPerNight() {
      return this.getDifficultyConfig().guests;
    }

    getUnlockedRecipeObjects() {
      const Data = window.WokDiner.Data;
      return this.save.unlockedRecipes
        .map((id) => Data.getRecipe(id))
        .filter(Boolean);
    }

    hasPendingHiddenFeedback() {
      return Object.values(this.save.regulars).some((r) => r.feedbackGiven && !r.hiddenClaimed);
    }

    recordRegularVisit(customerId, tier) {
      const Data = window.WokDiner.Data;
      const cust = Data.getCustomer(customerId);
      if (!cust || !cust.isRegular) return false;

      const reg = this.save.regulars[customerId];
      if (!reg) return false;
      reg.visits += 1;
      const ev = this.getTonightEvent();
      const mult = ev && ev.regularDouble ? 1.6 : 1.0;
      if (tier === 'perfect' || tier === 'good') {
        reg.satisfied += (tier === 'perfect' ? 1 : 0.7) * mult;
      }

      let newlyTriggered = false;
      if (!reg.feedbackGiven && reg.satisfied >= cust.feedbackThreshold) {
        reg.feedbackGiven = true;
        newlyTriggered = true;
        if (!this.evening.newFeedbacks.includes(customerId)) {
          this.evening.newFeedbacks.push(customerId);
        }
      }
      this.persist();
      return newlyTriggered;
    }

    claimHiddenRecipe(regularId) {
      const Data = window.WokDiner.Data;
      const cust = Data.getCustomer(regularId);
      const reg = this.save.regulars[regularId];
      if (!cust || !reg || !reg.feedbackGiven || reg.hiddenClaimed) return null;

      reg.hiddenClaimed = true;
      if (!this.save.unlockedRecipes.includes(cust.hiddenRecipeId)) {
        this.save.unlockedRecipes.push(cust.hiddenRecipeId);
      }
      this.persist();
      return Data.getRecipe(cust.hiddenRecipeId);
    }

    completeBonusDay10() {
      if (this.save.bonusDay10Completed) return false;
      this.save.bonusDay10Completed = true;
      this.save.unlockedVips = ['teacher', 'principal', 'star', 'president'];
      this.addCash(1200);
      this.persist();
      return true;
    }

    spendCash(amount) {
      if (this.save.cash < amount) return false;
      this.save.cash -= amount;
      this.persist();
      return true;
    }

    addCash(amount) {
      this.save.cash += Math.max(0, Math.round(amount));
      this.persist();
    }

    updateProtagonist(patch) {
      this.save.protagonist = { ...this.save.protagonist, ...patch };
      this.persist();
    }

    completeCharacterCreation() {
      this.save.characterCreated = true;
      this.persist();
    }
  }

  window.WokDiner.State = new GameStateManager();
})();
