(function () {
  window.WokDiner = window.WokDiner || {};

  // 13 部位精準手繪 2D 等角裁切多邊形（基準 1024×1024，由遠到近畫家演算法疊加）
  const PART_POLYS_1024 = {
    wallpaper: [
      [
        [91, 682], [91, 268], [512, 60], [933, 268], [933, 682],
        [898, 696], [878, 684], [784, 638], [616, 554], [512, 498],
        [224, 644], [145, 684], [126, 696]
      ]
    ],
    door: [
      [[618, 286], [784, 366], [784, 636], [618, 554]]
    ],
    lights: [
      [
        [512, 108], [512, 240], [490, 248], [442, 248], [426, 222],
        [422, 276], [390, 286], [358, 276], [354, 256], [348, 312],
        [318, 322], [286, 312], [282, 292], [274, 350], [244, 360],
        [214, 350], [208, 322], [168, 312], [122, 328], [122, 282],
        [168, 262], [168, 248]
      ],
      [
        [512, 108], [856, 248], [856, 262], [902, 282], [902, 328],
        [856, 312], [816, 322], [810, 350], [780, 360], [750, 350],
        [742, 292], [738, 312], [706, 322], [676, 312], [670, 256],
        [666, 276], [634, 286], [602, 276], [598, 222], [582, 248],
        [534, 248], [512, 240]
      ]
    ],
    wok_station: [
      [
        [316, 496], [330, 478], [446, 420], [460, 420], [460, 382],
        [538, 382], [540, 414], [586, 436], [586, 518], [480, 574],
        [316, 508]
      ]
    ],
    counter: [
      [
        [214, 504], [236, 484], [512, 622], [696, 524], [720, 536],
        [720, 554], [770, 582], [770, 612], [726, 634], [726, 684],
        [512, 824], [234, 684], [234, 634], [184, 568], [184, 544],
        [214, 528]
      ]
    ]
  };

  function makeStoolPoly(cx, topY, botY) {
    const rx = 34;
    const lx = 26;
    return [[
      [cx - rx, topY + 18], [cx - 25, topY + 4], [cx, topY],
      [cx + 25, topY + 4], [cx + rx, topY + 18], [cx + 31, topY + 34],
      [cx + lx, botY - 8], [cx + 20, botY], [cx, botY + 5],
      [cx - 20, botY], [cx - lx, botY - 8], [cx - 31, topY + 34]
    ]];
  }

  PART_POLYS_1024.chair_1 = makeStoolPoly(200, 622, 724);
  PART_POLYS_1024.chair_2 = makeStoolPoly(280, 660, 766);
  PART_POLYS_1024.chair_3 = makeStoolPoly(360, 698, 806);
  PART_POLYS_1024.chair_4 = makeStoolPoly(440, 740, 852);
  PART_POLYS_1024.chair_5 = makeStoolPoly(584, 740, 852);
  PART_POLYS_1024.chair_6 = makeStoolPoly(664, 698, 806);
  PART_POLYS_1024.chair_7 = makeStoolPoly(744, 660, 766);

  const DRAW_ORDER_2D = [
    'wallpaper', 'door', 'lights', 'wok_station', 'counter',
    'chair_1', 'chair_2', 'chair_3', 'chair_4', 'chair_5', 'chair_6', 'chair_7'
  ];

  // 純 2D 手繪 13 部位等角混搭模型引擎（已移除 3D 旋轉功能，零外部套件、file:// 100% 相容）
  class Diorama3DEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.raf = null;
      this.w = 380;
      this.h = 340;

      this.panX = 0;
      this.panY = 0;
      this.zoom2d = 1.0;
      this.dive2d = null;
      this.highlight = null;
      this.sparkles = [];
      this.activePointers = new Map();
      this.pinchStartDist = 0;
      this.pinchStartZoom = 1.0;
      this.pinchMidX = 0;
      this.pinchMidY = 0;
      this.lastX = 0;
      this.lastY = 0;

      if (this.canvas) this._bindEvents();
    }

    stepZoom(delta) {
      this.dive2d = null;
      this.zoom2d = Math.max(0.80, Math.min(2.40, this.zoom2d + delta));
    }

    _getTwoPointerMetrics() {
      const pts = Array.from(this.activePointers.values());
      const a = pts[0], b = pts[1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      return { dist: Math.max(12, dist), mx: (a.x + b.x) * 0.5, my: (a.y + b.y) * 0.5 };
    }

    _bindEvents() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        this.dive2d = null;
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 1) {
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        } else if (this.activePointers.size === 2) {
          const m = this._getTwoPointerMetrics();
          this.pinchStartDist = m.dist;
          this.pinchStartZoom = this.zoom2d;
          this.pinchMidX = m.mx;
          this.pinchMidY = m.my;
        }
        if (c.setPointerCapture) {
          try { c.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      c.addEventListener('pointermove', (e) => {
        if (!this.activePointers.has(e.pointerId)) return;
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const limitX = 140 * this.zoom2d;
        const limitY = 120 * this.zoom2d;

        if (this.activePointers.size >= 2) {
          const m = this._getTwoPointerMetrics();
          if (this.pinchStartDist > 0) {
            const ratio = m.dist / this.pinchStartDist;
            this.zoom2d = Math.max(0.80, Math.min(2.40, this.pinchStartZoom * ratio));
          }
          this.panX = Math.max(-limitX, Math.min(limitX, this.panX + (m.mx - this.pinchMidX)));
          this.panY = Math.max(-limitY, Math.min(limitY, this.panY + (m.my - this.pinchMidY)));
          this.pinchMidX = m.mx;
          this.pinchMidY = m.my;
        } else {
          const dx = e.clientX - this.lastX;
          const dy = e.clientY - this.lastY;
          this.lastX = e.clientX;
          this.lastY = e.clientY;
          this.panX = Math.max(-limitX, Math.min(limitX, this.panX + dx));
          this.panY = Math.max(-limitY, Math.min(limitY, this.panY + dy));
        }
      });

      const stop = (e) => {
        this.activePointers.delete(e.pointerId);
        if (this.activePointers.size === 1) {
          const rem = Array.from(this.activePointers.values())[0];
          this.lastX = rem.x;
          this.lastY = rem.y;
          this.pinchStartDist = 0;
        } else if (this.activePointers.size === 0) {
          this.pinchStartDist = 0;
        }
      };
      c.addEventListener('pointerup', stop);
      c.addEventListener('pointercancel', stop);
      c.addEventListener('pointerleave', stop);

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.zoom2d = Math.max(0.80, Math.min(2.40, this.zoom2d - e.deltaY * 0.0012));
      }, { passive: false });
    }

    reset2DView() {
      this.dive2d = {
        elapsed: 0,
        duration: 0.42,
        fromZoom: this.zoom2d,
        fromX: this.panX,
        fromY: this.panY,
        toZoom: 1.0,
        toX: 0,
        toY: 0
      };
    }

    highlightPart(partId) {
      this.highlight = { partId, timer: 1.25, maxTimer: 1.25 };
    }

    start() {
      this.resize();
      if (this.raf) cancelAnimationFrame(this.raf);
      let last = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this._update(dt);
        this.render(now);
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() {
      if (this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = null;
      }
    }

    startDiveIn() {
      this.dive2d = {
        elapsed: 0,
        duration: 0.65,
        fromZoom: 0.64,
        fromX: 0,
        fromY: -24,
        toZoom: 1.0,
        toX: 0,
        toY: 0
      };
      this.triggerSparkle(18);
    }

    triggerSparkle(count) {
      const n = count || 16;
      for (let i = 0; i < n; i++) {
        this.sparkles.push({
          sx: 0.16 + Math.random() * 0.68,
          sy: 0.18 + Math.random() * 0.62,
          life: 0.9 + Math.random() * 0.55,
          maxLife: 1.45,
          r: 2 + Math.random() * 2.8,
          color: Math.random() < 0.5 ? '#fef08a' : '#fdba74'
        });
      }
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(220, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));
      if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w;
      this.h = h;
    }

    _update(dt) {
      if (this.dive2d) {
        this.dive2d.elapsed += dt;
        const u = Math.min(1, this.dive2d.elapsed / this.dive2d.duration);
        const e = 1 - Math.pow(1 - u, 3);
        this.zoom2d = this.dive2d.fromZoom + (this.dive2d.toZoom - this.dive2d.fromZoom) * e;
        this.panX = this.dive2d.fromX + (this.dive2d.toX - this.dive2d.fromX) * e;
        this.panY = this.dive2d.fromY + (this.dive2d.toY - this.dive2d.fromY) * e;
        if (u >= 1) this.dive2d = null;
      }

      if (this.highlight) {
        this.highlight.timer -= dt;
        if (this.highlight.timer <= 0) this.highlight = null;
      }

      this.sparkles = this.sparkles.filter((s) => {
        s.sy -= dt * 0.14;
        s.life -= dt;
        return s.life > 0;
      });
    }

    _getThemeById(themeId) {
      const Data = window.WokDiner.Data;
      return (Data.SHOP_THEMES || []).find((t) => t.id === themeId) || Data.SHOP_THEMES[0];
    }

    _getPartThemeId(partId) {
      const style = (window.WokDiner.State && window.WokDiner.State.save.shopStyle) || {};
      return style[partId] || style.theme || 'classic';
    }

    render(time) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const save = window.WokDiner.State.save;
      const getSp = window.WokDiner.Characters.getSprite;

      ctx.fillStyle = '#1f1c1a';
      ctx.fillRect(0, 0, w, h);

      const baseSize = Math.min(w * 0.98, h * 0.98);
      const drawSize = baseSize * this.zoom2d;
      const dx = (w - drawSize) * 0.5 + this.panX;
      const dy = (h - drawSize) * 0.5 + this.panY;
      const k = drawSize / 1024;

      const themeImg = (tid) => getSp(this._getThemeById(tid).dioramaImg);
      const floorImg = themeImg(this._getPartThemeId('floor'));
      if (floorImg) ctx.drawImage(floorImg, dx, dy, drawSize, drawSize);

      DRAW_ORDER_2D.forEach((partId) => {
        const im = themeImg(this._getPartThemeId(partId));
        const polys = PART_POLYS_1024[partId];
        if (!im || !polys) return;

        ctx.save();
        ctx.beginPath();
        polys.forEach((poly) => {
          ctx.moveTo(dx + poly[0][0] * k, dy + poly[0][1] * k);
          for (let i = 1; i < poly.length; i++) ctx.lineTo(dx + poly[i][0] * k, dy + poly[i][1] * k);
          ctx.closePath();
        });
        ctx.clip();
        ctx.drawImage(im, dx, dy, drawSize, drawSize);
        ctx.restore();
      });

      if (this.highlight) {
        const hp = this.highlight.partId;
        const alpha = (this.highlight.timer / this.highlight.maxTimer) * (0.55 + 0.45 * Math.sin(time * 0.02));
        if (hp === 'floor') {
          ctx.save();
          ctx.strokeStyle = `rgba(253, 224, 71, ${alpha})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(dx + 512 * k, dy + 440 * k);
          ctx.lineTo(dx + 948 * k, dy + 695 * k);
          ctx.lineTo(dx + 512 * k, dy + 948 * k);
          ctx.lineTo(dx + 76 * k, dy + 695 * k);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        } else if (PART_POLYS_1024[hp]) {
          ctx.save();
          ctx.strokeStyle = `rgba(253, 224, 71, ${alpha})`;
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha * 0.22})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          PART_POLYS_1024[hp].forEach((poly) => {
            ctx.moveTo(dx + poly[0][0] * k, dy + poly[0][1] * k);
            for (let i = 1; i < poly.length; i++) ctx.lineTo(dx + poly[i][0] * k, dy + poly[i][1] * k);
            ctx.closePath();
          });
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      const activeDecor = save.activeDecor || [];
      const drawMini = (path, nx, ny, sizePx, bobAmp) => {
        const sp = getSp(path);
        if (!sp) return;
        const bob = bobAmp ? Math.sin(time * 0.004 + nx * 10) * bobAmp * k : 0;
        const dh = sizePx * k;
        const dw = dh * (sp.naturalWidth / sp.naturalHeight);
        ctx.drawImage(sp, dx + nx * k - dw * 0.5, dy + ny * k - dh + bob, dw, dh);
      };

      if (activeDecor.includes('wood_menu')) drawMini('./assets/decor_wood_menu.png', 178, 480, 108, 0);
      if (activeDecor.includes('lanterns')) drawMini('./assets/decor_lanterns.png', 512, 315, 118, 2.5);
      if (activeDecor.includes('maneki')) drawMini('./assets/decor_maneki.png', 284, 534, 70, 1.5);
      if (activeDecor.includes('plant')) drawMini('./assets/decor_plant.png', 798, 608, 86, 0);
      if (activeDecor.includes('retro_fan')) drawMini('./assets/decor_retro_fan.png', 542, 424, 62, 0);

      const Data = window.WokDiner.Data;
      const akaiOutfit = (Data.OUTFITS.akai || []).find((o) => o.id === save.equippedOutfits.akai) || Data.OUTFITS.akai[0];
      drawMini(akaiOutfit.sprite, 588, 560, 112, 2.2);
      if (save.unlockedHelpers.includes('xiaozhen')) {
        const xzOutfit = (Data.OUTFITS.xiaozhen || []).find((o) => o.id === save.equippedOutfits.xiaozhen) || Data.OUTFITS.xiaozhen[0];
        drawMini(xzOutfit.sprite, 646, 532, 106, 2.0);
      }

      this._draw2DSignboard(ctx, dx + 834 * k, dy + 408 * k, k, save.signboard);

      for (const s of this.sparkles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(dx + s.sx * drawSize, dy + s.sy * drawSize, s.r * (0.85 + 0.35 * this.zoom2d), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _draw2DSignboard(ctx, sx, sy, k, sign) {
      if (!sign) return;
      const label = `${sign.emblem || '🏮'} ${(sign.name || '阿暖').slice(0, 6)}`;
      const pw = Math.max(54, 152 * k);
      const ph = Math.max(18, 42 * k);
      ctx.save();
      ctx.fillStyle = sign.frame === 'frame-lantern' ? '#6b220d' : (sign.frame === 'frame-terrazzo' ? '#e5dccb' : '#3b2112');
      ctx.strokeStyle = sign.frame === 'frame-brass' ? '#eab308' : '#c68642';
      ctx.lineWidth = Math.max(1, 2.4 * k);
      ctx.beginPath();
      ctx.roundRect(sx - pw * 0.5, sy - ph * 0.5, pw, ph, Math.max(3, 8 * k));
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sign.frame === 'frame-terrazzo' ? '#2c1b0e' : '#fff3dc';
      ctx.font = `bold ${Math.max(8, Math.round(18 * k))}px "Noto Serif TC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, sx, sy, pw - 8);
      ctx.restore();
    }
  }

  window.WokDiner.Diorama3DEngine = Diorama3DEngine;
})();
