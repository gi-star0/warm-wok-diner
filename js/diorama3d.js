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
      [
        [618, 286], [784, 366], [784, 636], [618, 554]
      ]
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

  // 繪製順序（從底層背景到前景高腳椅）
  const DRAW_ORDER_2D = [
    'wallpaper', 'door', 'lights', 'wok_station', 'counter',
    'chair_1', 'chair_2', 'chair_3', 'chair_4', 'chair_5', 'chair_6', 'chair_7'
  ];

  // 2D 手繪／3D 旋轉 雙模式微縮快炒店模型引擎（零外部套件、file:// 100% 相容）
  class Diorama3DEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.raf = null;
      this.w = 380;
      this.h = 340;

      // 預設採用超精美的「2D 手繪 13 部位混搭模型」
      this.viewMode = '2d'; // '2d' | '3d'

      // 2D 模式平移與縮放
      this.panX = 0;
      this.panY = 0;
      this.zoom2d = 1.0;
      this.dive2d = null;

      // 3D 模式攝影機狀態
      this.yaw = 0.58;
      this.pitch = 0.52;
      this.zoom = 1.0;
      this.velYaw = 0;
      this.velPitch = 0;
      this.dive = null;

      // 購買／套用部位的金色高亮脈衝
      this.highlight = null; // { partId, timer, maxTimer }
      this.sparkles = [];

      // 拖曳互動
      this.dragging = false;
      this.lastX = 0;
      this.lastY = 0;

      if (this.canvas) this._bindEvents();
    }

    _bindEvents() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        this.dragging = true;
        this.dive = null;
        this.dive2d = null;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.velYaw = 0;
        this.velPitch = 0;
        if (c.setPointerCapture) {
          try { c.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      c.addEventListener('pointermove', (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;

        if (this.viewMode === '2d') {
          this.panX = Math.max(-140, Math.min(140, this.panX + dx));
          this.panY = Math.max(-120, Math.min(120, this.panY + dy));
        } else {
          this.yaw += dx * 0.011;
          this.pitch = Math.max(0.28, Math.min(1.42, this.pitch + dy * 0.0085));
          this.velYaw = dx * 0.007;
          this.velPitch = dy * 0.005;
        }
      });

      const stop = () => { this.dragging = false; };
      c.addEventListener('pointerup', stop);
      c.addEventListener('pointercancel', stop);

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (this.viewMode === '2d') {
          this.zoom2d = Math.max(0.86, Math.min(1.75, this.zoom2d - e.deltaY * 0.0012));
        } else {
          this.zoom = Math.max(0.72, Math.min(1.36, this.zoom - e.deltaY * 0.001));
        }
      }, { passive: false });
    }

    setViewMode(mode) {
      this.viewMode = mode === '3d' ? '3d' : '2d';
      if (this.viewMode === '2d') {
        this.reset2DView();
      } else {
        this.setCameraPreset('front');
      }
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
      if (this.viewMode === '2d') {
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
      }
      this.dive = {
        elapsed: 0,
        duration: 0.92,
        fromYaw: 1.32,
        fromPitch: 1.42,
        fromZoom: 0.56,
        toYaw: 0.58,
        toPitch: 0.52,
        toZoom: 1.02
      };
      this.velYaw = 0;
      this.velPitch = 0;
      this.triggerSparkle(18);
    }

    setCameraPreset(preset) {
      let ty = -0.66, tp = 0.55, tz = 1.02;
      if (preset === 'top') { ty = -0.45; tp = 1.36; tz = 0.92; }
      else if (preset === 'front') { ty = 0.58; tp = 0.52; tz = 1.02; }
      else if (preset === 'kitchen') { ty = -1.18; tp = 0.52; tz = 1.04; }
      else if (preset === 'side') { ty = 0.95; tp = 0.48; tz = 1.04; }

      this.dive = {
        elapsed: 0,
        duration: 0.48,
        fromYaw: this.yaw,
        fromPitch: this.pitch,
        fromZoom: this.zoom,
        toYaw: ty,
        toPitch: tp,
        toZoom: tz
      };
    }

    triggerSparkle(count) {
      const n = count || 16;
      for (let i = 0; i < n; i++) {
        this.sparkles.push({
          x: (Math.random() - 0.5) * 2.6,
          y: 0.35 + Math.random() * 1.4,
          z: (Math.random() - 0.5) * 2.6,
          sx: 0.16 + Math.random() * 0.68,
          sy: 0.18 + Math.random() * 0.62,
          vy: 0.55 + Math.random() * 0.75,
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

      if (this.dive) {
        this.dive.elapsed += dt;
        const u = Math.min(1, this.dive.elapsed / this.dive.duration);
        const e = 1 - Math.pow(1 - u, 3);
        this.yaw = this.dive.fromYaw + (this.dive.toYaw - this.dive.fromYaw) * e;
        this.pitch = this.dive.fromPitch + (this.dive.toPitch - this.dive.fromPitch) * e;
        this.zoom = this.dive.fromZoom + (this.dive.toZoom - this.dive.fromZoom) * e;
        if (u >= 1) this.dive = null;
      } else if (!this.dragging && this.viewMode === '3d') {
        this.yaw += this.velYaw;
        this.pitch = Math.max(0.28, Math.min(1.42, this.pitch + this.velPitch));
        this.velYaw *= 0.90;
        this.velPitch *= 0.90;
      }

      if (this.highlight) {
        this.highlight.timer -= dt;
        if (this.highlight.timer <= 0) this.highlight = null;
      }

      this.sparkles = this.sparkles.filter((s) => {
        s.y += s.vy * dt;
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

    _getStyleColors(part) {
      return this._getThemeById(this._getPartThemeId(part)).colors;
    }

    render(time) {
      if (!this.ctx) return;
      if (this.viewMode === '2d') {
        this._render2D(time);
      } else {
        this._render3D(time);
      }
    }

    // ==================== 2D 手繪 13 部位精準混搭渲染 ====================
    _render2D(time) {
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const save = window.WokDiner.State.save;
      const getSp = window.WokDiner.Characters.getSprite;

      // 背景與 2D 模型炭色底一致，放大/拖曳時無縫接邊
      ctx.fillStyle = '#1f1c1a';
      ctx.fillRect(0, 0, w, h);

      const baseSize = Math.min(w * 0.98, h * 0.98);
      const drawSize = baseSize * this.zoom2d;
      const dx = (w - drawSize) * 0.5 + this.panX;
      const dy = (h - drawSize) * 0.5 + this.panY;
      const k = drawSize / 1024;

      const themeImg = (tid) => getSp(this._getThemeById(tid).dioramaImg);
      const floorImg = themeImg(this._getPartThemeId('floor'));

      // 1. 底層：地板與底座（floor）
      if (floorImg) {
        ctx.drawImage(floorImg, dx, dy, drawSize, drawSize);
      }

      // 2. 依畫家演算法疊加其餘 12 個獨立購買部位
      DRAW_ORDER_2D.forEach((partId) => {
        const tid = this._getPartThemeId(partId);
        const im = themeImg(tid);
        const polys = PART_POLYS_1024[partId];
        if (!im || !polys) return;

        ctx.save();
        ctx.beginPath();
        polys.forEach((poly) => {
          ctx.moveTo(dx + poly[0][0] * k, dy + poly[0][1] * k);
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo(dx + poly[i][0] * k, dy + poly[i][1] * k);
          }
          ctx.closePath();
        });
        ctx.clip();
        ctx.drawImage(im, dx, dy, drawSize, drawSize);
        ctx.restore();
      });

      // 3. 高亮剛購買／更換的部位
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
            for (let i = 1; i < poly.length; i++) {
              ctx.lineTo(dx + poly[i][0] * k, dy + poly[i][1] * k);
            }
            ctx.closePath();
          });
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. 採買的水彩店面裝飾 & 自訂招牌 & 吧台幫手（可愛微縮比例）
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

      // 迷你阿凱與已解鎖的小蓁站在吧台後方
      const Data = window.WokDiner.Data;
      const akaiOutfit = (Data.OUTFITS.akai || []).find((o) => o.id === save.equippedOutfits.akai) || Data.OUTFITS.akai[0];
      drawMini(akaiOutfit.sprite, 588, 560, 112, 2.2);
      if (save.unlockedHelpers.includes('xiaozhen')) {
        const xzOutfit = (Data.OUTFITS.xiaozhen || []).find((o) => o.id === save.equippedOutfits.xiaozhen) || Data.OUTFITS.xiaozhen[0];
        drawMini(xzOutfit.sprite, 646, 532, 106, 2.0);
      }

      // 客製招牌（掛於右牆）
      this._draw2DSignboard(ctx, dx + 834 * k, dy + 408 * k, k, save.signboard);

      // 5. 慶祝火花微粒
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

    // ==================== 3D 透視旋轉模式（同步全部 13 部位！） ====================
    _proj(x, y, z) {
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);

      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const yy = y - 0.52;
      const y2 = yy * cp - z1 * sp;
      const z2 = yy * sp + z1 * cp;

      const camDist = 6.2;
      const depth = camDist - z2;
      const baseScale = Math.min(this.w, this.h) * 0.255 * this.zoom;
      const persp = camDist / Math.max(1.2, depth);
      return {
        sx: this.w * 0.5 + x1 * baseScale * persp,
        sy: this.h * 0.56 - y2 * baseScale * persp,
        depth,
        scale: persp
      };
    }

    _poly(ctx, pts, fill, stroke, lineW) {
      const ps = pts.map((p) => this._proj(p[0], p[1], p[2]));
      ctx.beginPath();
      ctx.moveTo(ps[0].sx, ps[0].sy);
      for (let i = 1; i < ps.length; i++) ctx.lineTo(ps[i].sx, ps[i].sy);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW || 1; ctx.stroke(); }
      return ps;
    }

    _pushBox(list, x0, y0, z0, x1, y1, z1, topCol, sideColA, sideColB, stroke, tag) {
      const faces = [
        { pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col: topCol },
        { pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], col: sideColA },
        { pts: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], col: sideColB },
        { pts: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], col: sideColB },
        { pts: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], col: sideColA }
      ];
      faces.forEach((f) => {
        const ps = f.pts.map((p) => this._proj(p[0], p[1], p[2]));
        const avgD = (ps[0].depth + ps[1].depth + ps[2].depth + ps[3].depth) * 0.25;
        list.push({ depth: avgD, tag: tag || 'obj', draw: (ctx) => this._fillProj(ctx, ps, f.col, stroke, 0.85) });
      });
    }

    _fillProj(ctx, ps, fill, stroke, lw) {
      ctx.beginPath();
      ctx.moveTo(ps[0].sx, ps[0].sy);
      for (let i = 1; i < ps.length; i++) ctx.lineTo(ps[i].sx, ps[i].sy);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }

    _render3D(time) {
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const save = window.WokDiner.State.save;
      const getSp = window.WokDiner.Characters.getSprite;

      const cWall = this._getStyleColors('wallpaper');
      const cFloor = this._getStyleColors('floor');
      const cTable = this._getStyleColors('counter');
      const cDoor = this._getStyleColors('door');
      const cLights = this._getStyleColors('lights');
      const cWok = this._getStyleColors('wok_station');

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 18, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, '#442b1b');
      bg.addColorStop(0.55, '#24150c');
      bg.addColorStop(1, '#120a05');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const sc = this._proj(0, -0.32, 0);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(sc.sx, sc.sy + 14 * this.zoom, 138 * this.zoom, 52 * this.zoom, 0, 0, Math.PI * 2);
      ctx.fill();

      const plinth = [];
      this._pushBox(plinth, -1.72, -0.26, -1.72, 1.72, 0, 1.72, '#4a2b17', '#351c0e', '#26140a', 'rgba(255,215,170,0.12)');
      plinth.sort((a, b) => b.depth - a.depth);
      plinth.forEach((p) => p.draw(ctx));

      const tileN = 6;
      const step = 3.24 / tileN;
      const styleFloor = this._getPartThemeId('floor');
      for (let gx = 0; gx < tileN; gx++) {
        for (let gz = 0; gz < tileN; gz++) {
          const x0 = -1.62 + gx * step;
          const z0 = -1.62 + gz * step;
          const isAlt = (gx + gz) % 2 === 0;
          const fc = isAlt ? cFloor.floorA : cFloor.floorB;
          const stroke = styleFloor === 'minimal' ? 'rgba(160,130,95,0.22)' : 'rgba(20,12,8,0.22)';
          this._poly(ctx, [
            [x0, 0.005, z0], [x0 + step, 0.005, z0],
            [x0 + step, 0.005, z0 + step], [x0, 0.005, z0 + step]
          ], fc, stroke, 0.8);
          if (styleFloor === 'classic' && isAlt) {
            const p = this._proj(x0 + step * 0.45, 0.008, z0 + step * 0.55);
            ctx.fillStyle = 'rgba(220,185,140,0.28)';
            ctx.fillRect(p.sx, p.sy, 2.2, 2.2);
          }
        }
      }

      const walls = [];
      const camX = Math.sin(this.yaw) * Math.cos(this.pitch);
      const camZ = Math.cos(this.yaw) * Math.cos(this.pitch);
      const styleWall = this._getPartThemeId('wallpaper');

      const drawWallPanel = (pts, baseCol, altCol, wainscotCol, inX, inZ, kind) => {
        const dot = inX * camX + inZ * camZ;
        if (dot < -0.10) return;
        const d = pts.reduce((acc, p) => acc + this._proj(p[0], p[1], p[2]).depth, 0) / 4;
        walls.push({
          depth: d,
          draw: () => {
            this._poly(ctx, pts, baseCol, 'rgba(30,16,8,0.35)', 1.2);
            const wy = 0.58;
            const wPts = [pts[0], pts[1], [pts[1][0], wy, pts[1][2]], [pts[0][0], wy, pts[0][2]]];
            this._poly(ctx, wPts, wainscotCol, 'rgba(0,0,0,0.16)', 0.9);
            const strips = styleWall === 'industrial' ? 4 : 6;
            for (let i = 1; i < strips; i++) {
              const t = i / strips;
              const ax = pts[0][0] + (pts[1][0] - pts[0][0]) * t;
              const az = pts[0][2] + (pts[1][2] - pts[0][2]) * t;
              const p1 = this._proj(ax, wy, az);
              const p2 = this._proj(ax, pts[2][1], az);
              ctx.strokeStyle = styleWall === 'girly' ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.16)';
              ctx.lineWidth = styleWall === 'girly' ? 2 : 1;
              ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();
            }
            if (styleWall === 'industrial') {
              for (let r = 1; r <= 4; r++) {
                const ry = wy + (pts[2][1] - wy) * (r / 5);
                const p1 = this._proj(pts[0][0], ry, pts[0][2]);
                const p2 = this._proj(pts[1][0], ry, pts[1][2]);
                ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();
              }
            }
            if (kind === 'back') {
              this._poly(ctx, [
                [-0.55, 0.02, -1.59], [0.55, 0.02, -1.59],
                [0.55, 1.56, -1.59], [-0.55, 1.56, -1.59]
              ], cDoor.doorGlass || 'rgba(130, 170, 200, 0.25)', cDoor.doorFrame || '#3d2211', 2.4);
              const mid1 = this._proj(0, 0.02, -1.59), mid2 = this._proj(0, 1.56, -1.59);
              ctx.strokeStyle = cDoor.doorFrame || '#3d2211'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(mid1.sx, mid1.sy); ctx.lineTo(mid2.sx, mid2.sy); ctx.stroke();
              this._draw3DSignboard(ctx, 1.08, 1.24, -1.56, save.signboard);
            } else if (kind === 'left') {
              this._poly(ctx, [
                [-1.58, 1.02, -1.15], [-1.58, 1.02, 0.35],
                [-1.58, 1.09, 0.35], [-1.58, 1.09, -1.15]
              ], '#6b3f22', '#351c0e', 1);
            } else if (kind === 'right') {
              this._poly(ctx, [
                [1.58, 0.72, -0.75], [1.58, 0.72, 0.55],
                [1.58, 1.48, 0.55], [1.58, 1.48, -0.75]
              ], 'rgba(255, 224, 165, 0.35)', '#4a2b17', 2);
            }
          }
        });
      };

      drawWallPanel([[-1.62, 0, -1.62], [1.62, 0, -1.62], [1.62, 1.92, -1.62], [-1.62, 1.92, -1.62]], cWall.wallMain, cWall.wallAlt, cWall.wainscot, 0, 1, 'back');
      drawWallPanel([[-1.62, 0, 1.62], [-1.62, 0, -1.62], [-1.62, 1.92, -1.62], [-1.62, 1.92, 1.62]], cWall.wallAlt, cWall.wallMain, cWall.wainscot, 1, 0, 'left');
      drawWallPanel([[1.62, 0, -1.62], [1.62, 0, 1.62], [1.62, 1.92, 1.62], [1.62, 1.92, -1.62]], cWall.wallAlt, cWall.wallMain, cWall.wainscot, -1, 0, 'right');

      walls.sort((a, b) => b.depth - a.depth);
      walls.forEach((wl) => wl.draw());

      const drawables = [];
      const bStroke = 'rgba(25,14,8,0.28)';

      // 鍋子與電鍋（wok_station 主題配色）
      this._pushBox(drawables, -1.52, 0, -1.48, -0.96, 0.62, -0.05, cWok.wokAccent || '#7c828a', '#53585e', '#40454a', bStroke);
      drawables.push({
        depth: this._proj(-1.24, 0.72, -0.95).depth,
        draw: () => {
          const fp = this._proj(-1.24, 0.68, -0.95);
          const fl = 0.75 + 0.25 * Math.sin(time * 0.015);
          ctx.fillStyle = `rgba(251, 146, 60, ${fl * 0.85})`;
          ctx.beginPath(); ctx.ellipse(fp.sx, fp.sy + 3, 12 * fp.scale, 6 * fp.scale, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#262626';
          ctx.strokeStyle = '#525252';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(fp.sx, fp.sy - 2, 14 * fp.scale, 8 * fp.scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      });
      this._pushBox(drawables, -1.42, 0.62, -0.46, -1.10, 0.90, -0.14, cWok.riceCooker || '#f5efe6', cWok.riceCooker || '#e0d6c5', '#bfb3a0', 'rgba(80,60,40,0.35)');

      // L 型吧台（counter 主題配色）
      this._pushBox(drawables, -0.92, 0, 0.14, 1.12, 0.56, 0.66, cTable.tableTop, cTable.tableSide, cTable.tableSide, bStroke);
      this._pushBox(drawables, -0.92, 0.56, 0.14, 1.12, 0.76, 0.36, cTable.tableTop, cTable.fascia, cTable.tableSide, bStroke);
      this._pushBox(drawables, 0.64, 0, -1.06, 1.12, 0.56, 0.14, cTable.tableTop, cTable.tableSide, cTable.tableSide, bStroke);
      this._pushBox(drawables, 0.64, 0.56, -1.06, 0.88, 0.76, 0.14, cTable.tableTop, cTable.tableSide, cTable.fascia, bStroke);

      // 7 張獨立高腳椅（前側 4 張 + 右側 3 張，每張獨立讀取風格！）
      const chairDefs = [
        { id: 'chair_1', x: -0.78, z: 1.02 },
        { id: 'chair_2', x: -0.26, z: 1.02 },
        { id: 'chair_3', x: 0.26, z: 1.02 },
        { id: 'chair_4', x: 0.78, z: 1.02 },
        { id: 'chair_5', x: 1.36, z: 0.42 },
        { id: 'chair_6', x: 1.36, z: -0.22 },
        { id: 'chair_7', x: 1.36, z: -0.82 }
      ];
      chairDefs.forEach((cd) => {
        const dp = this._proj(cd.x, 0.3, cd.z).depth;
        const cStyle = this._getPartThemeId(cd.id);
        const cColors = this._getThemeById(cStyle).colors;
        drawables.push({
          depth: dp,
          draw: () => this._draw3DStool(ctx, cd.x, cd.z, cColors, cStyle)
        });
      });

      const pushBillboard = (path, x, y, z, size, bobAmp, depthBias) => {
        const sp = getSp(path);
        if (!sp) return;
        const bob = bobAmp ? Math.sin(time * 0.004 + x) * bobAmp : 0;
        const p = this._proj(x, y + bob, z);
        drawables.push({
          depth: p.depth + (depthBias || 0),
          draw: () => {
            const dh = size * p.scale * this.zoom;
            const dw = dh * (sp.naturalWidth / sp.naturalHeight);
            ctx.drawImage(sp, p.sx - dw * 0.5, p.sy - dh, dw, dh);
          }
        });
      };

      const Data = window.WokDiner.Data;
      const akaiOutfit = (Data.OUTFITS.akai || []).find((o) => o.id === save.equippedOutfits.akai) || Data.OUTFITS.akai[0];
      pushBillboard(akaiOutfit.sprite, -0.22, 0.12, -0.45, 86, 0.015, 0.12);
      if (save.unlockedHelpers.includes('xiaozhen')) {
        const xzOutfit = (Data.OUTFITS.xiaozhen || []).find((o) => o.id === save.equippedOutfits.xiaozhen) || Data.OUTFITS.xiaozhen[0];
        pushBillboard(xzOutfit.sprite, 0.30, 0.12, -0.48, 86, 0.015, 0.12);
      }

      const activeDecor = save.activeDecor || [];
      if (activeDecor.includes('maneki')) pushBillboard('./assets/decor_maneki.png', -0.62, 0.77, 0.28, 36, 0.01);
      if (activeDecor.includes('plant')) pushBillboard('./assets/decor_plant.png', 0.94, 0.77, 0.26, 40, 0);
      if (activeDecor.includes('retro_fan')) pushBillboard('./assets/decor_retro_fan.png', -1.24, 0.62, -0.18, 36, 0);
      if (activeDecor.includes('wood_menu')) pushBillboard('./assets/decor_wood_menu.png', 0.92, 0.92, -1.52, 48, 0);
      if (activeDecor.includes('lanterns')) pushBillboard('./assets/decor_lanterns.png', -0.25, 1.38, -0.45, 56, 0.02);

      drawables.sort((a, b) => b.depth - a.depth);
      drawables.forEach((d) => d.draw(ctx));

      // 懸吊主題燈飾（lights 主題配色）
      const lampXs = [-0.62, 0.02, 0.62];
      lampXs.forEach((lx, idx) => {
        const sway = Math.sin(time * 0.002 + idx * 1.4) * 0.02;
        const pTop = this._proj(lx, 2.02, 0.52);
        const pLamp = this._proj(lx + sway, 1.58, 0.52);
        ctx.strokeStyle = 'rgba(20,12,8,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(pTop.sx, pTop.sy); ctx.lineTo(pLamp.sx, pLamp.sy); ctx.stroke();

        const r = 10 * pLamp.scale * this.zoom;
        const g = ctx.createRadialGradient(pLamp.sx, pLamp.sy, 2, pLamp.sx, pLamp.sy, r * 3.1);
        g.addColorStop(0, cLights.lampGlow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pLamp.sx, pLamp.sy, r * 3.1, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = cLights.lampBody;
        ctx.strokeStyle = 'rgba(40,20,10,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(pLamp.sx, pLamp.sy, r * 0.85, r * 1.02, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });

      for (const s of this.sparkles) {
        const p = this._proj(s.x, s.y, s.z);
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, s.r * p.scale, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    _draw3DStool(ctx, cx, cz, cChair, chairStyle) {
      const legOff = 0.12;
      const topY = 0.34;
      ctx.strokeStyle = cChair.chairLeg;
      ctx.lineWidth = chairStyle === 'industrial' ? 2.4 : 3.2;
      ctx.lineCap = 'round';
      [[-legOff, -legOff], [legOff, -legOff], [legOff, legOff], [-legOff, legOff]].forEach(([dx, dz]) => {
        const b = this._proj(cx + dx * 1.25, 0.01, cz + dz * 1.25);
        const t = this._proj(cx + dx * 0.85, topY, cz + dz * 0.85);
        ctx.beginPath(); ctx.moveTo(b.sx, b.sy); ctx.lineTo(t.sx, t.sy); ctx.stroke();
      });
      if (chairStyle === 'minimal') {
        const h = 0.16;
        this._poly(ctx, [
          [cx - h, topY, cz - h], [cx + h, topY, cz - h],
          [cx + h, topY, cz + h], [cx - h, topY, cz + h]
        ], cChair.chairTop, cChair.chairEdge, 1.4);
      } else {
        const p = this._proj(cx, topY + 0.02, cz);
        const rx = 14 * p.scale * this.zoom;
        const ry = rx * (0.42 + Math.sin(this.pitch) * 0.48);
        ctx.fillStyle = cChair.chairEdge;
        ctx.beginPath(); ctx.ellipse(p.sx, p.sy + 3.5, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cChair.chairTop;
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(p.sx, p.sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    _draw3DSignboard(ctx, cx, cy, cz, sign) {
      if (!sign) return;
      const p = this._proj(cx, cy, cz);
      const label = `${sign.emblem || '🏮'} ${(sign.name || '阿暖').slice(0, 7)}`;
      const pw = 88 * p.scale * this.zoom;
      const ph = 26 * p.scale * this.zoom;
      ctx.save();
      ctx.fillStyle = sign.frame === 'frame-lantern' ? '#6b220d' : (sign.frame === 'frame-terrazzo' ? '#e5dccb' : '#3b2112');
      ctx.strokeStyle = sign.frame === 'frame-brass' ? '#eab308' : '#c68642';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(p.sx - pw * 0.5, p.sy - ph * 0.5, pw, ph, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sign.frame === 'frame-terrazzo' ? '#2c1b0e' : '#fff3dc';
      ctx.font = `bold ${Math.max(7, Math.round(9 * p.scale * this.zoom))}px "Noto Serif TC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, p.sx, p.sy, pw - 8);
      ctx.restore();
    }
  }

  window.WokDiner.Diorama3DEngine = Diorama3DEngine;
})();
