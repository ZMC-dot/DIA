/* 故障智诊 · 轻量 SVG 图表（无第三方依赖） */

let __uid = 0;
const nextUid = (prefix = 'c') => `${prefix}${++__uid}`;

function esc(value) {
  return String(value).replace(/[&<>"']/g, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}

function axisFmt(value) {
  const abs = Math.abs(value);
  if (abs >= 10000) return `${(value / 1000).toFixed(0)}k`;
  if (abs >= 1000) return `${(value / 1000).toFixed(1)}k`;
  if (abs >= 100) return value.toFixed(0);
  if (abs >= 10) return Number(value.toFixed(0)).toString();
  if (abs >= 1) return Number(value.toFixed(1)).toString();
  return Number(value.toFixed(2)).toString();
}

function smoothPath(points) {
  if (!points.length) return '';
  if (points.length < 3) return points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  let d = `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return d;
}

function chartScale(min, max, count = 4) {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  return { min, max, ticks: Array.from({ length: count + 1 }, (_, i) => min + ((max - min) * i) / count) };
}

/**
 * 通用时间序列图。
 * series: [{ name, color, values, fill, dash, width }]
 * xTicks: [{ pos: 0..1, label }]
 * markers: [{ pos: 0..1, label, color }]
 */
function signalChart({
  series,
  xTicks = [],
  yMin,
  yMax,
  width = 840,
  height = 260,
  yTicks = 4,
  markers = [],
  smooth = false,
  xTickEvery = 0,
  unit = '',
}) {
  const pad = { l: 48, r: 16, t: markers.length ? 40 : 18, b: 30 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const all = series.flatMap((s) => s.values);
  const rawMin = Math.min(...all);
  const rawMax = Math.max(...all);
  let lo = yMin === undefined ? rawMin : yMin;
  let hi = yMax === undefined ? rawMax : yMax;
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * plotH;
  const scale = chartScale(lo, hi, yTicks);
  const marks = markers
    .map((m, i) => {
      const xx = pad.l + m.pos * plotW;
      return `<line x1="${xx.toFixed(1)}" y1="${pad.t}" x2="${xx.toFixed(1)}" y2="${height - pad.b}" stroke="${m.color || 'var(--muted)'}" stroke-width="1" stroke-dasharray="3 4" class="signal-marker"/><text x="${xx.toFixed(1)}" y="${pad.t - 6 - (i % 3) * 9}" text-anchor="middle" class="signal-marker-label">${esc(m.label)}</text>`;
    })
    .join('');
  const grid = scale.ticks
    .map((t) => `<line x1="${pad.l}" y1="${y(t).toFixed(1)}" x2="${width - pad.r}" y2="${y(t).toFixed(1)}" class="chart-gridline"/><text x="${pad.l - 10}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" class="chart-axis-text">${axisFmt(t)}</text>`)
    .join('');
  const seriesMarkup = series
    .map((s) => {
      const len = s.values.length;
      const pts = s.values.map((v, i) => ({ x: pad.l + (len <= 1 ? plotW / 2 : (i / (len - 1)) * plotW), y: y(v), v, i }));
      const d = smooth ? smoothPath(pts) : pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
      const areaPath = `${d} L${pts[pts.length - 1].x.toFixed(2)},${(height - pad.b).toFixed(2)} L${pts[0].x.toFixed(2)},${(height - pad.b).toFixed(2)} Z`;
      return `${s.fill ? `<path d="${areaPath}" fill="${s.color}" fill-opacity="0.12" class="signal-area"/>` : ''}<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 1.8}" stroke-linecap="round" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 5"' : ''} class="signal-line"/>`;
    })
    .join('');
  const tickMarkup = xTicks
    .map((t) => `<text x="${(pad.l + t.pos * plotW).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-axis-text">${esc(t.label)}</text>`)
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg signal-svg" role="img" aria-label="多通道时序与频谱图" preserveAspectRatio="xMidYMid meet">
    <g>${marks}</g>
    <g>${grid}</g>
    <g>${seriesMarkup}</g>
    <g>${tickMarkup}</g>
    <line x1="${pad.l}" y1="${height - pad.b}" x2="${width - pad.r}" y2="${height - pad.b}" class="chart-axis-line"/>
    <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${height - pad.b}" class="chart-axis-line"/>
  </svg>`;
}

function sparkline(values, color, width = 112, height = 38) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1 || 1)) * (width - 4) + 2,
    y: height - 4 - ((v - min) / span) * (height - 10),
  }));
  const path = smoothPath(pts);
  const area = `${path} L${width - 2},${height - 2} L2,${height - 2} Z`;
  return `<svg viewBox="0 0 ${width} ${height}" class="spark-svg" aria-hidden="true"><path d="${area}" fill="${color}" opacity="0.12"/><path d="${path}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function chartRing(value, { size = 180, color = 'var(--accent)', label = '置信度', digits = 1 } = {}) {
  const r = 68;
  const c = 2 * Math.PI * r;
  const len = (value / 100) * c;
  const angle = (-90 + (value / 100) * 360) * (Math.PI / 180);
  const dotX = 90 + Math.cos(angle) * r;
  const dotY = 90 + Math.sin(angle) * r;
  return `<svg viewBox="0 0 ${size} ${size}" class="chart-svg ring-svg" role="img" aria-label="${esc(label)} ${value}">
    <circle cx="90" cy="90" r="${r}" fill="none" stroke="var(--track)" stroke-width="10"/>
    <circle cx="90" cy="90" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${len.toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 90 90)" class="ring-progress"/>
    <circle cx="${dotX.toFixed(2)}" cy="${dotY.toFixed(2)}" r="5.6" fill="${color}" stroke="var(--surface)" stroke-width="3"/>
    <text x="90" y="92" text-anchor="middle" class="ring-value">${Number(value).toFixed(digits)}</text>
    <text x="90" y="112" text-anchor="middle" class="ring-label">${esc(label)}</text>
  </svg>`;
}

function chartDonut(items, { size = 190, thickness = 17, centerValue = '', centerLabel = '' } = {}) {
  const total = sum(items.map((i) => i.value)) || 1;
  const r = 61;
  const c = 2 * Math.PI * r;
  const gap = 3.2;
  let offset = 0;
  const segs = items
    .map((item) => {
      const frac = item.value / total;
      const len = Math.max(0, frac * c - gap);
      const seg = `<circle cx="95" cy="95" r="${r}" fill="none" stroke="${item.color}" stroke-width="${thickness}" stroke-linecap="butt" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset * c).toFixed(2)}" transform="rotate(-90 95 95)" class="donut-seg" data-tip="${esc(item.label + ' · ' + (frac * 100).toFixed(1) + '%')}"/>`;
      offset += frac;
      return seg;
    })
    .join('');
  return `<svg viewBox="0 0 ${size} ${size}" class="chart-svg donut-svg" role="img" aria-label="模态贡献分布">
    <circle cx="95" cy="95" r="${r}" fill="none" stroke="var(--track)" stroke-width="${thickness}"/>
    <g>${segs}</g>
    ${centerValue ? `<text x="95" y="93" text-anchor="middle" class="donut-value">${esc(centerValue)}</text>` : ''}
    ${centerLabel ? `<text x="95" y="112" text-anchor="middle" class="donut-label">${esc(centerLabel)}</text>` : ''}
  </svg>`;
}

function chartRadar({ axes, series, max = 100, width = 430, height = 330 }) {
  const cx = width / 2;
  const cy = height / 2 - 4;
  const radius = 95;
  const n = axes.length;
  const point = (i, rr) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
  };
  const levels = [0.25, 0.5, 0.75, 1];
  const grid = levels
    .map((lv) => `<polygon points="${axes.map((_, i) => point(i, radius * lv)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" class="radar-grid"/>`)
    .join('');
  const axesMarkup = axes
    .map((axis, i) => {
      const p = point(i, radius);
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const lp = point(i, radius + 24);
      const anchor = Math.cos(a) > 0.2 ? 'start' : Math.cos(a) < -0.2 ? 'end' : 'middle';
      const dy = Math.sin(a) < -0.75 ? -2 : Math.sin(a) > 0.75 ? 12 : 4;
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" class="radar-axis"/><text x="${lp.x.toFixed(1)}" y="${(lp.y + dy).toFixed(1)}" text-anchor="${anchor}" class="radar-label">${esc(axis)}</text>`;
    })
    .join('');
  const seriesMarkup = series
    .map((s) => {
      const pts = s.values.map((v, i) => point(i, (clamp(v, 0, max) / max) * radius));
      const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const dots = pts.map((p, i) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="${s.color}" stroke="var(--surface)" stroke-width="1.2"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="transparent" class="chart-hit" data-tip="${esc(s.name + ' · ' + axes[i] + ' · ' + s.values[i])}"/>`).join('');
      return `<polygon points="${poly}" fill="${s.color}" fill-opacity="0.1" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" class="radar-series"/>${dots}`;
    })
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg radar-svg" role="img" aria-label="多维性能对比雷达图">${grid}${axesMarkup}${seriesMarkup}</svg>`;
}

function specColor(v) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const stops = dark
    ? [[31, 25, 20], [64, 42, 32], [108, 59, 40], [158, 78, 46], [209, 118, 70], [236, 167, 124]]
    : [[246, 243, 235], [241, 219, 205], [230, 182, 152], [211, 128, 87], [184, 83, 48], [139, 58, 36]];
  const x = clamp(v, 0, 1) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const t = x - i;
  const a = stops[i];
  const b = stops[i + 1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

function spectrogramChart(data, { width = 840, height = 300, duration = 0.5, fs = 2048 } = {}) {
  const pad = { l: 48, r: 16, t: 18, b: 30 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const frames = data.frames;
  const bins = frames[0].length;
  const cw = plotW / frames.length;
  const ch = plotH / bins;
  const cells = [];
  for (let f = 0; f < frames.length; f++) {
    for (let b = 0; b < bins; b++) {
      const v = frames[f][b];
      cells.push(`<rect x="${(pad.l + f * cw).toFixed(2)}" y="${(pad.t + (bins - 1 - b) * ch).toFixed(2)}" width="${cw.toFixed(2)}" height="${ch.toFixed(2)}" fill="${specColor(v)}" class="spec-cell" data-tip="${esc('t=' + ((f * 32) / fs).toFixed(3) + 's · f=' + ((b * fs) / 128).toFixed(0) + 'Hz · 能量 ' + Math.round(v * 100) + '%')}"/>`);
    }
  }
  const freqTicks = [0, 256, 512, 768, 1024].map((f) => `<line x1="${pad.l}" y1="${(pad.t + (1 - f / (fs / 2)) * plotH).toFixed(2)}" x2="${width - pad.r}" y2="${(pad.t + (1 - f / (fs / 2)) * plotH).toFixed(2)}" class="spec-grid"/><text x="${pad.l - 10}" y="${(pad.t + (1 - f / (fs / 2)) * plotH + 3).toFixed(2)}" text-anchor="end" class="chart-axis-text">${f}</text>`).join('');
  const timeTicks = [0, 0.25, 0.5, 0.75, 1].map((p) => `<text x="${(pad.l + p * plotW).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-axis-text">${(p * duration).toFixed(2).replace(/\.?0+$/, '')} s</text>`).join('');
  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg spec-svg" role="img" aria-label="STFT 时频图">
    <g>${cells.join('')}</g>
    <g>${freqTicks}</g>
    <g>${timeTicks}</g>
    <text x="8" y="${pad.t - 4}" class="chart-axis-title">频率 / Hz</text>
  </svg>`;
}
