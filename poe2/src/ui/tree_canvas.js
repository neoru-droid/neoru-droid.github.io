/**
 * Interactive HTML5 Canvas renderer for the real 4,916-node PoE 2 1.0 passive skill tree.
 * Supports pan, wheel zoom, stage highlighting, hover tooltip, and click-to-copy node name.
 */

const STAGE_COLORS = {
  s1: '#E5B85C',
  s2: '#D97B48',
  s3: '#56B8A8',
};

function computeFocusBounds(nodes, activeSet, startNode) {
  const target = nodes.filter((n) => activeSet.has(n.id));
  const pool = target.length > 0 ? target : (startNode ? [startNode] : nodes.slice(0, 50));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of pool) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }
  const spanX = Math.max(1200, maxX - minX);
  const spanY = Math.max(1200, maxY - minY);
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    spanX: spanX * 1.85,
    spanY: spanY * 1.85,
  };
}

export class PassiveTreeCanvas {
  constructor(canvas, treeData, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tree = treeData;
    this.byId = new Map(treeData.nodes.map((n) => [n.id, n]));
    this.callbacks = callbacks;

    this.stageSets = { s1: new Set(), s2: new Set(), s3: new Set() };
    this.visibleStages = new Set(['s1', 's2', 's3']);
    this.startId = null;
    this.hoveredNode = null;

    this.view = { cx: 0, cy: 0, scale: 0.14 };
    this.drag = { active: false, lastX: 0, lastY: 0, moved: false };
    this._bindEvents();
  }

  setBuildPath(startId, passiveStages) {
    this.startId = startId;
    this.stageSets = {
      s1: new Set(passiveStages?.stage1 || []),
      s2: new Set(passiveStages?.stage2 || []),
      s3: new Set(passiveStages?.stage3 || []),
    };
    this.fitToActive();
  }

  setStageMode(mode) {
    if (mode === 's1') this.visibleStages = new Set(['s1']);
    else if (mode === 's2') this.visibleStages = new Set(['s1', 's2']);
    else this.visibleStages = new Set(['s1', 's2', 's3']);
    this.render();
  }

  fitToActive() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 540);
    const h = Math.max(240, rect.height || 380);
    const active = this._activeSet();
    const bounds = computeFocusBounds(this.tree.nodes, active, this.byId.get(this.startId));
    this.view.cx = bounds.cx;
    this.view.cy = bounds.cy;
    this.view.scale = Math.min(w / bounds.spanX, h / bounds.spanY);
    this.render();
  }

  zoomBy(factor) {
    this.view.scale = Math.max(0.018, Math.min(0.45, this.view.scale * factor));
    this.render();
  }

  _activeSet() {
    const out = new Set();
    for (const key of this.visibleStages) {
      for (const id of this.stageSets[key]) out.add(id);
    }
    return out;
  }

  _stageColor(nodeId) {
    if (this.visibleStages.has('s3') && this.stageSets.s3.has(nodeId)) return STAGE_COLORS.s3;
    if (this.visibleStages.has('s2') && this.stageSets.s2.has(nodeId)) return STAGE_COLORS.s2;
    return STAGE_COLORS.s1;
  }

  _worldToScreen(wx, wy, w, h) {
    return [
      w / 2 + (wx - this.view.cx) * this.view.scale,
      h / 2 + (wy - this.view.cy) * this.view.scale,
    ];
  }

  _findNodeAt(sx, sy) {
    const rect = this.canvas.getBoundingClientRect();
    let best = null;
    let bestDist = 14;
    for (const n of this.tree.nodes) {
      const [nx, ny] = this._worldToScreen(n.x, n.y, rect.width, rect.height);
      const dist = Math.hypot(nx - sx, ny - sy);
      if (dist < bestDist) {
        bestDist = dist;
        best = n;
      }
    }
    return best;
  }

  _bindEvents() {
    this.canvas.addEventListener('wheel', (e) => {
      if (this.callbacks.shouldWheelZoom && !this.callbacks.shouldWheelZoom(e)) return;
      e.preventDefault();
      this.zoomBy(e.deltaY < 0 ? 1.16 : 0.86);
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.callbacks.shouldAllowPointerDrag && !this.callbacks.shouldAllowPointerDrag(e)) return;
      this.drag = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (this.drag.active) {
        const dx = e.clientX - this.drag.lastX;
        const dy = e.clientY - this.drag.lastY;
        if (Math.hypot(dx, dy) > 3) this.drag.moved = true;
        this.view.cx -= dx / this.view.scale;
        this.view.cy -= dy / this.view.scale;
        this.drag.lastX = e.clientX;
        this.drag.lastY = e.clientY;
        this.render();
        return;
      }
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const hit = this._findNodeAt(localX, localY);
      const changed = hit !== this.hoveredNode;
      if (changed) {
        this.hoveredNode = hit;
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
        this.render();
      }
      if ((changed || hit) && this.callbacks.onHover) {
        this.callbacks.onHover(hit, hit ? { pointerX: localX, pointerY: localY, boxW: rect.width, boxH: rect.height } : null);
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      if (this.hoveredNode) {
        this.hoveredNode = null;
        this.canvas.style.cursor = 'grab';
        this.render();
      }
      if (this.callbacks.onHover) this.callbacks.onHover(null, null);
    });

    this.canvas.addEventListener('pointerup', (e) => {
      const wasMoved = this.drag.moved;
      this.drag.active = false;
      if (!wasMoved) {
        const rect = this.canvas.getBoundingClientRect();
        const hit = this._findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
        if (hit && this.callbacks.onSelect) this.callbacks.onSelect(hit);
      }
    });

    window.addEventListener('resize', () => this.render());
  }

  render() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const active = this._activeSet();
    this._drawConstellationRings(ctx, w, h);
    this._drawEdges(ctx, w, h, active);
    this._drawNodes(ctx, w, h, active);
  }

  _drawConstellationRings(ctx, w, h) {
    const startNode = this.byId.get(this.startId);
    if (!startNode) return;
    const [sx, sy] = this._worldToScreen(startNode.x, startNode.y, w, h);
    ctx.strokeStyle = 'rgba(201, 164, 92, 0.10)';
    ctx.lineWidth = 1;
    for (const rad of [60, 130, 220, 320]) {
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  _drawEdges(ctx, w, h, active) {
    ctx.lineCap = 'round';
    for (const [a, b] of this.tree.edges) {
      const na = this.byId.get(a);
      const nb = this.byId.get(b);
      if (!na || !nb) continue;
      const [ax, ay] = this._worldToScreen(na.x, na.y, w, h);
      const [bx, by] = this._worldToScreen(nb.x, nb.y, w, h);
      if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > w + 20) continue;
      if (Math.max(ay, by) < -20 || Math.min(ay, by) > h + 20) continue;

      const isOn = active.has(a) && active.has(b);
      ctx.strokeStyle = isOn ? this._stageColor(this.stageSets.s3.has(a) || this.stageSets.s3.has(b) ? a : b) : 'rgba(130, 124, 112, 0.22)';
      ctx.lineWidth = isOn ? 2.6 : 1.0;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }

  _drawNodes(ctx, w, h, active) {
    for (const n of this.tree.nodes) {
      const [x, y] = this._worldToScreen(n.x, n.y, w, h);
      if (x < -16 || x > w + 16 || y < -16 || y > h + 16) continue;
      const isOn = active.has(n.id);
      const isHover = this.hoveredNode && this.hoveredNode.id === n.id;

      if (n.id === this.startId) {
        this._drawStartNode(ctx, x, y);
      } else if (n.kind === 'notable' || n.kind === 'keystone') {
        this._drawDiamondNode(ctx, x, y, n.kind === 'keystone' ? 8.5 : (isOn ? 6.8 : 4.2), isOn ? this._stageColor(n.id) : null, isHover);
      } else {
        ctx.fillStyle = isOn ? this._stageColor(n.id) : '#23252A';
        ctx.strokeStyle = isHover ? '#FFFFFF' : (isOn ? '#141210' : 'rgba(165, 150, 124, 0.35)');
        ctx.lineWidth = isHover ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.arc(x, y, isOn ? 3.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  _drawStartNode(ctx, x, y) {
    ctx.fillStyle = '#181A1F';
    ctx.strokeStyle = '#E8C472';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#47B872';
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawDiamondNode(ctx, x, y, r, activeColor, isHover) {
    ctx.fillStyle = activeColor ? '#1A1510' : '#262320';
    ctx.strokeStyle = isHover ? '#FFFFFF' : (activeColor || 'rgba(165, 150, 124, 0.42)');
    ctx.lineWidth = activeColor || isHover ? 2.1 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (activeColor) {
      ctx.fillStyle = activeColor;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
