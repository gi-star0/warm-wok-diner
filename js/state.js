(function () {
  window.WokDiner = window.WokDiner || {};

  const SAVE_KEY = 'warm_wok_diner_save_v1';

  function createDefaultSave() {
    return {
      night: 1,
      cash: 150,
      unlockedRecipes: ['scallion_beef', 'shacha_spinach', 'caipu_egg'],
      wokLevel: 1,
      burnerLevel: 1,
      unlockedDecor: [],
      activeDecor: [],
      unlockedHelpers: ['akai'],
      unlockedOutfits: {
        chef: ['chef_classic'],
        akai: ['akai_tee'],
        xiaozhen: ['xz_uniform']
      },
      equippedOutfits: {
        chef: 'chef_classic',
        akai: 'akai_tee',
        xiaozhen: 'xz_uniform'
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
      tutorialDone: false,
      characterCreated: false,
      protagonist: {
        gender: 'female',
        hairStyle: 'ponytail',
        hairColor: '#543522',
        top: 'top_undershirt',
        bottom: 'bot_denim',
        accessory: 'acc_headband'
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

  class GameStateManager {
    constructor() {
      this.save = this.load();
      this.evening = this.createEveningStats();
    }

    createEveningStats() {
      return {
        servedCount: 0,
        baseEarned: 0,
        tipsEarned: 0,
        dishesCooked: [], // { recipeId, tier, customerName }
        newFeedbacks: []  // regularId list triggered tonight
      };
    }

    resetEveningStats() {
      this.evening = this.createEveningStats();
    }

    load() {
      try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return createDefaultSave();
        const parsed = JSON.parse(raw);
        const def = createDefaultSave();
        return {
          ...def,
          ...parsed,
          unlockedOutfits: { ...def.unlockedOutfits, ...(parsed.unlockedOutfits || {}) },
          equippedOutfits: { ...def.equippedOutfits, ...(parsed.equippedOutfits || {}) },
          signboard: { ...def.signboard, ...(parsed.signboard || {}) },
          regulars: { ...def.regulars, ...(parsed.regulars || {}) },
          protagonist: { ...def.protagonist, ...(parsed.protagonist || {}) },
          audio: { ...def.audio, ...(parsed.audio || {}) }
        };
      } catch (e) {
        return createDefaultSave();
      }
    }

    persist() {
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
      } catch (e) {
        // 忽略無痕模式儲存限制
      }
    }

    resetAll() {
      this.save = createDefaultSave();
      this.resetEveningStats();
      this.persist();
    }

    getGuestsPerNight() {
      // 節奏忙中有序：第一晚 4 位、第二晚 5 位、第三晚起每晚 6 位
      if (this.save.night === 1) return 4;
      if (this.save.night === 2) return 5;
      return 6;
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
      if (tier === 'perfect' || tier === 'good') {
        reg.satisfied += tier === 'perfect' ? 1 : 0.7;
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
