(function () {
  window.WokDiner = window.WokDiner || {};

  const SPRITE_PATHS = [
    './assets/char_protag_female.png',
    './assets/char_protag_female_hair.png',
    './assets/char_protag_female_apron.png',
    './assets/char_protag_male.png',
    './assets/char_protag_male_hair.png',
    './assets/char_protag_male_apron.png',
    './assets/char_helper_akai.png',
    './assets/char_helper_xiaozhen.png',
    './assets/char_cust_lin.png',
    './assets/char_cust_yun.png',
    './assets/char_cust_zhiming.png',
    './assets/char_cust_meifeng.png',
    './assets/char_cust_aqiang.png',
    './assets/char_cust_xiaomei.png'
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

  // ==================== 主角繪製（同款水彩線稿＋髮色／髮型／衣著／下衣／配件即時渲染） ====================
  function drawProtagonist(ctx, x, y, scale, config, time) {
    const Data = window.WokDiner.Data.PROTAGONIST_CUSTOMIZATION;
    const cfg = config || {};
    const gender = cfg.gender || 'female';
    const isFemale = gender === 'female';

    const baseSrc = isFemale ? './assets/char_protag_female.png' : './assets/char_protag_male.png';
    const hairMaskSrc = isFemale ? './assets/char_protag_female_hair.png' : './assets/char_protag_male_hair.png';
    const apronMaskSrc = isFemale ? './assets/char_protag_female_apron.png' : './assets/char_protag_male_apron.png';

    const img = getSprite(baseSrc);
    const hairMask = getSprite(hairMaskSrc);
    const apronMask = getSprite(apronMaskSrc);

    const hairColor = cfg.hairColor || '#543522';
    const hairStyle = cfg.hairStyle || (isFemale ? 'ponytail' : 'short_neat');
    const topObj = Data.tops.find((t) => t.id === cfg.top) || Data.tops[0];
    const botObj = Data.bottoms.find((b) => b.id === cfg.bottom) || Data.bottoms[0];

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

      // 1. 基礎手繪角色立繪
      ctx.drawImage(img, dx, dy, drawW, drawH);

      // 2. 髮色水彩上釉（保留原本深棕墨線與高光）
      if (hairMask && hairColor !== '#543522') {
        drawTintedMask(ctx, hairMask, hairColor, dx, dy, drawW, drawH, 0.85, 'color');
        drawTintedMask(ctx, hairMask, hairColor, dx, dy, drawW, drawH, 0.32, 'multiply');
      }

      // 3. 圍裙／上衣配色水彩上釉
      if (apronMask && topObj && topObj.tint) {
        drawTintedMask(ctx, apronMask, topObj.tint, dx, dy, drawW, drawH, 0.88, 'color');
        drawTintedMask(ctx, apronMask, topObj.tint, dx, dy, drawW, drawH, 0.38, 'multiply');
      }

      // 4. 同畫風髮型延伸筆觸（微捲／馬尾／蓬鬆捲／率性翹髮）
      _drawAnimeHairStyleAccent(ctx, hairStyle, hairColor, isFemale, drawW, drawH);

      // 5. 同畫風下衣腰裙邊緣示意（依選中下衣呈現百褶裙／工作褲／短褲質感）
      _drawBottomHemAccent(ctx, botObj, drawW, drawH);

      // 6. 同畫風裝飾（眼鏡／耳後鉛筆／零錢腰包／掛肩毛巾／頭巾）
      _drawProtagAccessoryAccent(ctx, cfg.accessory, isFemale, drawW, drawH);
    }

    ctx.restore();
  }

  function _drawAnimeHairStyleAccent(ctx, style, color, isFemale, w, h) {
    if ((isFemale && style === 'ponytail') || (!isFemale && style === 'short_neat')) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = '#2d1c14';
    ctx.lineWidth = Math.max(1.2, w * 0.007);
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.88;

    const headY = isFemale ? -h * 0.75 : -h * 0.76;

    if (style === 'retro_curl') {
      // 台味蓬鬆捲髮：柔和波浪外捲髮束
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * w * 0.13, headY - h * 0.01);
        ctx.quadraticCurveTo(dir * w * 0.21, headY + h * 0.03, dir * w * 0.16, headY + h * 0.09);
        ctx.quadraticCurveTo(dir * w * 0.19, headY + h * 0.13, dir * w * 0.11, headY + h * 0.13);
        ctx.quadraticCurveTo(dir * w * 0.14, headY + h * 0.06, dir * w * 0.11, headY + h * 0.01);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (style === 'wavy_part') {
      // 日系微捲：輕盈貼頰側髮絲
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * w * 0.115, headY);
        ctx.quadraticCurveTo(dir * w * 0.165, headY + h * 0.08, dir * w * 0.11, headY + h * 0.15);
        ctx.quadraticCurveTo(dir * w * 0.125, headY + h * 0.07, dir * w * 0.095, headY + h * 0.01);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (style === 'spiky_layer') {
      // 率性微翹頂部髮束
      ctx.beginPath();
      ctx.moveTo(-w * 0.05, headY - h * 0.14);
      ctx.quadraticCurveTo(-w * 0.01, headY - h * 0.21, w * 0.03, headY - h * 0.15);
      ctx.quadraticCurveTo(w * 0.07, headY - h * 0.19, w * 0.10, headY - h * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'ponytail' && !isFemale) {
      ctx.beginPath();
      ctx.ellipse(w * 0.13, headY + h * 0.02, w * 0.032, h * 0.055, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function _drawBottomHemAccent(ctx, botObj, w, h) {
    if (!botObj || botObj.id === 'bot_denim') return;
    // 在圍裙側袋口加上俐落同畫風褲／裙配色小標籤邊飾，不覆蓋原本立繪
    ctx.save();
    ctx.fillStyle = botObj.color;
    ctx.strokeStyle = '#2d1c14';
    ctx.lineWidth = Math.max(1.2, w * 0.008);
    ctx.beginPath();
    ctx.roundRect(-w * 0.15, -h * 0.16, w * 0.07, h * 0.024, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function _drawProtagAccessoryAccent(ctx, acc, isFemale, w, h) {
    if (!acc || acc === 'none' || acc === 'acc_headband') return;
    ctx.save();
    if (acc === 'acc_glasses') {
      // 實測精準眼部座標（含新男版主角與女版主角）
      const eyeY = isFemale ? -h * 0.73 : -h * 0.737;
      const eyeX = isFemale ? w * 0.004 : -w * 0.015;
      const r = w * 0.054;
      const gap = isFemale ? w * 0.062 : w * 0.065;
      ctx.strokeStyle = '#4a2e1b';
      ctx.lineWidth = Math.max(1.7, w * 0.013);
      ctx.beginPath();
      ctx.arc(eyeX - gap, eyeY, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX + gap, eyeY, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(eyeX - gap + r, eyeY);
      ctx.lineTo(eyeX + gap - r, eyeY);
      ctx.stroke();
    } else if (acc === 'acc_pencil') {
      const px = isFemale ? w * 0.115 : w * 0.115;
      const py = isFemale ? -h * 0.77 : -h * 0.76;
      ctx.translate(px, py);
      ctx.rotate(0.45);
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#2d1c14';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-w * 0.012, -h * 0.055, w * 0.024, h * 0.08, 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'acc_fannypack') {
      ctx.fillStyle = '#7c4a26';
      ctx.strokeStyle = '#2d1c14';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-w * 0.12, -h * 0.25, w * 0.24, h * 0.065, 6);
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'acc_towel') {
      ctx.fillStyle = '#f8f5ef';
      ctx.strokeStyle = '#2d1c14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-w * 0.16, -h * 0.56, w * 0.075, h * 0.18, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== 外場客人繪製（全角色日系暖彩插畫＋雙層反應） ====================
  function drawCustomer(ctx, x, y, scale, customer, mood, time) {
    const img = getSprite(customer.sprite);
    const breathe = Math.sin(time * 0.0024 + customer.id.length) * 1.4;

    let poseDy = 0;
    let poseRot = 0;
    let poseScale = 1;
    if (mood === 'seeing_perfect') {
      poseDy = -4;
      poseRot = -0.025;
      poseScale = 1.03;
    } else if (mood === 'eating_perfect') {
      poseDy = Math.sin(time * 0.011) * 2.5 - 2;
      poseRot = Math.sin(time * 0.0055) * 0.03;
    } else if (mood === 'eating_good') {
      poseDy = Math.sin(time * 0.007) * 1.5;
    } else if (mood === 'seeing_burnt' || mood === 'eating_burnt') {
      poseDy = 2;
      poseRot = 0.035;
    }

    const baseH = 148 * scale * poseScale;

    ctx.save();
    ctx.translate(x, y + breathe + poseDy);
    ctx.rotate(poseRot);

    const rim = ctx.createRadialGradient(0, -baseH * 0.58, 10, 0, -baseH * 0.58, baseH * 0.65);
    rim.addColorStop(0, mood === 'eating_perfect' || mood === 'seeing_perfect'
      ? 'rgba(255, 204, 102, 0.36)'
      : 'rgba(255, 178, 88, 0.22)');
    rim.addColorStop(1, 'rgba(255, 178, 88, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, -baseH * 0.58, baseH * 0.65, 0, Math.PI * 2);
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
    const tipY = -h * 0.45 - lift * (h * 0.09);

    ctx.save();
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX + 26, tipY + 14);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#eab364';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(tipX + 26, tipY + 14);
    ctx.lineTo(tipX, tipY);
    ctx.moveTo(tipX + 28, tipY + 9);
    ctx.lineTo(tipX + 1, tipY - 2);
    ctx.stroke();

    ctx.fillStyle = mood === 'eating_burnt' ? '#362c27' : '#d97706';
    ctx.strokeStyle = '#2a1c14';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.0, 0, Math.PI * 2);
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
      _drawSparkle(ctx, -w * 0.30, -h * 0.84, 7);
      _drawSparkle(ctx, w * 0.31, -h * 0.88, 5.5);
      if (mood === 'eating_perfect') {
        ctx.fillStyle = `rgba(251, 113, 133, ${0.32 * pulse})`;
        ctx.beginPath();
        ctx.arc(-w * 0.08, -h * 0.63, 7, 0, Math.PI * 2);
        ctx.arc(w * 0.08, -h * 0.63, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mood === 'seeing_good' || mood === 'eating_good') {
      const bob = Math.sin(time * 0.007) * 3;
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('♪', w * 0.25, -h * 0.82 + bob);
    } else if (mood === 'seeing_watery' || mood === 'eating_watery') {
      const dropY = -h * 0.79 + ((time * 0.015) % 8);
      ctx.fillStyle = '#93c5fd';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.20, dropY - 6);
      ctx.quadraticCurveTo(w * 0.24, dropY + 2, w * 0.20, dropY + 4);
      ctx.quadraticCurveTo(w * 0.16, dropY + 2, w * 0.20, dropY - 6);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'seeing_burnt' || mood === 'eating_burnt') {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      [-w * 0.24, -w * 0.20, -w * 0.16].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, -h * 0.88);
        ctx.lineTo(lx, -h * 0.78);
        ctx.stroke();
      });
    }

    ctx.restore();
  }

  // ==================== 表弟／表妹幫手繪製 ====================
  function drawHelper(ctx, x, y, scale, helper, outfit, isWorking, time) {
    const img = getSprite(helper.sprite);
    const bob = isWorking ? Math.abs(Math.sin(time * 0.012)) * 3.5 : Math.sin(time * 0.003) * 1.2;
    const baseH = 122 * scale;

    ctx.save();
    ctx.translate(x, y - bob);

    if (img) {
      const drawW = baseH * (img.naturalWidth / img.naturalHeight);
      const drawH = baseH;
      ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);

      if (outfit && outfit.cap) {
        ctx.fillStyle = outfit.cap;
        ctx.strokeStyle = '#2a1c14';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -drawH * 0.84, drawW * 0.22, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (outfit && outfit.ribbon) {
        ctx.fillStyle = outfit.ribbon;
        ctx.strokeStyle = '#2a1c14';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(drawW * 0.18, -drawH * 0.83, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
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
