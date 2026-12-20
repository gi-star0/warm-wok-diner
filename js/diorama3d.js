(function () {
  window.WokDiner = window.WokDiner || {};

  // 純原生 Canvas 3D 透視微縮快炒店模型引擎（支援三面／360° 拖曳旋轉、由上往下俯衝進場、零外部套件、file:// 100% 相容）
  class Diorama3DEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.raf = null;
      this.w = 380;
      this.h = 340;

      // 攝影機狀態（pitch: 俯仰角, yaw: 水平旋轉角）
      this.yaw = 0.58;
      this.pitch = 0.52;
      this.zoom = 1.0;
      this.velYaw = 0;
      this.velPitch = 0;

      // 俯衝進場動畫
      this.dive = null; // { elapsed, duration, fromYaw, fromPitch, fromZoom, toYaw, toPitch, toZoom }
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
        this.yaw += dx * 0.011;
        this.pitch = Math.max(0.28, Math.min(1.42, this.pitch + dy * 0.0085));
        this.velYaw = dx * 0.007;
        this.velPitch = dy * 0.005;
      });

      const stop = () => { this.dragging = false; };
      c.addEventListener('pointerup', stop);
      c.addEventListener('pointercancel', stop);

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.zoom = Math.max(0.72, Math.min(1.36, this.zoom - e.deltaY * 0.001));
      }, { passive: false });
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
      // 由高處正上方（~82°）俯衝旋轉拉近至經典微縮展示角度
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
      else if (preset === 'front') { ty = 0.0; tp = 0.42; tz = 1.06; }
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
      if (this.dive) {
        this.dive.elapsed += dt;
        const u = Math.min(1, this.dive.elapsed / this.dive.duration);
        const e = 1 - Math.pow(1 - u, 3);
        this.yaw = this.dive.fromYaw + (this.dive.toYaw - this.dive.fromYaw) * e;
        this.pitch = this.dive.fromPitch + (this.dive.toPitch - this.dive.fromPitch) * e;
        this.zoom = this.dive.fromZoom + (this.dive.toZoom - this.dive.fromZoom) * e;
        if (u >= 1) this.dive = null;
      } else if (!this.dragging) {
        this.yaw += this.velYaw;
        this.pitch = Math.max(0.28, Math.min(1.42, this.pitch + this.velPitch));
        this.velYaw *= 0.90;
        this.velPitch *= 0.90;
      }

      this.sparkles = this.sparkles.filter((s) => {
        s.y += s.vy * dt;
        s.life -= dt;
        return s.life > 0;
      });
    }

    // 3D -> 2D 透視投影
    _proj(x, y, z) {
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);

      // 繞 Y 軸旋轉
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      // 繞 X 軸俯仰（稍微下移重心讓模型居中）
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

    _getStyleColors(part) {
      const Data = window.WokDiner.Data;
      const style = (window.WokDiner.State && window.WokDiner.State.save.shopStyle) || {};
      const id = style[part] || style.theme || 'classic';
      const theme = (Data.SHOP_THEMES || []).find((t) => t.id === id) || Data.SHOP_THEMES[0];
      return theme.colors;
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
        { pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col: topCol },   // top +y
        { pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], col: sideColA }, // front +z
        { pts: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], col: sideColB }, // back -z
        { pts: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], col: sideColB }, // right +x
        { pts: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], col: sideColA }  // left -x
      ];
      faces.forEach((f) => {
        const ps = f.pts.map((p) => this._proj(p[0], p[1], p[2]));
        // 背面剔除（依螢幕順時針/逆時針，頂面 + 前面正確朝向鏡頭）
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

    render(time) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const save = window.WokDiner.State.save;
      const getSp = window.WokDiner.Characters.getSprite;

      const cWall = this._getStyleColors('wallpaper');
      const cFloor = this._getStyleColors('floor');
      const cTable = this._getStyleColors('table');
      const cChair = this._getStyleColors('chair');
      const cTheme = this._getStyleColors('theme');

      // 暖暗工坊背景
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 18, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, '#442b1b');
      bg.addColorStop(0.55, '#24150c');
      bg.addColorStop(1, '#120a05');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 地面柔影
      const sc = this._proj(0, -0.32, 0);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(sc.sx, sc.sy + 14 * this.zoom, 138 * this.zoom, 52 * this.zoom, 0, 0, Math.PI * 2);
      ctx.fill();

      // === 層 1：厚實木製微縮底座（Plinth）===
      const plinth = [];
      this._pushBox(plinth, -1.72, -0.26, -1.72, 1.72, 0, 1.72, '#4a2b17', '#351c0e', '#26140a', 'rgba(255,215,170,0.12)');
      plinth.sort((a, b) => b.depth - a.depth);
      plinth.forEach((p) => p.draw(ctx));

      // === 層 2：可更換風格的 6x6 地板地磚 ===
      const tileN = 6;
      const step = 3.24 / tileN;
      const styleFloor = (save.shopStyle && save.shopStyle.floor) || 'classic';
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

      // === 層 3：三面可自動剖切（背面剔除）的牆面（後牆、左牆、右牆）===
      const walls = [];
      const camX = Math.sin(this.yaw) * Math.cos(this.pitch);
      const camZ = Math.cos(this.yaw) * Math.cos(this.pitch);

      const styleWall = (save.shopStyle && save.shopStyle.wallpaper) || 'classic';
      const drawWallPanel = (pts, baseCol, altCol, wainscotCol, inX, inZ, kind) => {
        // 內法線 (inX, inZ) 朝向店內：只有當相機在該面牆的內側時才繪製，轉到背後自動剖切透視！
        const dot = inX * camX + inZ * camZ;
        if (dot < -0.10) return;
        const d = pts.reduce((acc, p) => acc + this._proj(p[0], p[1], p[2]).depth, 0) / 4;
        walls.push({
          depth: d,
          draw: () => {
            this._poly(ctx, pts, baseCol, 'rgba(30,16,8,0.35)', 1.2);
            // 腰牆（wainscot）
            const wy = 0.58;
            const wPts = [pts[0], pts[1], [pts[1][0], wy, pts[1][2]], [pts[0][0], wy, pts[0][2]]];
            this._poly(ctx, wPts, wainscotCol, 'rgba(0,0,0,0.16)', 0.9);
            // 壁紙細節條紋／紅磚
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
            // 牆面特色門窗與看板
            if (kind === 'back') {
              // 磨砂玻璃木拉門
              this._poly(ctx, [
                [-0.55, 0.02, -1.59], [0.55, 0.02, -1.59],
                [0.55, 1.56, -1.59], [-0.55, 1.56, -1.59]
              ], 'rgba(130, 170, 200, 0.25)', '#3d2211', 2.2);
              const mid1 = this._proj(0, 0.02, -1.59), mid2 = this._proj(0, 1.56, -1.59);
              ctx.strokeStyle = '#3d2211'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(mid1.sx, mid1.sy); ctx.lineTo(mid2.sx, mid2.sy); ctx.stroke();

              // 自訂招牌掛於後牆右上
              this._draw3DSignboard(ctx, 1.08, 1.24, -1.56, save.signboard);
            } else if (kind === 'left') {
              // 廚房調味料木架
              this._poly(ctx, [
                [-1.58, 1.02, -1.15], [-1.58, 1.02, 0.35],
                [-1.58, 1.09, 0.35], [-1.58, 1.09, -1.15]
              ], '#6b3f22', '#351c0e', 1);
            } else if (kind === 'right') {
              // 右側暖光透窗
              this._poly(ctx, [
                [1.58, 0.72, -0.75], [1.58, 0.72, 0.55],
                [1.58, 1.48, 0.55], [1.58, 1.48, -0.75]
              ], 'rgba(255, 224, 165, 0.35)', '#4a2b17', 2);
            }
          }
        });
      };

      // 內法線朝向原點：後牆(0, +1)、左牆(+1, 0)、右牆(-1, 0)
      drawWallPanel([[-1.62, 0, -1.62], [1.62, 0, -1.62], [1.62, 1.92, -1.62], [-1.62, 1.92, -1.62]], cWall.wallMain, cWall.wallAlt, cWall.wainscot, 0, 1, 'back');
      drawWallPanel([[-1.62, 0, 1.62], [-1.62, 0, -1.62], [-1.62, 1.92, -1.62], [-1.62, 1.92, 1.62]], cWall.wallAlt, cWall.wallMain, cWall.wainscot, 1, 0, 'left');
      drawWallPanel([[1.62, 0, -1.62], [1.62, 0, 1.62], [1.62, 1.92, 1.62], [1.62, 1.92, -1.62]], cWall.wallAlt, cWall.wallMain, cWall.wainscot, -1, 0, 'right');

      walls.sort((a, b) => b.depth - a.depth);
      walls.forEach((wl) => wl.draw());

      // === 層 4：內部物件（L 型吧台、灶台炒鍋、電鍋、椅子、幫手、採買水彩裝飾）統一深度排序 ===
      const drawables = [];
      const bStroke = 'rgba(25,14,8,0.28)';

      // 廚房後側工作台與瓦斯爐
      this._pushBox(drawables, -1.52, 0, -1.48, -0.96, 0.62, -0.05, '#7c828a', '#53585e', '#40454a', bStroke);
      // 大鐵鍋與火焰點綴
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
      // 白電鍋
      this._pushBox(drawables, -1.42, 0.62, -0.46, -1.10, 0.90, -0.14, '#f5efe6', '#e0d6c5', '#cfc2ae', 'rgba(80,60,40,0.35)');

      // L 型吧台（主段 + 右側折角 + 磨石子/大理石/黑鐵前緣）
      this._pushBox(drawables, -0.92, 0, 0.14, 1.12, 0.56, 0.66, cTable.tableTop, cTable.tableSide, cTable.tableSide, bStroke);
      this._pushBox(drawables, -0.92, 0.56, 0.14, 1.12, 0.76, 0.36, cTable.tableTop, cTable.fascia, cTable.tableSide, bStroke);
      this._pushBox(drawables, 0.64, 0, -1.06, 1.12, 0.56, 0.14, cTable.tableTop, cTable.tableSide, cTable.tableSide, bStroke);
      this._pushBox(drawables, 0.64, 0.56, -1.06, 0.88, 0.76, 0.14, cTable.tableTop, cTable.tableSide, cTable.fascia, bStroke);

      // 吧台前方與右側高腳圓/方凳（依椅子風格切換）
      const chairPos = [
        [-0.58, 1.02], [0.02, 1.02], [0.62, 1.02],
        [1.36, 0.42], [1.36, -0.22], [1.36, -0.82]
      ];
      chairPos.forEach(([cx, cz]) => {
        const dp = this._proj(cx, 0.3, cz).depth;
        drawables.push({
          depth: dp,
          draw: () => this._draw3DStool(ctx, cx, cz, cChair, (save.shopStyle && save.shopStyle.chair) || 'classic')
        });
      });

      // 幫手阿凱（與已解鎖的小蓁）站在吧台內側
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

      // 玩家已採買並啟用的 5 件手繪水彩店面裝飾，真實放進 3D 模型！
      const activeDecor = save.activeDecor || [];
      if (activeDecor.includes('maneki')) {
        pushBillboard('./assets/decor_maneki.png', -0.62, 0.77, 0.28, 36, 0.01);
      }
      if (activeDecor.includes('plant')) {
        pushBillboard('./assets/decor_plant.png', 0.94, 0.77, 0.26, 40, 0);
      }
      if (activeDecor.includes('retro_fan')) {
        pushBillboard('./assets/decor_retro_fan.png', -1.24, 0.62, -0.18, 36, 0);
      }
      if (activeDecor.includes('wood_menu')) {
        pushBillboard('./assets/decor_wood_menu.png', 0.92, 0.92, -1.52, 48, 0);
      }
      if (activeDecor.includes('lanterns')) {
        pushBillboard('./assets/decor_lanterns.png', -0.25, 1.38, -0.45, 56, 0.02);
      }

      drawables.sort((a, b) => b.depth - a.depth);
      drawables.forEach((d) => d.draw(ctx));

      // === 層 5：懸吊主題燈飾（稍微往前移避免擋住牆上招牌）===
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
        g.addColorStop(0, cTheme.lampGlow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pLamp.sx, pLamp.sy, r * 3.1, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = cTheme.lampBody;
        ctx.strokeStyle = 'rgba(40,20,10,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(pLamp.sx, pLamp.sy, r * 0.85, r * 1.02, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });

      // === 層 6：裝潢切換慶祝火花微粒 ===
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
      // 4 支椅腳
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
      // 椅面（簡約風方凳 vs 其他圓凳）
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
