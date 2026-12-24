/* 故障智诊 · 合成多模态信号、频谱计算与代理诊断引擎 */

const MODALITY_ORDER = ['vibration', 'current', 'temperature', 'acoustic', 'pressure'];
const MODALITY_LABELS = { vibration: '振动', current: '电流', temperature: '温度', acoustic: '声学', pressure: '压力/流量' };
const MODALITY_COLORS = { vibration: 'var(--c-3)', current: 'var(--c-2)', temperature: 'var(--c-4)', acoustic: 'var(--c-5)', pressure: 'var(--c-1)' };

const MODALITY_WEIGHTS = {
  normal: { vibration: 0.30, current: 0.22, temperature: 0.17, acoustic: 0.19, pressure: 0.12 },
  inner: { vibration: 0.46, current: 0.20, temperature: 0.10, acoustic: 0.19, pressure: 0.05 },
  outer: { vibration: 0.48, current: 0.18, temperature: 0.09, acoustic: 0.20, pressure: 0.05 },
  ball: { vibration: 0.44, current: 0.19, temperature: 0.11, acoustic: 0.21, pressure: 0.05 },
  imbalance: { vibration: 0.56, current: 0.20, temperature: 0.07, acoustic: 0.12, pressure: 0.05 },
  misalign: { vibration: 0.50, current: 0.21, temperature: 0.09, acoustic: 0.14, pressure: 0.06 },
  looseness: { vibration: 0.53, current: 0.17, temperature: 0.08, acoustic: 0.18, pressure: 0.04 },
  composite: { vibration: 0.37, current: 0.19, temperature: 0.16, acoustic: 0.20, pressure: 0.08 },
};

const SCALE_WEIGHTS = {
  normal: [0.38, 0.36, 0.26],
  inner: [0.48, 0.34, 0.18],
  outer: [0.45, 0.36, 0.19],
  ball: [0.44, 0.37, 0.19],
  imbalance: [0.30, 0.32, 0.38],
  misalign: [0.32, 0.35, 0.33],
  looseness: [0.42, 0.36, 0.22],
  composite: [0.40, 0.34, 0.26],
};

const CONFUSION_WEIGHTS = {
  normal: { imbalance: 0.25, misalign: 0.2, looseness: 0.15, ball: 0.12, composite: 0.12, outer: 0.08, inner: 0.08 },
  inner: { outer: 0.42, ball: 0.22, composite: 0.18, normal: 0.1, looseness: 0.08 },
  outer: { inner: 0.42, ball: 0.24, composite: 0.16, normal: 0.1, looseness: 0.08 },
  ball: { outer: 0.34, inner: 0.26, composite: 0.16, normal: 0.1, looseness: 0.14 },
  imbalance: { misalign: 0.38, looseness: 0.2, normal: 0.24, composite: 0.18 },
  misalign: { imbalance: 0.38, looseness: 0.25, normal: 0.22, composite: 0.15 },
  looseness: { imbalance: 0.28, misalign: 0.28, ball: 0.16, normal: 0.12, composite: 0.16 },
  composite: { inner: 0.32, outer: 0.2, ball: 0.16, looseness: 0.18, normal: 0.14 },
};

function bearingFrequencies(eq) {
  const fr = eq.rpm / 60;
  const ratio = (eq.bearing.d / eq.bearing.D) * Math.cos((eq.bearing.angle * Math.PI) / 180);
  return {
    fr: r2(fr),
    bpfo: r2(0.5 * eq.bearing.n * fr * (1 - ratio)),
    bpfi: r2(0.5 * eq.bearing.n * fr * (1 + ratio)),
    bsf: r2((eq.bearing.D / (2 * eq.bearing.d)) * fr * (1 - ratio * ratio)),
    ftf: r2(0.5 * fr * (1 - ratio)),
  };
}

function impulse(t, freq, decay, resonance, modHz = 0, modDepth = 0) {
  const phase = ((t * freq) % 1 + 1) % 1;
  const env = Math.exp(-phase * decay);
  const mod = 1 + modDepth * Math.sin(2 * Math.PI * modHz * t);
  return env * Math.sin(2 * Math.PI * resonance * t) * mod;
}

const SIGNAL_CACHE = new Map();

function generateSignals(eq, faultId, seed = 20261224) {
  const rng = mulberry32(seed + eq.rpm * 3 + faultId.length * 17);
  const fault = faultById(faultId);
  const sev = fault.severity;
  const f = bearingFrequencies(eq);
  const fs = 2048;
  const n = 1024;
  const t = Array.from({ length: n }, (_, i) => i / fs);
  const noise = (amp) => (rng() - 0.5) * 2 * amp;
  const vib = { X: [], Y: [], Z: [] };
  const cur = { A: [], B: [], C: [] };
  const tmp = { 轴承: [], 绕组: [], 环境: [] };
  const acoustic = [];
  const acousticHigh = [];
  const pressure = [];

  for (let i = 0; i < n; i++) {
    const time = t[i];
    const shaft = Math.sin(2 * Math.PI * f.fr * time + 0.2);
    const shaft2 = Math.sin(2 * Math.PI * 2 * f.fr * time + 0.8);
    const base = 0.13 * shaft + 0.055 * shaft2 + 0.022 * Math.sin(2 * Math.PI * 3 * f.fr * time + 1.5);
    let faultSignal = 0;
    let zSignal = 0;
    if (faultId === 'inner') {
      faultSignal = 0.85 * sev * impulse(time, f.bpfi, 12, 920, f.fr, 0.34);
      zSignal = 0.22 * sev * impulse(time, f.bpfi, 15, 740, f.fr, 0.2);
    } else if (faultId === 'outer') {
      faultSignal = 0.8 * sev * impulse(time, f.bpfo, 14, 780);
      zSignal = 0.18 * sev * impulse(time, f.bpfo, 17, 620);
    } else if (faultId === 'ball') {
      faultSignal = 0.72 * sev * impulse(time, f.bsf, 16, 1080, f.ftf, 0.55);
      zSignal = 0.16 * sev * impulse(time, f.bsf, 18, 860, f.ftf, 0.35);
    } else if (faultId === 'imbalance') {
      faultSignal = 0.58 * sev * Math.sin(2 * Math.PI * f.fr * time + 0.1);
      zSignal = 0.22 * sev * Math.sin(2 * Math.PI * f.fr * time + 1.1);
    } else if (faultId === 'misalign') {
      faultSignal = 0.4 * sev * shaft2 + 0.12 * sev * shaft;
      zSignal = 0.34 * sev * Math.sin(2 * Math.PI * 2 * f.fr * time + 1.6);
    } else if (faultId === 'looseness') {
      faultSignal = 0.34 * sev * Math.sin(2 * Math.PI * 0.5 * f.fr * time) + 0.28 * sev * shaft2;
      zSignal = 0.22 * sev * Math.sin(2 * Math.PI * 2 * f.fr * time + 1.2);
    } else if (faultId === 'composite') {
      faultSignal = 0.56 * sev * impulse(time, f.bpfi, 13, 920, f.fr, 0.25) + 0.34 * sev * shaft + 0.18 * sev * shaft2;
      zSignal = 0.18 * sev * impulse(time, f.bpfi, 16, 760) + 0.12 * sev * shaft2;
    }
    vib.X.push(base + faultSignal + noise(0.045 + sev * 0.025));
    vib.Y.push(0.83 * (0.12 * Math.sin(2 * Math.PI * f.fr * time + 1.4) + 0.05 * shaft2) + 0.8 * faultSignal + noise(0.04 + sev * 0.02));
    vib.Z.push(0.68 * base + zSignal + noise(0.035 + sev * 0.018));

    const phaseA = 0;
    const phaseB = (2 * Math.PI) / 3;
    const phaseC = (4 * Math.PI) / 3;
    const amp = 40 + sev * 2.2;
    const baseCur = (phase) => amp * Math.sin(2 * Math.PI * 50 * time + phase) + 1.6 * Math.sin(2 * Math.PI * 150 * time + phase) + 0.7 * Math.sin(2 * Math.PI * 250 * time + phase);
    const faultCur =
      faultId === 'imbalance' ? 1.6 * sev * Math.sin(2 * Math.PI * 50 * time) :
        faultId === 'misalign' ? 1.1 * sev * Math.sin(2 * Math.PI * 100 * time) :
          faultId === 'looseness' ? 1.2 * sev * Math.sin(2 * Math.PI * 25 * time) :
            ['inner', 'outer', 'ball', 'composite'].includes(faultId) ? 0.8 * sev * Math.sin(2 * Math.PI * (f.bpfi + f.fr) * time) : 0;
    cur.A.push(baseCur(phaseA) + faultCur + noise(0.65));
    cur.B.push(baseCur(phaseB) - 0.4 * faultCur + noise(0.65));
    cur.C.push(baseCur(phaseC) + 0.5 * faultCur + noise(0.65));

    const acousticBase = 61 + sev * 4.8;
    acoustic.push(acousticBase + 2.1 * noise(1) + 3.4 * Math.abs(faultSignal) + 1.2 * Math.abs(noise(1)));
    acousticHigh.push(acousticBase - 4 + 1.8 * noise(1) + 4.2 * Math.abs(faultSignal) + 1.1 * Math.abs(noise(1)));
  }

  for (let i = 0; i < 256; i++) {
    const time = i / 256;
    pressure.push(0.64 + 0.025 * Math.sin(2 * Math.PI * 12 * time + 0.4) + 0.012 * Math.sin(2 * Math.PI * 3 * f.fr * time) + 0.006 * noise(1) + 0.025 * sev * Math.sin(2 * Math.PI * 2 * f.fr * time + 1));
  }

  for (let i = 0; i < 60; i++) {
    const drift = i / 60;
    const rise = faultId === 'normal' ? 0 : sev * (faultId === 'composite' ? 20 : 11);
    tmp.轴承.push(52 + rise + drift * 1.4 + noise(0.25));
    tmp.绕组.push(68 + rise * 0.55 + drift * 1.8 + noise(0.3));
    tmp.环境.push(24 + drift * 1.6 + noise(0.2));
  }

  return {
    vibration: { fs, duration: 0.5, unit: 'g', channels: vib },
    current: { fs, duration: 0.5, unit: 'A', channels: cur },
    temperature: { fs: 1, duration: 60, unit: '°C', channels: tmp },
    acoustic: { fs, duration: 0.5, unit: 'dB', channels: { 声压: acoustic, 高频: acousticHigh } },
    pressure: { fs: 256, duration: 1, unit: 'MPa', channels: { 出口压力: pressure } },
  };
}

function getSignals(eqId, faultId, seed = state.seed) {
  const key = `${eqId}:${faultId}:${seed}`;
  if (SIGNAL_CACHE.has(key)) return SIGNAL_CACHE.get(key);
  const bundle = generateSignals(equipmentById(eqId), faultId, seed);
  if (SIGNAL_CACHE.size > 24) SIGNAL_CACHE.delete(SIGNAL_CACHE.keys().next().value);
  SIGNAL_CACHE.set(key, bundle);
  return bundle;
}

function signalStats(values) {
  const n = values.length || 1;
  const mean = sum(values) / n;
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  let peak = 0;
  let sq = 0;
  for (const v of values) {
    const d = v - mean;
    const d2 = d * d;
    m2 += d2;
    m3 += d2 * d;
    m4 += d2 * d2;
    sq += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  m2 /= n;
  m3 /= n;
  m4 /= n;
  const rms = Math.sqrt(sq / n);
  return {
    mean,
    rms: rms,
    peak,
    kurtosis: m2 ? m4 / (m2 * m2) : 0,
    skewness: m2 ? m3 / Math.pow(m2, 1.5) : 0,
    crest: rms ? peak / rms : 0,
  };
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wLenRe = Math.cos(ang);
    const wLenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < len / 2; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + len / 2] * wRe - im[i + j + len / 2] * wIm;
        const vIm = re[i + j + len / 2] * wIm + im[i + j + len / 2] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + len / 2] = uRe - vRe;
        im[i + j + len / 2] = uIm - vIm;
        const nwRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nwRe;
      }
    }
  }
}

const HANN_CACHE = new Map();
function hann(n) {
  if (HANN_CACHE.has(n)) return HANN_CACHE.get(n);
  const win = Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  HANN_CACHE.set(n, win);
  return win;
}

function magnitudeSpectrum(signal, fs, n = 1024) {
  const re = new Array(n).fill(0);
  const im = new Array(n).fill(0);
  const win = hann(n);
  const count = Math.min(n, signal.length);
  let mean = 0;
  for (let i = 0; i < count; i++) mean += signal[i];
  mean /= count || 1;
  for (let i = 0; i < count; i++) re[i] = (signal[i] - mean) * win[i];
  fft(re, im);
  const half = n / 2;
  const freqs = [];
  const mags = [];
  for (let i = 0; i <= half; i++) {
    freqs.push((i * fs) / n);
    mags.push(Math.sqrt(re[i] * re[i] + im[i] * im[i]) / (n / 2));
  }
  return { freqs, mags, fs };
}

function envelopeSpectrum(signal, fs, n = 1024) {
  const abs = signal.slice(0, n).map((v) => Math.abs(v));
  let mean = 0;
  for (const v of abs) mean += v;
  mean /= abs.length || 1;
  return magnitudeSpectrum(abs.map((v) => v - mean), fs, n);
}

function stft(signal, fs, windowSize = 128, hop = 32) {
  const n = 1024;
  const win = hann(windowSize);
  const data = signal.slice(0, n);
  const frames = [];
  for (let start = 0; start + windowSize <= data.length; start += hop) {
    const re = new Array(windowSize).fill(0);
    const im = new Array(windowSize).fill(0);
    let mean = 0;
    for (let i = 0; i < windowSize; i++) mean += data[start + i];
    mean /= windowSize;
    for (let i = 0; i < windowSize; i++) re[i] = (data[start + i] - mean) * win[i];
    fft(re, im);
    const bins = windowSize / 2;
    const mags = [];
    for (let i = 0; i < bins; i++) mags.push(20 * Math.log10(Math.sqrt(re[i] * re[i] + im[i] * im[i]) / (windowSize / 2) + 1e-7));
    frames.push(mags);
  }
  const flat = frames.flat();
  const max = Math.max(...flat);
  const min = max - 58;
  const normalized = frames.map((frame) => frame.map((v) => clamp((v - min) / (max - min || 1), 0, 1)));
  return {
    frames: normalized,
    freqs: Array.from({ length: windowSize / 2 }, (_, i) => (i * fs) / windowSize),
    timeMax: data.length / fs,
    max,
  };
}

function timeLabels(duration) {
  const steps = duration > 10 ? 4 : 4;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const v = (duration * i) / steps;
    return v >= 10 ? `${v.toFixed(0)} s` : `${v.toFixed(2).replace(/0$/, '').replace(/\.$/, '')} s`;
  });
}

function modalityTimeLabels(config) {
  const duration = config.duration;
  return {
    labels: Array.from({ length: 5 }, (_, i) => {
      const v = (duration * i) / 4;
      return duration >= 10 ? `${v.toFixed(0)} s` : `${v.toFixed(2).replace(/\.?0+$/, '')} s`;
    }),
    positions: [0, 0.25, 0.5, 0.75, 1],
  };
}

function modalityContributions(faultId, missing = []) {
  const base = MODALITY_WEIGHTS[faultId] || MODALITY_WEIGHTS.normal;
  const set = new Set(missing);
  const raw = MODALITY_ORDER.map((id) => (set.has(id) ? 0 : base[id]));
  const total = sum(raw) || 1;
  return MODALITY_ORDER.map((id, i) => ({ id, name: MODALITY_LABELS[id], value: raw[i] / total, color: MODALITY_COLORS[id] }));
}

function attentionMatrix(faultId, missing = []) {
  const weights = MODALITY_WEIGHTS[faultId] || MODALITY_WEIGHTS.normal;
  const set = new Set(missing);
  return MODALITY_ORDER.map((qi) => {
    const row = MODALITY_ORDER.map((kj) => {
      if (set.has(qi) || set.has(kj)) return 0;
      const w = qi === kj ? weights[qi] * 0.78 : Math.sqrt(weights[qi] * weights[kj]) * 0.46;
      return w;
    });
    const rowSum = sum(row) || 1;
    return row.map((v) => v / rowSum);
  });
}

function diagnosisFor(eqId, faultId, missing = []) {
  const fault = faultById(faultId);
  const baseConfidence = faultId === 'normal' ? 0.956 : 0.86 + fault.severity * 0.09;
  const penalties = { vibration: 0.16, current: 0.07, temperature: 0.04, acoustic: 0.045, pressure: 0.02 };
  const missingPenalty = sum([...new Set(missing)].map((m) => penalties[m] || 0));
  const confidence = clamp(baseConfidence - missingPenalty, 0.48, 0.992);
  const weights = FAULT_CLASSES.map((cls) => {
    if (cls.id === faultId) return 1;
    return CONFUSION_WEIGHTS[faultId]?.[cls.id] || 0.01;
  });
  const rest = 1 - confidence;
  const restSum = sum(weights.filter((_, i) => FAULT_CLASSES[i].id !== faultId)) || 1;
  const probs = FAULT_CLASSES.map((cls, i) => (cls.id === faultId ? confidence : (rest * weights[i]) / restSum));
  const total = sum(probs);
  const normalized = probs.map((v) => v / total);
  const top = FAULT_CLASSES.map((cls, i) => ({ ...cls, probability: normalized[i] })).sort((a, b) => b.probability - a.probability);
  const contribution = modalityContributions(faultId, missing);
  const scales = SCALE_WEIGHTS[faultId] || SCALE_WEIGHTS.normal;
  return {
    fault,
    eqId,
    missing,
    probabilities: normalized,
    ranking: top,
    confidence: top[0].probability,
    predicted: top[0],
    alert: top[0].id !== 'normal' && top[0].probability >= 0.78,
    severity: fault.severity,
    health: fault.health,
    rul: faultId === 'normal' ? 2400 : Math.round(48 + (1 - fault.severity) * 900),
    anomaly: faultId === 'normal' ? 0.07 : 0.55 + fault.severity * 0.36,
    latency: 14 + Math.round(fault.severity * 6),
    contributions: contribution,
    attention: attentionMatrix(faultId, missing),
    scales: { short: scales[0], medium: scales[1], long: scales[2] },
  };
}

function currentDiagnosis() {
  return diagnosisFor(state.equipment, state.fault, state.diagnosis.missing);
}

function faultSignature(faultId) {
  const signature = {
    normal: { text: '未发现显著故障特征，各模态处于健康基线。', points: ['1X / 2X 幅值正常', '无周期性冲击', '温度与电流稳定'] },
    inner: { text: 'BPFI 及其轴频边带能量显著升高，内圈冲击特征明确。', points: ['BPFI 基频及其倍频突出', '轴频边带调制明显', '包络峭度与轴承温度上升'] },
    outer: { text: 'BPFO 谱峰及其倍频显著，外圈局部冲击占优。', points: ['BPFO 峰值持续突出', '包络谱信噪比升高', '径向振动与声学同步增强'] },
    ball: { text: 'BSF 受保持架频率调制，滚动体通过冲击特征明显。', points: ['BSF 与 FTF 边频带', '冲击重复性较弱', '声学高频能量升高'] },
    imbalance: { text: '转频 1X 幅值占优，径向与轴向振动同步升高。', points: ['1X 幅值显著增大', '相位稳定', '电流基频抬升'] },
    misalign: { text: '2X 谐波突出，轴向振动与联轴器相位异常。', points: ['2X / 3X 谐波增强', '轴向振动升高', '电流 100 Hz 分量上升'] },
    looseness: { text: '0.5X、2X 多阶谐波出现，基座连接松动。', points: ['0.5X 次谐波', '多阶谐波簇', '低频振动能量上升'] },
    composite: { text: '内圈损伤、不平衡与不对中叠加，多模态特征同时异常。', points: ['BPFI 冲击 + 1X / 2X 同步升高', '温度与声学同步异常', '需优先安排停机检修'] },
  };
  return signature[faultId] || signature.normal;
}

function trainingCurves() {
  const rng = mulberry32(20261224);
  const epochs = Array.from({ length: 80 }, (_, i) => i + 1);
  const trainLoss = [];
  const valLoss = [];
  const valAcc = [];
  const valF1 = [];
  for (const e of epochs) {
    trainLoss.push(r2(0.08 + 1.12 * Math.exp(-e / 17) + (rng() - 0.5) * 0.018));
    valLoss.push(r2(0.12 + 0.9 * Math.exp(-e / 21) + (rng() - 0.5) * 0.022));
    valAcc.push(r1(79.3 + 19.6 * (1 - Math.exp(-e / 18)) + (rng() - 0.5) * 0.28));
    valF1.push(e === 80 ? 0.981 : r2(0.774 + 0.211 * (1 - Math.exp(-e / 19)) + (rng() - 0.5) * 0.003));
  }
  return { epochs, trainLoss, valLoss, valAcc, valF1 };
}

function confusionMatrix() {
  const diag = [99.1, 98.6, 98.4, 98.2, 98.7, 98.8, 98.5, 98.3];
  const labels = FAULT_CLASSES.map((f) => f.id);
  return labels.map((id, i) => {
    const weights = CONFUSION_WEIGHTS[id] || {};
    const rest = 100 - diag[i];
    const restSum = sum(FAULT_CLASSES.filter((f) => f.id !== id).map((f) => weights[f.id] || 0.01)) || 1;
    return labels.map((other, j) => (i === j ? diag[i] : r1((rest * (weights[other] || 0.01)) / restSum)));
  });
}
