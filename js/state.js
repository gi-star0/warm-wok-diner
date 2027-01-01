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
      gems: 3,
      unlockedRecipes: ['scallion_beef'],
      wokLevel: 1,
      burnerLevel: 1,
      unlockedDecor: [],
      activeDecor: [],
      unlockedDiamondItems: [],
      activeDiamondItems: [],
      unlockedKitchenUIs: ['classic'],
      activeKitchenUI: 'classic',
      unlockedThemes: ['classic'],
      unlockedShopParts: {
        classic: [...ALL_PART_IDS],
        girly: [],
        minimal: [],
        industrial: []
      },
      completedSets: [],
      activeDiningScene: 'classic',
      unlockedProtagHairs: ['classic', 'short', 'curl'],
      unlockedProtagTops: ['classic', 'floral', 'craft'],
      unlockedProtagAccessories: ['classic', 'cap', 'towel'],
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
        name: '暖心快炒店',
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
      stats: {
        totalServed: 0,
        totalPerfect: 0,
        currentStreak: 0,
        maxStreak: 0,
        totalPartsBought: 0,
        cleanNights: 0
      },
      quests: {
        claimedMilestones: [],
        dailyNight: 1,
        dailyClaimed: []
      },
      pass: {
        claimed: []
      },
      bonusDay10Completed: false,
      unlockedVips: [],
      vipVisits: {},
      unlockedVipStories: {},
      exp: 0,
      level: 1,
      dailySpecialId: null,
      claimedLevelRewards: [],
      completedChapters: [],
      completedWorries: [],
      inspirationShards: 0,
      weeklyPinballCompletedWeeks: [],
      latestWeeklyRecipeId: null,
      tutorialDone: false,
      introWatched: false,
      day1UncleDone: false,
      day1RestMonologueDone: false,
      characterCreated: false,
      protagonist: {
        gender: 'female',
        hairStyle: 'classic',
        hairColor: '#543522',
        top: 'classic',
        accessory: 'classic',
        expression: 'classic'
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
    ['minimal', 'industrial', 'girly'].forEach((tid) => {
      if (ALL_PART_IDS.every((pid) => unlockedShopParts[tid].includes(pid))) {
        completedSets.push(tid);
        unlockedProtagTops.push('set_' + tid);
      }
    });
    const validPaidTops = [
      'outfit_yukata_cream', 'outfit_cafe_vest', 'outfit_diner_stripe',
      'outfit_kimono_red', 'outfit_knit_cardigan', 'outfit_street_denim'
    ];
    if (Array.isArray(parsed.unlockedProtagTops)) {
      parsed.unlockedProtagTops.forEach((tid) => {
        if (validPaidTops.includes(tid) && !unlockedProtagTops.includes(tid)) unlockedProtagTops.push(tid);
      });
    }
    const baseHairs = ['classic', 'short', 'curl'];
    const validPaidHairs = [
      'yukata_cream', 'cafe_vest', 'diner_stripe',
      'kimono_red', 'knit_cardigan', 'street_denim'
    ];
    const unlockedProtagHairs = [...baseHairs];
    if (Array.isArray(parsed.unlockedProtagHairs)) {
      parsed.unlockedProtagHairs.forEach((hid) => {
        if (validPaidHairs.includes(hid) && !unlockedProtagHairs.includes(hid)) unlockedProtagHairs.push(hid);
      });
    }
    const baseAccs = ['classic', 'cap', 'towel'];
    const validPaidAccs = [
      'prop_yukata_cream', 'prop_cafe_vest', 'prop_diner_stripe',
      'prop_kimono_red', 'prop_knit_cardigan', 'prop_street_denim'
    ];
    const unlockedProtagAccessories = [...baseAccs];
    if (Array.isArray(parsed.unlockedProtagAccessories)) {
      parsed.unlockedProtagAccessories.forEach((aid) => {
        if (validPaidAccs.includes(aid) && !unlockedProtagAccessories.includes(aid)) unlockedProtagAccessories.push(aid);
      });
    }

    // 外場大場景必須該風格 13/13 全部集齊才可套用
    let activeDiningScene = parsed.activeDiningScene || 'classic';
    if (activeDiningScene !== 'classic' && !completedSets.includes(activeDiningScene)) {
      activeDiningScene = 'classic';
    }

    const totalPartsBought = ['minimal', 'industrial', 'girly'].reduce((acc, tid) => acc + unlockedShopParts[tid].length, 0);
    const stats = { ...def.stats, ...(parsed.stats || {}) };
    stats.totalPartsBought = Math.max(stats.totalPartsBought || 0, totalPartsBought);

    const quests = {
      claimedMilestones: Array.isArray(parsed.quests && parsed.quests.claimedMilestones) ? parsed.quests.claimedMilestones : [],
      dailyNight: (parsed.quests && parsed.quests.dailyNight) || parsed.night || 1,
      dailyClaimed: Array.isArray(parsed.quests && parsed.quests.dailyClaimed) ? parsed.quests.dailyClaimed : []
    };

    const merged = {
      ...def,
      ...parsed,
      gems: typeof parsed.gems === 'number' && !isNaN(parsed.gems) ? Math.max(0, Math.round(parsed.gems)) : def.gems,
      unlockedDiamondItems: Array.isArray(parsed.unlockedDiamondItems) ? parsed.unlockedDiamondItems : [],
      activeDiamondItems: Array.isArray(parsed.activeDiamondItems) ? parsed.activeDiamondItems : [],
      unlockedKitchenUIs: Array.isArray(parsed.unlockedKitchenUIs)
        ? (parsed.unlockedKitchenUIs.includes('classic') ? parsed.unlockedKitchenUIs : ['classic', ...parsed.unlockedKitchenUIs])
        : ['classic'],
      activeKitchenUI: (parsed.activeKitchenUI && Array.isArray(parsed.unlockedKitchenUIs) && parsed.unlockedKitchenUIs.includes(parsed.activeKitchenUI))
        ? parsed.activeKitchenUI
        : 'classic',
      unlockedOutfits: { ...def.unlockedOutfits, ...(parsed.unlockedOutfits || {}) },
      equippedOutfits: { ...def.equippedOutfits, ...(parsed.equippedOutfits || {}) },
      signboard: (() => {
        const sb = { ...def.signboard, ...(parsed.signboard || {}) };
        if (sb.name === '阿暖深夜快炒' || sb.name === '阿暖快炒') sb.name = '暖心快炒店';
        return sb;
      })(),
      unlockedShopParts,
      completedSets,
      activeDiningScene,
      unlockedProtagHairs,
      unlockedProtagTops,
      unlockedProtagAccessories,
      shopStyle,
      stats,
      quests,
      pass: {
        claimed: Array.isArray(parsed.pass && parsed.pass.claimed) ? parsed.pass.claimed : []
      },
      claimedLevelRewards: Array.isArray(parsed.claimedLevelRewards) ? parsed.claimedLevelRewards : [],
      completedChapters: Array.isArray(parsed.completedChapters) ? parsed.completedChapters : (parsed.bonusDay10Completed ? [10] : []),
      completedWorries: Array.isArray(parsed.completedWorries) ? parsed.completedWorries : [],
      vipVisits: (parsed.vipVisits && typeof parsed.vipVisits === 'object') ? { ...parsed.vipVisits } : {},
      unlockedVipStories: (parsed.unlockedVipStories && typeof parsed.unlockedVipStories === 'object') ? { ...parsed.unlockedVipStories } : {},
      introWatched: typeof parsed.introWatched === 'boolean' ? parsed.introWatched : Boolean(parsed.characterCreated),
      day1UncleDone: typeof parsed.day1UncleDone === 'boolean' ? parsed.day1UncleDone : ((parsed.night || 1) > 1),
      day1RestMonologueDone: typeof parsed.day1RestMonologueDone === 'boolean' ? parsed.day1RestMonologueDone : ((parsed.night || 1) > 1),
      inspirationShards: typeof parsed.inspirationShards === 'number' && !isNaN(parsed.inspirationShards) ? Math.max(0, Math.round(parsed.inspirationShards)) : 0,
      dailySpecialId: parsed.dailySpecialId || null,
      weeklyPinballCompletedWeeks: Array.isArray(parsed.weeklyPinballCompletedWeeks) ? parsed.weeklyPinballCompletedWeeks : [],
      latestWeeklyRecipeId: parsed.latestWeeklyRecipeId || null,
      regulars: { ...def.regulars, ...(parsed.regulars || {}) },
      protagonist: { ...def.protagonist, ...(parsed.protagonist || {}) },
      audio: { ...def.audio, ...(parsed.audio || {}) }
    };

    // 全面統一為女店長角色（舊男老闆存檔無痛轉為女店長經典髮型）
    const p = merged.protagonist;
    p.gender = 'female';
    if (!unlockedProtagHairs.includes(p.hairStyle)) p.hairStyle = 'classic';
    if (!['#543522', '#1c1917', '#9a3412'].includes(p.hairColor)) p.hairColor = '#543522';
    if (!unlockedProtagTops.includes(p.top)) p.top = 'classic';
    if (!unlockedProtagAccessories.includes(p.accessory)) p.accessory = 'classic';
    if (!['classic', 'happy', 'effort', 'sad'].includes(p.expression)) p.expression = 'classic';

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

    // 舊存檔無痛換算起始 EXP 與等級
    if (typeof parsed.exp !== 'number' || typeof parsed.level !== 'number') {
      const legacyExp = ((stats.totalServed || 0) * 12) + ((stats.totalPerfect || 0) * 10) + Math.max(0, (merged.night || 1) - 1) * 35;
      let lv = 1;
      let rem = legacyExp;
      while (rem >= 40 + (lv - 1) * 12 && lv < 60) {
        rem -= 40 + (lv - 1) * 12;
        lv += 1;
      }
      merged.level = lv;
      merged.exp = rem;
    } else {
      merged.level = Math.max(1, Math.round(parsed.level));
      merged.exp = Math.max(0, Math.round(parsed.exp));
    }
    if (merged.dailySpecialId && !merged.unlockedRecipes.includes(merged.dailySpecialId)) {
      merged.dailySpecialId = null;
    }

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
        startLevel: (this.save && this.save.level) || 1,
        startExp: (this.save && this.save.exp) || 0,
        expEarned: 0,
        levelUpTo: null,
        settlementAnimPlayed: false,
        dishesCooked: [],
        newFeedbacks: []
      };
    }

    resetEveningStats() {
      this.evening = this.createEveningStats();
      this.evening.startLevel = this.save.level || 1;
      this.evening.startExp = this.save.exp || 0;
      if (this.save.quests.dailyNight !== this.save.night) {
        this.save.quests.dailyNight = this.save.night;
        this.save.quests.dailyClaimed = [];
        this.persist();
      }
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
      // 鑽石限定特區增益
      if (Data.DIAMOND_DECOR_SLOTS) {
        (this.save.activeDiamondItems || []).forEach((id) => {
          const d = Data.DIAMOND_DECOR_SLOTS.find((x) => x.id === id);
          if (!d || !d.buff) return;
          buffs.tipBonus += d.buff.tipBonus || 0;
          buffs.patienceBonus += d.buff.patienceBonus || 0;
        });
      }
      // 鑽石專屬內場 UI 造型增益
      if (Data.KITCHEN_UI_SKINS && this.save.activeKitchenUI) {
        const kui = Data.KITCHEN_UI_SKINS.find((x) => x.id === this.save.activeKitchenUI);
        if (kui && kui.buff) {
          buffs.tipBonus += kui.buff.tipBonus || 0;
          buffs.patienceBonus += kui.buff.patienceBonus || 0;
          buffs.burnSlow += kui.buff.burnSlow || 0;
        }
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
      this.save.stats.totalPartsBought = (this.save.stats.totalPartsBought || 0) + 1;

      let setCompleted = false;
      let rewardTop = null;
      const prog = this.getThemeProgress(themeId);
      if (prog.completed && !this.save.completedSets.includes(themeId)) {
        this.save.completedSets.push(themeId);
        const topId = 'set_' + themeId;
        if (!this.save.unlockedProtagTops.includes(topId)) {
          this.save.unlockedProtagTops.push(topId);
        }
        // 13/13 集齊自動切換解鎖專屬手繪外場大場景！
        this.save.activeDiningScene = themeId;
        rewardTop = (Data.PROTAGONIST_CUSTOMIZATION.tops || []).find((t) => t.id === topId) || null;
        setCompleted = true;
      }

      this.persist();
      return { ok: true, setCompleted, rewardTop, price };
    }

    setActiveDiningScene(themeId) {
      if (themeId === 'classic' || (this.save.completedSets || []).includes(themeId)) {
        this.save.activeDiningScene = themeId;
        this.persist();
        return true;
      }
      return false;
    }

    buyProtagPart(cat, id, cost) {
      const keyMap = {
        hairStyle: 'unlockedProtagHairs',
        top: 'unlockedProtagTops',
        accessory: 'unlockedProtagAccessories'
      };
      const arrKey = keyMap[cat];
      if (!arrKey) return false;
      if (!Array.isArray(this.save[arrKey])) this.save[arrKey] = [];
      if (this.save[arrKey].includes(id)) {
        this.save.protagonist[cat] = id;
        this.persist();
        return true;
      }
      const price = Math.max(0, Math.round(cost || 0));
      if (!this.spendCash(price)) return false;
      this.save[arrKey].push(id);
      this.save.protagonist[cat] = id;
      this.persist();
      return true;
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

    // ===== 雙貨幣：鑽石 & 兌換 & 鑽石特區 =====
    addGems(amount) {
      const add = Math.round(amount || 0);
      this.save.gems = Math.max(0, (this.save.gems || 0) + add);
      this.persist();
    }

    spendGems(amount) {
      if ((this.save.gems || 0) < amount) return false;
      this.save.gems -= amount;
      this.persist();
      return true;
    }

    exchangeGemsForCash(packId) {
      const pack = (window.WokDiner.Data.DIAMOND_EXCHANGES || []).find((p) => p.id === packId);
      if (!pack || !this.spendGems(pack.gems)) return null;
      this.addCash(pack.cash);
      return pack;
    }

    buyDiamondSlot(slotId) {
      const slot = (window.WokDiner.Data.DIAMOND_DECOR_SLOTS || []).find((x) => x.id === slotId);
      if (!slot || this.save.unlockedDiamondItems.includes(slotId)) return false;
      if (!this.spendGems(slot.gemCost)) return false;
      this.save.unlockedDiamondItems.push(slotId);
      this.save.activeDiamondItems.push(slotId);
      this.persist();
      return true;
    }

    toggleDiamondSlot(slotId) {
      if (!this.save.unlockedDiamondItems.includes(slotId)) return false;
      const idx = this.save.activeDiamondItems.indexOf(slotId);
      if (idx >= 0) this.save.activeDiamondItems.splice(idx, 1);
      else this.save.activeDiamondItems.push(slotId);
      this.persist();
      return true;
    }

    buyKitchenUI(skinId) {
      const skin = (window.WokDiner.Data.KITCHEN_UI_SKINS || []).find((x) => x.id === skinId);
      if (!skin || skin.gemCost <= 0) return false;
      if (!Array.isArray(this.save.unlockedKitchenUIs)) this.save.unlockedKitchenUIs = ['classic'];
      if (this.save.unlockedKitchenUIs.includes(skinId)) return false;
      if (!this.spendGems(skin.gemCost)) return false;
      this.save.unlockedKitchenUIs.push(skinId);
      this.save.activeKitchenUI = skinId;
      this.persist();
      return true;
    }

    equipKitchenUI(skinId) {
      if (!Array.isArray(this.save.unlockedKitchenUIs)) this.save.unlockedKitchenUIs = ['classic'];
      if (!this.save.unlockedKitchenUIs.includes(skinId)) return false;
      this.save.activeKitchenUI = skinId;
      this.persist();
      return true;
    }

    // ===== 完美連擊統計（每 5 連擊獎勵稀有 💎 +1） & 待辦任務系統 =====
    recordDishOutcome(tier) {
      const st = this.save.stats;
      st.totalServed = (st.totalServed || 0) + 1;
      let streakGemBonus = 0;
      if (tier === 'perfect') {
        st.totalPerfect = (st.totalPerfect || 0) + 1;
        st.currentStreak = (st.currentStreak || 0) + 1;
        if (st.currentStreak > (st.maxStreak || 0)) st.maxStreak = st.currentStreak;
        if (st.currentStreak > 0 && st.currentStreak % 5 === 0) {
          streakGemBonus = 1;
          this.addGems(streakGemBonus);
        }
      } else {
        st.currentStreak = 0;
      }
      this.persist();
      return { streakGemBonus, currentStreak: st.currentStreak };
    }

    _getMetricValue(metric) {
      const ev = this.evening;
      const st = this.save.stats || {};
      const Data = window.WokDiner.Data;
      if (metric === 'eveningServed') return ev.servedCount || 0;
      if (metric === 'eveningPerfect') return ev.perfectCount || 0;
      if (metric === 'eveningClean') return (ev.servedCount > 0 && ev.lostCount === 0) ? 1 : 0;
      if (metric === 'eveningCleanPerfect') return (ev.servedCount >= 2 && ev.lostCount === 0 && (ev.perfectCount || 0) >= 2) ? 1 : 0;
      if (metric === 'maxStreak') return st.maxStreak || 0;
      if (metric === 'totalPartsBought') return st.totalPartsBought || 0;
      if (metric === 'completedSetsCount') return (this.save.completedSets || []).length;
      if (metric === 'hiddenUnlocked') {
        return this.save.unlockedRecipes.filter((rid) => {
          const r = Data.getRecipe(rid);
          return r && r.unlockType === 'hidden';
        }).length;
      }
      return 0;
    }

    getQuestsStatus() {
      const Data = window.WokDiner.Data;
      if (this.save.quests.dailyNight !== this.save.night) {
        this.save.quests.dailyNight = this.save.night;
        this.save.quests.dailyClaimed = [];
      }
      const daily = (Data.DAILY_QUESTS || []).map((q) => {
        const val = this._getMetricValue(q.metric);
        const claimed = this.save.quests.dailyClaimed.includes(q.id);
        return { ...q, value: Math.min(q.target, val), ready: val >= q.target && !claimed, claimed };
      });
      const milestone = (Data.MILESTONE_QUESTS || []).map((q) => {
        const val = this._getMetricValue(q.metric);
        const claimed = this.save.quests.claimedMilestones.includes(q.id);
        return { ...q, value: Math.min(q.target, val), ready: val >= q.target && !claimed, claimed };
      });
      return { daily, milestone };
    }

    hasUnclaimedQuests() {
      const { daily } = this.getQuestsStatus();
      return daily.some((q) => q.ready);
    }

    // ===== 通行證里程碑（裝潢 & 手藝 雙軌道） =====
    getPassPoints() {
      const st = this.save.stats || {};
      const Data = window.WokDiner.Data;
      const bonusRecipes = this.save.unlockedRecipes.filter((rid) => {
        const r = Data.getRecipe(rid);
        return r && (r.unlockType === 'hidden' || r.unlockType === 'weekly' || r.unlockType === 'story');
      }).length;
      const setsDone = (this.save.completedSets || []).length;
      return (st.totalServed || 0) * 3
        + (st.totalPerfect || 0) * 5
        + (st.totalPartsBought || 0) * 15
        + setsDone * 40
        + bonusRecipes * 20
        + Math.max(0, (this.save.night || 1) - 1) * 4;
    }

    getPassStatus() {
      const Data = window.WokDiner.Data;
      const tiers = Data.PASS_TIERS || [];
      const claimedList = (this.save.pass && Array.isArray(this.save.pass.claimed)) ? this.save.pass.claimed : [];
      const points = this.getPassPoints();

      let level = 0;
      let nextTarget = tiers.length ? tiers[0].pt : 35;
      for (const t of tiers) {
        if (points >= t.pt) level = t.level;
        else { nextTarget = t.pt; break; }
      }
      if (tiers.length && level >= tiers[tiers.length - 1].level) {
        nextTarget = tiers[tiers.length - 1].pt;
      }

      let claimableCount = 0;
      const decorated = tiers.map((t) => {
        const unlocked = points >= t.pt;
        const dClaimed = claimedList.includes(t.decor.id);
        const cClaimed = claimedList.includes(t.craft.id);
        const dReady = unlocked && !dClaimed;
        const cReady = unlocked && !cClaimed;
        if (dReady) claimableCount += 1;
        if (cReady) claimableCount += 1;
        return {
          ...t,
          unlocked,
          decor: { ...t.decor, unlocked, claimed: dClaimed, ready: dReady },
          craft: { ...t.craft, unlocked, claimed: cClaimed, ready: cReady }
        };
      });

      return { points, level, nextTarget, maxPt: tiers.length ? tiers[tiers.length - 1].pt : 210, tiers: decorated, claimableCount };
    }

    hasUnclaimedPassRewards() {
      return this.hasUnclaimedLevelRewards();
    }

    // ===== 主理人經驗等級（EXP / LV）與 3 個輕量體感技能 =====
    expForLevel(lv) {
      return 40 + (Math.max(1, lv) - 1) * 12;
    }

    addExp(amount) {
      const add = Math.max(0, Math.round(amount || 0));
      if (add <= 0) return { leveledUp: false, oldLevel: this.save.level || 1, newLevel: this.save.level || 1, exp: this.save.exp || 0 };
      const oldLevel = this.save.level || 1;
      let lv = oldLevel;
      let curExp = (this.save.exp || 0) + add;
      while (curExp >= this.expForLevel(lv) && lv < 99) {
        curExp -= this.expForLevel(lv);
        lv += 1;
      }
      this.save.level = lv;
      this.save.exp = curExp;
      this.evening.expEarned = (this.evening.expEarned || 0) + add;
      const leveledUp = lv > oldLevel;
      if (leveledUp) {
        this.evening.levelUpTo = lv;
      }
      this.persist();
      return { leveledUp, oldLevel, newLevel: lv, exp: curExp };
    }

    hasSkill(lv) {
      return (this.save.level || 1) >= lv;
    }

    setDailySpecial(recipeId) {
      if (!this.hasSkill(20)) return false;
      if (recipeId && !this.save.unlockedRecipes.includes(recipeId)) return false;
      this.save.dailySpecialId = recipeId || null;
      this.persist();
      return true;
    }

    getLevelStatus() {
      const Data = window.WokDiner.Data;
      const lv = this.save.level || 1;
      const exp = this.save.exp || 0;
      const need = this.expForLevel(lv);
      const claimed = Array.isArray(this.save.claimedLevelRewards) ? this.save.claimedLevelRewards : [];
      const skills = (Data.LEVEL_SKILLS || []).map((s) => ({
        ...s,
        unlocked: lv >= s.level
      }));
      let claimableCount = 0;
      const rewards = (Data.LEVEL_REWARDS || []).map((r) => {
        const isClaimed = claimed.includes(r.level);
        const unlocked = lv >= r.level;
        const ready = unlocked && !isClaimed;
        if (ready) claimableCount += 1;
        return { ...r, unlocked, claimed: isClaimed, ready };
      });
      return {
        level: lv,
        exp,
        need,
        pct: Math.min(100, Math.round((exp / Math.max(1, need)) * 100)),
        skills,
        rewards,
        claimableCount,
        dailySpecialId: this.save.dailySpecialId || null
      };
    }

    hasUnclaimedLevelRewards() {
      return this.getLevelStatus().claimableCount > 0;
    }

    claimLevelReward(targetLv) {
      const Data = window.WokDiner.Data;
      const lvNum = Number(targetLv);
      const item = (Data.LEVEL_REWARDS || []).find((r) => r.level === lvNum);
      if (!item || (this.save.level || 1) < lvNum) return null;
      if (!Array.isArray(this.save.claimedLevelRewards)) this.save.claimedLevelRewards = [];
      if (this.save.claimedLevelRewards.includes(lvNum)) return null;
      this.save.claimedLevelRewards.push(lvNum);
      if (item.coin > 0) this.addCash(item.coin);
      if (item.gem > 0) this.addGems(item.gem);
      this.persist();
      return item;
    }

    claimAllLevelRewards() {
      const st = this.getLevelStatus();
      let count = 0;
      let totalCoin = 0;
      let totalGem = 0;
      for (const r of st.rewards) {
        if (r.ready) {
          this.claimLevelReward(r.level);
          count += 1;
          totalCoin += r.coin || 0;
          totalGem += r.gem || 0;
        }
      }
      return { count, totalCoin, totalGem };
    }

    // ===== 10/20/30 天篇章故事觸發器 =====
    getPendingChapter() {
      const Data = window.WokDiner.Data;
      const chapters = Data.CHAPTER_STORIES || {};
      const n = this.save.night || 1;
      if (!chapters[n]) return null;
      const done = Array.isArray(this.save.completedChapters) ? this.save.completedChapters : [];
      if (n === 10 && this.save.bonusDay10Completed) return null;
      return done.includes(n) ? null : { night: n, ...chapters[n] };
    }

    getActiveStoryNight(nightOpt) {
      const Data = window.WokDiner.Data;
      const chapters = Data.CHAPTER_STORIES || {};
      const n = nightOpt || this.save.night || 1;
      const ch = chapters[n];
      if (!ch || !ch.isStoryNight) return null;
      const done = Array.isArray(this.save.completedChapters) ? this.save.completedChapters : [];
      if (n === 10 && this.save.bonusDay10Completed) return null;
      return done.includes(n) ? null : { night: n, ...ch };
    }

    unlockRecipeById(recipeId) {
      const Data = window.WokDiner.Data;
      const r = Data.getRecipe(recipeId);
      if (!r) return null;
      if (!Array.isArray(this.save.unlockedRecipes)) this.save.unlockedRecipes = [];
      if (!this.save.unlockedRecipes.includes(recipeId)) {
        this.save.unlockedRecipes.push(recipeId);
        this.persist();
      }
      return r;
    }

    completeChapter(night) {
      const Data = window.WokDiner.Data;
      const n = Number(night);
      const ch = (Data.CHAPTER_STORIES || {})[n];
      if (!Array.isArray(this.save.completedChapters)) this.save.completedChapters = [];
      if (this.save.completedChapters.includes(n)) return false;
      this.save.completedChapters.push(n);
      if (n === 10) this.save.bonusDay10Completed = true;
      if (ch) {
        if (!Array.isArray(this.save.unlockedVips)) this.save.unlockedVips = [];
        (ch.unlockVips || []).forEach((vid) => {
          if (!this.save.unlockedVips.includes(vid)) this.save.unlockedVips.push(vid);
        });
        if (!Array.isArray(this.save.unlockedRecipes)) this.save.unlockedRecipes = [];
        (ch.unlockRecipes || []).forEach((rid) => {
          if (!this.save.unlockedRecipes.includes(rid)) this.save.unlockedRecipes.push(rid);
        });
        if (ch.rewardCash) this.addCash(ch.rewardCash);
        if (ch.rewardGems) this.addGems(ch.rewardGems);
        if (ch.rewardExp) this.addExp(ch.rewardExp);
      }
      this.persist();
      return true;
    }

    // ===== 每 30 天（每月）特殊顧客煩惱聊天 & 靈感碎片 =====
    getPendingWorry() {
      const Data = window.WokDiner.Data;
      const list = Data.WORRY_EVENTS || [];
      if (!list.length) return null;
      const n = this.save.night || 1;
      if (n < 30) return null;
      const cycleKey = `${Math.floor(n / 30)}`;
      const done = Array.isArray(this.save.completedWorries) ? this.save.completedWorries : [];
      if (done.includes(cycleKey)) return null;
      const idx = (Math.floor(n / 30) - 1) % list.length;
      return { ...list[idx], cycleKey };
    }

    completeWorry(worryObj) {
      if (!worryObj) return null;
      if (!Array.isArray(this.save.completedWorries)) this.save.completedWorries = [];
      const key = worryObj.cycleKey || worryObj.id;
      if (!this.save.completedWorries.includes(key)) {
        this.save.completedWorries.push(key);
      }
      const shards = worryObj.rewardShards || 3;
      const exp = worryObj.rewardExp || 150;
      const gems = worryObj.rewardGems || 2;
      this.addInspirationShards(shards);
      this.addExp(exp);
      this.addGems(gems);
      this.persist();
      return { shards, exp, gems };
    }

    addInspirationShards(amount) {
      this.save.inspirationShards = Math.max(0, (this.save.inspirationShards || 0) + Math.round(amount || 0));
      this.persist();
    }

    unlockRecipeWithShards(recipeId, cost) {
      const need = cost || 3;
      if (this.save.unlockedRecipes.includes(recipeId)) return false;
      if ((this.save.inspirationShards || 0) < need) return false;
      this.save.inspirationShards -= need;
      this.save.unlockedRecipes.push(recipeId);
      this.persist();
      return true;
    }

    claimPassReward(rewardId) {
      const status = this.getPassStatus();
      let target = null;
      for (const t of status.tiers) {
        if (t.decor.id === rewardId && t.decor.ready) target = t.decor;
        if (t.craft.id === rewardId && t.craft.ready) target = t.craft;
      }
      if (!target) return null;
      if (!this.save.pass) this.save.pass = { claimed: [] };
      this.save.pass.claimed.push(target.id);
      if (target.coin > 0) this.addCash(target.coin);
      if (target.gem > 0) this.addGems(target.gem);
      this.persist();
      return target;
    }

    claimAllPassRewards() {
      const status = this.getPassStatus();
      if (!this.save.pass) this.save.pass = { claimed: [] };
      let totalCoin = 0, totalGem = 0, count = 0;
      for (const t of status.tiers) {
        if (t.decor.ready) {
          this.save.pass.claimed.push(t.decor.id);
          totalCoin += t.decor.coin || 0;
          totalGem += t.decor.gem || 0;
          count += 1;
        }
        if (t.craft.ready) {
          this.save.pass.claimed.push(t.craft.id);
          totalCoin += t.craft.coin || 0;
          totalGem += t.craft.gem || 0;
          count += 1;
        }
      }
      if (count > 0) {
        if (totalCoin > 0) this.addCash(totalCoin);
        if (totalGem > 0) this.addGems(totalGem);
        this.persist();
      }
      return { count, totalCoin, totalGem };
    }

    claimQuest(kind, id) {
      const { daily, milestone } = this.getQuestsStatus();
      const list = kind === 'daily' ? daily : milestone;
      const q = list.find((x) => x.id === id);
      if (!q || !q.ready) return null;
      if (kind === 'daily') this.save.quests.dailyClaimed.push(id);
      else this.save.quests.claimedMilestones.push(id);
      this.addCash(q.coinReward);
      this.addGems(q.gemReward);
      this.persist();
      return q;
    }

    getTonightEvent(nightOpt) {
      const n = nightOpt || this.save.night;
      if (this.getActiveStoryNight(n)) return null;
      return window.WokDiner.Data.getNightEvent ? window.WokDiner.Data.getNightEvent(n) : null;
    }

    isBonusDay10() {
      return Boolean(this.getActiveStoryNight(10));
    }

    getDifficultyConfig(nightOpt) {
      const n = nightOpt || this.save.night;
      const decor = this.getActiveDecorBuffs();
      const storyCh = this.getActiveStoryNight(n);
      const ev = storyCh ? null : this.getTonightEvent(n);
      const patBonus = decor.patienceBonus + (ev ? (ev.patienceBonus || 0) : 0);

      if (storyCh && Array.isArray(storyCh.storyGuests)) {
        return {
          guests: storyCh.storyGuests.length,
          spawnMin: 0.55,
          spawnMax: 0.9,
          perfectMin: 0.54,
          perfectMax: 0.86,
          cookSpeed: 1.05,
          patienceSeconds: 75 + Math.max(0, decor.patienceBonus),
          isBonus: true,
          isStoryNight: true,
          storyDay: n,
          event: null
        };
      }
      if (n === 1) {
        return {
          guests: 3, spawnMin: 7.2, spawnMax: 9.2, perfectMin: 0.52, perfectMax: 0.86,
          cookSpeed: 1.0, patienceSeconds: 68 + patBonus, isBonus: false, event: null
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
      return this.save.unlockedRecipes.map((id) => Data.getRecipe(id)).filter(Boolean);
    }

    // 依營業天數逐一自動解鎖菜譜（第 2 天沙茶空心菜、第 3 天古早味菜脯蛋）
    checkDailyRecipeUnlocks() {
      const Data = window.WokDiner.Data;
      const n = this.save.night || 1;
      const newlyUnlocked = [];
      (Data.RECIPES || []).forEach((r) => {
        if (r.unlockType === 'day' && (r.unlockDay || 99) <= n && !this.save.unlockedRecipes.includes(r.id)) {
          this.save.unlockedRecipes.push(r.id);
          newlyUnlocked.push(r);
        }
      });
      if (newlyUnlocked.length > 0) this.persist();
      return newlyUnlocked;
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
        if (!this.evening.newFeedbacks.includes(customerId)) this.evening.newFeedbacks.push(customerId);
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
      return this.completeChapter(10);
    }

    // ===== 每週（滿 7 晚）古早味夜市彈珠台 & 每週新菜色 =====
    getPendingPinballWeek() {
      const n = this.save.night || 1;
      if (n < 7 || n % 7 !== 0) return null;
      const week = Math.floor(n / 7);
      const done = Array.isArray(this.save.weeklyPinballCompletedWeeks) ? this.save.weeklyPinballCompletedWeeks : [];
      return done.includes(week) ? null : week;
    }

    getNextPinballRecipe() {
      const Data = window.WokDiner.Data;
      const list = Data.getWeeklyRecipes ? Data.getWeeklyRecipes() : [];
      return list.find((r) => !this.save.unlockedRecipes.includes(r.id)) || null;
    }

    getNightsUntilNextPinball() {
      if (this.getPendingPinballWeek() !== null) return 0;
      const rem = (this.save.night || 1) % 7;
      return rem === 0 ? 7 : 7 - rem;
    }

    completeWeeklyPinball(weekNum) {
      if (!Array.isArray(this.save.weeklyPinballCompletedWeeks)) {
        this.save.weeklyPinballCompletedWeeks = [];
      }
      if (!this.save.weeklyPinballCompletedWeeks.includes(weekNum)) {
        this.save.weeklyPinballCompletedWeeks.push(weekNum);
      }
      const nextRecipe = this.getNextPinballRecipe();
      let bonusCash = 0;
      let bonusGems = 2;
      if (nextRecipe) {
        if (!this.save.unlockedRecipes.includes(nextRecipe.id)) {
          this.save.unlockedRecipes.push(nextRecipe.id);
        }
        this.save.latestWeeklyRecipeId = nextRecipe.id;
      } else {
        bonusCash = 1200;
        bonusGems = 3;
        this.addCash(bonusCash);
      }
      this.addGems(bonusGems);
      this.persist();
      return { recipe: nextRecipe, bonusCash, bonusGems };
    }

    spendCash(amount) {
      if (this.save.cash < amount) return false;
      this.save.cash -= amount;
      this.persist();
      return true;
    }

    // ===== 特別顧客專屬故事模式（金幣門票解鎖・僅限 8 位 VIP 顧客） =====
    recordVipVisit(customerId) {
      if (!customerId) return;
      if (!this.save.vipVisits || typeof this.save.vipVisits !== 'object') this.save.vipVisits = {};
      this.save.vipVisits[customerId] = (this.save.vipVisits[customerId] || 0) + 1;
      this.persist();
    }

    isVipMet(vipId) {
      if (!vipId) return false;
      const inPool = Array.isArray(this.save.unlockedVips) && this.save.unlockedVips.includes(vipId);
      const visits = (this.save.vipVisits && this.save.vipVisits[vipId]) || 0;
      return inPool || visits >= 1;
    }

    isChapterCompleted(dayNum) {
      const n = Number(dayNum);
      const done = Array.isArray(this.save.completedChapters) ? this.save.completedChapters : [];
      return done.includes(n) || (n === 10 && Boolean(this.save.bonusDay10Completed));
    }

    isVipRouteCompleted(vipId) {
      const Data = window.WokDiner.Data;
      const raw = (Data.VIP_STORY_CHAPTERS && Data.VIP_STORY_CHAPTERS[vipId]) || [];
      if (!raw.length) return false;
      const unlockedList = (this.save.unlockedVipStories && Array.isArray(this.save.unlockedVipStories[vipId]))
        ? this.save.unlockedVipStories[vipId]
        : [];
      return unlockedList.length >= raw.length;
    }

    getVipStoryStatus(vipId) {
      const Data = window.WokDiner.Data;
      const raw = (Data.VIP_STORY_CHAPTERS && Data.VIP_STORY_CHAPTERS[vipId]) || [];
      const meta = (Data.VIP_STORY_META && Data.VIP_STORY_META[vipId]) || { unlockAfterDay: 10, prerequisiteVip: null, order: 99, groupLabel: '', arcTag: '' };
      const unlockedList = (this.save.unlockedVipStories && Array.isArray(this.save.unlockedVipStories[vipId]))
        ? this.save.unlockedVipStories[vipId]
        : [];
      const met = this.isVipMet(vipId);
      const dayUnlocked = this.isChapterCompleted(meta.unlockAfterDay);
      const prereqMet = !meta.prerequisiteVip || this.isVipRouteCompleted(meta.prerequisiteVip);
      const prereqCust = meta.prerequisiteVip ? Data.getCustomer(meta.prerequisiteVip) : null;
      const selfCust = Data.getCustomer(vipId);
      const prereqName = prereqCust ? prereqCust.name : (meta.prerequisiteVip || '');
      const selfName = selfCust ? selfCust.name : vipId;
      const visits = (this.save.vipVisits && this.save.vipVisits[vipId]) || 0;
      const completed = raw.length > 0 && unlockedList.length >= raw.length;
      const chapters = raw.map((ch, idx) => {
        const chNum = idx + 1;
        const unlocked = unlockedList.includes(chNum);
        const prevUnlocked = chNum === 1 ? true : unlockedList.includes(chNum - 1);
        let lockedReason = '';
        if (!dayUnlocked) lockedReason = `需先完成第 ${meta.unlockAfterDay} 天特別故事夜`;
        else if (!prereqMet) lockedReason = `需先完整跑完【${prereqName}】路線全部 3 章，即可開啟${selfName}視角`;
        else if (!prevUnlocked) lockedReason = `請先解鎖第 ${chNum - 1} 章`;
        return {
          chNum,
          title: ch.title,
          cost: ch.cost,
          lines: ch.lines,
          unlocked,
          canUnlock: !unlocked && dayUnlocked && prereqMet && prevUnlocked,
          lockedReason
        };
      });
      return { met, dayUnlocked, prereqMet, meta, visits, completed, chapters };
    }

    getStoryCollectionSummary() {
      const Data = window.WokDiner.Data;
      const map = Data.VIP_STORY_CHAPTERS || {};
      let unlockedCount = 0;
      let totalCount = 0;
      Object.keys(map).forEach((vid) => {
        const list = map[vid] || [];
        totalCount += list.length;
        const own = (this.save.unlockedVipStories && Array.isArray(this.save.unlockedVipStories[vid]))
          ? this.save.unlockedVipStories[vid]
          : [];
        unlockedCount += own.length;
      });
      return { unlockedCount, totalCount, allCompleted: totalCount > 0 && unlockedCount >= totalCount };
    }

    unlockVipStoryChapter(vipId, chNum) {
      const st = this.getVipStoryStatus(vipId);
      const ch = st.chapters.find((c) => c.chNum === Number(chNum));
      if (!ch || ch.unlocked || !ch.canUnlock) return { ok: false, reason: 'locked' };
      if (!this.spendCash(ch.cost)) return { ok: false, reason: 'cash' };
      if (!this.save.unlockedVipStories || typeof this.save.unlockedVipStories !== 'object') {
        this.save.unlockedVipStories = {};
      }
      if (!Array.isArray(this.save.unlockedVipStories[vipId])) {
        this.save.unlockedVipStories[vipId] = [];
      }
      this.save.unlockedVipStories[vipId].push(ch.chNum);
      this.persist();
      return { ok: true, chapter: ch };
    }

    addCash(amount) {
      const add = Math.max(0, Math.round(amount || 0));
      this.save.cash += add;
      this.persist();
    }

    updateProtagonist(patch) {
      this.save.protagonist = { ...this.save.protagonist, ...patch, gender: 'female' };
      this.persist();
    }

    completeCharacterCreation() {
      this.save.characterCreated = true;
      this.persist();
    }
  }

  window.WokDiner.State = new GameStateManager();
})();
