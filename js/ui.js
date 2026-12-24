/* 故障智诊 · 通用界面组件 */

const TONE_COLORS = {
  mint: 'var(--c-1)',
  amber: 'var(--c-2)',
  blue: 'var(--c-3)',
  rose: 'var(--c-4)',
  violet: 'var(--c-5)',
  gold: 'var(--c-6)',
};

function toneColor(tone) {
  return TONE_COLORS[tone] || TONE_COLORS.mint;
}

function pill(text, tone = 'info') {
  return `<span class="pill pill-${tone}"><i></i>${text}</span>`;
}

function legendHtml(series) {
  return `<div class="legend">${series
    .map((s) => `<span class="legend-item"><i style="background:${s.color}"></i>${s.name}</span>`)
    .join('')}</div>`;
}

function kpiCard({ label, value, unit = '', icon = 'activity', tone = 'mint', delta = '', trend = 'up', good = true, hint = '', spark = null, valueId = '' }) {
  return `<article class="kpi-card kpi-${tone}">
    <div class="kpi-top">
      <span class="kpi-label">${label}</span>
      <span class="kpi-icon">${iconSvg(icon)}</span>
    </div>
    <div class="kpi-value"><span class="num" ${valueId ? `id="${valueId}"` : ''}>${value}</span>${unit ? `<span class="kpi-unit">${unit}</span>` : ''}</div>
    <div class="kpi-bottom">
      ${delta ? `<span class="kpi-delta ${good ? 'is-good' : 'is-warn'}">${iconSvg(trend === 'down' ? 'trend-down' : 'trend-up')}${delta}</span>` : ''}
      <span class="kpi-hint">${hint}</span>
    </div>
    ${spark ? `<div class="kpi-spark">${sparkline(spark, toneColor(tone))}</div>` : ''}
  </article>`;
}

function leadBar({ icon = 'sparkles', title, text, aside = '' }) {
  return `<div class="lead-bar">
    <span class="lead-icon">${iconSvg(icon)}</span>
    <div class="lead-copy"><strong>${title}</strong><p>${text}</p></div>
    ${aside ? `<div class="lead-aside">${aside}</div>` : ''}
  </div>`;
}

function equipmentTone(eq) {
  const fault = faultById(eq.defaultFault);
  return fault.tone;
}

function faultPill(faultId) {
  const fault = faultById(faultId);
  return pill(fault.name, fault.tone);
}

function fmtNum(v, digits = 1) {
  return Number(v).toFixed(digits);
}

function healthTone(value) {
  return value >= 90 ? 'good' : value >= 80 ? 'info' : value >= 70 ? 'warn' : 'danger';
}

function faultFrequencyLabel(eq, faultId) {
  const f = bearingFrequencies(eq);
  if (faultId === 'normal') return '健康基线';
  if (faultId === 'inner') return `BPFI ${f.bpfi} Hz`;
  if (faultId === 'outer') return `BPFO ${f.bpfo} Hz`;
  if (faultId === 'ball') return `BSF ${f.bsf} Hz`;
  if (faultId === 'imbalance') return `1X ${f.fr} Hz`;
  if (faultId === 'misalign') return `2X ${r2(f.fr * 2)} Hz`;
  if (faultId === 'looseness') return `0.5X ${r2(f.fr * 0.5)} Hz`;
  return '多特征叠加';
}

function fsLabel(fs) {
  return fs >= 1000 ? `${(fs / 1000).toFixed(1)} kHz` : `${fs} Hz`;
}

function faultSelectHtml() {
  return `<label class="fault-select-wrap"><span>模拟场景</span><select data-fault-select aria-label="模拟故障场景">${FAULT_CLASSES.map((f) => `<option value="${f.id}" ${state.fault === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select></label>`;
}
