(function () {
  window.WokDiner = window.WokDiner || {};

  const SPRITE_PATHS = [
    './assets/char_protag_female.png',
    './assets/char_protag_female_hair.png',
    './assets/char_protag_female_short.png',
    './assets/char_protag_female_short_hair.png',
    './assets/char_protag_female_curl.png',
    './assets/char_protag_female_curl_hair.png',
    './assets/char_protag_female_happy.png',
    './assets/char_protag_female_effort.png',
    './assets/char_protag_female_sad.png',
    './assets/overlay_apron_floral.png',
    './assets/overlay_apron_craft.png',
    './assets/overlay_acc_cap.png',
    './assets/overlay_acc_towel.png',
    './assets/char_helper_akai.png',
    './assets/char_helper_akai_khaki.png',
    './assets/char_helper_akai_school.png',
    './assets/char_helper_xiaozhen.png',
    './assets/char_helper_xiaozhen_khaki.png',
    './assets/char_helper_xiaozhen_school.png',
    './assets/char_cust_lin.png',
    './assets/char_cust_lin_happy.png',
    './assets/char_cust_lin_angry.png',
    './assets/char_cust_yun.png',
    './assets/char_cust_yun_happy.png',
    './assets/char_cust_yun_angry.png',
    './assets/char_cust_zhiming.png',
    './assets/char_cust_zhiming_happy.png',
    './assets/char_cust_zhiming_angry.png',
    './assets/char_cust_meifeng.png',
    './assets/char_cust_meifeng_happy.png',
    './assets/char_cust_meifeng_angry.png',
    './assets/char_cust_aqiang.png',
    './assets/char_cust_aqiang_happy.png',
    './assets/char_cust_aqiang_angry.png',
    './assets/char_cust_xiaomei.png',
    './assets/char_cust_xiaomei_happy.png',
    './assets/char_cust_xiaomei_angry.png',
    './assets/char_vip_principal.png',
    './assets/char_vip_teacher.png',
    './assets/char_vip_star.png',
    './assets/char_vip_president.png',
    './assets/decor_maneki.png',
    './assets/decor_lanterns.png',
    './assets/decor_wood_menu.png',
    './assets/decor_plant.png',
    './assets/decor_retro_fan.png',
    './assets/diorama_dining_2d.jpg',
    './assets/diorama_dining_2d_girly.jpg',
    './assets/diorama_dining_2d_minimal.jpg',
    './assets/diorama_dining_2d_industrial.jpg',
    './assets/char_protag_female_set_girly.png',
    './assets/char_protag_female_set_industrial.png',
    './assets/char_protag_female_set_minimal.png',
    './assets/char_protag_outfit_yukata_cream.png',
    './assets/char_protag_outfit_cafe_vest.png',
    './assets/char_protag_outfit_diner_stripe.png',
    './assets/char_protag_outfit_kimono_red.png',
    './assets/char_protag_outfit_knit_cardigan.png',
    './assets/char_protag_outfit_street_denim.png',
    './assets/split_hair_classic.png',
    './assets/split_hair_short.png',
    './assets/split_hair_curl.png',
    './assets/split_hair_yukata_cream.png',
    './assets/split_hair_cafe_vest.png',
    './assets/split_hair_diner_stripe.png',
    './assets/split_hair_kimono_red.png',
    './assets/split_hair_knit_cardigan.png',
    './assets/split_hair_street_denim.png',
    './assets/split_top_classic.png',
    './assets/split_top_yukata_cream.png',
    './assets/split_top_cafe_vest.png',
    './assets/split_top_diner_stripe.png',
    './assets/split_top_kimono_red.png',
    './assets/split_top_knit_cardigan.png',
    './assets/split_top_street_denim.png',
    './assets/icon_prop_yukata_cream.png',
    './assets/icon_prop_cafe_vest.png',
    './assets/icon_prop_diner_stripe.png',
    './assets/icon_prop_kimono_red.png',
    './assets/icon_prop_knit_cardigan.png',
    './assets/icon_prop_street_denim.png',
    './assets/bg_dining_minimal.jpg',
    './assets/bg_dining_industrial.jpg',
    './assets/bg_dining_girly.jpg',
    './assets/bg_dining_counter_minimal.png',
    './assets/bg_dining_counter_industrial.png',
    './assets/bg_dining_counter_girly.png',
    './assets/ui_coin.png',
    './assets/ui_gem.png',
    './assets/ui_quest.png',
    './assets/ui_dock_kitchen.png',
    './assets/ui_dock_recipes.png',
    './assets/ui_dock_style.png',
    './assets/ui_dock_staff.png'
  ];

  const spriteCache = new Map();
  let tintCanvas = null;
  let tintCtx = null;

  function getSprite(path) {
    if (!path) return null;
    let entry = spriteCache.get(path);
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false };
      img.onload = () => { entry.ready = true; };
      img.src = path;
      spriteCache.set(path, entry);
    }
    return entry.ready && entry.img.naturalWidth > 0 ? entry.img : null;
  }

  SPRITE_PATHS.forEach((p) => getSprite(p));

  function drawTintedMask(targetCtx, maskImg, color, dx, dy, dw, dh, alpha, mode) {
    if (!maskImg || !color) return;
    if (!tintCanvas) {
      tintCanvas = document.createElement('canvas');
      tintCtx = tintCanvas.getContext('2d');
    }
    const cw = Math.max(16, Math.round(dw));
    const ch = Math.max(16, Math.round(dh));
    if (tintCanvas.width !== cw || tintCanvas.height !== ch) {
      tintCanvas.width = cw;
      tintCanvas.height = ch;
    }
    tintCtx.clearRect(0, 0, cw, ch);
    tintCtx.globalCompositeOperation = 'source-over';
    tintCtx.drawImage(maskImg, 0, 0, cw, ch);
    tintCtx.globalCompositeOperation = 'source-atop';
    tintCtx.fillStyle = color;
    tintCtx.fillRect(0, 0, cw, ch);

    targetCtx.save();
    targetCtx.globalAlpha = alpha;
    targetCtx.globalCompositeOperation = mode || 'color';
    targetCtx.drawImage(tintCanvas, dx, dy, dw, dh);
    targetCtx.restore();
  }

  // ==================== 女店長主理人繪製（已移除男老闆，支援 3 套風格限定整身特殊服裝） ====================
  function drawProtagonist(ctx, x, y, scale, config, time) {
    const cust = window.WokDiner.Data.PROTAGONIST_CUSTOMIZATION;
    const cfg = config || {};
    const hairList = cust.femaleHairStyles;
    const hairObj = hairList.find((h) => h.id === cfg.hairStyle) || hairList[0];
    const topObj = cust.tops.find((t) => t.id === cfg.top) || cust.tops[0];
    const accObj = cust.accessories.find((a) => a.id === cfg.accessory) || cust.accessories[0];
    const hairColor = cfg.hairColor || '#543522';

    const fullCostumeImg = topObj.setReward && topObj.femaleFullSprite ? getSprite(topObj.femaleFullSprite) : null;
    const isNewOutfitTop = Boolean(topObj.splitTop);
    const isNewHair = Boolean(hairObj.splitHair && !hairObj.hairMask);
    const breathe = Math.sin((time || 0) * 0.0025) * 1.4;
    const baseH = 166 * scale;

    ctx.save();
    ctx.translate(x, y + breathe);

    ctx.fillStyle = 'rgba(20, 10, 4, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    let drawnW = 0;
    let drawnH = baseH;
    let dx = 0;
    let dy = -baseH;

    const setupBox = (refImg) => {
      drawnW = baseH * (refImg.naturalWidth / refImg.naturalHeight);
      drawnH = baseH;
      dx = -drawnW / 2;
      dy = -drawnH;
    };

    if (fullCostumeImg) {
      // 3 套集齊裝潢風格獎勵整身套裝
      setupBox(fullCostumeImg);
      ctx.drawImage(fullCostumeImg, dx, dy, drawnW, drawnH);
    } else if (isNewOutfitTop) {
      if (hairObj.id === topObj.pairHair && topObj.femaleFullSprite) {
        const pairImg = getSprite(topObj.femaleFullSprite);
        if (pairImg) {
          setupBox(pairImg);
          ctx.drawImage(pairImg, dx, dy, drawnW, drawnH);
        }
      } else {
        // 真實拆分物件自由混搭：底層服裝 + 頂層髮型／頭飾
        const bodyImg = getSprite(topObj.splitTop);
        const headImg = getSprite(hairObj.splitHair || './assets/split_hair_classic.png');
        const refImg = bodyImg || headImg;
        if (refImg) {
          setupBox(refImg);
          if (bodyImg) ctx.drawImage(bodyImg, dx, dy, drawnW, drawnH);
          if (headImg) ctx.drawImage(headImg, dx, dy, drawnW, drawnH);
        }
      }
    } else if (isNewHair) {
      // 基礎服裝（經典款／紅花布／職人風）搭配 6 款全新金幣髮型／頭飾
      const bodyImg = getSprite('./assets/split_top_classic.png');
      const apronOverlay = topObj.overlay ? getSprite(topObj.overlay) : null;
      const headImg = getSprite(hairObj.splitHair);
      const refImg = bodyImg || headImg;
      if (refImg) {
        setupBox(refImg);
        if (bodyImg) ctx.drawImage(bodyImg, dx, dy, drawnW, drawnH);
        if (apronOverlay) ctx.drawImage(apronOverlay, dx, dy, drawnW, drawnH);
        if (headImg) ctx.drawImage(headImg, dx, dy, drawnW, drawnH);
      }
    } else {
      // 原有基礎髮型＋基礎圍裙＋帽子／毛巾
      const img = getSprite(hairObj.sprite);
      const hairMask = getSprite(hairObj.hairMask);
      const apronOverlay = topObj.overlay ? getSprite(topObj.overlay) : null;
      const accOverlay = accObj.overlay ? getSprite(accObj.overlay) : null;
      if (img) {
        setupBox(img);
        ctx.drawImage(img, dx, dy, drawnW, drawnH);
        if (hairMask && hairColor !== '#543522') {
          drawTintedMask(ctx, hairMask, hairColor, dx, dy, drawnW, drawnH, 0.85, 'color');
          drawTintedMask(ctx, hairMask, hairColor, dx, dy, drawnW, drawnH, 0.34, 'multiply');
        }
        if (apronOverlay) {
          ctx.drawImage(apronOverlay, dx, dy, drawnW, drawnH);
        }
        if (accOverlay) {
          if (accObj.id === 'cap') {
            const capOffsetY = hairObj.id === 'classic' ? -0.013 : (hairObj.id === 'short' ? -0.006 : -0.010);
            ctx.drawImage(accOverlay, dx - drawnW * 0.032, dy + drawnH * capOffsetY, drawnW * 1.045, drawnH * 1.02);
          } else if (accObj.id === 'towel') {
            ctx.drawImage(accOverlay, dx, dy, drawnW, drawnH);
          }
        }
      }
    }

    // 若配戴 6 款獨立拆分「手持道具」且與目前服裝不同款，於身側顯示精緻圓框小物徽章（僅在足夠放大時顯示）
    if (accObj.isProp && accObj.icon && topObj.id !== accObj.matchTop && !cfg.hidePropBadge && scale >= 0.72 && drawnW > 0) {
      const propImg = getSprite(accObj.icon);
      if (propImg) {
        const br = Math.min(22 * scale, drawnW * 0.16);
        const bx = drawnW * 0.34;
        const by = -drawnH * 0.28 + Math.sin((time || 0) * 0.0032) * 1.8;
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, br + 2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff8ea';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#d9a460';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(propImg, bx - br, by - br, br * 2, br * 2);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // ==================== 外場客人繪製（支援手繪原本／開心／生氣三種表情差分） ====================
  function drawCustomer(ctx, x, y, scale, customer, mood, time) {
    const isHappyMood = mood === 'seeing_perfect' || mood === 'eating_perfect' || mood === 'seeing_good' || mood === 'eating_good';
    const isAngryMood = mood === 'angry' || mood === 'seeing_burnt' || mood === 'eating_burnt' || mood === 'seeing_mismatched' || mood === 'eating_mismatched' || mood === 'impatient';
    const chosenPath = (isHappyMood && customer.spriteHappy)
      ? customer.spriteHappy
      : (isAngryMood && customer.spriteAngry)
        ? customer.spriteAngry
        : customer.sprite;
    const hasCustomExpr = chosenPath !== customer.sprite;
    const img = getSprite(chosenPath) || getSprite(customer.sprite);
    const breathe = Math.sin(time * 0.0024 + customer.id.length) * 1.4;

    let poseDx = 0;
    let poseDy = 0;
    let poseRot = 0;
    let poseScale = 1;
    if (mood === 'seeing_perfect') {
      poseDy = -5;
      poseRot = -0.02;
      poseScale = 1.03;
    } else if (mood === 'eating_perfect') {
      poseDy = Math.sin(time * 0.011) * 2.8 - 2.5;
      poseRot = Math.sin(time * 0.0055) * 0.025;
    } else if (mood === 'eating_good') {
      poseDy = Math.sin(time * 0.007) * 1.6;
    } else if (mood === 'seeing_burnt' || mood === 'eating_burnt' || mood === 'seeing_mismatched' || mood === 'eating_mismatched') {
      poseDy = 2.5;
      poseRot = 0.03;
    } else if (mood === 'angry') {
      poseDx = Math.sin(time * 0.055) * 3.8;
      poseDy = -2;
      poseRot = Math.sin(time * 0.032) * 0.035;
      poseScale = 1.02;
    } else if (mood === 'impatient') {
      poseDx = Math.sin(time * 0.022) * 1.2;
    }

    // 依使用者需求從 2.5× (355) 縮小約 1 倍 → 215
    const baseH = 215 * scale * poseScale;

    ctx.save();
    ctx.translate(x + poseDx, y + breathe + poseDy);
    ctx.rotate(poseRot);

    const rim = ctx.createRadialGradient(0, -baseH * 0.56, 10, 0, -baseH * 0.56, baseH * 0.56);
    if (mood === 'angry') {
      rim.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
      rim.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else {
      rim.addColorStop(0, mood === 'eating_perfect' || mood === 'seeing_perfect'
        ? 'rgba(255, 204, 102, 0.34)'
        : 'rgba(255, 178, 88, 0.18)');
      rim.addColorStop(1, 'rgba(255, 178, 88, 0)');
    }
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, -baseH * 0.56, baseH * 0.56, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      const drawW = baseH * (img.naturalWidth / img.naturalHeight);
      const drawH = baseH;
      ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);

      if (mood && mood.startsWith('eating_')) {
        _drawAnimatedChopsticks(ctx, drawW, drawH, mood, time);
      }
      _drawReactionOverlay(ctx, drawW, drawH, mood, time, hasCustomExpr);
    }

    ctx.restore();
  }

  function _drawAnimatedChopsticks(ctx, w, h, mood, time) {
    const lift = (Math.sin(time * 0.009) + 1) * 0.5;
    const tipX = w * 0.02;
    const tipY = -h * 0.44 - lift * (h * 0.08);
    const len = h * 0.125;

    ctx.save();
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX + len, tipY + len * 0.52);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#eab364';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tipX + len, tipY + len * 0.52);
    ctx.lineTo(tipX, tipY);
    ctx.moveTo(tipX + len + 3, tipY + len * 0.34);
    ctx.lineTo(tipX + 2, tipY - 2);
    ctx.stroke();

    ctx.fillStyle = mood === 'eating_burnt' ? '#362c27' : '#d97706';
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function _drawReactionOverlay(ctx, w, h, mood, time, hasCustomExpr) {
    if (!mood || mood === 'waiting') return;
    ctx.save();

    if (mood === 'seeing_perfect' || mood === 'eating_perfect') {
      const pulse = 0.72 + 0.28 * Math.sin(time * 0.009);
      // 驚豔眼眸星芒 + 暖金光芒 + 紅暈腮紅
      ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
      _drawSparkle(ctx, -w * 0.28, -h * 0.84, 9);
      _drawSparkle(ctx, w * 0.29, -h * 0.86, 8);
      _drawSparkle(ctx, -w * 0.09, -h * 0.72, 4.5 * (0.85 + 0.25 * pulse));
      _drawSparkle(ctx, w * 0.09, -h * 0.72, 4.5 * (0.85 + 0.25 * pulse));
      ctx.fillStyle = `rgba(251, 113, 133, ${0.42 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(-w * 0.13, -h * 0.64, 8, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.13, -h * 0.64, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (mood === 'eating_perfect') {
        const bob = Math.sin(time * 0.01) * 4;
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText('♪', -w * 0.34, -h * 0.68 + bob);
        ctx.fillText('✨', w * 0.24, -h * 0.68 - bob);
      }
    } else if (mood === 'seeing_good' || mood === 'eating_good') {
      const bob = Math.sin(time * 0.007) * 3;
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('♪', w * 0.24, -h * 0.82 + bob);
    } else if (mood === 'seeing_watery' || mood === 'eating_watery' || mood === 'impatient') {
      const dropY = -h * 0.79 + ((time * 0.015) % 8);
      ctx.fillStyle = '#93c5fd';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.22, dropY - 7);
      ctx.quadraticCurveTo(w * 0.27, dropY + 2, w * 0.22, dropY + 5);
      ctx.quadraticCurveTo(w * 0.17, dropY + 2, w * 0.22, dropY - 7);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'seeing_mismatched' || mood === 'eating_mismatched') {
      const bob = Math.sin(time * 0.014) * 3;
      ctx.fillStyle = '#e9d5ff';
      ctx.strokeStyle = '#581c87';
      ctx.lineWidth = 2.6;
      ctx.font = 'bold 20px sans-serif';
      ctx.strokeText('?', -w * 0.28, -h * 0.80 + bob);
      ctx.fillText('?', -w * 0.28, -h * 0.80 + bob);
      ctx.strokeText('💦', w * 0.16, -h * 0.78 - bob);
      ctx.fillText('💦', w * 0.16, -h * 0.78 - bob);
    } else if (mood === 'seeing_burnt' || mood === 'eating_burnt') {
      // 有獨立生氣表情原圖時，僅在旁側補冷汗與豎線不遮臉
      if (!hasCustomExpr) {
        const g = ctx.createLinearGradient(0, -h * 0.90, 0, -h * 0.70);
        g.addColorStop(0, 'rgba(30, 41, 59, 0.56)');
        g.addColorStop(1, 'rgba(30, 41, 59, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.80, w * 0.24, h * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.2;
      [-w * 0.24, -w * 0.20, -w * 0.16].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, -h * 0.90);
        ctx.lineTo(lx, -h * 0.78);
        ctx.stroke();
      });
      // 大滴冷汗
      const dropY = -h * 0.76 + ((time * 0.018) % 9);
      ctx.fillStyle = '#bae6fd';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.20, dropY - 8);
      ctx.quadraticCurveTo(w * 0.26, dropY + 2, w * 0.20, dropY + 6);
      ctx.quadraticCurveTo(w * 0.14, dropY + 2, w * 0.20, dropY - 8);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'angry') {
      // 有獨立生氣表情原圖時，不蓋暗紅遮罩，只留右上角跳動 💢 青筋
      if (!hasCustomExpr) {
        const g = ctx.createLinearGradient(0, -h * 0.90, 0, -h * 0.70);
        g.addColorStop(0, 'rgba(127, 29, 29, 0.62)');
        g.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.80, w * 0.24, h * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const pulse = 1 + 0.16 * Math.sin(time * 0.032);
      const ax = w * 0.20;
      const ay = -h * 0.86;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      _drawAngerVein(ctx);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      _drawAngerVein(ctx);
      ctx.restore();
    }

    ctx.restore();
  }

  function _drawAngerVein(ctx) {
    const r = 8;
    const g = 2.8;
    ctx.beginPath();
    ctx.moveTo(-r, -g); ctx.quadraticCurveTo(-g, -g, -g, -r);
    ctx.moveTo(g, -r);  ctx.quadraticCurveTo(g, -g, r, -g);
    ctx.moveTo(r, g);   ctx.quadraticCurveTo(g, g, g, r);
    ctx.moveTo(-g, r);  ctx.quadraticCurveTo(-g, g, -r, g);
    ctx.stroke();
  }

  // ==================== 表弟／表妹幫手繪製（站在吧台內側） ====================
  function drawHelper(ctx, x, y, scale, helper, outfit, isWorking, time, isMirror) {
    const sprPath = (outfit && outfit.sprite) ? outfit.sprite : helper.sprite;
    const img = getSprite(sprPath);
    const bob = isWorking ? Math.abs(Math.sin(time * 0.012)) * 3.5 : Math.sin(time * 0.003) * 1.2;
    const baseH = (isMirror ? 150 : 160) * scale;

    ctx.save();
    ctx.translate(x, y - bob);

    if (img) {
      const drawW = baseH * (img.naturalWidth / img.naturalHeight);
      const drawH = baseH;
      ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    }

    ctx.restore();
  }

  function drawFrostedSilhouette(ctx, x, y, scale, alpha, time) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 0.002 + x) * 1.5);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#1d1009';
    ctx.beginPath();
    ctx.arc(0, -34, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-20, -18, 40, 36, 14);
    ctx.fill();
    ctx.restore();
  }

  function drawChef(ctx, x, y, scale, outfit, time) {
    const cfg = window.WokDiner.State ? window.WokDiner.State.save.protagonist : null;
    drawProtagonist(ctx, x, y, scale, cfg, time);
  }

  function _drawSparkle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.32, y - r * 0.32);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.32, y + r * 0.32);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.32, y + r * 0.32);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.32, y - r * 0.32);
    ctx.closePath();
    ctx.fill();
  }

  window.WokDiner.Characters = {
    getSprite,
    drawProtagonist,
    drawCustomer,
    drawFrostedSilhouette,
    drawHelper,
    drawChef
  };
})();
