/* 故障智诊 · 演示数据与全局状态
 * 说明：本系统使用前端合成多模态时序信号与代理推理结果进行功能演示，
 * 不包含真实矿山训练数据与深度学习模型权重。
 */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FAULT_CLASSES = [
  {
    id: 'normal', name: '正常', en: 'Healthy', code: 'NORM', color: 'var(--good)', tone: 'good',
    severity: 0, health: 94, rul: 2400, description: '各模态特征处于健康基线，轴承与转子无明显异常频谱。',
  },
  {
    id: 'inner', name: '轴承内圈故障', en: 'Inner Race Fault', code: 'BPFI', color: 'var(--c-4)', tone: 'danger',
    severity: 0.86, health: 62, rul: 168, description: '内圈滚道局部损伤，BPFI 及其轴频边带能量显著上升。',
  },
  {
    id: 'outer', name: '轴承外圈故障', en: 'Outer Race Fault', code: 'BPFO', color: 'var(--c-2)', tone: 'warn',
    severity: 0.78, health: 69, rul: 236, description: '外圈滚道冲击特征明显，BPFO 及其倍频出现突出谱峰。',
  },
  {
    id: 'ball', name: '滚动体故障', en: 'Rolling Element Fault', code: 'BSF', color: 'var(--c-5)', tone: 'warn',
    severity: 0.68, health: 76, rul: 310, description: '滚动体表面损伤，BSF 受保持架频率调制形成边频带。',
  },
  {
    id: 'imbalance', name: '转子不平衡', en: 'Rotor Unbalance', code: '1X', color: 'var(--c-3)', tone: 'info',
    severity: 0.6, health: 81, rul: 420, description: '转频 1X 能量占优，轴向与径向振动同步升高。',
  },
  {
    id: 'misalign', name: '不对中', en: 'Shaft Misalignment', code: '2X', color: 'var(--c-6)', tone: 'info',
    severity: 0.56, health: 84, rul: 480, description: '2X 谐波与轴向振动增大，联轴器两侧相位关系异常。',
  },
  {
    id: 'looseness', name: '机械松动', en: 'Mechanical Looseness', code: '0.5X', color: 'var(--c-7)', tone: 'warn',
    severity: 0.72, health: 72, rul: 260, description: '基座或轴承座连接松动，出现 0.5X、2X 及多阶谐波。',
  },
  {
    id: 'composite', name: '复合故障', en: 'Composite Fault', code: 'MIX', color: 'var(--c-4)', tone: 'danger',
    severity: 0.92, health: 54, rul: 96, description: '内圈损伤、不平衡与不对中叠加，多模态特征同时异常。',
  },
];

const faultById = (id) => FAULT_CLASSES.find((f) => f.id === id) || FAULT_CLASSES[0];

const EQUIPMENTS = [
  {
    id: 'fan', code: 'FAN-01', name: '主通风机', en: 'Main Ventilation Fan', area: '回风井',
    power: '2×450 kW', rpm: 980, health: 62, defaultFault: 'inner', icon: 'wind',
    bearing: { label: 'SKF 22322', n: 20, d: 28, D: 180, angle: 15 },
    points: 12, runtime: '7,860 h', lastService: '2026-09-18',
  },
  {
    id: 'pump', code: 'PMP-03', name: '主排水泵', en: 'Main Drainage Pump', area: '井下中央泵房',
    power: '4×280 kW', rpm: 1480, health: 94, defaultFault: 'normal', icon: 'droplet',
    bearing: { label: 'SKF 6314', n: 9, d: 22, D: 110, angle: 0 },
    points: 12, runtime: '5,240 h', lastService: '2026-10-02',
  },
  {
    id: 'belt', code: 'CV-02', name: '带式输送机', en: 'Belt Conveyor', area: '主运输巷',
    power: '2×160 kW', rpm: 1480, health: 69, defaultFault: 'outer', icon: 'route',
    bearing: { label: 'SKF 22220', n: 18, d: 30, D: 160, angle: 10 },
    points: 12, runtime: '6,430 h', lastService: '2026-09-26',
  },
  {
    id: 'hoist', code: 'HST-01', name: '提升机', en: 'Mine Hoist', area: '副井',
    power: '800 kW', rpm: 740, health: 84, defaultFault: 'misalign', icon: 'arrow-up-right',
    bearing: { label: 'SKF 23124', n: 16, d: 32, D: 200, angle: 12 },
    points: 12, runtime: '4,180 h', lastService: '2026-10-11',
  },
  {
    id: 'compressor', code: 'CMP-02', name: '空压机', en: 'Air Compressor', area: '压风机房',
    power: '250 kW', rpm: 1180, health: 94, defaultFault: 'normal', icon: 'wind',
    bearing: { label: 'SKF 6316', n: 9, d: 20, D: 100, angle: 0 },
    points: 12, runtime: '3,960 h', lastService: '2026-10-18',
  },
  {
    id: 'heatpump', code: 'HP-02', name: '水源热泵', en: 'Water-source Heat Pump', area: '综合能源站',
    power: '3.5 MWth', rpm: 1450, health: 76, defaultFault: 'ball', icon: 'thermometer',
    bearing: { label: 'SKF 6310', n: 8, d: 18, D: 90, angle: 0 },
    points: 12, runtime: '3,120 h', lastService: '2026-10-06',
  },
];

const equipmentById = (id) => EQUIPMENTS.find((e) => e.id === id) || EQUIPMENTS[0];

const SIGNAL_CONFIG = [
  { id: 'vibration', name: '振动', en: 'Vibration', icon: 'activity', fs: 12800, displayFs: 2048, duration: 0.5, unit: 'g', channels: ['X', 'Y', 'Z'], color: 'var(--c-3)', note: '三轴加速度，捕捉冲击与共振' },
  { id: 'current', name: '电流', en: 'Current', icon: 'zap', fs: 6400, displayFs: 2048, duration: 0.5, unit: 'A', channels: ['A', 'B', 'C'], color: 'var(--c-2)', note: '三相电流，表征负载与电气不对称' },
  { id: 'temperature', name: '温度', en: 'Thermal', icon: 'thermometer', fs: 1, displayFs: 1, duration: 60, unit: '°C', channels: ['轴承', '绕组', '环境'], color: 'var(--c-4)', note: '轴承、绕组与环境温度，反映热积累' },
  { id: 'acoustic', name: '声学', en: 'Acoustic', icon: 'radio', fs: 8000, displayFs: 2048, duration: 0.5, unit: 'dB', channels: ['声压', '高频'], color: 'var(--c-5)', note: '声压与高频声发射，辅助识别早期冲击' },
  { id: 'pressure', name: '压力/流量', en: 'Process', icon: 'droplet', fs: 100, displayFs: 256, duration: 1, unit: 'MPa', channels: ['出口压力'], color: 'var(--c-1)', note: '过程量，辅助排除工况干扰' },
];

const signalConfigById = (id) => SIGNAL_CONFIG.find((s) => s.id === id) || SIGNAL_CONFIG[0];

const MODEL_META = {
  name: 'MTMF-Net',
  fullName: 'Multi-Time-series Multimodal Fusion Network',
  version: 'v2.4',
  params: '3.8 M',
  latency: '18 ms',
  classes: 8,
  channels: 12,
  modalities: 5,
  encoder: 'Multi-scale TCN + Transformer',
  fusion: 'Progressive Cross-Modal Attention + Gated Fusion',
  head: 'Fault Class · Severity · Anomaly',
  trainWindows: '48,000',
  accuracy: '98.7%',
  f1: '0.981',
};

const MODEL_PIPELINE = [
  { id: 'input', icon: 'layers', name: '多速率输入', desc: '5 类模态 · 12 通道', meta: '12.8 kHz / 6.4 kHz / 8 kHz / 100 Hz / 1 Hz' },
  { id: 'align', icon: 'clock', name: '时频对齐', desc: '重采样 · 时间掩码 · 频域变换', meta: '统一时间 token' },
  { id: 'encoder', icon: 'share', name: '模态内编码', desc: '多尺度 TCN + Transformer', meta: '局部冲击 + 长程依赖' },
  { id: 'fusion', icon: 'git-branch', name: '跨模态注意力', desc: '渐进式 Cross-Attention', meta: '振动 ↔ 电流 ↔ 温度 ↔ 声学' },
  { id: 'head', icon: 'target', name: '多任务输出', desc: '故障分类 · 严重度 · 异常', meta: '8 类 + 严重度 + 异常分数' },
];

const ALERTS = [
  { time: '16:42', equipId: 'fan', tone: 'danger', tag: '高危', title: '主通风机 · 内圈故障特征增强', text: 'BPFI 能量为基线 3.8 倍，置信度 94.2%，建议 24 小时内检修。' },
  { time: '16:31', equipId: 'belt', tone: 'warn', tag: '关注', title: '带式输送机 · 外圈故障倾向', text: 'BPFO 峰值持续上升，健康度 69%，建议加强润滑与巡检。' },
  { time: '16:18', equipId: 'heatpump', tone: 'warn', tag: '关注', title: '水源热泵 · 滚动体特征出现', text: 'BSF 及其边频带显影，置信度 88.6%，建议纳入巡检计划。' },
  { time: '15:56', equipId: 'pump', tone: 'good', tag: '正常', title: '主排水泵 · 运行状态稳定', text: '三轴振动与电流均处于健康基线，模型置信度 96.1%。' },
];

const NOTIFICATIONS = [
  { title: '主通风机内圈故障预警', text: 'BPFI 强度 3.8× 基线，置信度 94.2%，已生成检修建议。', time: '16:42', tone: 'danger' },
  { title: '模型版本 v2.4 已上线', text: '新增温度—声学跨模态注意力通道，跨设备准确率提升 2.1pp。', time: '14:20', tone: 'good' },
  { title: '带式输送机外圈特征上升', text: 'BPFO 峰值连续 3 个窗口上升，建议 72 小时内安排巡检。', time: '13:48', tone: 'warn' },
];

const EVAL_METHODS = [
  { name: '1D-CNN', acc: 91.2, f1: 0.902, color: 'var(--c-5)' },
  { name: 'BiLSTM', acc: 93.5, f1: 0.928, color: 'var(--c-5)' },
  { name: 'Transformer', acc: 95.1, f1: 0.946, color: 'var(--c-3)' },
  { name: 'Early Fusion', acc: 96.2, f1: 0.958, color: 'var(--c-3)' },
  { name: 'Late Fusion', acc: 96.8, f1: 0.964, color: 'var(--c-2)' },
  { name: 'MTMF-Net', acc: 98.7, f1: 0.981, color: 'var(--c-1)' },
];

const MISSING_MODALITY = [
  { name: '完整模态', acc: 98.7, drop: 0 },
  { name: '缺失振动', acc: 82.4, drop: 16.3 },
  { name: '缺失电流', acc: 94.1, drop: 4.6 },
  { name: '缺失温度', acc: 96.8, drop: 1.9 },
  { name: '缺失声学', acc: 97.1, drop: 1.6 },
  { name: '缺失压力', acc: 98.2, drop: 0.5 },
];

const NOISE_ROBUSTNESS = {
  labels: ['−10 dB', '−5 dB', '0 dB', '5 dB', '10 dB', '15 dB', '20 dB'],
  ours: [92.4, 95.1, 96.8, 97.9, 98.4, 98.7, 98.7],
  baseline: [78.2, 82.6, 87.4, 91.2, 93.8, 95.1, 95.8],
};

const CROSS_DEVICE = [
  { name: '主通风机 → 提升机', target: 96.8, source: 98.7 },
  { name: '主通风机 → 空压机', target: 97.2, source: 98.7 },
  { name: '主排水泵 → 水源热泵', target: 95.9, source: 98.9 },
  { name: '带式输送机 → 提升机', target: 96.4, source: 98.4 },
];

const DATASET_CLASS_DIST = [
  { id: 'normal', count: 9200 },
  { id: 'inner', count: 6800 },
  { id: 'outer', count: 6500 },
  { id: 'ball', count: 5800 },
  { id: 'imbalance', count: 5400 },
  { id: 'misalign', count: 5200 },
  { id: 'looseness', count: 4900 },
  { id: 'composite', count: 4200 },
];

const SAMPLES = [
  { id: 'S-0142', equipment: 'fan', fault: 'inner', snr: '18 dB', windows: 48, split: '测试', date: '2026-12-24' },
  { id: 'S-0138', equipment: 'fan', fault: 'normal', snr: '21 dB', windows: 42, split: '训练', date: '2026-12-23' },
  { id: 'S-0126', equipment: 'pump', fault: 'normal', snr: '16 dB', windows: 36, split: '验证', date: '2026-12-22' },
  { id: 'S-0109', equipment: 'belt', fault: 'outer', snr: '14 dB', windows: 40, split: '测试', date: '2026-12-20' },
  { id: 'S-0097', equipment: 'hoist', fault: 'misalign', snr: '17 dB', windows: 44, split: '训练', date: '2026-12-18' },
  { id: 'S-0084', equipment: 'heatpump', fault: 'ball', snr: '15 dB', windows: 38, split: '测试', date: '2026-12-16' },
  { id: 'S-0062', equipment: 'fan', fault: 'composite', snr: '12 dB', windows: 32, split: '测试', date: '2026-12-12' },
  { id: 'S-0041', equipment: 'compressor', fault: 'looseness', snr: '16 dB', windows: 35, split: '训练', date: '2026-12-08' },
];

const DATASET_PIPELINE = [
  { icon: 'radio', name: '多源采集', meta: '5 类模态 · 12 通道' },
  { icon: 'clock', name: '重采样对齐', meta: '统一 2 kHz 显示时标' },
  { icon: 'layers', name: '滑窗切片', meta: '0.5 s / 50% overlap' },
  { icon: 'sliders', name: '归一化与增强', meta: '时移 · 噪声 · 幅值' },
  { icon: 'database', name: '训练/验证/测试', meta: '6 : 2 : 2' },
];

const DEPLOY_STEPS = [
  { icon: 'radio', title: '传感器层', text: '振动、电流、温度、声学与过程量边缘采集。' },
  { icon: 'cpu', title: '边缘网关', text: 'INT8 量化模型本地推理，断网缓存与增量上传。' },
  { icon: 'server', title: '模型服务', text: '在线更新模型版本，统一管理设备与任务队列。' },
  { icon: 'activity', title: '诊断闭环', text: '告警—工单—复核—样本回流，持续迭代模型。' },
];

const MODEL_VERSIONS = [
  { version: 'v2.4', date: '2026-12-20', acc: 98.7, note: '新增温度—声学跨模态注意力' },
  { version: 'v2.3', date: '2026-11-12', acc: 97.8, note: '多尺度 TCN 编码器' },
  { version: 'v2.2', date: '2026-10-08', acc: 96.9, note: '加入频域分支与 missing-modality 训练' },
];

const MODEL_CARD = [
  ['模型名称', 'MTMF-Net v2.4'],
  ['输入', '5 类模态 · 12 通道 · 多采样率时间序列'],
  ['编码器', '多尺度 TCN + 稀疏 Transformer'],
  ['融合机制', '渐进式跨模态注意力 + 门控融合'],
  ['输出', '8 类故障概率 · 严重度 · 异常分数 · 置信度'],
  ['训练数据', '48,000 个窗口 · 6 台设备 · 8 类工况'],
  ['部署形式', '边缘网关 INT8 本地推理 + 云端版本管理'],
];

const state = {
  page: 'overview',
  theme: document.documentElement.dataset.theme || 'light',
  equipment: 'fan',
  fault: 'inner',
  seed: 20261224,
  monitoring: { modality: 'vibration', live: true },
  spectrum: { mode: 'fft', axis: 'X', markers: true },
  diagnosis: { missing: [], running: false, progress: 0, done: true },
  training: { epoch: 80, max: 80, running: false, complete: true },
  sample: 'S-0142',
  tour: false,
};

const currentEquipment = () => equipmentById(state.equipment);
const currentFault = () => faultById(state.fault);
