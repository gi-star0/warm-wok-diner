(function () {
  window.WokDiner = window.WokDiner || {};

  // 10 道台味快炒料理（含 3 初始 + 3 採買解鎖 + 4 熟客回饋隱藏菜單）
  const RECIPES = [
    {
      id: 'scallion_beef',
      name: '蔥爆牛肉',
      price: 180,
      unlockType: 'initial',
      idealFire: 3, // 大火快炒
      targetToss: 3,
      cookTime: 11,
      tip: '中大火先將蒜末、蔥白爆到金黃飄香，牛肉下鍋大火快翻三次，起鍋前下翠綠蔥段最亮口！',
      plateColor: '#f3efe6',
      dishImg: './assets/food/dish_scallion_beef.png',
      steps: [
        { role: 'aroma', name: '蒜末蔥白', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5e1b9', shape: 'minced' },
        { role: 'main', name: '醃牛肉片', img: './assets/food/ing_beef.png', icon: '🥩', color: '#8f3026', cookedColor: '#5c2c1d', shape: 'slice' },
        { role: 'sauce', name: '醬油米酒', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#5b2814', shape: 'sauce', isLiquid: true, liquidColor: '#7a3316' },
        { role: 'garnish', name: '翠綠蔥段', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#3ea34b', shape: 'scallion' }
      ]
    },
    {
      id: 'shacha_spinach',
      name: '沙茶空心菜',
      price: 120,
      unlockType: 'day',
      unlockDay: 2,
      idealFire: 4, // 猛火鎖水脆口
      targetToss: 3,
      cookTime: 8.5,
      tip: '空心菜最怕火小出水！先小中火爆香蒜頭，轉猛火下空心菜與沙茶醬快速翻鍋三次馬上起鍋。',
      plateColor: '#eae3d3',
      dishImg: './assets/food/dish_garlic_spicy_spinach.png',
      steps: [
        { role: 'aroma', name: '拍碎蒜頭', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f7ead2', shape: 'minced' },
        { role: 'main', name: '青脆空心菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2f9e44', cookedColor: '#1f7a34', shape: 'leaf' },
        { role: 'sauce', name: '牛頭沙茶', img: './assets/food/ing_sauce.png', icon: '🫙', color: '#7a3f1d', shape: 'sauce', isLiquid: true, liquidColor: '#8d4820' },
        { role: 'garnish', name: '紅椒提色', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#e03e2d', shape: 'chili' }
      ]
    },
    {
      id: 'caipu_egg',
      name: '古早味菜脯蛋',
      price: 130,
      unlockType: 'day',
      unlockDay: 3,
      idealFire: 2, // 中火焦香不糊
      targetToss: 2,
      cookTime: 10.5,
      tip: '中火把老菜脯爆出鹹香，蛋液下鍋邊緣煎到金黃蓬鬆，輕巧翻兩下最古早味！',
      plateColor: '#f6ede0',
      dishImg: './assets/food/dish_basil_caipu_egg.png',
      steps: [
        { role: 'aroma', name: '老菜脯碎', img: './assets/food/ing_garlic.png', icon: '🫚', color: '#8d5b32', shape: 'diced' },
        { role: 'main', name: '金黃蛋液', img: './assets/food/ing_egg.png', icon: '🥚', color: '#facc15', cookedColor: '#eab308', shape: 'egg', isLiquid: true, liquidColor: '#fbbf24' },
        { role: 'sauce', name: '白胡椒醬油', img: './assets/food/ing_sauce.png', icon: '🧂', color: '#713f12', shape: 'sauce', isLiquid: true, liquidColor: '#854d1b' },
        { role: 'garnish', name: '細蔥花', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#4ade80', shape: 'scallion' }
      ]
    },
    {
      id: 'sanbei_chicken',
      name: '塔香三杯雞',
      price: 220,
      unlockType: 'shop',
      unlockCost: 380,
      unlockDesc: '進貨台灣黑麻油、紅標米酒與九層塔，解鎖經典台式下飯菜！',
      shortDesc: '麻油塔香・經典下飯',
      idealFire: 3,
      targetToss: 3,
      cookTime: 13,
      tip: '薑片蒜瓣要煸到邊緣捲起焦香，雞腿塊下鍋收乾三杯醬汁，最後撒九層塔翻出濃濃塔香。',
      plateColor: '#29221e',
      dishImg: './assets/food/dish_sanbei_chicken.png',
      steps: [
        { role: 'aroma', name: '老薑蒜瓣', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#e9c46a', shape: 'ginger' },
        { role: 'main', name: '切塊雞腿', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#e07a5f', cookedColor: '#9b4222', shape: 'chunk' },
        { role: 'sauce', name: '三杯醬汁', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#4a1d0b', shape: 'sauce', isLiquid: true, liquidColor: '#692a10' },
        { role: 'garnish', name: '九層塔葉', img: './assets/food/ing_basil.png', icon: '🌿', color: '#2b7a3d', shape: 'basil' }
      ]
    },
    {
      id: 'kungpao_chicken',
      name: '宮保花生雞丁',
      price: 210,
      unlockType: 'shop',
      unlockCost: 420,
      unlockDesc: '備妥燈籠乾辣椒、花椒與脆花生，炒出香麻帶甜的熱炒招牌！',
      shortDesc: '香麻脆花生・人氣招牌',
      idealFire: 3,
      targetToss: 4,
      cookTime: 11.5,
      tip: '乾辣椒切忌猛火燒黑！中小火煸出辛香後轉大火快炒雞丁、收糖醋醬，花生最後下才酥脆。',
      plateColor: '#f3ede1',
      dishImg: './assets/food/dish_kungpao_chicken.png',
      steps: [
        { role: 'aroma', name: '乾椒花椒', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#b91c1c', shape: 'chili' },
        { role: 'main', name: '嫩雞胸丁', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#eab08a', cookedColor: '#b45309', shape: 'chunk' },
        { role: 'sauce', name: '香醋醬汁', img: './assets/food/ing_sauce.png', icon: '🫙', color: '#6b2310', shape: 'sauce', isLiquid: true, liquidColor: '#852f18' },
        { role: 'garnish', name: '酥炸花生', img: './assets/food/ing_peanut.png', icon: '🥜', color: '#d4a373', shape: 'peanut' }
      ]
    },
    {
      id: 'ginger_clams',
      name: '薑絲炒蛤蜊',
      price: 190,
      unlockType: 'shop',
      unlockCost: 340,
      unlockDesc: '每日漁港直送吐沙大蛤蜊，鮮甜米酒氣最受宵夜族喜愛！',
      shortDesc: '鮮甜米酒氣・宵夜首選',
      idealFire: 4,
      targetToss: 3,
      cookTime: 9,
      tip: '薑絲爆香後轉大火下蛤蜊與米酒，翻鍋讓蛤蜊受熱均勻全開，九層塔一落立刻裝盤！',
      plateColor: '#e7e1d5',
      dishImg: './assets/food/dish_ginger_clams.png',
      steps: [
        { role: 'aroma', name: '嫩薑蒜絲', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#f3dca2', shape: 'ginger' },
        { role: 'main', name: '鮮活蛤蜊', img: './assets/food/ing_clams.png', icon: '🦪', color: '#9ca3af', cookedColor: '#cbd5e1', shape: 'clam' },
        { role: 'sauce', name: '米酒鮮露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#fde68a', shape: 'sauce', isLiquid: true, liquidColor: '#f3e5b5' },
        { role: 'garnish', name: '九層塔辣椒', img: './assets/food/ing_basil.png', icon: '🌿', color: '#38a169', shape: 'basil' }
      ]
    },

    // ===== 4 道熟客回饋解鎖的隱藏菜單（解鎖後所有客人都可能點） =====
    {
      id: 'pickled_beef',
      name: '酸菜爆牛肉',
      price: 230,
      unlockType: 'hidden',
      fromRegular: 'lin',
      tip: '林師傅的私房靈感！客家酸菜和蒜白一起爆香，微酸帶勁特別解膩下飯。',
      plateColor: '#f5efe6',
      dishImg: './assets/food/dish_pickled_beef.png',
      steps: [
        { role: 'aroma', name: '蒜末紅椒', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5deb3', shape: 'minced' },
        { role: 'main', name: '牛肉與酸菜', img: './assets/food/ing_beef.png', icon: '🥩', color: '#9f3b2c', cookedColor: '#6b321d', shape: 'slice' },
        { role: 'sauce', name: '烏醋醬露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#3f1d0b', shape: 'sauce', isLiquid: true, liquidColor: '#5c2c13' },
        { role: 'garnish', name: '青蔥香菜', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#45a049', shape: 'scallion' }
      ],
      idealFire: 3,
      targetToss: 3,
      cookTime: 11.5
    },
    {
      id: 'garlic_spicy_spinach',
      name: '蒜酥辣炒空心菜',
      price: 165,
      unlockType: 'hidden',
      fromRegular: 'yun',
      tip: '小芸下班最愛的解壓菜！猛火逼出豆瓣辣香，起鍋撒滿酥脆蒜酥。',
      plateColor: '#eae3d3',
      dishImg: './assets/food/dish_garlic_spicy_spinach.png',
      steps: [
        { role: 'aroma', name: '辣豆瓣蒜頭', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#d9480f', shape: 'chili' },
        { role: 'main', name: '青脆空心菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2b9348', cookedColor: '#1b6b31', shape: 'leaf' },
        { role: 'sauce', name: '米酒薄鹽', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#a16207', shape: 'sauce', isLiquid: true, liquidColor: '#f5e6c0' },
        { role: 'garnish', name: '金黃蒜酥', img: './assets/food/ing_garlic.png', icon: '✨', color: '#eab308', shape: 'minced' }
      ],
      idealFire: 4,
      targetToss: 3,
      cookTime: 8.5
    },
    {
      id: 'basil_caipu_egg',
      name: '九層塔焦香菜脯蛋',
      price: 175,
      unlockType: 'hidden',
      fromRegular: 'zhiming',
      tip: '志明的宵夜指定版！菜脯蛋多煎出微焦金邊，配九層塔與一點甜辣醬香到犯規。',
      plateColor: '#f6ede0',
      dishImg: './assets/food/dish_basil_caipu_egg.png',
      steps: [
        { role: 'aroma', name: '老菜脯蒜酥', img: './assets/food/ing_garlic.png', icon: '🫚', color: '#8d5b32', shape: 'diced' },
        { role: 'main', name: '厚煎蛋液', img: './assets/food/ing_egg.png', icon: '🥚', color: '#fbbf24', cookedColor: '#d97706', shape: 'egg', isLiquid: true, liquidColor: '#f59e0b' },
        { role: 'sauce', name: '古早甜辣醬', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#b91c1c', shape: 'sauce', isLiquid: true, liquidColor: '#c2410c' },
        { role: 'garnish', name: '鮮九層塔', img: './assets/food/ing_basil.png', icon: '🌿', color: '#2d8a4e', shape: 'basil' }
      ],
      idealFire: 3,
      targetToss: 2,
      cookTime: 11
    },
    {
      id: 'sesame_sanbei',
      name: '老薑麻油三杯雞',
      price: 260,
      unlockType: 'hidden',
      fromRegular: 'meifeng',
      tip: '美鳳姊說夜冷吃這道最暖胃！黑麻油小火先把老薑片煸捲，再轉大火把雞肉燒得油亮。',
      plateColor: '#261e1b',
      dishImg: './assets/food/dish_sesame_sanbei.png',
      steps: [
        { role: 'aroma', name: '麻油老薑片', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#d4a34f', shape: 'ginger' },
        { role: 'main', name: '帶骨雞腿肉', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#dc6b4a', cookedColor: '#8c3519', shape: 'chunk' },
        { role: 'sauce', name: '黑麻油米酒', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#3b180a', shape: 'sauce', isLiquid: true, liquidColor: '#522411' },
        { role: 'garnish', name: '雙倍九層塔', img: './assets/food/ing_basil.png', icon: '🌿', color: '#247536', shape: 'basil' }
      ],
      idealFire: 3,
      targetToss: 3,
      cookTime: 13.5
    },

    // ===== 6 道每週「古早味夜市彈珠台」解鎖新菜色（每滿 7 晚刷新 1 道） =====
    {
      id: 'weekly_golden_tofu',
      name: '金沙嫩豆腐',
      price: 235,
      unlockType: 'weekly',
      weekIndex: 1,
      shortDesc: '鹹蛋黃裹酥嫩豆腐',
      tip: '中火把鹹蛋黃炒至細緻起泡，再輕輕裹上金黃嫩豆腐，撒蔥花立刻起鍋！',
      plateColor: '#f5efe6',
      dishImg: './assets/food/dish_weekly_tofu.png',
      steps: [
        { role: 'aroma', name: '鹹蛋黃蒜末', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#facc15', shape: 'minced' },
        { role: 'main', name: '脆皮嫩豆腐', img: './assets/food/ing_egg.png', icon: '🟨', color: '#fde047', cookedColor: '#eab308', shape: 'chunk' },
        { role: 'sauce', name: '鮮味金沙露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#d97706', shape: 'sauce', isLiquid: true, liquidColor: '#f59e0b' },
        { role: 'garnish', name: '翠綠蔥花', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#3ea34b', shape: 'scallion' }
      ],
      idealFire: 2,
      targetToss: 2,
      cookTime: 10.5
    },
    {
      id: 'weekly_pineapple_shrimp',
      name: '鳳梨蝦球',
      price: 260,
      unlockType: 'weekly',
      weekIndex: 2,
      shortDesc: '酸甜鳳梨・酥脆鮮蝦',
      tip: '大火把金黃蝦球快翻鎖脆，拌入酸甜鳳梨丁與滑順沙拉醬最對大人小孩胃口！',
      plateColor: '#f6ede0',
      dishImg: './assets/food/dish_weekly_shrimp.png',
      steps: [
        { role: 'aroma', name: '嫩薑米酒香', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#f5deb3', shape: 'ginger' },
        { role: 'main', name: '酥炸大蝦球', img: './assets/food/ing_shrimp.png', icon: '🍤', color: '#fb923c', cookedColor: '#ea580c', shape: 'chunk' },
        { role: 'sauce', name: '鳳梨美乃滋', img: './assets/food/ing_sauce.png', icon: '🍍', color: '#fde68a', shape: 'sauce', isLiquid: true, liquidColor: '#fef08a' },
        { role: 'garnish', name: '鮮切鳳梨粒', img: './assets/food/ing_peanut.png', icon: '✨', color: '#facc15', shape: 'diced' }
      ],
      idealFire: 3,
      targetToss: 3,
      cookTime: 11
    },
    {
      id: 'weekly_hakka_stirfry',
      name: '經典客家小炒',
      price: 250,
      unlockType: 'weekly',
      weekIndex: 3,
      shortDesc: '豆干肉絲・魷魚焦香',
      tip: '五花肉與豆干先煸到金黃帶焦香，大火下魷魚、醬油米酒與芹菜紅椒快炒四次！',
      plateColor: '#eae3d3',
      dishImg: './assets/food/dish_weekly_hakka.png',
      steps: [
        { role: 'aroma', name: '蒜片紅椒絲', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#dc2626', shape: 'chili' },
        { role: 'main', name: '五花豆干魷魚', img: './assets/food/ing_beef.png', icon: '🥓', color: '#8f3026', cookedColor: '#5c2c1d', shape: 'slice' },
        { role: 'sauce', name: '醬油烏醋露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#451a03', shape: 'sauce', isLiquid: true, liquidColor: '#692a10' },
        { role: 'garnish', name: '翠綠芹菜段', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#2f9e44', shape: 'scallion' }
      ],
      idealFire: 3,
      targetToss: 4,
      cookTime: 12
    },
    {
      id: 'weekly_kungpao_egg',
      name: '宮保脆皮蛋',
      price: 230,
      unlockType: 'weekly',
      weekIndex: 4,
      shortDesc: '香辣花生・焦脆皮蛋',
      tip: '乾辣椒與花椒爆出麻香後下酥皮蛋，淋上糖醋宮保醬快速收汁，花生最後下才脆口！',
      plateColor: '#f3ede1',
      dishImg: './assets/food/dish_weekly_century_egg.png',
      steps: [
        { role: 'aroma', name: '乾辣椒花椒', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#b91c1c', shape: 'chili' },
        { role: 'main', name: '脆皮切半皮蛋', img: './assets/food/ing_egg.png', icon: '🥚', color: '#52525b', cookedColor: '#3f3f46', shape: 'chunk' },
        { role: 'sauce', name: '宮保糖醋汁', img: './assets/food/ing_sauce.png', icon: '🫙', color: '#6b2310', shape: 'sauce', isLiquid: true, liquidColor: '#92400e' },
        { role: 'garnish', name: '香酥花生米', img: './assets/food/ing_peanut.png', icon: '🥜', color: '#d4a373', shape: 'peanut' }
      ],
      idealFire: 3,
      targetToss: 3,
      cookTime: 10.5
    },
    {
      id: 'weekly_salt_squid',
      name: '椒鹽酥龍珠',
      price: 270,
      unlockType: 'weekly',
      weekIndex: 5,
      shortDesc: '猛火蒜酥・彈牙下酒',
      tip: '猛火快炒酥脆龍珠與椒鹽粉，起鍋前撒滿蒜酥、辣椒圈與蔥花，夜市人氣第一名！',
      plateColor: '#f3efe6',
      dishImg: './assets/food/dish_weekly_squid.png',
      steps: [
        { role: 'aroma', name: '蒜末紅辣椒', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5e1b9', shape: 'minced' },
        { role: 'main', name: '彈牙酥龍珠', img: './assets/food/ing_squid.png', icon: '🦑', color: '#d4a373', cookedColor: '#b45309', shape: 'chunk' },
        { role: 'sauce', name: '椒鹽米酒露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#78350f', shape: 'sauce', isLiquid: true, liquidColor: '#d97706' },
        { role: 'garnish', name: '蒜酥九層塔', img: './assets/food/ing_basil.png', icon: '🌿', color: '#2b7a3d', shape: 'basil' }
      ],
      idealFire: 4,
      targetToss: 3,
      cookTime: 9.5
    },
    {
      id: 'weekly_scallion_pork',
      name: '蔥爆松阪豬',
      price: 285,
      unlockType: 'weekly',
      weekIndex: 6,
      shortDesc: '脆嫩松阪・蔥香白芝麻',
      tip: '猛火把松阪豬兩面逼出焦脆油脂，大火下大量蔥段與芝麻醬汁快翻，肉質Q脆無敵！',
      plateColor: '#f5efe6',
      dishImg: './assets/food/dish_weekly_pork.png',
      steps: [
        { role: 'aroma', name: '爆香蔥白蒜', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5e1b9', shape: 'minced' },
        { role: 'main', name: '厚切松阪豬', img: './assets/food/ing_beef.png', icon: '🥩', color: '#e07a5f', cookedColor: '#9b4222', shape: 'slice' },
        { role: 'sauce', name: '香油醬露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#5b2814', shape: 'sauce', isLiquid: true, liquidColor: '#7a3316' },
        { role: 'garnish', name: '蔥段白芝麻', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#3ea34b', shape: 'scallion' }
      ],
      idealFire: 4,
      targetToss: 3,
      cookTime: 11
    },

    // ===== 2 道特別故事夜限定料理（第 10 天／第 20 天） =====
    {
      id: 'story_hakka_tangyuan',
      name: '客家鹹湯圓',
      price: 240,
      unlockType: 'story',
      storyDay: 10,
      shortDesc: '油蔥蝦米・老奶奶巷口暖湯',
      tip: '蒜末油蔥爆香後拌入鮮蝦與醬油米酒，中火滾出暖香湯頭、起鍋前撒進青菜最道地！',
      plateColor: '#f5efe6',
      dishImg: './assets/food/dish_hakka_tangyuan.png',
      steps: [
        { role: 'aroma', name: '蒜末油蔥香', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5e1b9', shape: 'minced' },
        { role: 'main', name: '客家鹹湯圓', img: './assets/food/ing_tangyuan.png', icon: '🍡', color: '#f5f0e1', cookedColor: '#e9dfc8', shape: 'chunk' },
        { role: 'sauce', name: '醬油米酒高湯', img: './assets/food/prop_soy_wine.png', icon: '🍶', color: '#6b3a1c', shape: 'sauce', isLiquid: true, liquidColor: '#a66b38' },
        { role: 'garnish', name: '翠綠茼蒿青菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2f9e44', shape: 'leaf' }
      ],
      idealFire: 2,
      targetToss: 2,
      cookTime: 10
    },
    {
      id: 'story_pork_knuckle_rice',
      name: '懷舊豬腳飯',
      price: 265,
      unlockType: 'story',
      storyDay: 20,
      shortDesc: '油亮滷豬腳・學餐月底加菜',
      tip: '老薑爆香逼出香氣，拌入軟嫩豬腳與醬油米酒中火慢燒收汁，配青菜與酸菜最銷魂！',
      plateColor: '#f2eadc',
      dishImg: './assets/food/dish_pork_knuckle_rice.png',
      steps: [
        { role: 'aroma', name: '老薑爆香', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#e9c46a', shape: 'ginger' },
        { role: 'main', name: '軟嫩滷豬腳塊', img: './assets/food/ing_pork_knuckle.png', icon: '🍖', color: '#e6b89c', cookedColor: '#8b4513', shape: 'chunk' },
        { role: 'sauce', name: '古早滷汁米酒', img: './assets/food/prop_soy_wine.png', icon: '🍶', color: '#451a03', shape: 'sauce', isLiquid: true, liquidColor: '#692a10' },
        { role: 'garnish', name: '酸菜青江菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2f9e44', shape: 'leaf' }
      ],
      idealFire: 2,
      targetToss: 3,
      cookTime: 11
    },
    {
      id: 'story_fullmoon_noodles',
      name: '深夜月見炒泡麵',
      price: 280,
      unlockType: 'story',
      storyDay: 30,
      shortDesc: '金黃月見蛋・暖心沙茶炒麵',
      tip: '蒜末爆香後下泡麵麵餅與正宗沙茶醬大火快炒，撒翠綠空心菜再臥上金黃月見蛋立刻起鍋！',
      plateColor: '#f5efe6',
      dishImg: './assets/food/dish_fullmoon_noodles.png',
      steps: [
        { role: 'aroma', name: '蒜末爆香', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5e1b9', shape: 'minced' },
        { role: 'main', name: '泡麵麵餅', img: './assets/food/ing_noodles.png', icon: '🍜', color: '#eab308', cookedColor: '#b45309', shape: 'chunk' },
        { role: 'sauce', name: '正宗沙茶醬', img: './assets/food/prop_shacha.png', icon: '🫙', color: '#7a3f1d', shape: 'sauce', isLiquid: true, liquidColor: '#8d4820' },
        { role: 'garnish', name: '翠綠空心菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2f9e44', shape: 'leaf' }
      ],
      idealFire: 3,
      targetToss: 3,
      cookTime: 10.5
    }
  ];

  // 4 位熟客 + 2 位街坊常來散客
  const CUSTOMERS = [
    {
      id: 'lin',
      name: '林師傅',
      title: '夜市水電師傅',
      sprite: './assets/char_cust_lin.png',
      spriteHappy: './assets/char_cust_lin_happy.png',
      spriteAngry: './assets/char_cust_lin_angry.png',
      isRegular: true,
      skin: '#e0ac85',
      hair: '#2b2523',
      hairStyle: 'short_cap',
      shirt: '#374151',
      accent: '#f59e0b',
      glasses: false,
      beard: true,
      bio: '每天收工已經十點半，最喜歡坐在吧台點一盤熱騰騰的快炒配白飯。',
      hiddenRecipeId: 'pickled_beef',
      feedbackThreshold: 2,
      feedbackQuote: '「老闆，你火候越來越穩了！不過下次牛肉能不能炒酸一點，加點酸菜更下飯？」',
      favorites: ['scallion_beef', 'pickled_beef', 'caipu_egg'],
      lines: {
        arrive: ['辛苦一天啦，老闆還有開火嗎？', '巷口就聞到你的鍋氣了，來份熱炒吧！'],
        seeing: {
          perfect: ['哇賽！這油亮光澤一上桌就贏了！', '這鍋氣直衝鼻樑，光看就開胃！'],
          good: ['嗯，擺盤真有樣子，趁熱吃！', '香噴噴的，辛苦老闆掌勺了。'],
          watery: ['嗯…湯汁好像多了點，先吃吃看。', '看起來比較清淡，配飯試試。'],
          burnt: ['哎呀，這火是不是開太大了點？', '邊緣有點焦黑喔，老闆太累了嗎？']
        },
        eating: {
          perfect: ['太讚了！牛肉嫩得剛剛好，蒜香全進去了！', '就是這個台灣味！明天還想再來！'],
          good: ['很順口，熱呼呼地吃完整個人都暖起來。', '不錯吃，份量跟火候都挺實在的。'],
          watery: ['稍微水了一點，少了一味爆炒的鍋氣。', '味道偏淡，下次大火再催一下試試？'],
          burnt: ['苦味有點跑出來了…沒事，明天再加油！', '咳…有點焦掉，老闆記得適時翻鍋啊。']
        }
      }
    },
    {
      id: 'yun',
      name: '小芸',
      title: '加班上班族',
      sprite: './assets/char_cust_yun.png',
      spriteHappy: './assets/char_cust_yun_happy.png',
      spriteAngry: './assets/char_cust_yun_angry.png',
      isRegular: true,
      skin: '#f3cbb2',
      hair: '#3b2419',
      hairStyle: 'ponytail',
      shirt: '#7c3aed',
      accent: '#fbbf24',
      glasses: true,
      beard: false,
      bio: '常常加班到深夜才下捷運，看到店門口的暖黃燈籠就覺得安心。',
      hiddenRecipeId: 'garlic_spicy_spinach',
      feedbackThreshold: 2,
      feedbackQuote: '「老闆，每次吃你的空心菜都好爽脆！如果加點蒜酥和一點辣，下班吃一定超解壓！」',
      favorites: ['shacha_spinach', 'garlic_spicy_spinach', 'ginger_clams'],
      lines: {
        arrive: ['終於下班了…看到你們的燈還亮著真好。', '老闆晚安！想吃點有蔬菜跟鍋氣的菜。'],
        seeing: {
          perfect: ['天哪，菜葉還是這麼翠綠油亮！', '好香喔！剛才在門口等就快餓扁了。'],
          good: ['看起來好好吃，暖暖的好療癒。', '謝謝老闆～深夜能吃到現炒最幸福了。'],
          watery: ['好像有一點出水？不過還是熱熱的。', '看起來清清爽爽的，先吃一口看看。'],
          burnt: ['咦，邊緣好像黑黑的…沒關係我吃看看。', '今天鍋子是不是特別燙呀？']
        },
        eating: {
          perfect: ['好脆好香！一整天的加班疲勞都消散了～', '神仙美味！這就是我回家的動力呀！'],
          good: ['吃得出來很用心炒，心裡暖呼呼的。', '很好吃耶，跟家裡的味道一樣親切。'],
          watery: ['菜有點軟軟水水的，如果火再大一點會更脆！', '味道稍微淡了點，下次可以爆香久一點喔。'],
          burnt: ['有點苦苦的…老闆下次別太趕，慢慢來。', '雖然焦了點，但我知道老闆很辛苦啦。']
        }
      }
    },
    {
      id: 'zhiming',
      name: '志明',
      title: '夜班計程車司機',
      sprite: './assets/char_cust_zhiming.png',
      spriteHappy: './assets/char_cust_zhiming_happy.png',
      spriteAngry: './assets/char_cust_zhiming_angry.png',
      isRegular: true,
      skin: '#d9a17a',
      hair: '#1f2937',
      hairStyle: 'short',
      shirt: '#0f766e',
      accent: '#fde047',
      glasses: false,
      beard: false,
      bio: '跑車經過這條巷子總會停下來歇口氣，最愛古早味菜脯蛋與重口味熱炒。',
      hiddenRecipeId: 'basil_caipu_egg',
      feedbackThreshold: 2,
      feedbackQuote: '「老闆！菜脯蛋如果再多煎出焦香、配九層塔和甜辣醬，跑夜車來吃絕對無敵！」',
      favorites: ['caipu_egg', 'basil_caipu_egg', 'kungpao_chicken'],
      lines: {
        arrive: ['老闆！停好車就衝進來了，今天有什麼好料？', '跑完一趟長途，肚子咕嚕叫啦！'],
        seeing: {
          perfect: ['齁！這焦香邊緣太銷魂了吧！', '這賣相有夠漂亮，口水要滴下來了！'],
          good: ['香氣有出來喔！真不錯。', '哈哈，看起來就很有古早味！'],
          watery: ['嗯？這盤看起來比較濕潤一點齁。', '顏色稍微淡了些，先動筷子試試！'],
          burnt: ['喔喔，這色澤有點太深囉！', '差點以為要變黑炭了哈哈，先試試看。']
        },
        eating: {
          perfect: ['讚讚讚！外酥內嫩又涮嘴，這才是正港台味！', '太過癮了！精神馬上又來了！'],
          good: ['好吃實在！吃飽等下跑車更有力氣。', '順口啦，宵夜吃這味最對胃。'],
          watery: ['可惜沒把水氣炒乾，香氣少了一點點。', '稍微偏淡，下次大火催落去就對了！'],
          burnt: ['哎呀真的炒過頭啦，有點焦苦味。', '這盤太硬派了點，下次翻鍋要勤一點嘿！']
        }
      }
    },
    {
      id: 'meifeng',
      name: '美鳳姊',
      title: '鄰居花店老闆娘',
      sprite: './assets/char_cust_meifeng.png',
      spriteHappy: './assets/char_cust_meifeng_happy.png',
      spriteAngry: './assets/char_cust_meifeng_angry.png',
      isRegular: true,
      skin: '#efc2a3',
      hair: '#4a2e20',
      hairStyle: 'bun',
      shirt: '#9f1239',
      accent: '#fda4af',
      glasses: false,
      beard: false,
      bio: '整理完花材常順道來吃宵夜，嘴刁但心腸極暖，最懂麻油與薑香的火候。',
      hiddenRecipeId: 'sesame_sanbei',
      feedbackThreshold: 2,
      feedbackQuote: '「小老闆呀，夜裡涼，三杯雞若多放點老薑片跟黑麻油爆透，一定暖到心坎裡～」',
      favorites: ['sanbei_chicken', 'sesame_sanbei', 'ginger_clams'],
      lines: {
        arrive: ['剛收好花店，聞到你們店裡的暖光跟香味就進來囉。', '老闆，今晚手藝如何呀？點道香的來配茶。'],
        seeing: {
          perfect: ['哎唷，這油亮翠綠的色澤，一看就知道工夫到家！', '這香氣好溫潤，真像深夜食堂會端出來的菜！'],
          good: ['嗯，色澤很舒服，端上桌很有溫度呢。', '看起來很體面，辛苦你啦。'],
          watery: ['湯水似乎多了些，沒那麼緊實油亮。', '賣相稍微清湯寡水了點，姊姊先嚐嚐。'],
          burnt: ['哎呀，火太猛燻黑了些呢。', '這顏色太重啦，忙不過來可別急著開大火喔。']
        },
        eating: {
          perfect: ['這一口下去太驚豔了！鍋氣跟食材甜味都在裡面！', '手藝真的好，姊姊明天再帶花來擺著看！'],
          good: ['滋味溫潤順口，這個時間吃剛剛好。', '很不錯喔，吃得出用心對待每一盤菜。'],
          watery: ['爆香再等幾秒、火力再穩一點，味道會更緊緻。', '稍嫌清淡了些，不過還是熱呼呼很窩心。'],
          burnt: ['焦苦味搶過食材原本的甜了，真是可惜呀。', '下次聽到滋啦太大聲，記得把鍋甩起來透透氣喔。']
        }
      }
    },
    {
      id: 'aqiang',
      name: '阿強',
      title: '夜市攝影師',
      sprite: './assets/char_cust_aqiang.png',
      spriteHappy: './assets/char_cust_aqiang_happy.png',
      spriteAngry: './assets/char_cust_aqiang_angry.png',
      isRegular: false,
      skin: '#e4b38d',
      hair: '#27272a',
      hairStyle: 'messy',
      shirt: '#1d4ed8',
      accent: '#93c5fd',
      glasses: true,
      beard: false,
      bio: '背著相機到處拍街景，特別愛拍暖黃燈籠與大炒鍋冒出的煙氣。',
      favorites: ['scallion_beef', 'kungpao_chicken', 'shacha_spinach'],
      lines: {
        arrive: ['這家店的光影也太有味道了吧！先點盤菜暖暖胃。'],
        seeing: {
          perfect: ['這盤在暖燈下閃閃發光，根本藝術品！'],
          good: ['色澤不錯喔，熱氣騰騰的好有感覺！'],
          watery: ['感覺少了點鍋氣的焦香光澤耶。'],
          burnt: ['哇，這色調有點太「深沉」了哈哈。']
        },
        eating: {
          perfect: ['拍起來好看、吃起來更神！這鍋氣太強了！'],
          good: ['很不錯，深夜能吃到現炒真的幸福。'],
          watery: ['稍微清淡了些，下次火力再多一點會更香。'],
          burnt: ['嗯…焦香味稍微過頭變苦了點。']
        }
      }
    },
    {
      id: 'xiaomei',
      name: '小美',
      title: '附近大學生',
      sprite: './assets/char_cust_xiaomei.png',
      spriteHappy: './assets/char_cust_xiaomei_happy.png',
      spriteAngry: './assets/char_cust_xiaomei_angry.png',
      isRegular: false,
      skin: '#f6d1b8',
      hair: '#452719',
      hairStyle: 'bob',
      shirt: '#be185d',
      accent: '#fbcfe8',
      glasses: false,
      beard: false,
      bio: '趕完報告餓到睡不著，穿拖鞋下樓找一盤暖呼呼的台味宵夜。',
      favorites: ['caipu_egg', 'ginger_clams', 'shacha_spinach'],
      lines: {
        arrive: ['老闆晚上好！肚子超餓，想點一份熱呼呼的快炒～'],
        seeing: {
          perfect: ['哇！！好香好亮喔，看起來超好吃！'],
          good: ['耶～謝謝老闆，好期待吃第一口！'],
          watery: ['咦，好像有點水水的…吃吃看！'],
          burnt: ['啊…邊邊黑黑的耶，是不是燒焦了呀？']
        },
        eating: {
          perfect: ['好好吃！！這比便當店強一百倍，我要常來！'],
          good: ['熱熱吃好開心，謝謝老闆救了我的宵夜～'],
          watery: ['味道比較淡一點，如果再香一點就完美了！'],
          burnt: ['嗚有點苦苦的…下次老闆一定要救救這鍋菜！']
        }
      }
    }
  ];

  // 親戚小孩幫手（最多 2 位，專責收桌結帳，讓主理人專心掌勺與看表情）
  const HELPERS = [
    {
      id: 'akai',
      name: '阿凱',
      relation: '表弟（國中生）',
      sprite: './assets/char_helper_akai.png',
      desc: '放學後跑來店裡幫忙收碗盤和算零錢，手腳俐落又愛偷看老闆翻鍋。',
      unlockedByDefault: true,
      skin: '#e8b691',
      hair: '#1f1a17'
    },
    {
      id: 'xiaozhen',
      name: '小蓁',
      relation: '表妹（高中生）',
      sprite: './assets/char_helper_xiaozhen.png',
      desc: '客人耐心低於 45% 時主動奉上熱麥茶補回 +12 秒耐心，並協助收桌結帳！',
      buffLabel: '🍵 奉茶 +12s 耐心',
      unlockedByDefault: false,
      unlockCost: 450,
      skin: '#f4ccb3',
      hair: '#3b2416'
    }
  ];

  // 廚具升級（正回饋：鐵鍋加寬 PERFECT 區＋防燒焦，爐具加速熱鍋＋提升鍋氣小費）
  const WOK_UPGRADES = [
    { level: 1, name: '家傳黑鐵圓底鍋', cost: 0, img: './assets/ui_wok_lv1.png', shortDesc: '經典耐用・聚熱穩定', desc: '樸實耐用的台灣老黑鐵鍋，聚熱還算穩定。', heatTransfer: 1.0, nonstick: 1.0, perfectExpand: 0 },
    { level: 2, name: '師傅手打養油鐵鍋', cost: 350, img: './assets/ui_wok_lv2.png', shortDesc: 'PERFECT區加寬・更防焦', desc: '開鍋養出烏亮油膜，PERFECT 區間加寬、更不易沾鍋燒焦。', heatTransfer: 1.08, nonstick: 1.38, perfectExpand: 0.045 },
    { level: 3, name: '夜市名攤鍛打大炒鍋', cost: 720, img: './assets/ui_wok_lv3.png', shortDesc: '黄金區大加寬・極不易焦', desc: '輕巧蓄熱極佳！大幅加寬 PERFECT 黃金區並大幅降低燒焦速度。', heatTransfer: 1.14, nonstick: 1.80, perfectExpand: 0.09 }
  ];

  const BURNER_UPGRADES = [
    { level: 1, name: '傳統單環瓦斯爐', cost: 0, img: './assets/ui_burner_lv1.png', shortDesc: '穩定家常火力', desc: '穩定親切的家常火力，小火慢煎與中火炒都順手。', power: 1.0, preheatMult: 1.0, tipBonus: 0 },
    { level: 2, name: '雙環銅芯快炒爐', cost: 400, img: './assets/ui_burner_lv2.png', shortDesc: '熱鍋 +45%・小費 +8%', desc: '熱鍋速度提升 45%，炒出美味料理額外 +8% 鍋氣小費！', power: 1.08, preheatMult: 1.45, tipBonus: 0.08 },
    { level: 3, name: '高壓噴射猛火快速爐', cost: 820, img: './assets/ui_burner_lv3.png', shortDesc: '瞬間猛火・小費 +16%', desc: '瞬間升溫免久等，完美出鍋額外 +16% 鍋氣小費！', power: 1.15, preheatMult: 1.90, tipBonus: 0.16 }
  ];

  // 古早味夜市彈珠台：7 格食材靈感槽位
  const PINBALL_SLOTS = [
    { id: 'basil', name: '九層塔', img: './assets/food/ing_basil.png', icon: '🌿', color: '#4ade80', score: 65 },
    { id: 'garlic', name: '蒜碎', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#fde68a', score: 55 },
    { id: 'shacha', name: '沙茶', img: './assets/food/ing_sauce.png', icon: '🫙', color: '#fbbf24', score: 75 },
    { id: 'cilantro', name: '香菜', img: './assets/food/ing_spinach.png', icon: '🌱', color: '#86efac', score: 60 },
    { id: 'chili', name: '辣椒', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#f87171', score: 70 },
    { id: 'sesame', name: '麻油', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#fcd34d', score: 80 },
    { id: 'shallot', name: '紅蔥頭', img: './assets/food/ing_ginger.png', icon: '🧅', color: '#f9a8d4', score: 65 }
  ];

  // 店面暖光裝飾（手繪水彩原圖＋真實經營增益 Buff）
  const DECOR_ITEMS = [
    { id: 'maneki', name: '吧台招財貓', cost: 160, desc: '擺在吧台轉角的笑臉招財貓，陪客人一起等菜。', icon: '🐱', img: './assets/decor_maneki.png', buffLabel: '小費 +10%', buff: { tipBonus: 0.10 } },
    { id: 'lanterns', name: '暖光手繪燈籠串', cost: 260, desc: '吧台上方多掛兩盞暖橘紙燈籠，深夜氣氛更濃。', icon: '🏮', img: './assets/decor_lanterns.png', buffLabel: '全體耐心 +5s', buff: { patienceBonus: 5 } },
    { id: 'wood_menu', name: '手寫木牌牆面菜單', cost: 220, desc: '掛在木牆上的毛筆字木牌，滿滿老派台灣人情味。', icon: '🪵', img: './assets/decor_wood_menu.png', buffLabel: '高價菜點單 +25%', buff: { highPriceBias: 0.25 } },
    { id: 'plant', name: '窗邊小盆栽', cost: 140, desc: '在門邊擺上翠綠虎尾蘭小盆栽，給小店添點生氣。', icon: '🪴', img: './assets/decor_plant.png', buffLabel: '全體耐心 +4s', buff: { patienceBonus: 4 } },
    { id: 'retro_fan', name: '復古桌角小電扇', cost: 290, desc: '阿嬤家同款復古綠電扇，夏天看火也不悶熱。', icon: '🌀', img: './assets/decor_retro_fan.png', buffLabel: '燒焦速度 -22%', buff: { burnSlow: 0.22 } }
  ];

  // 特殊夜晚事件（第 3、5、7、9 天觸發，第 10 天 Bonus 後循環出現）
  const SPECIAL_EVENTS = [
    {
      id: 'rainy_night',
      name: '🌧️ 梅雨深夜',
      bannerSub: '窗外下起陣雨・暖胃熱炒特別受歡迎',
      bannerTag: '今晚全體耐心 +6 秒、小費額外 +20%！',
      hudTag: '🌧️ 梅雨夜・耐心+6s 小費+20%',
      patienceBonus: 6,
      tipBonus: 0.20,
      extraGuests: 0,
      perfectFlatBonus: 0,
      visual: 'rain'
    },
    {
      id: 'midnight_rush',
      name: '🔥 巷口宵夜尖峰',
      bannerSub: '週五夜人潮湧現・鍋氣全開！',
      bannerTag: '今晚來客 +1 位，每道 PERFECT 額外 +NT$45 獎金！',
      hudTag: '🔥 宵夜尖峰・完美+NT$45',
      patienceBonus: -2,
      tipBonus: 0,
      extraGuests: 1,
      perfectFlatBonus: 45,
      visual: 'rush'
    },
    {
      id: 'blogger_night',
      name: '📸 美食部落客暗訪',
      bannerSub: '聽說今晚有美食達人微服拍片！',
      bannerTag: '完美料理小費 +35%，炒滿 3 道完美再領 NT$300 口碑獎！',
      hudTag: '📸 部落客夜・完美小費+35%',
      patienceBonus: 0,
      tipBonus: 0.35,
      extraGuests: 0,
      perfectFlatBonus: 0,
      bloggerGoal: 3,
      bloggerBonus: 300,
      visual: 'flash'
    },
    {
      id: 'festival_eve',
      name: '🏮 十日祭前夜',
      bannerSub: '明天就是開店滿十天紀念日！',
      bannerTag: '街坊熟客熱情力挺：小費 +25%、熟客好感度加速累積！',
      hudTag: '🏮 十日祭前夜・小費+25%',
      patienceBonus: 3,
      tipBonus: 0.25,
      extraGuests: 0,
      perfectFlatBonus: 0,
      regularDouble: true,
      visual: 'festive'
    }
  ];

  // 客製化微調點單（第 3 天起隨機出現，達成額外領賞金）
  const CUSTOM_REQUESTS = [
    {
      id: 'extra_wokhei',
      label: '🔥 加重鍋氣（翻鍋 2 次）',
      bonus: 35,
      check: (dish) => dish.visual.tier === 'perfect' && (dish.visual.tossCount || 0) >= 2
    },
    {
      id: 'extra_stir',
      label: '🥄 均勻拌炒（多攪拌）',
      bonus: 30,
      check: (dish) => (dish.visual.tier === 'perfect' || dish.visual.tier === 'good') && (dish.visual.totalStir || 0) >= 0.75
    }
  ];

  function getNightEvent(night) {
    if (night === 3) return SPECIAL_EVENTS[0];
    if (night === 5) return SPECIAL_EVENTS[1];
    if (night === 7) return SPECIAL_EVENTS[2];
    if (night === 9) return SPECIAL_EVENTS[3];
    if (night > 10 && night % 2 === 1) {
      return SPECIAL_EVENTS[((night - 11) / 2) % SPECIAL_EVENTS.length];
    }
    return null;
  }

  // 4 位第 10 天 Bonus 故事解鎖的特別 VIP 顧客（老師、校長、明星、總統）
  const VIP_CUSTOMERS = [
    {
      id: 'teacher',
      name: '陳老師',
      title: '鄰近小學溫柔班導',
      sprite: './assets/char_vip_teacher.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.4,
      bio: '改完一整疊聯絡簿已經深夜，聽表妹小蓁說巷口快炒特別暖胃，特地來嚐嚐。',
      favorites: ['story_hakka_tangyuan', 'shacha_spinach', 'garlic_spicy_spinach', 'caipu_egg'],
      bonusRecipeId: 'shacha_spinach',
      bonusStory: [
        { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '晚上好呀！剛剛改完班上的國語習作，遠遠就聞到這條巷子好香的蒜頭鍋氣～' },
        { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '聽說今晚是小店開業滿十天的紀念日！能幫我炒一盤爽脆的「沙茶空心菜」慰勞一下嗎？' }
      ],
      lines: {
        arrive: ['剛改完考卷，來吃盤熱呼呼的現炒最療癒了！', '老闆晚安，今天也麻煩你掌勺囉～'],
        seeing: {
          perfect: ['天哪，這色澤翠綠油亮，滿分！要給老闆蓋一個好寶寶章！'],
          good: ['看起來溫潤又下飯，好用心呢！'],
          watery: ['嗯，湯汁比較多一點，我先嚐嚐看喔。'],
          burnt: ['哎呀，今天鍋火特別旺呢，辛苦老闆了。']
        },
        eating: {
          perfect: ['太美味了！脆嫩又噴香，明天上課又有滿滿活力了！'],
          good: ['吃起來很暖心，謝謝老闆的深夜好手藝！'],
          watery: ['稍微淡了一些，不過熱熱吃還是很窩心。'],
          burnt: ['有點微苦呢，老闆別太緊張，慢慢炒就好喔。']
        }
      }
    },
    {
      id: 'principal',
      name: '林校長',
      title: '資深微笑老校長',
      sprite: './assets/char_vip_principal.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.45,
      bio: '巡完晚自習校園總愛來碗家常菜，特別懷念古早味菜脯蛋的香氣。',
      favorites: ['story_pork_knuckle_rice', 'caipu_egg', 'basil_caipu_egg', 'ginger_clams'],
      bonusRecipeId: 'caipu_egg',
      bonusStory: [
        { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '哈哈，陳老師果然沒騙我！這盞暖橘燈籠和店裡的香味，真讓人想起年輕時的味道。' },
        { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '老闆，能不能幫我煎一份「古早味菜脯蛋」？記得蛋液繞圈下鍋、邊緣微焦最迷人喔！' }
      ],
      lines: {
        arrive: ['巡完校園過來歇口氣，老闆今晚手藝如何呀？', '十日名店，果然名不虛傳！'],
        seeing: {
          perfect: ['不得了！這金黃油亮的賣相，簡直是教科書級別的佳作！'],
          good: ['嗯，古早味十足，光看就食指大動！'],
          watery: ['火候稍微含蓄了些，老夫先品嚐看看。'],
          burnt: ['喔呵呵，這焦香似乎稍微過頭了點呀。']
        },
        eating: {
          perfect: ['太棒了！外酥內嫩、菜脯鹹香四溢，記大功一支！'],
          good: ['踏實溫暖的好味道，吃完精神百倍！'],
          watery: ['少了一分鍋氣焦香，下回多翻炒幾下一定更好！'],
          burnt: ['略帶焦苦，不過料理就是不斷精進的學問，繼續加油！']
        }
      }
    },
    {
      id: 'star',
      name: '安安',
      title: '人氣歌姬（微服宵夜）',
      sprite: './assets/char_vip_star.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.55,
      bio: '剛跑完演唱會慶功偷偷溜出門，戴著墨鏡只想安安靜靜吃一盤正港台味熱炒。',
      favorites: ['story_hakka_tangyuan', 'scallion_beef', 'pickled_beef', 'kungpao_chicken'],
      bonusRecipeId: 'scallion_beef',
      bonusStory: [
        { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '噓～小聲一點喔！我剛唱完安可偷溜出來，經紀人說這家巷口快炒超低調又超好吃！' },
        { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '老闆，請給我一盤熱騰騰、鍋氣十足的「蔥爆牛肉」，吃飽我才有體力寫新歌啦♪' }
      ],
      lines: {
        arrive: ['噓～今晚就當我是普通鄰居喔！好想吃熱炒！', '一推門這香味就讓我破防了，老闆救命我超餓！'],
        seeing: {
          perfect: ['哇！！這光澤跟蒸氣太犯規了，比攝影棚打光還閃耀！'],
          good: ['好香好可愛的擺盤，我要開動囉♪'],
          watery: ['咦，感覺湯汁比較多一點？先吃一口看看！'],
          burnt: ['哇嗚，這色澤有點走搖滾暗黑風耶哈哈！']
        },
        eating: {
          perfect: ['OMG 好好吃！！牛肉嫩到爆汁，我要寫進下一張專輯的感謝名單！'],
          good: ['超級療癒～深夜能這樣安心吃飯真的太幸福了！'],
          watery: ['如果火再開大一點鎖住肉汁，一定會直接封神！'],
          burnt: ['嗚有點苦苦的啦～下次我再來挑戰你的完美鍋氣喔！']
        }
      }
    },
    {
      id: 'president',
      name: '總統',
      title: '神秘深夜訪客',
      sprite: './assets/char_vip_president.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.7,
      bio: '結束滿檔國政行程後微服走進巷口，只想品嚐最接地氣的台灣庶民鍋氣。',
      favorites: ['scallion_beef', 'sanbei_chicken', 'caipu_egg'],
      bonusRecipeId: 'scallion_beef',
      bonusStory: [
        { speaker: '神秘貴賓・總統', sprite: './assets/char_vip_president.png', text: '老闆辛苦了！忙了一整天公務，隨扈說巷子裡有間營業十天、氣氛最溫暖的台味快炒店。' },
        { speaker: '神秘貴賓・總統', sprite: './assets/char_vip_president.png', text: '別拘束，就當我是老街坊！幫我來一盤招牌「蔥爆牛肉」，讓我嚐嚐最道地的台灣熱炒魂！' }
      ],
      lines: {
        arrive: ['晚上好，今天也特別想念這股道地的台灣鍋氣。', '巷口這盞暖燈，真是深夜最讓人安心的風景。'],
        seeing: {
          perfect: ['色澤油亮、蔥花翠綠，光看就知道老闆把每道菜都當藝術在炒！'],
          good: ['樸實又有溫度，這就是台灣人最驕傲的家常菜。'],
          watery: ['看起來清爽了些，我先動筷品嚐看看。'],
          burnt: ['火候稍微急了點，別緊張，慢慢來就好。']
        },
        eating: {
          perfect: ['太精彩了！這就是代表台灣的溫暖好滋味，這間小店值得大家記住！'],
          good: ['非常順口暖胃，謝謝老闆在深夜守護這份好味道。'],
          watery: ['味道溫和，下次猛火再催出鍋氣一定更驚豔！'],
          burnt: ['雖然邊緣微焦，但這份用心我完全感受到了，繼續加油！']
        }
      }
    }
  ];

  // 第 10 天 Bonus 特別故事夜腳本（僅接待陳老師＆安安兩位摯友，含互動聊天選項＋靈感解鎖「客家鹹湯圓」）
  const BONUS_DAY10_STORY = {
    intro: [
      { speaker: '表弟 阿凱', sprite: './assets/char_helper_akai.png', text: '老闆！今晚是開店滿【第 10 天】的特別故事夜，我們不收散客喔，因為陳老師跟人氣明星安安包了兩個吧台位說要來敘舊！' },
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '歡迎兩位！店裡的暖燈早就點好囉，快進來坐吧台吧～' },
      { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '晚安呀老闆～不好意思打擾了！其實…安安跟我從小學就是好朋友，今晚她剛唱完演唱會就偷溜過來找我啦。' },
      { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '嘿嘿噓～別告訴經紀人喔！小時候我們放學最愛擠在巷口空地一起唱歌跳舞，唱到肚子咕嚕叫就跑去找老奶奶。', choices: [
        {
          label: '「哇！原來老師和安安是童年唱跳搭檔！」',
          replyLines: [
            { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '對呀！以前我負責抓拍子、安安負責飆高音，現在一個站在講台、一個站在萬人舞台上，想起來真像一場夢呢。' }
          ]
        },
        {
          label: '「今晚店裡留給妳們，安心聊個夠吧！」',
          replyLines: [
            { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '謝謝老闆～暖黃燈光配上油香，感覺整個人一秒回到小時候的巷口夜晚了♪' }
          ]
        }
      ]},
      { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '每次唱完跳完，我們一定會共吃老奶奶煮的那碗熱騰騰【客家鹹湯圓】…香菇、蝦米、油蔥酥和滿滿青菜，暖到現在都忘不了！', choices: [
        {
          label: '「那股油蔥蝦米香，我好像抓到訣竅了！」',
          replyLines: [
            { speaker: '我（店長）・靈感閃現', sprite: 'PROTAGONIST', isProtag: true, text: '腦海中浮現暖香的湯頭畫面——蒜末油蔥爆香、Q彈湯圓與鮮蝦米、淋上醬油米酒高湯，最後撒一把翠綠青菜！', unlockRecipeId: 'story_hakka_tangyuan', dishImg: './assets/food/dish_hakka_tangyuan.png', dishLabel: '✨ 靈感解鎖：客家鹹湯圓' }
          ]
        },
        {
          label: '「今晚就讓我重現記憶裡的巷口鹹湯圓！」',
          replyLines: [
            { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '真的嗎？！好期待喔～老闆快幫我們煮兩碗熱呼呼的客家鹹湯圓吧！', unlockRecipeId: 'story_hakka_tangyuan', dishImg: './assets/food/dish_hakka_tangyuan.png', dishLabel: '✨ 靈感解鎖：客家鹹湯圓' }
          ]
        }
      ]}
    ],
    outro: [
      { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '（吸了一大口湯）天啊…這個油蔥跟蝦米的味道！！完全就是巷口老奶奶的味道啦，我都快唱起兒時的舞曲了♪' },
      { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '湯圓好 Q、湯頭好暖，謝謝老闆用心記下我們的小故事，這真的是我們今年吃過最幸福的一碗宵夜。', choices: [
        {
          label: '「以後想念小時候，隨時推門進來！」',
          replyLines: [
            { speaker: '陳老師 & 安安', sprite: './assets/char_vip_star.png', text: '一言為定！我們會拉上林校長和朋友常來報到的～' }
          ]
        },
        {
          label: '「下次安安開演唱會，別忘記唱這首歌喔！」',
          replyLines: [
            { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '哈哈好啊！到時候第一排留給老闆跟陳老師，慶功宴再來吃鹹湯圓！' }
          ]
        }
      ]},
      { speaker: '🎉 第 10 天故事夜圓滿落幕', sprite: './assets/char_vip_star.png', text: '獲得 +150 EXP、NT$ 1,200、💎 +10！永久收錄特別菜譜【客家鹹湯圓】，並解鎖【人氣明星安安】與【陳老師】兩位特別顧客今後自然光顧與後續雙視角故事！' }
    ]
  };

  // 小幫手工作服（精簡為 3 款：經典款、卡其圍裙、學校深藍色制服）
  const OUTFITS = {
    akai: [
      { id: 'akai_classic', name: '經典款', cost: 0, sprite: './assets/char_helper_akai.png' },
      { id: 'akai_khaki', name: '卡其圍裙', cost: 180, sprite: './assets/char_helper_akai_khaki.png' },
      { id: 'akai_school', name: '學校深藍色制服', cost: 260, sprite: './assets/char_helper_akai_school.png' }
    ],
    xiaozhen: [
      { id: 'xz_classic', name: '經典款', cost: 0, sprite: './assets/char_helper_xiaozhen.png' },
      { id: 'xz_khaki', name: '卡其圍裙', cost: 200, sprite: './assets/char_helper_xiaozhen_khaki.png' },
      { id: 'xz_school', name: '學校深藍色制服', cost: 280, sprite: './assets/char_helper_xiaozhen_school.png' }
    ]
  };

  const SIGNBOARD_FRAMES = [
    { id: 'frame-wood', name: '老杉木暖雕' },
    { id: 'frame-lantern', name: '紅橘燈籠漆' },
    { id: 'frame-terrazzo', name: '台灣磨石子' },
    { id: 'frame-brass', name: '黑金銅邊框' }
  ];

  const SIGNBOARD_EMBLEMS = ['🏮', '🍳', '🔥', '🍲', '🌙', '🐱'];

  // 13 個可逐件分開購買與自由混搭的店面部位（6 件硬裝 + 7 張獨立高腳椅）
  const SHOP_PARTS = [
    { id: 'wok_station', name: '鍋子與電鍋', category: 'arch', icon: '🍳', basePrice: 1800, desc: '爐灶、鐵炒鍋、電鍋與不鏽鋼工作台。' },
    { id: 'door', name: '入口拉門', category: 'arch', icon: '🚪', basePrice: 2000, desc: '店內後方的玻璃格子拉門與門框。' },
    { id: 'lights', name: '頂部吊燈', category: 'arch', icon: '💡', basePrice: 2200, desc: '樑柱與上方 8 盞主題懸吊燈飾。' },
    { id: 'floor', name: '地板地磚', category: 'arch', icon: '🧱', basePrice: 2500, desc: '整間店面的地磚與外圍底座框。' },
    { id: 'wallpaper', name: '牆面壁紙', category: 'arch', icon: '🖼️', basePrice: 2800, desc: '左右木牆、護牆板與牆上碗盤層架。' },
    { id: 'counter', name: 'L 型吧台台面', category: 'arch', icon: '🪵', basePrice: 3200, desc: '主用餐 L 型吧台、筷筒與醬料區。' },
    { id: 'chair_1', name: '1 號高腳椅（左內）', category: 'chair', icon: '🪑', basePrice: 1000, desc: '吧台左側最內排座位。' },
    { id: 'chair_2', name: '2 號高腳椅（左中後）', category: 'chair', icon: '🪑', basePrice: 1100, desc: '吧台左側中後段座位。' },
    { id: 'chair_3', name: '3 號高腳椅（左中前）', category: 'chair', icon: '🪑', basePrice: 1200, desc: '吧台左側中前段座位。' },
    { id: 'chair_4', name: '4 號高腳椅（左前角）', category: 'chair', icon: '🪑', basePrice: 1300, desc: '吧台正前方左側 C 位座位。' },
    { id: 'chair_5', name: '5 號高腳椅（右前角）', category: 'chair', icon: '🪑', basePrice: 1400, desc: '吧台正前方右側 C 位座位。' },
    { id: 'chair_6', name: '6 號高腳椅（右中側）', category: 'chair', icon: '🪑', basePrice: 1500, desc: '吧台右側中段座位。' },
    { id: 'chair_7', name: '7 號高腳椅（右門口）', category: 'chair', icon: '🪑', basePrice: 1600, desc: '靠近入口拉門的右側座位。' }
  ];

  // 4 套完整 2D 手繪店面風格（每一項分開購買，均 NT$ 1,000 起跳；少女粉甜風為最高階最貴！集齊 13 件解鎖女店長限定特殊服裝＋專屬外場大場景）
  const SHOP_THEMES = [
    {
      id: 'classic',
      name: '台味暖光',
      icon: '🏮',
      dioramaImg: './assets/diorama_dining_2d.jpg',
      diningBg: './assets/bg_dining.jpg',
      diningCounter: './assets/bg_dining_counter.png',
      desc: '暖杉木壁板、磨石子護牆板、暖橘紙燈籠與圓木凳，最親切的台灣深夜食堂。',
      buffLabel: '',
      buff: {},
      setRewardTopId: null,
      setRewardLabel: '預設經典套裝',
      partPrices: {
        wok_station: 0, door: 0, lights: 0, floor: 0, wallpaper: 0, counter: 0,
        chair_1: 0, chair_2: 0, chair_3: 0, chair_4: 0, chair_5: 0, chair_6: 0, chair_7: 0
      },
      colors: {
        wallMain: '#6e4226', wallAlt: '#57321b', wainscot: '#d6c5ad',
        floorA: '#5f4b3c', floorB: '#513f32', floorAccent: '#b48a64',
        tableTop: '#9c5d2e', tableSide: '#5b3319', fascia: '#dfd0ba', fasciaDot: '#a65e32',
        chairTop: '#a46030', chairEdge: '#5c3318', chairLeg: '#432512',
        lampGlow: 'rgba(255, 165, 65, 0.55)', lampBody: '#f97316',
        doorFrame: '#3d2211', doorGlass: 'rgba(130, 170, 200, 0.25)',
        wokAccent: '#7c828a', riceCooker: '#f5efe6',
        diningWash: 'rgba(0,0,0,0)', chairCushion: null
      }
    },
    {
      id: 'minimal',
      name: '日系簡約風',
      icon: '🌿',
      dioramaImg: './assets/diorama_dining_2d_minimal.jpg',
      diningBg: './assets/bg_dining_minimal.jpg',
      diningCounter: './assets/bg_dining_counter_minimal.png',
      desc: '暖白珪藻土灰泥牆、淺原木格柵吧台、無印風亞麻圓凳與和紙暖白吊燈。',
      buffLabel: '',
      buff: {},
      setRewardTopId: 'set_minimal',
      setRewardLabel: '🌸 日系和服店長套裝',
      setRewardFemaleImg: './assets/char_protag_female_set_minimal.png',
      partPrices: {
        chair_1: 1000, chair_2: 1100, chair_3: 1200, chair_4: 1300,
        chair_5: 1400, chair_6: 1500, chair_7: 1600,
        wok_station: 1800, door: 2000, lights: 2200,
        floor: 2500, wallpaper: 2800, counter: 3200
      },
      colors: {
        wallMain: '#ebe4d6', wallAlt: '#dfd5c3', wainscot: '#d6c8b0',
        floorA: '#d5bf9f', floorB: '#c9b18f', floorAccent: '#b89c78',
        tableTop: '#dfc9a8', tableSide: '#baa07c', fascia: '#f4efe6', fasciaDot: '#d1c3ad',
        chairTop: '#e3cfa9', chairEdge: '#b89f78', chairLeg: '#a68d68',
        lampGlow: 'rgba(255, 245, 214, 0.56)', lampBody: '#fff8e7',
        doorFrame: '#b59a74', doorGlass: 'rgba(245, 240, 226, 0.36)',
        wokAccent: '#d6d3cd', riceCooker: '#fbfaf7',
        diningWash: 'rgba(255, 248, 228, 0.12)', chairCushion: '#e7dac4'
      }
    },
    {
      id: 'industrial',
      name: '復古工業風',
      icon: '⚙️',
      dioramaImg: './assets/diorama_dining_2d_industrial.jpg',
      diningBg: './assets/bg_dining_industrial.jpg',
      diningCounter: './assets/bg_dining_counter_industrial.png',
      desc: '紅磚外露鐵管牆、深灰清水模地磚、鉚釘胡桃木吧台與愛迪生鐵籠燈。',
      buffLabel: '',
      buff: {},
      setRewardTopId: 'set_industrial',
      setRewardLabel: '⚙️ 工業丹寧店長套裝',
      setRewardFemaleImg: './assets/char_protag_female_set_industrial.png',
      partPrices: {
        chair_1: 1200, chair_2: 1300, chair_3: 1400, chair_4: 1500,
        chair_5: 1600, chair_6: 1700, chair_7: 1800,
        wok_station: 2000, door: 2200, lights: 2500,
        floor: 2800, wallpaper: 3200, counter: 3600
      },
      colors: {
        wallMain: '#8c422c', wallAlt: '#5e2f22', wainscot: '#4b5057',
        floorA: '#43484f', floorB: '#383d43', floorAccent: '#5d636b',
        tableTop: '#734828', tableSide: '#2b2f36', fascia: '#555b62', fasciaDot: '#1f2328',
        chairTop: '#7a4526', chairEdge: '#272a30', chairLeg: '#17191c',
        lampGlow: 'rgba(255, 198, 110, 0.48)', lampBody: '#fbbf24',
        doorFrame: '#25292e', doorGlass: 'rgba(130, 155, 175, 0.28)',
        wokAccent: '#4b5057', riceCooker: '#3b4046',
        diningWash: 'rgba(30, 38, 48, 0.18)', chairCushion: '#6b3f24'
      }
    },
    {
      id: 'girly',
      name: '少女粉甜風',
      icon: '🎀',
      dioramaImg: './assets/diorama_dining_2d_girly.jpg',
      diningBg: './assets/bg_dining_girly.jpg',
      diningCounter: './assets/bg_dining_counter_girly.png',
      desc: '最高階夢幻裝潢！奶油櫻花粉牆面、蕾絲愛心掛飾、粉白蝴蝶結吧台與草莓軟墊高腳椅。',
      buffLabel: '',
      buff: {},
      setRewardTopId: 'set_girly',
      setRewardLabel: '🎀 少女粉甜店長套裝',
      setRewardFemaleImg: './assets/char_protag_female_set_girly.png',
      partPrices: {
        chair_1: 1500, chair_2: 1600, chair_3: 1700, chair_4: 1800,
        chair_5: 1900, chair_6: 2000, chair_7: 2100,
        wok_station: 2400, door: 2800, lights: 3200,
        floor: 3600, wallpaper: 4000, counter: 4500
      },
      colors: {
        wallMain: '#f5cfd6', wallAlt: '#e9b8c3', wainscot: '#fff3f5',
        floorA: '#fce9ed', floorB: '#ecc9d2', floorAccent: '#ffffff',
        tableTop: '#f8d7df', tableSide: '#e2b1c0', fascia: '#fff0f5', fasciaDot: '#f48fb1',
        chairTop: '#f48fb1', chairEdge: '#c45b7d', chairLeg: '#e8d5d8',
        lampGlow: 'rgba(255, 188, 212, 0.55)', lampBody: '#ffccd5',
        doorFrame: '#d8b4be', doorGlass: 'rgba(255, 224, 236, 0.36)',
        wokAccent: '#f2e8eb', riceCooker: '#f9b8c8',
        diningWash: 'rgba(255, 172, 198, 0.14)', chairCushion: '#f48fb1'
      }
    }
  ];

  // 女店長專屬客製化選項（3 款基礎＋3 款集齊風格全套獎勵＋6 套金幣購買拆分物件：髮型／服裝／手持道具）
  const PROTAGONIST_CUSTOMIZATION = {
    femaleHairStyles: [
      { id: 'classic', name: '經典髮型', sprite: './assets/char_protag_female.png', hairMask: './assets/char_protag_female_hair.png', splitHair: './assets/split_hair_classic.png' },
      { id: 'short', name: '俐落短髮', sprite: './assets/char_protag_female_short.png', hairMask: './assets/char_protag_female_short_hair.png', splitHair: './assets/split_hair_short.png' },
      { id: 'curl', name: '台味蓬鬆捲', sprite: './assets/char_protag_female_curl.png', hairMask: './assets/char_protag_female_curl_hair.png', splitHair: './assets/split_hair_curl.png' },
      { id: 'yukata_cream', name: '雙低丸子・藍蝶結', cost: 650, sprite: './assets/char_protag_outfit_yukata_cream.png', splitHair: './assets/split_hair_yukata_cream.png', icon: './assets/icon_hair_yukata_cream.png' },
      { id: 'cafe_vest', name: '公主編髮・金花飾', cost: 750, sprite: './assets/char_protag_outfit_cafe_vest.png', splitHair: './assets/split_hair_cafe_vest.png', icon: './assets/icon_hair_cafe_vest.png' },
      { id: 'diner_stripe', name: '高馬尾捲・藍髮圈', cost: 600, sprite: './assets/char_protag_outfit_diner_stripe.png', splitHair: './assets/split_hair_diner_stripe.png', icon: './assets/icon_hair_diner_stripe.png' },
      { id: 'kimono_red', name: '優雅低髻・紅梅簪', cost: 800, sprite: './assets/char_protag_outfit_kimono_red.png', splitHair: './assets/split_hair_kimono_red.png', icon: './assets/icon_hair_kimono_red.png' },
      { id: 'knit_cardigan', name: '側編盤髮・乾花飾', cost: 800, sprite: './assets/char_protag_outfit_knit_cardigan.png', splitHair: './assets/split_hair_knit_cardigan.png', icon: './assets/icon_hair_knit_cardigan.png' },
      { id: 'street_denim', name: '黑鴨舌帽・側馬尾', cost: 900, sprite: './assets/char_protag_outfit_street_denim.png', splitHair: './assets/split_hair_street_denim.png', icon: './assets/icon_hair_street_denim.png' }
    ],
    hairColors: [
      { id: '#543522', name: '經典深棕' },
      { id: '#1c1917', name: '炭墨黑' },
      { id: '#9a3412', name: '暖紅楓棕' }
    ],
    tops: [
      { id: 'classic', name: '經典款', overlay: null },
      { id: 'floral', name: '紅花布圍裙', overlay: './assets/overlay_apron_floral.png' },
      { id: 'craft', name: '職人專業風', overlay: './assets/overlay_apron_craft.png' },
      { id: 'outfit_yukata_cream', name: '和風淺黃印花外褂', cost: 1800, femaleFullSprite: './assets/char_protag_outfit_yukata_cream.png', splitTop: './assets/split_top_yukata_cream.png', icon: './assets/icon_top_yukata_cream.png', pairHair: 'yukata_cream' },
      { id: 'outfit_cafe_vest', name: '復古咖啡背心襯衫', cost: 1600, femaleFullSprite: './assets/char_protag_outfit_cafe_vest.png', splitTop: './assets/split_top_cafe_vest.png', icon: './assets/icon_top_cafe_vest.png', pairHair: 'cafe_vest' },
      { id: 'outfit_diner_stripe', name: '溫馨條紋看板娘圍裙', cost: 1400, femaleFullSprite: './assets/char_protag_outfit_diner_stripe.png', splitTop: './assets/split_top_diner_stripe.png', icon: './assets/icon_top_diner_stripe.png', pairHair: 'diner_stripe' },
      { id: 'outfit_kimono_red', name: '朱紅梅花節慶和服', cost: 2200, femaleFullSprite: './assets/char_protag_outfit_kimono_red.png', splitTop: './assets/split_top_kimono_red.png', icon: './assets/icon_top_kimono_red.png', pairHair: 'kimono_red' },
      { id: 'outfit_knit_cardigan', name: '麻花針織開衫領巾', cost: 1800, femaleFullSprite: './assets/char_protag_outfit_knit_cardigan.png', splitTop: './assets/split_top_knit_cardigan.png', icon: './assets/icon_top_knit_cardigan.png', pairHair: 'knit_cardigan' },
      { id: 'outfit_street_denim', name: '街頭牛仔外套圍裙', cost: 2000, femaleFullSprite: './assets/char_protag_outfit_street_denim.png', splitTop: './assets/split_top_street_denim.png', icon: './assets/icon_top_street_denim.png', pairHair: 'street_denim' },
      { id: 'set_minimal', name: '🌸 日系和服店長套裝', femaleFullSprite: './assets/char_protag_female_set_minimal.png', unlockTheme: 'minimal', setReward: true },
      { id: 'set_industrial', name: '⚙️ 工業丹寧店長套裝', femaleFullSprite: './assets/char_protag_female_set_industrial.png', unlockTheme: 'industrial', setReward: true },
      { id: 'set_girly', name: '🎀 少女粉甜店長套裝', femaleFullSprite: './assets/char_protag_female_set_girly.png', unlockTheme: 'girly', setReward: true }
    ],
    accessories: [
      { id: 'classic', name: '經典款', overlay: null },
      { id: 'cap', name: '黑色棒球帽', overlay: './assets/overlay_acc_cap.png' },
      { id: 'towel', name: '掛肩毛巾', overlay: './assets/overlay_acc_towel.png' },
      { id: 'prop_yukata_cream', name: '陶瓷清酒壺', cost: 500, icon: './assets/icon_prop_yukata_cream.png', matchTop: 'outfit_yukata_cream', isProp: true },
      { id: 'prop_cafe_vest', name: '木盤熱粥碗', cost: 500, icon: './assets/icon_prop_cafe_vest.png', matchTop: 'outfit_cafe_vest', isProp: true },
      { id: 'prop_diner_stripe', name: '熱湯碗湯匙', cost: 450, icon: './assets/icon_prop_diner_stripe.png', matchTop: 'outfit_diner_stripe', isProp: true },
      { id: 'prop_kimono_red', name: '玻璃汽水瓶', cost: 450, icon: './assets/icon_prop_kimono_red.png', matchTop: 'outfit_kimono_red', isProp: true },
      { id: 'prop_knit_cardigan', name: '木盤熱咖啡', cost: 550, icon: './assets/icon_prop_knit_cardigan.png', matchTop: 'outfit_knit_cardigan', isProp: true },
      { id: 'prop_street_denim', name: '竹製小蒸籠', cost: 550, icon: './assets/icon_prop_street_denim.png', matchTop: 'outfit_street_denim', isProp: true }
    ],
    expressions: [
      { id: 'classic', name: '經典微笑', sprite: null },
      { id: 'happy', name: '😊 開心', sprite: './assets/char_protag_female_happy.png' },
      { id: 'effort', name: '💪 加油努力', sprite: './assets/char_protag_female_effort.png' },
      { id: 'sad', name: '😢 難過', sprite: './assets/char_protag_female_sad.png' }
    ]
  };

  // 每日待辦任務（每晚打烊後自動刷新；鑽石稀有珍貴，需穩定出餐與完美火候）
  const DAILY_QUESTS = [
    { id: 'd_serve3', title: '今晚招待滿 3 位客人', target: 3, coinReward: 300, gemReward: 1, metric: 'eveningServed' },
    { id: 'd_perfect3', title: '今晚炒出 3 道 PERFECT 鍋氣料理', target: 3, coinReward: 450, gemReward: 2, metric: 'eveningPerfect' },
    { id: 'd_clean_perf', title: '零失誤完成今晚（無人離席且 ≥2 道完美）', target: 1, coinReward: 500, gemReward: 2, metric: 'eveningCleanPerfect' }
  ];

  // 通行證里程碑（6 等級雙軌道：裝潢 & 手藝，從「待辦任務」獨立搬移至底部工具列「里程碑」）
  const PASS_TIERS = [
    {
      level: 1,
      pt: 35,
      decor: { id: 'decor_1', icon: './assets/decor_maneki.png', label: '×500', coin: 500, gem: 0 },
      craft: { id: 'craft_1', icon: './assets/ui_wok_lv1.png', label: '×400', coin: 400, gem: 0 }
    },
    {
      level: 2,
      pt: 70,
      decor: { id: 'decor_2', icon: './assets/decor_lanterns.png', label: '×3', coin: 0, gem: 3, isGem: true },
      craft: { id: 'craft_2', icon: './assets/ui_burner_lv2.png', label: '×2', coin: 0, gem: 2, isGem: true }
    },
    {
      level: 3,
      pt: 105,
      decor: { id: 'decor_3', icon: './assets/decor_wood_menu.png', label: '×1200', coin: 1200, gem: 0 },
      craft: { id: 'craft_3', icon: './assets/ui_dock_recipes.png', label: '×1000', coin: 1000, gem: 0 }
    },
    {
      level: 4,
      pt: 140,
      decor: { id: 'decor_4', icon: './assets/ui_dock_style.png', label: '×6', coin: 0, gem: 6, isGem: true },
      craft: { id: 'craft_4', icon: './assets/ui_gem.png', label: '×5', coin: 0, gem: 5, isGem: true }
    },
    {
      level: 5,
      pt: 175,
      decor: { id: 'decor_5', icon: './assets/decor_plant.png', label: '×2400', coin: 2400, gem: 0 },
      craft: { id: 'craft_5', icon: './assets/ui_coin.png', label: '×2000', coin: 2000, gem: 0 }
    },
    {
      level: 6,
      pt: 210,
      decor: { id: 'decor_6', icon: './assets/ui_gem.png', label: '×12', coin: 0, gem: 12, isGem: true },
      craft: { id: 'craft_6', icon: './assets/ui_wok_lv3.png', label: '×10', coin: 0, gem: 10, isGem: true }
    }
  ];

  // 鑽石兌換金幣
  const DIAMOND_EXCHANGES = [
    { id: 'ex_small', gems: 5, cash: 1000, label: '手頭小補貼' },
    { id: 'ex_mid', gems: 15, cash: 3500, label: '裝潢加速包（省更多）' },
    { id: 'ex_big', gems: 35, cash: 9000, label: '店面翻新大禮包' }
  ];

  // 鑽石限定購買特區（預留專屬裝潢／特權按鍵，可持續擴充）
  const DIAMOND_DECOR_SLOTS = [
    {
      id: 'gem_starlight',
      name: '星光暖燈氛圍',
      icon: '✨',
      gemCost: 20,
      buffLabel: '小費 +6%',
      buff: { tipBonus: 0.06 },
      desc: '為外場點綴柔和閃爍的深夜金星微光，提升整間小店的浪漫療癒感。'
    },
    {
      id: 'gem_vip_slot',
      name: '鑽石預留特權飾品位',
      icon: '💎',
      gemCost: 30,
      buffLabel: '全體耐心 +6s',
      buff: { patienceBonus: 6 },
      desc: '鑽石限定預留按鍵（待設計專屬飾品），搶先解鎖即可享全體耐心 +6 秒加成！'
    }
  ];

  // 鑽石專屬・內場 UI 介面造型（僅限鑽石購買，均 100+ 鑽石，可愛甜美最高價！）
  const KITCHEN_UI_SKINS = [
    {
      id: 'classic',
      name: '經典暖光內場 UI',
      icon: '🏮',
      gemCost: 0,
      thumb: null,
      buffLabel: '預設暖木',
      buff: {},
      desc: '樸實親切的台灣深夜暖木灶台介面。'
    },
    {
      id: 'minimal',
      name: '日系簡約內場 UI',
      icon: '🌿',
      gemCost: 38,
      thumb: './assets/thumb_kui_minimal.jpg',
      buffLabel: '燒焦速度 -8%',
      buff: { burnSlow: 0.08 },
      desc: '暖白無印奶油面板、深藍火力鍵與溫潤陶橘滑動開關。'
    },
    {
      id: 'industrial',
      name: '復古工業內場 UI',
      icon: '⚙️',
      gemCost: 55,
      thumb: './assets/thumb_kui_industrial.jpg',
      buffLabel: '小費 +8%',
      buff: { tipBonus: 0.08 },
      desc: '鉚釘鍛鐵控制台、暖橘指示燈火力鈕與金屬古銅操縱面板。'
    },
    {
      id: 'girly',
      name: '可愛甜美內場 UI',
      icon: '🎀',
      gemCost: 78,
      thumb: './assets/thumb_kui_girly.jpg',
      buffLabel: '小費 +10%・耐心 +4s',
      buff: { tipBonus: 0.10, patienceBonus: 4 },
      desc: '最高階鑽石限定！草莓奶油蕾絲虛線面板、愛心編號格與粉紅蝴蝶結點單卡。'
    }
  ];

  function getPartPrice(themeId, partId) {
    const t = SHOP_THEMES.find((x) => x.id === themeId);
    if (t && t.partPrices && typeof t.partPrices[partId] === 'number') {
      return t.partPrices[partId];
    }
    const p = SHOP_PARTS.find((x) => x.id === partId);
    return p ? p.basePrice : 1000;
  }

  // ===== 四分類具象化備料檯（依菜譜下料順序：爆香辛料 → 肉蛋海鮮 → 醬料 → 青菜配料） =====
  const INGREDIENT_CATEGORIES = [
    { id: 'aroma', label: '爆香辛料', icon: '🧄', bg: './assets/pantry_bg_aroma.jpg', sceneLabel: '老木砧板切料檯' },
    { id: 'protein', label: '肉蛋主料', icon: '🥩', bg: './assets/pantry_bg_protein.jpg', sceneLabel: '碎冰保鮮備料檯' },
    { id: 'sauce', label: '醬料', icon: '🫙', bg: './assets/pantry_bg_sauce.jpg', sceneLabel: '木質調味瓶架' },
    { id: 'veggie', label: '青菜配料', icon: '🥬', bg: './assets/pantry_bg_veggie.jpg', sceneLabel: '竹編農產菜籃檯' }
  ];

  const INGREDIENTS = [
    // 醬料類 (5) — 手繪具象化瓶罐道具
    { id: 'soy_wine', name: '醬油米酒', category: 'sauce', img: './assets/food/prop_soy_wine.png', icon: '🍶', color: '#5b2814', liquidColor: '#7a3316', shape: 'sauce', isLiquid: true },
    { id: 'shacha', name: '沙茶醬', category: 'sauce', img: './assets/food/prop_shacha.png', icon: '🫙', color: '#7a3f1d', liquidColor: '#8d4820', shape: 'sauce', isLiquid: true },
    { id: 'vinegar_sauce', name: '烏醋糖醋', category: 'sauce', img: './assets/food/prop_vinegar.png', icon: '🧴', color: '#3f1d0b', liquidColor: '#6b2310', shape: 'sauce', isLiquid: true },
    { id: 'sesame_oil', name: '黑麻油露', category: 'sauce', img: './assets/food/prop_sesame_oil.png', icon: '🪔', color: '#3b180a', liquidColor: '#522411', shape: 'sauce', isLiquid: true },
    { id: 'sweet_chili', name: '甜辣金沙', category: 'sauce', img: './assets/food/prop_sweet_chili.png', icon: '🥫', color: '#b91c1c', liquidColor: '#d97706', shape: 'sauce', isLiquid: true },

    // 爆香辛料 (4) — 老木砧板備料檯
    { id: 'garlic', name: '蒜末菜脯', category: 'aroma', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5e1b9', shape: 'minced' },
    { id: 'ginger', name: '老薑絲', category: 'aroma', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#e9c46a', shape: 'ginger' },
    { id: 'chili', name: '紅辣椒', category: 'aroma', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#e03e2d', shape: 'chili' },
    { id: 'scallion', name: '青蔥段', category: 'aroma', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#3ea34b', shape: 'scallion' },

    // 肉蛋海鮮 (6) — 碎冰保鮮備料檯
    { id: 'beef', name: '牛肉片', category: 'protein', img: './assets/food/ing_beef.png', icon: '🥩', color: '#8f3026', cookedColor: '#5c2c1d', shape: 'slice' },
    { id: 'chicken', name: '雞肉塊', category: 'protein', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#e07a5f', cookedColor: '#9b4222', shape: 'chunk' },
    { id: 'egg', name: '金黃蛋液', category: 'protein', img: './assets/food/ing_egg.png', icon: '🥚', color: '#facc15', cookedColor: '#eab308', shape: 'egg', isLiquid: true, liquidColor: '#fbbf24' },
    { id: 'clams', name: '鮮蛤蜊', category: 'protein', img: './assets/food/ing_clams.png', icon: '🦪', color: '#9ca3af', cookedColor: '#cbd5e1', shape: 'clam' },
    { id: 'shrimp', name: '酥蝦球', category: 'protein', img: './assets/food/ing_shrimp.png', icon: '🍤', color: '#fb923c', cookedColor: '#ea580c', shape: 'chunk' },
    { id: 'squid', name: '酥龍珠', category: 'protein', img: './assets/food/ing_squid.png', icon: '🦑', color: '#d4a373', cookedColor: '#b45309', shape: 'chunk' },
    { id: 'tangyuan', name: '客家湯圓', category: 'protein', img: './assets/food/ing_tangyuan.png', icon: '🍡', color: '#f5f0e1', cookedColor: '#e9dfc8', shape: 'chunk' },
    { id: 'pork_knuckle', name: '滷豬腳塊', category: 'protein', img: './assets/food/ing_pork_knuckle.png', icon: '🍖', color: '#e6b89c', cookedColor: '#8b4513', shape: 'chunk' },
    { id: 'noodles', name: '泡麵麵餅', category: 'protein', img: './assets/food/ing_noodles.png', icon: '🍜', color: '#eab308', cookedColor: '#b45309', shape: 'chunk' },

    // 青菜配料 (3) — 竹編農產菜籃檯
    { id: 'spinach', name: '空心菜', category: 'veggie', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2f9e44', cookedColor: '#1f7a34', shape: 'leaf' },
    { id: 'basil', name: '九層塔', category: 'veggie', img: './assets/food/ing_basil.png', icon: '🍃', color: '#2b7a3d', shape: 'basil' },
    { id: 'peanut', name: '脆花生', category: 'veggie', img: './assets/food/ing_peanut.png', icon: '🥜', color: '#d4a373', shape: 'peanut' }
  ];

  // 為每道菜譜補齊 requiredIngredients、preferredHeat、stepsHint、storyNote
  const HEAT_LABELS = ['關火', '小火', '中火', '大火', '猛火'];
  const RECIPE_META = {
    scallion_beef: {
      requiredIngredients: ['garlic', 'beef', 'soy_wine', 'scallion'],
      storyNote: '開店第一夜學會的招牌菜，老客人總說巷口聞到這股蔥蒜鍋氣就安心。'
    },
    shacha_spinach: {
      requiredIngredients: ['garlic', 'spinach', 'shacha', 'chili'],
      storyNote: '猛火快炒保留空心菜翠綠脆口，是加班族下班最愛的解壓菜。'
    },
    caipu_egg: {
      requiredIngredients: ['garlic', 'egg', 'soy_wine', 'scallion'],
      storyNote: '傳自外婆的老菜脯配方，蛋液繞圈煎出焦邊最古早味。'
    },
    sanbei_chicken: {
      requiredIngredients: ['ginger', 'chicken', 'sesame_oil', 'basil'],
      storyNote: '黑麻油與老薑煸透，最後一把九層塔掀蓋瞬間整間店都暖了。'
    },
    kungpao_chicken: {
      requiredIngredients: ['chili', 'chicken', 'vinegar_sauce', 'peanut'],
      storyNote: '乾辣椒切忌燒黑，糖醋香麻配最後撒上的酥脆花生最對味。'
    },
    ginger_clams: {
      requiredIngredients: ['ginger', 'clams', 'soy_wine', 'basil'],
      storyNote: '每日傍晚漁港直送蛤蜊，米酒一熗開殼瞬間鮮甜撲鼻。'
    },
    pickled_beef: {
      requiredIngredients: ['garlic', 'beef', 'vinegar_sauce', 'scallion'],
      storyNote: '林師傅收工後的私房點子，烏醋配酸菜脆爽又解膩。'
    },
    garlic_spicy_spinach: {
      requiredIngredients: ['chili', 'spinach', 'soy_wine', 'garlic'],
      storyNote: '小芸說加班太累就想吃這盤蒜酥帶辣的翠綠青菜。'
    },
    basil_caipu_egg: {
      requiredIngredients: ['garlic', 'egg', 'sweet_chili', 'basil'],
      storyNote: '志明跑夜車必點的升級版，甜辣醬與九層塔讓菜脯蛋更有靈魂。'
    },
    sesame_sanbei: {
      requiredIngredients: ['ginger', 'chicken', 'sesame_oil', 'basil'],
      storyNote: '美鳳姊說天冷的時候多放老薑片與黑麻油最暖胃。'
    },
    weekly_golden_tofu: {
      requiredIngredients: ['garlic', 'egg', 'sweet_chili', 'scallion'],
      storyNote: '第一週夜市彈珠台贏來的靈感，鹹蛋黃裹住滑嫩豆腐金亮迷人。'
    },
    weekly_pineapple_shrimp: {
      requiredIngredients: ['ginger', 'shrimp', 'sweet_chili', 'peanut'],
      storyNote: '酸甜鳳梨配上酥脆蝦球，連平常挑食的小朋友都搶著吃。'
    },
    weekly_hakka_stirfry: {
      requiredIngredients: ['chili', 'beef', 'vinegar_sauce', 'scallion'],
      storyNote: '客家阿婆口傳比例，大火收乾醬油烏醋把魷魚豆干炒出焦香。'
    },
    weekly_kungpao_egg: {
      requiredIngredients: ['chili', 'egg', 'vinegar_sauce', 'peanut'],
      storyNote: '香酥皮蛋搭配宮保糖醋汁，越吃越涮嘴的下酒好菜。'
    },
    weekly_salt_squid: {
      requiredIngredients: ['garlic', 'squid', 'soy_wine', 'basil'],
      storyNote: '夜市人氣王龍珠猛火快炒，九層塔一落整條街都在吞口水。'
    },
    weekly_scallion_pork: {
      requiredIngredients: ['garlic', 'beef', 'soy_wine', 'scallion'],
      storyNote: '厚切肉片逼出焦香油脂，大量青蔥快翻出令人難忘的脆嫩口感。'
    },
    story_hakka_tangyuan: {
      requiredIngredients: ['garlic', 'tangyuan', 'soy_wine', 'spinach'],
      storyNote: '陳老師與人氣明星安安兒時練舞唱歌後最愛一起吃的巷口老奶奶客家鹹湯圓，一口暖湯唱出青春回憶。'
    },
    story_pork_knuckle_rice: {
      requiredIngredients: ['ginger', 'pork_knuckle', 'soy_wine', 'spinach'],
      storyNote: '林校長與吳伯伯學生時代一起存錢才吃得到的月底學生餐廳豬腳飯，滷香裡藏著各自追夢的青春約定。'
    },
    story_fullmoon_noodles: {
      requiredIngredients: ['garlic', 'noodles', 'shacha', 'spinach'],
      storyNote: '健太老師與建築系大學生小晴在滿月夜暢談老屋與舊車站改造的暖心宵夜，一碗頂著圓潤月見蛋黃的台味炒泡麵，致敬所有被溫柔留下的老地方。'
    }
  };

  RECIPES.forEach((r) => {
    const meta = RECIPE_META[r.id] || {};
    r.requiredIngredients = meta.requiredIngredients || ['garlic', 'beef', 'soy_wine', 'scallion'];
    r.preferredHeat = {
      ideal: r.idealFire || 3,
      min: Math.max(1, (r.idealFire || 3) - 1),
      max: Math.min(4, (r.idealFire || 3) + 1),
      label: HEAT_LABELS[r.idealFire || 3]
    };
    r.stepsHint = r.requiredIngredients
      .map((iid) => {
        const ing = INGREDIENTS.find((x) => x.id === iid);
        return ing ? `${ing.icon}${ing.name}` : iid;
      })
      .join(' → ');
    r.storyNote = meta.storyNote || r.tip;
  });

  // ===== 第 20、30 天篇章新特殊顧客（共用現有高品質手繪立繪） =====
  const EXTRA_VIPS = [
    {
      id: 'wubo',
      name: '吳伯伯',
      title: '老街中藥行掌櫃',
      sprite: './assets/char_vip_wubo.png',
      spriteHappy: './assets/char_vip_wubo.png',
      spriteAngry: './assets/char_vip_wubo.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.45,
      unlockChapter: 20,
      bio: '經營百年老中藥行，最講究老薑、麻油與火候的層次，說話溫厚有智慧。',
      favorites: ['story_pork_knuckle_rice', 'sanbei_chicken', 'sesame_sanbei', 'ginger_clams'],
      lines: {
        arrive: ['夜涼如水，來碗薑香暖身最妥當。', '小掌櫃，今晚的麻油氣真順喔！'],
        seeing: {
          perfect: ['色澤溫潤、藥膳辛香撲鼻，火候到了！'],
          good: ['擺盤樸實乾淨，真有老派手藝的味道。'],
          watery: ['水氣稍微重了一點，再收乾會更香。'],
          burnt: ['哎呀，過燥了些，下回記得勤翻鍋。']
        },
        eating: {
          perfect: ['這口暖到丹田去了！以後老朽每週都要來報到。'],
          good: ['順口暖胃，真是巷子裡的寶藏小店。'],
          watery: ['味道溫和，若猛火再逼一下香氣會更透。'],
          burnt: ['微苦了點，不過年輕人勤練一定會更穩。']
        }
      }
    },
    {
      id: 'kevin',
      name: '凱文',
      title: '旅遊美食 Vlog 主播',
      sprite: './assets/char_vip_kevin.png',
      spriteHappy: './assets/char_vip_kevin.png',
      spriteAngry: './assets/char_vip_kevin.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.5,
      unlockChapter: 20,
      bio: '專拍台灣巷弄深夜食堂，看到油亮出鍋的畫面會忍不住驚呼。',
      favorites: ['scallion_beef', 'kungpao_chicken', 'weekly_salt_squid'],
      lines: {
        arrive: ['哈囉老闆！粉絲推薦說這裡鍋氣超猛～', '今晚來拍一集「深夜熱炒秘境」啦！'],
        seeing: {
          perfect: ['鏡頭快拍！這光澤跟熱氣直接爆擊螢幕！'],
          good: ['看起來好讚，暖燈搭這盤超有質感！'],
          watery: ['嗯…稍微清淡一點，先試一口味道！'],
          burnt: ['哇喔，這色澤有點偏「重烘培」啦哈哈！']
        },
        eating: {
          perfect: ['太神啦！！這就是台灣深夜熱炒的靈魂！'],
          good: ['很真實好吃，完全不愧對粉絲口袋名單！'],
          watery: ['可惜少了點爆香鍋氣，下次回訪再拍滿分版！'],
          burnt: ['稍微焦苦了點，老闆辛苦了，剪片我幫妳修暖一點～']
        }
      }
    },
    {
      id: 'kenta',
      name: '健太',
      title: '日本旅台建築師',
      sprite: './assets/char_vip_kenta.png',
      spriteHappy: './assets/char_vip_kenta.png',
      spriteAngry: './assets/char_vip_kenta.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.55,
      unlockChapter: 30,
      bio: '來台北參與老屋修復案，下班最愛坐在台式吧台感受像家一樣的暖黃燈光。',
      favorites: ['story_fullmoon_noodles', 'caipu_egg', 'ginger_clams', 'weekly_golden_tofu'],
      lines: {
        arrive: ['こんばんは！今天的風有點涼，好想吃熱炒。', '這個燈籠的光線，讓我想起東京的小巷食堂。'],
        seeing: {
          perfect: ['うわぁ！キラキラしてる！好閃亮好香！'],
          good: ['看起來很溫暖，いただきま～す！'],
          watery: ['喔，比較像清淡煮物，先吃一口看看。'],
          burnt: ['有點焦黑呢…大丈夫、謝謝老闆用心。']
        },
        eating: {
          perfect: ['最高！比居酒屋還讓人放鬆，真的好感動！'],
          good: ['很溫柔的味道，一個人吃飯也覺得不孤單。'],
          watery: ['味道溫溫的，下次再多炒出一点鍋氣試試！'],
          burnt: ['有點苦苦的，下次慢慢來沒關係喔。']
        }
      }
    },
    {
      id: 'xiaoqing',
      name: '小晴',
      title: '建築系大學生',
      sprite: './assets/char_vip_xiaoqing.png',
      spriteHappy: './assets/char_vip_xiaoqing.png',
      spriteAngry: './assets/char_vip_xiaoqing.png',
      isRegular: false,
      isVip: true,
      vipTipBonus: 0.5,
      unlockChapter: 30,
      bio: '熱愛老建築的建築系大學生，從大一開始就是健太老師的忠實粉絲，書包裡永遠帶著素描本和珍珠奶茶。',
      favorites: ['story_fullmoon_noodles', 'shacha_spinach', 'garlic_spicy_spinach', 'weekly_pineapple_shrimp'],
      lines: {
        arrive: ['剛從系館畫完透視圖～老闆今晚也有留燈嗎？', '好餓喔！拿著珍奶跟速寫本來補一下靈感能量！'],
        seeing: {
          perfect: ['哇～這色澤跟暖燈光影太犯規了，我要先畫一張草圖！'],
          good: ['這盤熱炒跟磨石子吧台超搭的，構圖一百分！'],
          watery: ['嗯，比較清爽耶，先喝一口珍奶再嚐嚐看～'],
          burnt: ['哎呀火候像趕圖一樣太猛啦，沒關係老闆辛苦了！']
        },
        eating: {
          perfect: ['超好吃！！評圖熬夜的疲憊一秒歸零，靈感滿出來了！'],
          good: ['暖暖地吃完超舒服，回去畫設計圖一定超順！'],
          watery: ['味道溫溫的，下次再催出更香的鍋氣一定超讚！'],
          burnt: ['微苦啦哈哈～就像沒睡飽畫歪的線條，下次一定滿分！']
        }
      }
    }
  ];
  VIP_CUSTOMERS.push(...EXTRA_VIPS);

  // ===== 第 10 / 20 / 30 天篇章故事觸發器 =====
  const CHAPTER_STORIES = {
    10: {
      title: '第 10 天篇章・巷口歌聲與鹹湯圓',
      isStoryNight: true,
      bannerSub: '第 10 天・特別故事夜',
      bannerTitle: '⭐ 巷口歌聲與鹹湯圓',
      bannerTag: '陳老師與人氣明星安安的童年秘密！',
      unlockRecipes: ['story_hakka_tangyuan'],
      unlockVips: ['star', 'teacher'],
      storyGuests: [
        { customerId: 'teacher', recipeId: 'story_hakka_tangyuan', arriveLine: '老闆，我們就在這兒等你的巷口客家鹹湯圓喔♪' },
        { customerId: 'star', recipeId: 'story_hakka_tangyuan', arriveLine: '耶～好久沒跟陳老師一起吃鹹湯圓了，超級期待！' }
      ],
      rewardExp: 150,
      rewardCash: 1200,
      rewardGems: 10,
      intro: BONUS_DAY10_STORY.intro,
      outro: BONUS_DAY10_STORY.outro
    },
    20: {
      title: '第 20 天篇章・分岔夢想與豬腳飯',
      isStoryNight: true,
      bannerSub: '第 20 天・特別故事夜',
      bannerTitle: '⭐ 分岔夢想與豬腳飯',
      bannerTag: '林校長與吳伯伯的青春重逢！',
      unlockRecipes: ['story_pork_knuckle_rice'],
      unlockVips: ['principal', 'wubo'],
      storyGuests: [
        { customerId: 'principal', recipeId: 'story_pork_knuckle_rice', arriveLine: '吳兄，今晚咱們又像學生時代一樣等月底豬腳飯囉！' },
        { customerId: 'wubo', recipeId: 'story_pork_knuckle_rice', arriveLine: '哈哈！老闆，就拜託你幫老哥倆重溫青春的滷香啦！' }
      ],
      rewardExp: 200,
      rewardCash: 1600,
      rewardGems: 5,
      intro: [
        { speaker: '表弟 阿凱', sprite: './assets/char_helper_akai.png', text: '老闆！今天滿【第 20 天】囉，今晚是特別故事夜，只有兩位老朋友預約包場——林校長跟老街中藥行的吳伯伯！' },
        { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '兩位老同學久違重聚，今晚店裡就包給你們慢慢聊喔！' },
        { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '哎呀吳兄，一轉眼幾十年過去了，當年咱們倆可是每晚在圖書館一起苦讀的好夥伴呢。' },
        { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '哈哈是啊！後來夢想分岔在不同道路上——你去當了春風化雨的校長，我守著家裡的老中藥行各自打拼。', choices: [
          {
            label: '「雖然走不同路，能重聚吃宵夜最珍貴！」',
            replyLines: [
              { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '說得真好！人生的分岔路上，最暖的就是還有個老友記得你年輕時的模樣。' }
            ]
          },
          {
            label: '「兩位當年讀書最想念哪一道菜呀？」',
            replyLines: [
              { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '這還用說！當然是學生餐廳每個月月底才出現一次的——【懷舊滷豬腳飯】啊！' }
            ]
          }
        ]},
        { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '那時候兩個人窮得叮噹響，總是一起存銅板，就等月底那天一人嗑一大碗油亮亮的豬腳飯、配酸菜和滷蛋！', choices: [
          {
            label: '「老薑爆香、醬汁滷透…我馬上煮出來！」',
            replyLines: [
              { speaker: '我（店長）・靈感閃現', sprite: 'PROTAGONIST', isProtag: true, text: '腦海裡冒出濃郁滷香——老薑片爆香、軟嫩豬腳拌入古早醬油米酒慢燒收汁，再搭脆酸菜與青江菜！', unlockRecipeId: 'story_pork_knuckle_rice', dishImg: './assets/food/dish_pork_knuckle_rice.png', dishLabel: '✨ 靈感解鎖：懷舊豬腳飯' }
            ]
          },
          {
            label: '「今晚不用存銅板，我請兩位重溫月底加菜！」',
            replyLines: [
              { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '哇哈哈哈！老校長聽見沒，老闆這麼懂我們老哥倆的心！快端上桌吧！', unlockRecipeId: 'story_pork_knuckle_rice', dishImg: './assets/food/dish_pork_knuckle_rice.png', dishLabel: '✨ 靈感解鎖：懷舊豬腳飯' }
            ]
          }
        ]}
      ],
      outro: [
        { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '唔…這一口油亮滷汁拌白飯，配上酸菜和青江菜，真的讓我一秒回到當年跟你在宿舍搶飯吃的模樣！' },
        { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '謝謝老闆，讓我們這對各奔東西追夢的老夥伴，在暖燈下重新找回了最初的那份熱血。', choices: [
          {
            label: '「兩位各有精彩，這裡永遠留好位子！」',
            replyLines: [
              { speaker: '林校長 & 吳伯伯', sprite: './assets/char_vip_wubo.png', text: '好！以後每個月我們都來這兒「月底加菜」敘舊！' }
            ]
          },
          {
            label: '「下次帶學生或街坊朋友一起來熱鬧熱鬧！」',
            replyLines: [
              { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '一定一定！從明天起熟客們搞不好會一次連點兩道菜，老闆準備好接招囉！' }
            ]
          }
        ]},
        { speaker: '🎉 第 20 天故事夜圓滿落幕', sprite: './assets/char_vip_principal.png', text: '獲得 +200 EXP、NT$ 1,600、💎 +5！永久收錄特別菜譜【懷舊豬腳飯】，解鎖【林校長】與【吳伯伯】，明天起熟客可能連點兩道菜！' }
      ]
    },
    30: {
      title: '第 30 天篇章・滿月老站與月見炒麵',
      isStoryNight: true,
      bannerSub: '第 30 天・滿月故事夜',
      bannerTitle: '🌕 滿月老站與月見炒麵',
      bannerTag: '建築系大學生小晴與偶像健太老師的暖心重逢！',
      unlockRecipes: ['story_fullmoon_noodles'],
      unlockVips: ['kenta', 'xiaoqing'],
      storyGuests: [
        { customerId: 'kenta', recipeId: 'story_fullmoon_noodles', arriveLine: '今晚的月亮好圓，好期待老闆的「深夜月見炒泡麵」✨' },
        { customerId: 'xiaoqing', recipeId: 'story_fullmoon_noodles', arriveLine: '能跟偶像健太老師一起等「深夜月見炒泡麵」，根本作夢吧！' }
      ],
      rewardExp: 250,
      rewardCash: 2200,
      rewardGems: 8,
      intro: [
        { speaker: '表弟 阿凱', sprite: './assets/char_helper_akai.png', text: '老闆！今天是開店滿【第 30 天・滿月紀念夜】囉！建築師健太老師跟建築系大學生小晴說要來店裡聊天慶祝！' },
        { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '歡迎兩位！哇～小晴剛下課還抱著素描本和珍奶呀，今晚請慢坐！' },
        { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '天啊…老闆你快掐我一下！我真的跟【健太老師】坐在同一張吧台耶！我也是讀建築系的，從大一開始就超級崇拜老師的作品！' },
        { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'えっ、ほんとうに？謝謝妳喜歡我的設計～真是好有緣分啊！' },
        { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '我超愛老師幫小鎮做的那個【木構展望地標】，還有把【廢棄老火車站改造成觀光景點】的風格——保留紅磚拱門、舊磨石子地和暖黃燈光，沒有全部拆光光真的超溫柔！', choices: [
          {
            label: '「老師改造的老車站真的好有台灣味又好溫暖！」',
            replyLines: [
              { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: '嬉しい！我希望每個老地方留下的不只是磚瓦，還有大家曾經在月台等車、聊天的溫度。' }
            ]
          },
          {
            label: '「小晴連速寫本都畫了老師的作品嗎？」',
            replyLines: [
              { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '有有有！這整本都是我去寫生時畫的拱門和光影，今天竟然能拿給老師本尊看，我手都在發抖啦！' }
            ]
          }
        ]},
        { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '上次我就是在那座改造後的老車站廣場畫畫到傍晚，剛好遇到又大又圓的滿月～那時心裡超想吃一碗頂著圓潤蛋黃、拌滿沙茶香的【深夜月見炒泡麵】！', choices: [
          {
            label: '「把滿月放進碗裡…月見炒泡麵我來做！」',
            replyLines: [
              { speaker: '我（店長）・靈感閃現', sprite: 'PROTAGONIST', isProtag: true, text: '靈感湧現——蒜末爆香、拌入正宗沙茶醬與翠綠空心菜，再臥上一顆像滿月一樣圓亮的金黃月見蛋！', unlockRecipeId: 'story_fullmoon_noodles', dishImg: './assets/food/dish_fullmoon_noodles.png', dishLabel: '✨ 靈感解鎖：深夜月見炒泡麵' }
            ]
          },
          {
            label: '「今晚就用滿月炒麵敬你們的建築夢想！」',
            replyLines: [
              { speaker: '健太 & 小晴', sprite: './assets/char_vip_xiaoqing.png', text: 'うわぁ～太幸福了吧！！老闆快幫我們煮兩碗「深夜月見炒泡麵」吧！', unlockRecipeId: 'story_fullmoon_noodles', dishImg: './assets/food/dish_fullmoon_noodles.png', dishLabel: '✨ 靈感解鎖：深夜月見炒泡麵' }
            ]
          }
        ]}
      ],
      outro: [
        { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'うまい！！蛋黃戳破拌進沙茶麵裡的那瞬間，真的就像把今晚的滿月和這家老店的暖光都吃進肚子裡了！' },
        { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '而且剛剛健太老師竟然幫我看完速寫本，還說我抓光影很有天份，邀我下次去觀摩他的老屋修復案耶！', choices: [
          {
            label: '「太棒了！未來換小晴改造屬於自己的老地標！」',
            replyLines: [
              { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '我一定會加油的！到時候完工慶功宴，我也要拉老師回來吃月見炒泡麵！' }
            ]
          },
          {
            label: '「做設計遇到卡關，隨時來喝杯熱茶聊聊喔！」',
            replyLines: [
              { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: '一定！其實我最近的老屋案子正有一點小煩惱…晚點打烊回休息室再跟老闆聊聊喔！' }
            ]
          }
        ]},
        { speaker: '🎉 第 30 天滿月故事夜達成', sprite: 'PROTAGONIST', isProtag: true, text: '獲得 +250 EXP、NT$ 2,200、💎 +8！永久收錄特別菜譜【深夜月見炒泡麵】，解鎖【健太】與【小晴】，並開啟休息室每月煩惱聊天！' }
      ]
    }
  };

  // ===== 每月（每 30 天）特殊顧客煩惱聊天事件（給予靈感碎片＋EXP＋鑽石） =====
  const WORRY_EVENTS = [
    {
      id: 'worry_kenta',
      customerId: 'kenta',
      customerName: '健太',
      customerTitle: '日本旅台建築師',
      sprite: './assets/char_vip_kenta.png',
      title: '健太的深夜心事',
      opening: '「老闆…其實我接下的老屋修復案被業主嫌太舊想全部打掉。明明這些磨石子地板和木頭這麼有溫度，我不知道該怎麼堅持…」',
      choices: [
        {
          label: '「留下舊磨石子，就像老鐵鍋越用越香。」',
          reply: '「原來如此！炒鍋養油需要時間，老房子也是！我明天要把這家店的暖光照片也放進提案裡，謝謝妳讓我找回勇氣！」'
        },
        {
          label: '「別急，先吃口熱炒再想怎麼說服他。」',
          reply: '「哈哈，每次聞到蔥蒜香心情就變穩了。我決定邀請業主親自來老屋裡喝一杯茶、感受夜晚的樣子！」'
        },
        {
          label: '「新舊混搭，也能創造出獨特風格呀！」',
          reply: '「這個點子太棒了！像妳的店一樣既有老味道又有新靈魂，我整個人瞬間充滿靈感了！」'
        }
      ],
      rewardShards: 3,
      rewardExp: 150,
      rewardGems: 2
    },
    {
      id: 'worry_xiaoqing',
      customerId: 'xiaoqing',
      customerName: '小晴',
      customerTitle: '建築系大學生',
      sprite: './assets/char_vip_xiaoqing.png',
      title: '小晴的畢業設計煩惱',
      opening: '「老闆…我的畢業設計想改造一座廢棄的老地方車站，但同學都做超炫的玻璃摩天大樓，我好擔心自己的設計會不會太安靜、不夠搶眼…」',
      choices: [
        {
          label: '「就像這間小店一樣，讓人想留下來的溫度最搶眼。」',
          reply: '「嗚…被老闆這麼一說眼眶突然熱熱的！對呀，建築最重要的不是有多高，而是走進去的人覺得幸不幸福！我明天就照原本的心意繼續畫！」'
        },
        {
          label: '「健太老師也最喜歡有故事的老地方，妳一定要堅持！」',
          reply: '「對耶！我也要把老車站的暖黃燈光跟磨石子月台畫得更溫柔，謝謝老闆替我補滿信心和能量！」'
        }
      ],
      rewardShards: 3,
      rewardExp: 150,
      rewardGems: 2
    },
    {
      id: 'worry_wubo',
      customerId: 'wubo',
      customerName: '吳伯伯',
      customerTitle: '老街中藥行掌櫃',
      sprite: './assets/char_vip_wubo.png',
      title: '吳伯伯的傳承煩惱',
      opening: '「年輕人越來越少走進中藥行了，我在想這些老薑、八角和古法配方，是不是終究會被時代忘掉…」',
      choices: [
        {
          label: '「放進家常熱炒裡，年輕人一定會愛上！」',
          reply: '「哈哈！好主意！下週我拿店裡的特製香料包送妳試試，讓大家從餐桌重新認識老味道！」'
        },
        {
          label: '「只要有人還記得味道，它就永遠不會消失。」',
          reply: '「聽妳一句話勝過喝十碗茶！只要巷子裡還有這盞暖燈，老街的味道就一直都在。」'
        }
      ],
      rewardShards: 3,
      rewardExp: 150,
      rewardGems: 2
    }
  ];

  // ===== 經驗等級（EXP / LV）與 3 個輕量體感技能 =====
  const LEVEL_SKILLS = [
    { level: 10, id: 'pantry_hint', icon: '💡', name: '食材盤推薦提示', desc: '食材盤自動標記本道菜所需的分類分頁與推薦食材亮框，再也不用擔心拿錯料。' },
    { level: 20, id: 'daily_special', icon: '⭐', name: '今日特餐指定', desc: '可自由指定 1 道已解鎖菜色為「今日特餐」，大幅提高客人點這道菜的機率！' },
    { level: 30, id: 'helper_pass', icon: '✋', name: '小幫手神助攻遞料', desc: '烹調時表弟／表妹會從鍋邊伸手遞來「下一個要放的食材」，點一下直接入鍋免切分頁！' }
  ];

  const LEVEL_REWARDS = [
    { level: 5, coin: 600, gem: 1, label: 'NT$ 600 ＋ 💎 1' },
    { level: 10, coin: 900, gem: 2, label: 'NT$ 900 ＋ 💎 2（解鎖技能！）' },
    { level: 15, coin: 1200, gem: 2, label: 'NT$ 1,200 ＋ 💎 2' },
    { level: 20, coin: 1600, gem: 3, label: 'NT$ 1,600 ＋ 💎 3（解鎖技能！）' },
    { level: 25, coin: 2000, gem: 3, label: 'NT$ 2,000 ＋ 💎 3' },
    { level: 30, coin: 3000, gem: 5, label: 'NT$ 3,000 ＋ 💎 5（解鎖終極技能！）' }
  ];

  // ===== 特別顧客故事模式・連結第 10 / 20 / 30 天與三組連續雙視角（6 位 VIP × 3 章 = 18 章） =====
  const VIP_STORY_META = {
    star:      { unlockAfterDay: 10, prerequisiteVip: null,        order: 1, groupLabel: '🏮 第 10 天後續・巷口歌聲與鹹湯圓', arcTag: '承接第 10 天・先完成安安線解鎖老師視角' },
    teacher:   { unlockAfterDay: 10, prerequisiteVip: 'star',      order: 2, groupLabel: '🏮 第 10 天後續・巷口歌聲與鹹湯圓', arcTag: '老師視角・需先完成安安路線全部 3 章' },
    principal: { unlockAfterDay: 20, prerequisiteVip: null,        order: 3, groupLabel: '🏮 第 20 天後續・分岔夢想與豬腳飯', arcTag: '承接第 20 天・先完成校長線解鎖吳伯伯視角' },
    wubo:      { unlockAfterDay: 20, prerequisiteVip: 'principal', order: 4, groupLabel: '🏮 第 20 天後續・分岔夢想與豬腳飯', arcTag: '吳伯伯視角・需先完成林校長路線全部 3 章' },
    xiaoqing:  { unlockAfterDay: 30, prerequisiteVip: null,        order: 5, groupLabel: '🌕 第 30 天後續・滿月老站與月見炒麵', arcTag: '承接第 30 天・先完成小晴線解鎖健太視角' },
    kenta:     { unlockAfterDay: 30, prerequisiteVip: 'xiaoqing',  order: 6, groupLabel: '🌕 第 30 天後續・滿月老站與月見炒麵', arcTag: '健太視角・需先完成小晴路線全部 3 章' }
  };

  // ===== 特別顧客專屬故事章節（金幣解鎖門票・6 位 VIP 顧客 × 3 章 = 18 章，一般路人不進此線） =====
  // 數值節奏：第 1 章低～中額（中期即可開讀），第 2 章中高額，第 3 章階梯拉高消化後期盈餘！
  const VIP_STORY_CHAPTERS = {
    star: [
      {
        title: '墨鏡後的深夜叩門',
        cost: 1800,
        lines: [
          { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '呼…老闆，快打烊了吧？第 10 天跟陳老師吃完客家鹹湯圓後，我一直好想一個人偷偷再來找妳聊聊…' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '還沒收火呢，快進來坐吧。那天我看妳跟陳老師笑得好開心，怎麼今天眼神看起來有點沉重？' },
          { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '其實…那晚重新見到老師，我開心的背後一直藏著一個好重好重的抱歉。這些年站在舞台上，每次掌聲越響，我心裡就越不敢看她。', choices: [
            { label: '「願意說出來的話，我在吧台這邊靜靜聽妳說。」', replyLines: [{ speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '嗚…謝謝老闆。外面的鏡頭都在等我笑，只有這盞暖燈讓我敢承認自己一直在逃避…' }] },
            { label: '「是不是當年出道前，發生了什麼沒說出口的事？」', replyLines: [{ speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '老闆果然一眼就看出來了…那天我們吃鹹湯圓的時候，我好幾次差點把那句「對不起」脫口而出。' }] }
          ]}
        ]
      },
      {
        title: '一起報名的那場選秀',
        cost: 4800,
        lines: [
          { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '其實外面沒人知道——我和陳老師不只是從小一起唱歌跳舞的朋友，當年那場改變我命運的大型選秀，是我們【兩個人一起報名參加】的。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '原來如此！你們兩個是一起參加選秀的…那後來怎麼只有妳出道了？' },
          { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '複賽那天經紀人說最後只簽得到一個名額，我卻在後台緊張到只想跟老師牽著手唱完…後來名單公布，只有我被留下來獨自出道。這些年我一直覺得，是我自私地拋下了老師、搶走了她的舞台。', choices: [
            { label: '「一直把這份愧疚背在身上，妳一定很辛苦吧。」', replyLines: [{ speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '嗯…每次安可曲結束，台下喊我的名字時，我耳邊想到的都是她當年陪我在巷口練歌的聲音。' }] },
            { label: '「要不要試著問問老師，她現在真正的心情？」', replyLines: [{ speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '我…我真的好害怕，萬一老師心裡其實一直怪我當初沒有拉住她怎麼辦…' }] }
          ]}
        ]
      },
      {
        title: '藏在鹹湯圓裡的對不起',
        cost: 11200,
        lines: [
          { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '那天妳端出的客家鹹湯圓，讓我終於鼓起勇氣，把當年在選秀後台沒寫完的詞寫進了這首 Demo 裡——歌名就叫《兩張選秀號碼牌》。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '好溫柔又好酸澀的旋律…我好像聽見兩個人在巷口一邊擦眼淚一邊追夢的聲音了。' },
          { speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '老闆，謝謝妳聽我把這麼多年不敢說的「對不起」講出來。下次我一定不再躲在墨鏡後面，我要親口對老師說：「謝謝妳當年陪我走到舞台前。」', choices: [
            { label: '「安安，老師其實比妳想像中更牽掛妳喔！」', replyLines: [{ speaker: '人氣明星・安安', sprite: './assets/char_vip_star.png', text: '真的嗎？嗚…好想快點知道老師心裡是怎麼想的！✨（已解鎖【陳老師視角】全部 3 章！）' }] }
          ]}
        ]
      }
    ],
    teacher: [
      {
        title: '安安沒看見的退賽信',
        cost: 1500,
        lines: [
          { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '老闆，今晚打烊前方便借我一張高腳椅嗎？第 10 天那晚過後，我也一直想私下來跟妳說說安安看不到的另一半故事。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '老師快坐！其實前陣子安安也有偷偷回來過…她心裡一直對那場選秀非常愧疚。' },
          { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '噗…那傻孩子，果然到現在還在怪自己嗎？其實當年不是只有一個名額、更不是她拋下了我——是我親手在複賽前夜把【退賽信】交給了評審老師。', choices: [
            { label: '「原來老師是自己選擇悄悄退出的！？」', replyLines: [{ speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '是呀。我怕她知道後會為了陪我而放棄自己最熱愛的舞台，所以我一直沒告訴她。' }] },
            { label: '「那晚老師吃鹹湯圓的時候，早就看出她藏著心事了吧？」', replyLines: [{ speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '當然看出來了，她一緊張就會先咬一口貢丸不說話，跟小時候一模一樣呢。' }] }
          ]}
        ]
      },
      {
        title: '兩座同樣閃亮的舞台',
        cost: 4200,
        lines: [
          { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '選秀合宿的最後一晚，我看見安安在練舞室燈下眼裡的光，真的像整座城市都停下來為她閃亮；而我自己，卻比較想把歌唱教給巷口裡害羞不敢開口的小朋友。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '所以老師沒有被留下來，而是先找到了屬於自己的夢想呀。' },
          { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '沒錯！退賽後我去考了師培，結果剛站上講台第一年壓力大到天天哭…直到去聽安安第一次迷你演唱會，我在第一排幫她打拍子，突然就懂了——她唱給萬人聽，我教好班上二十八個小孩，這兩座舞台一樣閃亮。', choices: [
            { label: '「老師從來沒有錯過舞台，只是換了一個更溫暖的地方發光。」', replyLines: [{ speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '謝謝老闆…能遇見懂這份心情的妳，真的好像把那段青春又溫柔地捧了一遍。' }] }
          ]}
        ]
      },
      {
        title: '寫給彼此的安可曲',
        cost: 9500,
        lines: [
          { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '老闆，幫我把這張舊樂譜折起來收好。背面是我當年寫給安安的回信：「你從來沒有拋下我，是你替我們兩個人站上了最亮的那座燈台。」' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '這張樂譜交給我，等下次安安再戴著墨鏡溜進來時，我一定配著一碗熱呼呼的客家鹹湯圓交給她！' },
          { speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '嗯！今年這屆學生畢業時，還偷偷在聯絡簿最後一頁畫了你的紅燈籠呢。謝謝你老闆，把兩個人憋了十年的心結，溫柔地煮成了一碗暖湯。', choices: [
            { label: '「下次就約這裡，兩張選秀號碼牌一起乾碗鹹湯圓！」', replyLines: [{ speaker: '陳老師', sprite: './assets/char_vip_teacher.png', text: '一言為定！第 10 天的歌聲與回憶，這下真的圓滿落幕囉♪' }] }
          ]}
        ]
      }
    ],
    principal: [
      {
        title: '第 20 夜後的舊鐵盒',
        cost: 1600,
        lines: [
          { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '老闆，第 20 天跟吳兄吃完懷舊豬腳飯後，我昨晚睡不著，竟然真的把書房最深處那個零錢鐵盒翻出來了。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'happy', text: '哇，就是兩位學生時代一起存錢買月底豬腳飯的鐵盒嗎？' },
          { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '對呀…裡面還留著一張舊紙條，寫著「以後誰先發達都要請對方加菜」。其實這幾十年我一直偷偷擔心，當年我選擇考教職離開老街，會不會讓吳兄覺得我拋下了彼此的約定…', choices: [
            { label: '「我看那晚吳伯伯看校長的眼神，滿滿都是驕傲喔！」', replyLines: [{ speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '真的嗎？那老哥倆的默契，大概就像這鐵盒一樣久經歲月都沒生鏽呢。' }] }
          ]}
        ]
      },
      {
        title: '操場邊的粉筆灰記憶',
        cost: 4400,
        lines: [
          { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '年輕時當訓導主任板著一張臉，每晚巡完空蕩蕩的走廊，其實都會懷念學生宿舍裡跟吳兄一邊算數學、一邊等月底加菜的吵鬧夜晚。' },
          { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '那時候總覺得要考上好學校、走更遠的路才算成功，後來才明白，能把一份心意守一輩子的人，其實才最了不起。', choices: [
            { label: '「不管是教書還是守老店，你們兩位都把青春照顧得好好。」', replyLines: [{ speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '是呀！老闆這句話比任何獎狀都讓人踏實。' }] }
          ]}
        ]
      },
      {
        title: '最後一次晚自習鐘聲',
        cost: 9800,
        lines: [
          { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '下學期結束老夫就要退休了。我決定帶著這個零錢鐵盒走進吳兄的老中藥行，跟他笑著說：「這回輪到我天天坐你櫃檯前喝茶囉！」' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'effort', text: '那晚上一定還要一起來暖心快炒店，我替兩位留一桌最亮的暖燈！' },
          { speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '喔呵呵呵！一言為定，這個「榮譽試吃官」位置老夫坐定了！', choices: [
            { label: '「歡迎校長隨時回來敘舊！」', replyLines: [{ speaker: '林校長', sprite: './assets/char_vip_principal.png', text: '好！其實吳兄心裡也藏了不少老故事呢，老闆改天有空可以問問他喔！✨（已解鎖【吳伯伯視角】全部 3 章！）' }] }
          ]}
        ]
      }
    ],
    wubo: [
      {
        title: '百子櫃裡的剪報秘密',
        cost: 1600,
        lines: [
          { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '小掌櫃，林校長剛剛來找過妳吧？呵呵…其實老夫今天也要偷偷告訴妳一件事——我那個百年百子櫃最上排的抽屜裡，塞的不是人參，而是我剪下來收藏了三十年的報紙。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '咦？是什麼報紙讓吳伯伯寶貝得藏在百子櫃最裡面？' },
          { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '全是老林得「師鐸獎」、當上校長、帶學生比賽奪冠的新聞剪報啦！他還怕我嫌他跑遠了，其實他走的每一步，老哥我都在老街替他拍手呢。', choices: [
            { label: '「原來吳伯伯默默把校長的每個榮耀都收好了！」', replyLines: [{ speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '男子漢嘛，這種話當面講多不好意思，配一碗老闆的熱炒講就剛剛好哈哈！' }] }
          ]}
        ]
      },
      {
        title: '當年分岔的兩條路',
        cost: 4600,
        lines: [
          { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '以前大家笑我笨，明明成績跟老林一樣好，卻偏偏回來守著舊中藥行。其實呀…我只是捨不得這股藥草暖香和阿爸的手寫藥方沒人記得。' },
          { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '第 20 天那晚看到老林像少年一樣笑得眼睛瞇起來嗑豬腳飯，我就知道我們各自選的路，根本沒有誰辜負誰。', choices: [
            { label: '「守住喜歡的東西，本來就是最帥的夢想。」', replyLines: [{ speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '哈哈！年輕人說話真暖心，老夫心裡都亮堂起來了！' }] }
          ]}
        ]
      },
      {
        title: '傳給下一代的藥膳手帖',
        cost: 10200,
        lines: [
          { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '這是老夫親筆抄了半輩子的四季香料手帖，裡頭記著哪種風吹過來該用多暖的火候、多香的老薑。' },
          { speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '等老林退休搬回老街喝茶，我們倆就一起在妳這間暖燈吧台前，見證更多青春夢在這盤鍋氣裡重逢吧！', choices: [
            { label: '「我一定好好珍惜，把這份暖香繼續炒下去！」', replyLines: [{ speaker: '吳伯伯', sprite: './assets/char_vip_wubo.png', text: '好、好！第 20 天的豬腳飯約定，老哥倆永遠記在心上囉！' }] }
          ]}
        ]
      }
    ],
    xiaoqing: [
      {
        title: '珍奶與寫生本的秘密',
        cost: 1800,
        lines: [
          { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '老闆！第 30 天滿月夜跟健太老師聊完天之後，我一整週畫圖都像開了掛一樣！這本寫生本裡每一頁都在紀錄老車站的光影喔～' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '看妳眼神閃閃發亮的，老師給了妳超棒的能量呢！' },
          { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '嗯！我從大一參觀健太老師改造的老火車站後就下定決心讀建築了——原來斑駁的紅磚拱門和舊磨石子地，也能變成大家最想停下來的地方！', choices: [
            { label: '「小晴眼裡的光，一定會畫出超棒的作品！」', replyLines: [{ speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '謝謝老闆！等我畫完這間店的暖燈透視圖，第一個拿來貼在牆上！' }] }
          ]}
        ]
      },
      {
        title: '在廢棄月台遇見滿月',
        cost: 5000,
        lines: [
          { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '其實我以前一直偷偷沒自信，怕自己的畢業設計「太樸實」，比不上同學那些酷炫的曲面玻璃大樓。' },
          { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '直到那個滿月傍晚坐在老師改造的老車站月台邊，看見奶奶跟孫子坐在木長椅上分吃點心…那一刻我才徹底確定，我要為安靜卻珍貴的小鎮角落設計溫柔的家！', choices: [
            { label: '「能留住人的故事，就是最了不起的建築！」', replyLines: [{ speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '嗯！我要帶著這份勇氣去迎接最終評圖！' }] }
          ]}
        ]
      },
      {
        title: '畢業評圖第一名的宵夜',
        cost: 11500,
        lines: [
          { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '老闆我回來報喜啦——我的《滿月老站・光影重生》畢業設計拿到系上第一名，而且健太老師真的邀請我去他的事務所實習了！！' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '太替妳開心啦！！今晚的深夜月見炒泡麵，我一定要幫妳煎一顆最圓最亮的蛋黃！' },
          { speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '嗚…我還是有點不敢相信老師竟然這麼看好我！老闆，真希望知道老師當初為什麼會注意到我的速寫本呢～', choices: [
            { label: '「老師心裡一定藏著一段很溫柔的原因喔！」', replyLines: [{ speaker: '小晴', sprite: './assets/char_vip_xiaoqing.png', text: '好期待！等我正式入職第一天，一定要再請老闆跟老師吃慶功宵夜！✨（已解鎖【健太視角】全部 3 章！）' }] }
          ]}
        ]
      }
    ],
    kenta: [
      {
        title: '那晚在速寫本看見的自己',
        cost: 1900,
        lines: [
          { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'こんばんは，老闆。聽說小晴已經開心地拿著第一名來報喜了吧？其實今晚我想告訴妳，為什麼當初在第 30 天滿月夜，我一眼就想邀請她來我的事務所。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '是她的老車站設計圖特別打動老師嗎？' },
          { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'はい。翻開她的速寫本時，她畫下的不只是紅磚拱門的比例，而是【哪裡適合讓人停下來等朋友、哪裡會透出暖黃的燈光】——我在她眼裡看見了當年剛來台灣、還充滿初心的自己。', choices: [
            { label: '「老師把當年收到的溫柔，又傳給了下一位建築人呢。」', replyLines: [{ speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'ありがとう！能看見這麼溫柔的設計繼續生長下去，真的是建築師最幸福的事。' }] }
          ]}
        ]
      },
      {
        title: '東京與台北之間的兩盞燈',
        cost: 5200,
        lines: [
          { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: '剛來台灣工作時一句中文都不會，下班走在陌生巷子裡覺得好寂寞。直到遇見了會冒著熱氣的快炒店燈籠，才知道光線原來有「歡迎回家」的語言。' },
          { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: '後來我改造每個廢棄老車站和小鎮地標時，都會刻意留下一排暖黃燈籠，希望每個獨自打拼的人看見都能放心地笑出來。', choices: [
            { label: '「老師的燈光，也默默陪著小晴走到了今天呀。」', replyLines: [{ speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'そうですね！這大概就是我們建築人與廚師之間最浪漫的共鳴吧！' }] }
          ]}
        ]
      },
      {
        title: '畫在餐巾紙上的未來藍圖',
        cost: 11800,
        lines: [
          { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: '你看這張我跟小晴一起畫的未來草圖——如果有一天這間老店要修繕屋簷，我們想把妳爺爺留下的木樑完整保留，再加一排溫柔的防雨燈籠廊道。' },
          { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, text: '哇…這張藍圖真的好美，連爺爺奶奶看到一定也會笑得合不攏嘴！' },
          { speaker: '健太', sprite: './assets/char_vip_kenta.png', text: '世代傳承就像養鐵鍋一樣，越久越有光芒呢！完工那天，一定要再幫我們師徒倆煮兩碗最圓滿的深夜月見炒泡麵喔！', choices: [
            { label: '「一言為定！第 30 天的滿月之約永不打烊！」', replyLines: [{ speaker: '健太', sprite: './assets/char_vip_kenta.png', text: 'ありがとうございます！今晚的暖光，我會一直記在心裡的✨' }] }
          ]}
        ]
      }
    ]
  };

  // ===== 第 1 天開場限定：叔叔（表弟阿凱的爸爸，不進一般隨機客池也不進 8 位 VIP 故事模式） =====
  const DAY1_UNCLE_CUSTOMER = {
    id: 'uncle',
    name: '叔叔',
    title: '表弟阿凱的爸爸',
    sprite: './assets/char_story_uncle.png',
    spriteHappy: './assets/char_story_uncle.png',
    spriteAngry: './assets/char_story_uncle.png',
    isRegular: false,
    isVip: false,
    isUncle: true,
    vipTipBonus: 0.2,
    bio: '表弟阿凱的爸爸，從小看著店長在爺爺奶奶的快炒店裡長大，開業第一天特地來捧場。',
    favorites: ['scallion_beef'],
    lines: {
      arrive: ['開業大吉！叔叔我不趕時間，慢慢炒喔～'],
      seeing: {
        perfect: ['哇～這油亮鍋氣，光看就跟爸媽以前炒的一模一樣！'],
        good: ['好香喔！擺盤跟火候都很用心呢！'],
        watery: ['熱騰騰的，先來嚐嚐看味道怎麼樣～'],
        burnt: ['第一次掌勺難免緊張，叔叔先試一口！']
      },
      eating: {
        perfect: ['不愧是從小在店裡幫忙的你，跟爸媽的味道真像！'],
        good: ['吃起來真溫暖，有爺爺奶奶留下的老味道！'],
        watery: ['不錯不錯，火再催旺一點就更接近記憶中的鍋氣囉！'],
        burnt: ['哈哈，微焦也挺香的，多練習幾鍋就穩啦！']
      }
    }
  };

  // ===== 第 1 天專屬開幕與休息室獨白劇情 =====
  const DAY1_STORIES = {
    uncleIntro: [
      { speaker: '叔叔（阿凱的爸爸）', sprite: './assets/char_story_uncle.png', text: '謝謝你啊！要不是你，這家店可能早就賣掉了。為了慶祝開業，我就來嚐嚐看你的手藝吧！' },
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'effort', text: '叔叔快請坐！今晚第一鍋「蔥爆牛肉」，我馬上照爺爺奶奶教的火候炒給你吃！' },
      { speaker: '叔叔（阿凱的爸爸）', sprite: './assets/char_story_uncle.png', text: '哈哈，我不趕時間，你慢慢炒不用緊張喔！' }
    ],
    uncleAfterEat: [
      { speaker: '叔叔（阿凱的爸爸）', sprite: './assets/char_story_uncle.png', text: '不愧是從小在店裡幫忙的你，跟爸媽的味道真像！吃這一口，叔叔眼眶都差點熱起來了。' },
      { speaker: '叔叔（阿凱的爸爸）', sprite: './assets/char_story_uncle.png', text: '我請我兒子阿凱放學後都來這裡幫你，你就儘管安心做生意吧！' },
      { speaker: '表弟 阿凱', sprite: './assets/char_helper_akai.png', text: '表姊我來報到啦！放學我就先衝來換衣服了～收桌跟結帳都交給我，你專心顧炒鍋就好！' },
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'happy', text: '謝謝叔叔，也麻煩阿凱啦！聽，好像又有客人推門進來囉！' }
    ],
    restMonologue: [
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'happy', text: '呼……終於拉下鐵門回到休息室了。今天真是幸運，剛開業就有叔叔跟幾位好客人進來捧場……' },
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'classic', text: '剛剛握著大鐵鍋開火時，雙手竟然還記得小時候在爺爺奶奶身邊學的節奏——「蔥爆牛肉」本來就是我最拿手的好菜，也是當年我跟爺爺奶奶一起守著這間店時最引以為傲的招牌菜呢。' },
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'happy', text: '現在不只留住了爺爺奶奶的老店和泛黃菜譜，還有叔叔的鼓勵，跟放學就跑來幫忙的表弟阿凱……' },
      { speaker: '我（店長）', sprite: 'PROTAGONIST', isProtag: true, expr: 'effort', text: '這盞巷口紅燈籠，我一定會好好讓它一直亮下去。今晚先睡個好覺，明天也要加油！' }
    ]
  };

  window.WokDiner.Data = {
    RECIPES,
    INGREDIENTS,
    INGREDIENT_CATEGORIES,
    CUSTOMERS,
    VIP_CUSTOMERS,
    DAY1_UNCLE_CUSTOMER,
    DAY1_STORIES,
    BONUS_DAY10_STORY,
    CHAPTER_STORIES,
    VIP_STORY_META,
    VIP_STORY_CHAPTERS,
    WORRY_EVENTS,
    LEVEL_SKILLS,
    LEVEL_REWARDS,
    HELPERS,
    WOK_UPGRADES,
    BURNER_UPGRADES,
    DECOR_ITEMS,
    SPECIAL_EVENTS,
    CUSTOM_REQUESTS,
    OUTFITS,
    SIGNBOARD_FRAMES,
    SIGNBOARD_EMBLEMS,
    SHOP_PARTS,
    SHOP_THEMES,
    PROTAGONIST_CUSTOMIZATION,
    DAILY_QUESTS,
    PASS_TIERS,
    DIAMOND_EXCHANGES,
    DIAMOND_DECOR_SLOTS,
    KITCHEN_UI_SKINS,
    PINBALL_SLOTS,
    getPartPrice,
    getNightEvent,
    getIngredient(id) {
      return INGREDIENTS.find((x) => x.id === id);
    },
    getWeeklyRecipes() {
      return RECIPES.filter((r) => r.unlockType === 'weekly').sort((a, b) => (a.weekIndex || 0) - (b.weekIndex || 0));
    },
    getRecipe(id) {
      return RECIPES.find((r) => r.id === id);
    },
    getCustomer(id) {
      if (id === 'uncle') return DAY1_UNCLE_CUSTOMER;
      return CUSTOMERS.find((c) => c.id === id) || VIP_CUSTOMERS.find((c) => c.id === id);
    }
  };
})();
