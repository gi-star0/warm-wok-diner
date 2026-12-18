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
        { role: 'sauce', name: '醬油米酒', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#5b2814', shape: 'sauce' },
        { role: 'garnish', name: '翠綠蔥段', img: './assets/food/ing_scallion.png', icon: '🌿', color: '#3ea34b', shape: 'scallion' }
      ]
    },
    {
      id: 'shacha_spinach',
      name: '沙茶空心菜',
      price: 120,
      unlockType: 'initial',
      idealFire: 4, // 猛火鎖水脆口
      targetToss: 3,
      cookTime: 8.5,
      tip: '空心菜最怕火小出水！先小中火爆香蒜頭，轉猛火下空心菜與沙茶醬快速翻鍋三次馬上起鍋。',
      plateColor: '#eae3d3',
      dishImg: './assets/food/dish_shacha_spinach.png',
      steps: [
        { role: 'aroma', name: '拍碎蒜頭', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f7ead2', shape: 'minced' },
        { role: 'main', name: '青脆空心菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2f9e44', cookedColor: '#1f7a34', shape: 'leaf' },
        { role: 'sauce', name: '牛頭沙茶', img: './assets/food/ing_sauce.png', icon: '🫙', color: '#7a3f1d', shape: 'sauce' },
        { role: 'garnish', name: '紅椒提色', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#e03e2d', shape: 'chili' }
      ]
    },
    {
      id: 'caipu_egg',
      name: '古早味菜脯蛋',
      price: 130,
      unlockType: 'initial',
      idealFire: 2, // 中火焦香不糊
      targetToss: 2,
      cookTime: 10.5,
      tip: '中火把老菜脯爆出鹹香，蛋液下鍋邊緣煎到金黃蓬鬆，輕巧翻兩下最古早味！',
      plateColor: '#f6ede0',
      dishImg: './assets/food/dish_caipu_egg.png',
      steps: [
        { role: 'aroma', name: '老菜脯碎', img: './assets/food/ing_garlic.png', icon: '🫚', color: '#8d5b32', shape: 'diced' },
        { role: 'main', name: '金黃蛋液', img: './assets/food/ing_egg.png', icon: '🥚', color: '#facc15', cookedColor: '#eab308', shape: 'egg' },
        { role: 'sauce', name: '白胡椒醬油', img: './assets/food/ing_sauce.png', icon: '🧂', color: '#713f12', shape: 'sauce' },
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
      idealFire: 3,
      targetToss: 3,
      cookTime: 13,
      tip: '薑片蒜瓣要煸到邊緣捲起焦香，雞腿塊下鍋收乾三杯醬汁，最後撒九層塔翻出濃濃塔香。',
      plateColor: '#29221e',
      dishImg: './assets/food/dish_sanbei_chicken.png',
      steps: [
        { role: 'aroma', name: '老薑蒜瓣', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#e9c46a', shape: 'ginger' },
        { role: 'main', name: '切塊雞腿', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#e07a5f', cookedColor: '#9b4222', shape: 'chunk' },
        { role: 'sauce', name: '三杯醬汁', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#4a1d0b', shape: 'sauce' },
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
      idealFire: 3,
      targetToss: 4,
      cookTime: 11.5,
      tip: '乾辣椒切忌猛火燒黑！中小火煸出辛香後轉大火快炒雞丁、收糖醋醬，花生最後下才酥脆。',
      plateColor: '#f3ede1',
      dishImg: './assets/food/dish_kungpao_chicken.png',
      steps: [
        { role: 'aroma', name: '乾椒花椒', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#b91c1c', shape: 'chili' },
        { role: 'main', name: '嫩雞胸丁', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#eab08a', cookedColor: '#b45309', shape: 'chunk' },
        { role: 'sauce', name: '香醋醬汁', img: './assets/food/ing_sauce.png', icon: '🫙', color: '#6b2310', shape: 'sauce' },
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
      idealFire: 4,
      targetToss: 3,
      cookTime: 9,
      tip: '薑絲爆香後轉大火下蛤蜊與米酒，翻鍋讓蛤蜊受熱均勻全開，九層塔一落立刻裝盤！',
      plateColor: '#e7e1d5',
      dishImg: './assets/food/dish_ginger_clams.png',
      steps: [
        { role: 'aroma', name: '嫩薑蒜絲', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#f3dca2', shape: 'ginger' },
        { role: 'main', name: '鮮活蛤蜊', img: './assets/food/ing_clams.png', icon: '🦪', color: '#9ca3af', cookedColor: '#cbd5e1', shape: 'clam' },
        { role: 'sauce', name: '米酒鮮露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#fde68a', shape: 'sauce' },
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
      dishImg: './assets/food/dish_scallion_beef.png',
      steps: [
        { role: 'aroma', name: '蒜末紅椒', img: './assets/food/ing_garlic.png', icon: '🧄', color: '#f5deb3', shape: 'minced' },
        { role: 'main', name: '牛肉與酸菜', img: './assets/food/ing_beef.png', icon: '🥩', color: '#9f3b2c', cookedColor: '#6b321d', shape: 'slice' },
        { role: 'sauce', name: '烏醋醬露', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#3f1d0b', shape: 'sauce' },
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
      dishImg: './assets/food/dish_shacha_spinach.png',
      steps: [
        { role: 'aroma', name: '辣豆瓣蒜頭', img: './assets/food/ing_chili.png', icon: '🌶️', color: '#d9480f', shape: 'chili' },
        { role: 'main', name: '青脆空心菜', img: './assets/food/ing_spinach.png', icon: '🥬', color: '#2b9348', cookedColor: '#1b6b31', shape: 'leaf' },
        { role: 'sauce', name: '米酒薄鹽', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#a16207', shape: 'sauce' },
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
      dishImg: './assets/food/dish_caipu_egg.png',
      steps: [
        { role: 'aroma', name: '老菜脯蒜酥', img: './assets/food/ing_garlic.png', icon: '🫚', color: '#8d5b32', shape: 'diced' },
        { role: 'main', name: '厚煎蛋液', img: './assets/food/ing_egg.png', icon: '🥚', color: '#fbbf24', cookedColor: '#d97706', shape: 'egg' },
        { role: 'sauce', name: '古早甜辣醬', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#b91c1c', shape: 'sauce' },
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
      dishImg: './assets/food/dish_sanbei_chicken.png',
      steps: [
        { role: 'aroma', name: '麻油老薑片', img: './assets/food/ing_ginger.png', icon: '🫚', color: '#d4a34f', shape: 'ginger' },
        { role: 'main', name: '帶骨雞腿肉', img: './assets/food/ing_chicken.png', icon: '🍗', color: '#dc6b4a', cookedColor: '#8c3519', shape: 'chunk' },
        { role: 'sauce', name: '黑麻油米酒', img: './assets/food/ing_sauce.png', icon: '🍶', color: '#3b180a', shape: 'sauce' },
        { role: 'garnish', name: '雙倍九層塔', img: './assets/food/ing_basil.png', icon: '🌿', color: '#247536', shape: 'basil' }
      ],
      idealFire: 3,
      targetToss: 3,
      cookTime: 13.5
    }
  ];

  // 4 位熟客 + 2 位街坊常來散客
  const CUSTOMERS = [
    {
      id: 'lin',
      name: '林師傅',
      title: '夜市水電師傅',
      sprite: './assets/char_cust_lin.png',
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
      desc: '週末與晚間來幫忙招待擦桌、補茶水，讓外場更快整理完迎接下一位客人。',
      unlockedByDefault: false,
      unlockCost: 450,
      skin: '#f4ccb3',
      hair: '#3b2416'
    }
  ];

  // 廚具升級
  const WOK_UPGRADES = [
    { level: 1, name: '家傳黑鐵圓底鍋', cost: 0, desc: '樸實耐用的台灣老黑鐵鍋，聚熱還算穩定。', heatTransfer: 1.0, nonstick: 1.0 },
    { level: 2, name: '師傅手打養油鐵鍋', cost: 350, desc: '開鍋養出烏亮油膜，導熱更均勻、翻鍋更不易沾焦。', heatTransfer: 1.15, nonstick: 1.28 },
    { level: 3, name: '夜市名攤鍛打大炒鍋', cost: 720, desc: '輕巧卻蓄熱驚人！輕鬆翻出餐廳級焦香與濃郁鍋氣。', heatTransfer: 1.3, nonstick: 1.55 }
  ];

  const BURNER_UPGRADES = [
    { level: 1, name: '傳統單環瓦斯爐', cost: 0, desc: '穩定親切的家常火力，小火慢煎與中火炒都順手。', power: 1.0 },
    { level: 2, name: '雙環銅芯快炒爐', cost: 400, desc: '熱鍋速度快一倍，大火爆香與青菜鎖水更有感！', power: 1.22 },
    { level: 3, name: '高壓噴射猛火快速爐', cost: 820, desc: '真正快炒攤的靈魂火力，瞬間衝出「滋啦」鍋氣！', power: 1.42 }
  ];

  // 店面暖光裝飾（買後真實出現在外場畫面中）
  const DECOR_ITEMS = [
    { id: 'maneki', name: '吧台招財貓', cost: 160, desc: '擺在吧台轉角的笑臉招財貓，陪客人一起等菜。', icon: '🐱' },
    { id: 'lanterns', name: '暖光手繪燈籠串', cost: 260, desc: '吧台上方多掛兩盞暖橘紙燈籠，深夜氣氛更濃。', icon: '🏮' },
    { id: 'wood_menu', name: '手寫木牌牆面菜單', cost: 220, desc: '掛在木牆上的毛筆字木牌，滿滿老派台灣人情味。', icon: '🪵' },
    { id: 'plant', name: '窗邊小盆栽', cost: 140, desc: '在門邊擺上翠綠虎尾蘭小盆栽，給小店添點生氣。', icon: '🪴' },
    { id: 'retro_fan', name: '復古桌角小電扇', cost: 290, desc: '阿嬤家同款復古綠電扇，夏天看火也不悶熱。', icon: '🌀' }
  ];

  // 角色換裝（主理人 + 1~2 位親戚小孩）
  const OUTFITS = {
    chef: [
      { id: 'chef_classic', name: '素面棉布圍裙', cost: 0, shirt: '#f5efe6', apron: '#374151', headband: '#c2410c', badge: '🧑‍🍳' },
      { id: 'chef_indigo', name: '藍染日式作務衣', cost: 240, shirt: '#1e3a5f', apron: '#172554', headband: '#f59e0b', badge: '👘' },
      { id: 'chef_taiwan', name: '台味花布圍裙組', cost: 320, shirt: '#fef3c7', apron: '#b91c1c', headband: '#fbbf24', badge: '🌺' },
      { id: 'chef_master', name: '墨黑主廚職人口罩巾', cost: 480, shirt: '#18181b', apron: '#78350f', headband: '#facc15', badge: '🔥' }
    ],
    akai: [
      { id: 'akai_tee', name: '條紋休閒 T 恤', cost: 0, shirt: '#2563eb', apron: '#e5e7eb', cap: null },
      { id: 'akai_apron', name: '小幫手卡其圍裙', cost: 180, shirt: '#fef3c7', apron: '#92400e', cap: '#d97706' },
      { id: 'akai_fest', name: '暖橘廟會背心', cost: 280, shirt: '#ea580c', apron: '#1e293b', cap: '#f59e0b' }
    ],
    xiaozhen: [
      { id: 'xz_uniform', name: '米白針織小圍裙', cost: 0, shirt: '#fce7f3', apron: '#831843', ribbon: '#f43f5e' },
      { id: 'xz_denim', name: '丹寧工作帆布裙', cost: 210, shirt: '#fef9c3', apron: '#1e40af', ribbon: '#fbbf24' },
      { id: 'xz_retro', name: '格紋復古小洋裝', cost: 310, shirt: '#d97706', apron: '#fffbeb', ribbon: '#b91c1c' }
    ]
  };

  const SIGNBOARD_FRAMES = [
    { id: 'frame-wood', name: '老杉木暖雕' },
    { id: 'frame-lantern', name: '紅橘燈籠漆' },
    { id: 'frame-terrazzo', name: '台灣磨石子' },
    { id: 'frame-brass', name: '黑金銅邊框' }
  ];

  const SIGNBOARD_EMBLEMS = ['🏮', '🍳', '🔥', '🍲', '🌙', '🐱'];

  // 主角客製化選項（男／女＋基礎 5 套髮型、髮色、上衣、下衣、裝飾）
  const PROTAGONIST_CUSTOMIZATION = {
    genders: [
      { id: 'male', name: '男老闆' },
      { id: 'female', name: '女老闆娘' }
    ],
    hairStyles: [
      { id: 'short_neat', name: '俐落短髮' },
      { id: 'wavy_part', name: '日系微捲' },
      { id: 'ponytail', name: '元氣馬尾' },
      { id: 'retro_curl', name: '台味蓬鬆捲' },
      { id: 'spiky_layer', name: '率性微翹' }
    ],
    hairColors: [
      { id: '#543522', name: '經典深棕' },
      { id: '#1c1917', name: '炭墨黑' },
      { id: '#9a3412', name: '暖紅楓棕' },
      { id: '#c9a66b', name: '亞麻奶茶' },
      { id: '#2d456b', name: '靛青藍黑' }
    ],
    tops: [
      { id: 'top_undershirt', name: '經典主廚圍裙', tint: null, style: 'classic' },
      { id: 'top_indigo', name: '藍染日式作務衣', tint: '#1e3a8a', style: 'samue' },
      { id: 'top_stripe', name: '暖棕工裝圍裙', tint: '#78350f', style: 'stripe' },
      { id: 'top_work', name: '暖橘快炒工裝衫', tint: '#c2410c', style: 'work' },
      { id: 'top_floral', name: '台味紅花布圍裙', tint: '#9f1239', style: 'floral' }
    ],
    bottoms: [
      { id: 'bot_denim', name: '深藍牛仔工作褲', color: '#2b4566', style: 'pants' },
      { id: 'bot_shorts', name: '卡其五分短褲', color: '#9c7c54', style: 'shorts' },
      { id: 'bot_wide', name: '燈芯絨寬褲', color: '#4a3b31', style: 'wide' },
      { id: 'bot_skirt', name: '復古百褶長裙', color: '#5c4338', style: 'skirt' },
      { id: 'bot_plaid', name: '格紋九分工作褲', color: '#3b4d3e', style: 'plaid' }
    ],
    accessories: [
      { id: 'acc_headband', name: '主廚白頭巾', icon: '🎗️' },
      { id: 'acc_towel', name: '台味掛肩毛巾', icon: '🧣' },
      { id: 'acc_fannypack', name: '復古零錢腰包', icon: '👝' },
      { id: 'acc_glasses', name: '圓框眼鏡', icon: '👓' },
      { id: 'acc_pencil', name: '耳後木鉛筆', icon: '✏️' }
    ]
  };

  window.WokDiner.Data = {
    RECIPES,
    CUSTOMERS,
    HELPERS,
    WOK_UPGRADES,
    BURNER_UPGRADES,
    DECOR_ITEMS,
    OUTFITS,
    SIGNBOARD_FRAMES,
    SIGNBOARD_EMBLEMS,
    PROTAGONIST_CUSTOMIZATION,
    getRecipe(id) {
      return RECIPES.find((r) => r.id === id);
    },
    getCustomer(id) {
      return CUSTOMERS.find((c) => c.id === id);
    }
  };
})();
