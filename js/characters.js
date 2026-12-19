(function () {
  window.WokDiner = window.WokDiner || {};

  const SPRITE_PATHS = [
    './assets/char_protag_female.png',
    './assets/char_protag_female_hair.png',
    './assets/char_protag_female_short.png',
    './assets/char_protag_female_short_hair.png',
    './assets/char_protag_female_curl.png',
    './assets/char_protag_female_curl_hair.png',
    './assets/char_protag_male.png',
    './assets/char_protag_male_hair.png',
    './assets/char_protag_male_wave.png',
    './assets/char_protag_male_wave_hair.png',
    './assets/char_protag_male_buzz.png',
    './assets/char_protag_male_buzz_hair.png',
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
    './assets/char_cust_yun.png',
    './assets/char_cust_zhiming.png',
    './assets/char_cust_meifeng.png',
    './assets/char_cust_aqiang.png',
    './assets/char_cust_xiaomei.png',
    './assets/char_vip_principal.png',
    './assets/char_vip_teacher.png',
    './assets/char_vip_star.png',
    './assets/char_vip_president.png'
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

  // ==================== 主角繪製（套用真實水彩髮型／圍裙／配件素材） ====================
  function drawProtagonist(ctx, x, y, scale, config, time) {
    const cust = window.WokDiner.Data.PROTAGONIST_CUSTOMIZATION;
    const cfg = config || {};
    const isFemale = (cfg.gender || 'female') === 'female';
    const hairList = isFemale ? cust.femaleHairStyles : cust.maleHairStyles;
    const hairObj = hairList.find((h) => h.id === cfg.hairStyle) || hairList[0];
    const topObj = cust.tops.find((t) => t.id === cfg.top) || cust.tops[0];
    const accObj = cust.accessories.find((a) => a.id === cfg.accessory) || cust.accessories[0];
    const hairColor = cfg.hairColor || '#543522';

    const img = getSprite(hairObj.sprite);
    const hairMask = getSprite(hairObj.hairMask);
    const apronOverlay = topObj.overlay ? getSprite(topObj.overlay) : null;
    const accOverlay = accObj.overlay ? getSprite(accObj.overlay) : null;

    const breathe = Math.sin((time || 0) * 0.0025) * 1.4;
    const baseH = 166 * scale;

    ctx.save();
    ctx.translate(x, y + breathe);

    ctx.fillStyle = 'rgba(20, 10, 4, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      const drawW = baseH * (img.naturalWidth / img.naturalHeight);
      const drawH = baseH;
      const dx = -drawW / 2;
      const dy = -drawH;

      ctx.drawImage(img, dx, dy, drawW, drawH);

      if (hairMask && hairColor !== '#543522') {
        drawTintedMask(ctx, hairMask, hairColor, dx, dy, drawW, drawH, 0.85, 'color');
        drawTintedMask(ctx, hairMask, hairColor, dx, dy, drawW, drawH, 0.34, 'multiply');
      }

      if (apronOverlay) {
        ctx.drawImage(apronOverlay, dx, dy, drawW, drawH);
      }

      if (accOverlay) {
        if (accObj.id === 'cap') {
          const capW = drawW * (isFemale ? 0.35 : 0.36);
          const capH = capW * (accOverlay.naturalHeight / accOverlay.naturalWidth);
          const capX = isFemale ? dx + drawW * 0.345 : dx + drawW * 0.315;
          const capY = isFemale ? dy + drawH * 0.032 : dy + drawH * 0.022;
          ctx.drawImage(accOverlay, capX, capY, capW, capH);
        } else if (accObj.id === 'towel') {
          const towW = drawW * 0.27;
          const towH = towW * (accOverlay.naturalHeight / accOverlay.naturalWidth);
          const towX = isFemale ? dx + drawW * 0.27 : dx + drawW * 0.26;
          const towY = isFemale ? dy + drawH * 0.39 : dy + drawH * 0.38;
          ctx.drawImage(accOverlay, towX, towY, towW, towH);
        }
      }
    }

    ctx.restore();
  }

  // ==================== 外場客人繪製（放大至 2.5 倍親密近景） ====================
  function drawCustomer(ctx, x, y, scale, customer, mood, time) {
    const img = getSprite(customer.sprite);
    const breathe = Math.sin(time * 0.0024 + customer.id.length) * 2.0;

    let poseDy = 0;
    let poseRot = 0;
    let poseScale = 1;
    if (mood === 'seeing_perfect') {
      poseDy = -6;
      poseRot = -0.02;
      poseScale = 1.03;
    } else if (mood === 'eating_perfect') {
      poseDy = Math.sin(time * 0.011) * 3.5 - 3;
      poseRot = Math.sin(time * 0.0055) * 0.025;
    } else if (mood === 'eating_good') {
      poseDy = Math.sin(time * 0.007) * 2.0;
    } else if (mood === 'seeing_burnt' || mood === 'eating_burnt') {
      poseDy = 3;
      poseRot = 0.03;
    }

    // 依使用者需求放大至 2.5 倍（原 148 -> 355）
    const baseH = 355 * scale * poseScale;

    ctx.save();
    ctx.translate(x, y + breathe + poseDy);
    ctx.rotate(poseRot);

    const rim = ctx.createRadialGradient(0, -baseH * 0.56, 16, 0, -baseH * 0.56, baseH * 0.55);
    rim.addColorStop(0, mood === 'eating_perfect' || mood === 'seeing_perfect'
      ? 'rgba(255, 204, 102, 0.36)'
      : 'rgba(255, 178, 88, 0.20)');
    rim.addColorStop(1, 'rgba(255, 178, 88, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, -baseH * 0.56, baseH * 0.55, 0, Math.PI * 2);
    ctx.fill();

    if (img) {
      const drawW = baseH * (img.naturalWidth / img.naturalHeight);
      const drawH = baseH;
      ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);

      if (mood && mood.startsWith('eating_')) {
        _drawAnimatedChopsticks(ctx, drawW, drawH, mood, time);
      }
      _drawReactionOverlay(ctx, drawW, drawH, mood, time);
    }

    ctx.restore();
  }

  function _drawAnimatedChopsticks(ctx, w, h, mood, time) {
    const lift = (Math.sin(time * 0.009) + 1) * 0.5;
    const tipX = w * 0.02;
    const tipY = -h * 0.44 - lift * (h * 0.08);

    ctx.save();
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX + 42, tipY + 22);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#eab364';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tipX + 42, tipY + 22);
    ctx.lineTo(tipX, tipY);
    ctx.moveTo(tipX + 46, tipY + 14);
    ctx.lineTo(tipX + 2, tipY - 3);
    ctx.stroke();

    ctx.fillStyle = mood === 'eating_burnt' ? '#362c27' : '#d97706';
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function _drawReactionOverlay(ctx, w, h, mood, time) {
    if (!mood || mood === 'waiting') return;
    ctx.save();

    if (mood === 'seeing_perfect' || mood === 'eating_perfect') {
      const pulse = 0.72 + 0.28 * Math.sin(time * 0.009);
      ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
      _drawSparkle(ctx, -w * 0.28, -h * 0.84, 11);
      _drawSparkle(ctx, w * 0.28, -h * 0.87, 9);
      if (mood === 'eating_perfect') {
        ctx.fillStyle = `rgba(251, 113, 133, ${0.32 * pulse})`;
        ctx.beginPath();
        ctx.arc(-w * 0.09, -h * 0.65, 11, 0, Math.PI * 2);
        ctx.arc(w * 0.09, -h * 0.65, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mood === 'seeing_good' || mood === 'eating_good') {
      const bob = Math.sin(time * 0.007) * 4;
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('♪', w * 0.24, -h * 0.82 + bob);
    } else if (mood === 'seeing_watery' || mood === 'eating_watery') {
      const dropY = -h * 0.78 + ((time * 0.015) % 10);
      ctx.fillStyle = '#93c5fd';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.20, dropY - 9);
      ctx.quadraticCurveTo(w * 0.25, dropY + 3, w * 0.20, dropY + 6);
      ctx.quadraticCurveTo(w * 0.15, dropY + 3, w * 0.20, dropY - 9);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'seeing_burnt' || mood === 'eating_burnt') {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.6;
      [-w * 0.22, -w * 0.18, -w * 0.14].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, -h * 0.88);
        ctx.lineTo(lx, -h * 0.77);
        ctx.stroke();
      });
    }

    ctx.restore();
  }

  // ==================== 表弟／表妹幫手繪製（直接切換對應三套原圖） ====================
  function drawHelper(ctx, x, y, scale, helper, outfit, isWorking, time, isMirror) {
    const sprPath = (outfit && outfit.sprite) ? outfit.sprite : helper.sprite;
    const img = getSprite(sprPath);
    const bob = isWorking ? Math.abs(Math.sin(time * 0.012)) * 4 : Math.sin(time * 0.003) * 1.4;
    const baseH = (isMirror ? 150 : 255) * scale;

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
    drawProtagonist,
    drawCustomer,
    drawFrostedSilhouette,
    drawHelper,
    drawChef
  };
})();
