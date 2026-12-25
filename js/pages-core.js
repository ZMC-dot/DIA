/* 故障智诊 · 诊断总览、实时监测与频谱分析 */

function equipmentSpark(eq, health = eq.health) {
  const h = health;
  const values = [h - 6, h - 4, h - 5, h - 3, h - 2, h - 1, h].map((v) => clamp(v, 35, 100));
  return sparkline(values, toneColor(equipmentTone(eq)), 94, 34);
}

function equipmentCardHtml(eq) {
  const active = state.equipment === eq.id;
  const fault = active ? faultById(state.fault) : faultById(eq.defaultFault);
  const health = active ? fault.health : eq.health;
  return `<button type="button" class="equip-card ${state.equipment === eq.id ? 'is-active' : ''}" data-device="${eq.id}">
    <div class="equip-top">
      <span class="equip-icon tone-${fault.tone}">${iconSvg(eq.icon)}</span>
      <span class="equip-code">${eq.code}</span>
      <span class="equip-health"><b>${health}</b><small>%</small></span>
    </div>
    <h4>${eq.name}</h4>
    <p>${eq.area} · ${eq.power}</p>
    <div class="equip-diagnosis"><span class="equip-fault" style="color:${fault.color}">${fault.name}</span><span>${equipmentTone(eq) === 'good' ? '基线稳定' : '特征显影'}</span></div>
    <div class="equip-spark">${equipmentSpark(eq, health)}</div>
    <div class="progress"><i style="width:${health}%;background:${fault.color}"></i></div>
  </button>`;
}

function probabilityRows(ranking, limit = 4) {
  return `<div class="prob-list">
    ${ranking
      .slice(0, limit)
      .map(
        (p, i) => `<div class="prob-row ${i === 0 ? 'is-top' : ''}">
          <span class="prob-name"><i style="background:${p.color}"></i>${p.name}</span>
          <span class="prob-track"><i style="width:${(p.probability * 100).toFixed(1)}%;background:${p.color}"></i></span>
          <b>${(p.probability * 100).toFixed(1)}%</b>
        </div>`
      )
      .join('')}
  </div>`;
}

function renderOverview() {
  const now = new Date();
  const dateLabel = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const eq = currentEquipment();
  const fault = currentFault();
  const diag = currentDiagnosis();
  const signals = getSignals(eq.id, state.fault, state.seed);
  const vib = signals.vibration.channels.X;
  const stats = signalStats(vib);
  const confidence = diag.confidence * 100;
  const contribDonut = chartDonut(
    diag.contributions.map((c) => ({ label: c.name, value: c.value, color: c.color })),
    { centerValue: '5', centerLabel: '模态' }
  );

  return `<div class="page overview-page">
    <section class="hero">
      <div class="hero-copy">
        <div class="hero-kicker"><span></span>设备健康态势 · ${dateLabel}</div>
        <h2>设备故障诊断<br><span class="hero-em">多时间序列多模态融合</span></h2>
        <p>面向矿山机电设备，融合振动、电流、温度、声学与过程量的深度学习诊断原型，覆盖信号感知、特征分析、故障识别与可解释输出。</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/diagnosis">${iconSvg('brain')}开始融合诊断</a>
          <a class="btn btn-ghost" href="#/monitoring">查看实时监测${iconSvg('arrow-right')}</a>
        </div>
        <div class="hero-meta">
          <span><i class="live-dot"></i>模型在线</span>
          <span><b>6</b> 台设备</span>
          <span><b>12</b> 路通道</span>
          <span><b>5</b> 类模态</span>
          <span><b>8</b> 类故障</span>
        </div>
      </div>
      <div class="hero-panel hero-diagnosis-panel">
        <div class="hero-panel-head"><span>LIVE DIAGNOSIS</span>${pill('MTMF-Net v2.4', 'good')}</div>
        <div class="hero-diagnosis-top">
          <span class="hero-device-icon tone-${fault.tone}">${iconSvg(eq.icon)}</span>
          <div><span class="hero-device-code">${eq.code}</span><strong>${eq.name}</strong></div>
          <span class="hero-fault-pill" style="--fault-color:${fault.color}">${fault.name}</span>
        </div>
        <div class="hero-ring">${chartRing(confidence, { label: '诊断置信度', color: fault.color })}</div>
        <p class="hero-panel-note">${fault.description}</p>
        <div class="hero-signal-row">
          <span>${iconSvg('activity')}${fault.code} ${fault.code === 'NORM' ? '基线' : '特征频率'}</span>
          <strong>${faultFrequencyLabel(eq, fault.id)}</strong>
        </div>
        <div class="hero-panel-stats">
          <div><span>严重度</span><strong>${(diag.severity * 100).toFixed(0)}<small>%</small></strong></div>
          <div><span>剩余寿命</span><strong>${diag.rul}<small>h</small></strong></div>
          <div><span>推理时延</span><strong>${diag.latency}<small>ms</small></strong></div>
        </div>
      </div>
    </section>

    <div class="kpi-grid cols-6">
      ${kpiCard({ label: '在线设备', value: '6', unit: '台', icon: 'server', tone: 'blue', delta: '1', trend: 'up', good: true, hint: '全部接入边缘网关', spark: [5, 5, 5, 6, 6, 6, 6, 6] })}
      ${kpiCard({ label: '今日诊断', value: '1,284', unit: '次', icon: 'activity', tone: 'mint', delta: '18%', trend: 'up', good: true, hint: '含 24h 滚动窗口', spark: [820, 890, 960, 1010, 1080, 1140, 1210, 1284] })}
      ${kpiCard({ label: '早期故障预警', value: '3', unit: '台', icon: 'alert', tone: 'rose', delta: '1', trend: 'up', good: false, hint: '较昨日新增', spark: [1, 1, 2, 2, 2, 3, 3, 3] })}
      ${kpiCard({ label: '平均置信度', value: '96.8', unit: '%', icon: 'target', tone: 'violet', delta: '1.2pp', trend: 'up', good: true, hint: '多模态融合输出', spark: [94.1, 94.8, 95.2, 95.6, 96.1, 96.4, 96.6, 96.8] })}
      ${kpiCard({ label: '平均推理时延', value: '18', unit: 'ms', icon: 'clock', tone: 'amber', delta: '2ms', trend: 'down', good: true, hint: '边缘 INT8 推理', spark: [23, 22, 21, 20, 20, 19, 18, 18] })}
      ${kpiCard({ label: '模型准确率', value: '98.7', unit: '%', icon: 'brain', tone: 'gold', delta: '1.8pp', trend: 'up', good: true, hint: '5 类模态融合', spark: [95.2, 95.8, 96.4, 97.1, 97.6, 98.0, 98.4, 98.7] })}
    </div>

    <div class="grid-12">
      <section class="card span-8 fleet-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">EQUIPMENT FLEET</span>
            <h3>设备群健康态势</h3>
            <p>6 台关键设备 · 5 类模态实时融合诊断</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('radio')}在线 6 / 6</span><a class="link-arrow" href="#/monitoring">进入监测${iconSvg('arrow-right')}</a></div>
        </div>
        <div class="equip-grid">
          ${EQUIPMENTS.map(equipmentCardHtml).join('')}
        </div>
      </section>

      <section class="card span-4 event-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">DIAGNOSIS ALERTS</span>
            <h3>实时诊断告警</h3>
            <p>模型输出与规则引擎联合确认</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('bell')}4 条</span></div>
        </div>
        <div class="event-list">
          ${ALERTS.map(
            (e) => `<div class="event-item">
              <div class="event-time">${e.time}</div>
              <div class="event-rail"><i class="event-dot tone-${e.tone}"></i></div>
              <div class="event-content">
                <div class="event-head"><span class="event-tag tone-${e.tone}">${e.tag}</span><strong>${e.title}</strong></div>
                <p>${e.text}</p>
              </div>
            </div>`
          ).join('')}
        </div>
        <div class="event-foot"><span><i class="live-dot"></i>告警通道在线</span><span>过去 1 h · 12 条</span></div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">FUSION SNAPSHOT</span>
            <h3>融合诊断快照</h3>
            <p>${eq.code} ${eq.name} · 当前窗口的多模态融合结果</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('layers')}5 模态输入</span><a class="link-arrow" href="#/diagnosis">完整诊断${iconSvg('arrow-right')}</a></div>
        </div>
        <div class="diag-snapshot">
          <div class="snapshot-identity">
            <span class="snapshot-emblem tone-${fault.tone}">${iconSvg(eq.icon)}</span>
            <span class="snapshot-code">${eq.code}</span>
            <h4>${eq.name}</h4>
            <p>${eq.area} · ${eq.power} · ${eq.rpm} rpm</p>
            <div class="snapshot-tags">${faultPill(state.fault)}${pill('窗口 0.5 s', 'info')}</div>
          </div>
          <div class="snapshot-result">
            <div class="snapshot-ring">${chartRing(confidence, { label: '诊断置信度', color: fault.color })}</div>
            <div class="snapshot-quality">
              <div><span>设备健康</span><strong>${diag.health}<small>%</small></strong></div>
              <div><span>异常分数</span><strong>${diag.anomaly.toFixed(2)}</strong></div>
              <div><span>剩余寿命</span><strong>${diag.rul}<small>h</small></strong></div>
              <div><span>窗口峭度</span><strong>${stats.kurtosis.toFixed(2)}</strong></div>
            </div>
          </div>
          <div class="snapshot-probs">
            <div class="mini-chart-head"><span>故障概率排名</span><span>Top 4 / 8</span></div>
            ${probabilityRows(diag.ranking, 4)}
          </div>
        </div>
        <div class="chart-foot"><span>${iconSvg('info')}诊断由 MTMF-Net 代理推理生成</span><span>置信度阈值 0.78</span><span>模型版本 v2.4</span></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MODALITY CONTRIBUTION</span>
            <h3>多模态贡献</h3>
            <p>当前窗口各模态对诊断结果的贡献权重</p>
          </div>
          <div class="card-tools"><a class="link-arrow" href="#/explain">可解释分析${iconSvg('arrow-right')}</a></div>
        </div>
        <div class="contrib-layout">
          <div class="contrib-donut">${contribDonut}</div>
          <div class="contrib-bars">
            ${diag.contributions
              .map(
                (c) => `<div class="contrib-row">
                  <span class="contrib-name"><i style="background:${c.color}"></i>${c.name}</span>
                  <span class="contrib-track"><i style="width:${(c.value * 100).toFixed(1)}%;background:${c.color}"></i></span>
                  <b>${(c.value * 100).toFixed(1)}%</b>
                </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="scale-head"><span>多时间尺度注意力</span><span>短 / 中 / 长</span></div>
        <div class="scale-bars">
          <div><span>短时窗</span><div class="progress"><i style="width:${diag.scales.short * 100}%;background:var(--c-3)"></i></div><b>${(diag.scales.short * 100).toFixed(0)}%</b></div>
          <div><span>中时窗</span><div class="progress"><i style="width:${diag.scales.medium * 100}%;background:var(--c-1)"></i></div><b>${(diag.scales.medium * 100).toFixed(0)}%</b></div>
          <div><span>长时窗</span><div class="progress"><i style="width:${diag.scales.long * 100}%;background:var(--c-2)"></i></div><b>${(diag.scales.long * 100).toFixed(0)}%</b></div>
        </div>
        <div class="chart-foot"><span>${iconSvg('git-branch')}Cross-Attention 动态加权</span><span>当前场景 ${fault.name}</span></div>
      </section>
    </div>
  </div>`;
}

function bindOverview(view) {
  view.querySelectorAll('[data-device]').forEach((el) => {
    el.addEventListener('click', () => {
      const eq = equipmentById(el.dataset.device);
      state.equipment = eq.id;
      state.fault = eq.defaultFault;
      state.diagnosis.missing = [];
      refreshPage();
      toast('已切换监测对象', `${eq.code} ${eq.name} · ${faultById(eq.defaultFault).name}，诊断上下文已同步。`, 'info');
    });
  });
}

/* ----------------------------- 实时监测 ----------------------------- */

function monitorSeries(cfg, bundle) {
  const channelColors = {
    vibration: ['var(--c-3)', 'var(--c-1)', 'var(--c-5)'],
    current: ['var(--c-2)', 'var(--c-3)', 'var(--c-5)'],
    temperature: ['var(--c-4)', 'var(--c-2)', 'var(--c-3)'],
    acoustic: ['var(--c-5)', 'var(--c-3)'],
    pressure: ['var(--c-1)'],
  };
  const names = Object.keys(bundle[cfg.id].channels);
  return names.map((name, i) => ({
    name: `${cfg.name} ${name}`,
    color: channelColors[cfg.id][i % channelColors[cfg.id].length],
    values: bundle[cfg.id].channels[name],
    fill: i === 0,
    width: i === 0 ? 1.9 : 1.4,
  }));
}

function monitoringChartHtml() {
  const cfg = signalConfigById(state.monitoring.modality);
  const bundle = getSignals(state.equipment, state.fault, state.seed);
  const series = monitorSeries(cfg, bundle);
  const time = modalityTimeLabels(cfg);
  const chart = signalChart({
    series,
    xTicks: time.positions.map((pos, i) => ({ pos, label: time.labels[i] })),
    width: 840,
    height: 270,
    yTicks: 4,
  });
  return { chart, series, cfg };
}

function monitorChartMarkup() {
  const { chart, series, cfg } = monitoringChartHtml();
  return `<div class="chart-wrap">${chart}</div>
    <div class="chart-foot"><span>${iconSvg('clock')}${cfg.duration} s 窗口</span><span>显示采样率 ${fsLabel(cfg.displayFs)}</span><span>采集采样率 ${fsLabel(cfg.fs)}</span></div>`;
}

function monitorStatsHtml() {
  const bundle = getSignals(state.equipment, state.fault, state.seed);
  const cfg = signalConfigById(state.monitoring.modality);
  const channel = Object.keys(bundle[cfg.id].channels)[0];
  const stats = signalStats(bundle[cfg.id].channels[channel]);
  const tempBearing = sum(bundle.temperature.channels.轴承) / bundle.temperature.channels.轴承.length;
  const tempWinding = sum(bundle.temperature.channels.绕组) / bundle.temperature.channels.绕组.length;
  const cur = bundle.current.channels;
  const iA = signalStats(cur.A);
  const iB = signalStats(cur.B);
  const iC = signalStats(cur.C);
  const unbalance = (Math.max(iA.rms, iB.rms, iC.rms) - Math.min(iA.rms, iB.rms, iC.rms)) / Math.max(iA.rms, iB.rms, iC.rms);
  return [
    ['RMS', `${stats.rms.toFixed(2)} ${cfg.unit}`, '均方根'],
    ['峰值', `${stats.peak.toFixed(2)} ${cfg.unit}`, '绝对值最大'],
    ['峭度', stats.kurtosis.toFixed(2), '冲击性指标'],
    ['峰值因子', stats.crest.toFixed(2), '峰值 / RMS'],
    ['轴承温度', `${tempBearing.toFixed(1)} °C`, '当前窗口均值'],
    ['三相不平衡', `${(unbalance * 100).toFixed(1)} %`, `绕组 ${tempWinding.toFixed(1)} °C`],
  ];
}

function monitorStatsMarkup() {
  return `<div class="monitor-stat-grid">
    ${monitorStatsHtml()
      .map((s) => `<div class="monitor-stat"><span>${s[0]}</span><strong>${s[1]}</strong><small>${s[2]}</small></div>`)
      .join('')}
  </div>`;
}

function renderMonitoring() {
  const eq = currentEquipment();
  const fault = currentFault();
  const diag = currentDiagnosis();
  const cfg = signalConfigById(state.monitoring.modality);
  const bundle = getSignals(eq.id, state.fault, state.seed);
  const { series } = monitoringChartHtml();
  return `<div class="page monitoring-page">
    ${leadBar({
      icon: 'activity',
      title: `${eq.code} ${eq.name} · 多模态实时监测`,
      text: '多速率信号按统一时间戳对齐，持续流入 MTMF-Net 的模态编码器；当前窗口覆盖 5 类模态、12 路通道。',
      aside: `${faultSelectHtml()}<span class="chip" id="liveChip"><i class="live-dot"></i>${state.monitoring.live ? '实时刷新' : '已暂停'}</span>`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '设备健康度', value: String(diag.health), unit: '%', icon: 'shield', tone: 'blue', delta: '2pp', trend: 'down', good: false, hint: '较上一窗口', spark: [74, 72, 70, 69, 67, 66, 65, 64], valueId: 'monHealth' })}
      ${kpiCard({ label: '诊断置信度', value: (diag.confidence * 100).toFixed(1), unit: '%', icon: 'target', tone: 'mint', delta: '0.6pp', trend: 'up', good: true, hint: '当前融合窗口', spark: [91.8, 92.3, 92.8, 93.1, 93.5, 93.8, 94.0, 94.2], valueId: 'monConf' })}
      ${kpiCard({ label: '异常分数', value: diag.anomaly.toFixed(2), unit: '', icon: 'alert', tone: 'rose', delta: '0.08', trend: 'up', good: false, hint: '阈值 0.55', spark: [0.62, 0.68, 0.71, 0.75, 0.78, 0.81, 0.84, 0.87], valueId: 'monAnomaly' })}
      ${kpiCard({ label: '剩余寿命', value: String(diag.rul), unit: 'h', icon: 'clock', tone: 'amber', delta: '12h', trend: 'down', good: false, hint: '置信区间 ±18h', spark: [196, 190, 186, 182, 178, 174, 170, 168], valueId: 'monRul' })}
    </div>

    <div class="grid-12">
      <section class="card span-8 monitor-chart-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MULTI-CHANNEL STREAM</span>
            <h3>${cfg.name}多通道波形</h3>
            <p>${cfg.note} · 当前窗口 ${cfg.channels.length} 个通道</p>
          </div>
          <div class="card-tools">
            <div class="segmented">
              ${SIGNAL_CONFIG.map((s) => `<button type="button" data-monitor-modality="${s.id}" class="${state.monitoring.modality === s.id ? 'is-active' : ''}">${s.name}</button>`).join('')}
            </div>
            <button type="button" class="btn btn-soft btn-sm" id="liveToggle">${iconSvg(state.monitoring.live ? 'pause' : 'play')}${state.monitoring.live ? '暂停' : '继续'}</button>
          </div>
        </div>
        <div id="waveLegend">${legendHtml(series)}</div>
        <div id="waveMount">${monitorChartMarkup()}</div>
      </section>

      <section class="card span-4 sensor-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">SIGNAL CHANNELS</span>
            <h3>通道与采样</h3>
            <p>5 类模态 · 12 路实时通道</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('radio')}在线</span></div>
        </div>
        <div class="sensor-list">
          ${SIGNAL_CONFIG.map(
            (s) => `<button type="button" class="sensor-row ${state.monitoring.modality === s.id ? 'is-active' : ''}" data-monitor-modality="${s.id}">
              <span class="sensor-icon" style="color:${s.color};background:color-mix(in srgb,${s.color} 12%,transparent)">${iconSvg(s.icon)}</span>
              <span class="sensor-main"><strong>${s.name}</strong><small>${s.channels.length} 路 · ${s.fs >= 1000 ? (s.fs / 1000).toFixed(1) + ' kHz' : s.fs + ' Hz'}</small></span>
              <span class="sensor-quality">${pill('正常', 'good')}</span>
            </button>`
          ).join('')}
        </div>
        <div class="sensor-foot"><span>完整率 99.93%</span><span>对齐误差 2 ms</span></div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MULTI-RATE ALIGNMENT</span>
            <h3>多速率时间对齐</h3>
            <p>不同采样率的模态统一到时间 token 序列，注入时频位置编码</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('clock')}1 min 同步周期</span></div>
        </div>
        <div class="rate-list">
          ${SIGNAL_CONFIG.map((s) => {
            const pct = clamp((Math.log10(s.fs + 1) / Math.log10(12801)) * 100, 12, 100);
            return `<div class="rate-row">
              <span class="rate-name">${iconSvg(s.icon)}${s.name}</span>
              <span class="rate-fs">${s.fs >= 1000 ? (s.fs / 1000).toFixed(1) + ' kHz' : s.fs + ' Hz'}</span>
              <div class="rate-track"><i style="width:${pct.toFixed(1)}%;background:${s.color}"></i></div>
              <span class="rate-duration">${s.duration >= 10 ? s.duration + ' s' : s.duration + ' s'}</span>
            </div>`;
          }).join('')}
        </div>
        <div class="rate-foot"><span>12 通道 · 5 采样率</span><span>重采样锚点 2048 Hz</span><span>缺测掩码可自适应</span></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">WINDOW FEATURES</span>
            <h3>当前窗口特征</h3>
            <p>时域统计量与过程量的实时快照</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('scan')}${cfg.name}</span></div>
        </div>
        <div id="monStats">${monitorStatsMarkup()}</div>
        <div class="chart-foot"><span>${iconSvg('info')}代理特征提取</span><span>窗口 ${cfg.duration} s</span><span>滚动步长 50%</span></div>
      </section>
    </div>
  </div>`;
}

function paintMonitoring(view) {
  const modality = state.monitoring.modality;
  const cfg = signalConfigById(modality);
  const diag = currentDiagnosis();
  view.querySelectorAll('[data-monitor-modality]').forEach((el) => el.classList.toggle('is-active', el.dataset.monitorModality === modality));
  const legend = view.querySelector('#waveLegend');
  const mount = view.querySelector('#waveMount');
  const chart = monitoringChartHtml();
  if (legend) legend.innerHTML = legendHtml(chart.series);
  if (mount) mount.innerHTML = monitorChartMarkup();
  const stats = view.querySelector('#monStats');
  if (stats) stats.innerHTML = monitorStatsMarkup();
  const healthEl = view.querySelector('#monHealth');
  if (healthEl) healthEl.textContent = diag.health;
  const confEl = view.querySelector('#monConf');
  if (confEl) confEl.textContent = (diag.confidence * 100).toFixed(1);
  const anomalyEl = view.querySelector('#monAnomaly');
  if (anomalyEl) anomalyEl.textContent = diag.anomaly.toFixed(2);
  const rulEl = view.querySelector('#monRul');
  if (rulEl) rulEl.textContent = diag.rul;
  const title = view.querySelector('.monitor-chart-card .card-head h3');
  if (title) title.textContent = `${cfg.name}多通道波形`;
  const desc = view.querySelector('.monitor-chart-card .card-head p');
  if (desc) desc.textContent = `${cfg.note} · 当前窗口 ${cfg.channels.length} 个通道`;
  const liveBtn = view.querySelector('#liveToggle');
  if (liveBtn) liveBtn.innerHTML = `${iconSvg(state.monitoring.live ? 'pause' : 'play')}${state.monitoring.live ? '暂停' : '继续'}`;
  const liveChip = view.querySelector('#liveChip');
  if (liveChip) liveChip.innerHTML = `<i class="live-dot"></i>${state.monitoring.live ? '实时刷新' : '已暂停'}`;
}

function bindMonitoring(view) {
  const timer = setInterval(() => {
    if (!state.monitoring.live) return;
    state.seed = (state.seed + 1) % 1000000007;
    paintMonitoring(view);
  }, 1300);
  addPageTimer(timer);
  view.querySelectorAll('[data-monitor-modality]').forEach((el) => {
    el.addEventListener('click', () => {
      state.monitoring.modality = el.dataset.monitorModality;
      state.diagnosis.missing = [];
      paintMonitoring(view);
    });
  });
  const live = view.querySelector('#liveToggle');
  if (live) {
    live.addEventListener('click', () => {
      state.monitoring.live = !state.monitoring.live;
      paintMonitoring(view);
      toast(state.monitoring.live ? '实时刷新已继续' : '实时刷新已暂停', state.monitoring.live ? '新的多模态窗口将持续进入模型。' : '当前窗口保持冻结，便于观察波形细节。', 'info');
    });
  }
}

/* ----------------------------- 频谱分析 ----------------------------- */

function peakNear(spec, target, band = 8) {
  let best = { freq: target, mag: 0 };
  for (let i = 0; i < spec.freqs.length; i++) {
    if (Math.abs(spec.freqs[i] - target) <= band && spec.mags[i] > best.mag) {
      best = { freq: spec.freqs[i], mag: spec.mags[i] };
    }
  }
  return best;
}

function spectrumBundle() {
  const signals = getSignals(state.equipment, state.fault, state.seed);
  const cfg = signalConfigById('vibration');
  const mode = state.spectrum.mode;
  if (mode === 'current') {
    return { spec: magnitudeSpectrum(signals.current.channels.A, 2048, 1024), mode, cfg };
  }
  if (mode === 'envelope') {
    return { spec: envelopeSpectrum(signals.vibration.channels[state.spectrum.axis], 2048, 1024), mode, cfg };
  }
  return { spec: magnitudeSpectrum(signals.vibration.channels[state.spectrum.axis], 2048, 1024), mode, cfg };
}

function spectrumMarkers(eq, mode) {
  if (mode === 'current') {
    return [50, 100, 150, 200].map((f) => ({ pos: f / 1024, label: `${f} Hz`, color: 'var(--muted)' }));
  }
  const f = bearingFrequencies(eq);
  return [
    { pos: f.bpfo / 1024, label: `BPFO ${f.bpfo}`, color: 'var(--c-2)' },
    { pos: f.bpfi / 1024, label: `BPFI ${f.bpfi}`, color: 'var(--c-4)' },
    { pos: f.bsf / 1024, label: `BSF ${f.bsf}`, color: 'var(--c-5)' },
    { pos: f.ftf / 1024, label: `FTF ${f.ftf}`, color: 'var(--c-1)' },
  ];
}

function renderSpectrum() {
  const eq = currentEquipment();
  const fault = currentFault();
  const diag = currentDiagnosis();
  const signals = getSignals(eq.id, state.fault, state.seed);
  const bundle = spectrumBundle();
  const mode = state.spectrum.mode;
  const markers = spectrumMarkers(eq, mode);
  const chart = signalChart({
    series: [{ name: mode === 'current' ? '电流 A' : mode === 'envelope' ? '包络谱' : `振动 ${state.spectrum.axis}`, color: mode === 'envelope' ? 'var(--c-1)' : mode === 'current' ? 'var(--c-2)' : 'var(--c-3)', values: bundle.spec.mags, fill: true }],
    xTicks: [0, 0.25, 0.5, 0.75, 1].map((pos) => ({ pos, label: `${Math.round(pos * 1024)} Hz` })),
    markers,
    width: 840,
    height: 300,
    yTicks: 4,
  });
  const stats = signalStats(signals.vibration.channels[state.spectrum.axis]);
  const f = bearingFrequencies(eq);
  const bearingRows = [
    { name: 'BPFO', value: f.bpfo, desc: '外圈通过频率' },
    { name: 'BPFI', value: f.bpfi, desc: '内圈通过频率' },
    { name: 'BSF', value: f.bsf, desc: '滚动体自转频率' },
    { name: 'FTF', value: f.ftf, desc: '保持架频率' },
  ];
  const currentRows = [
    { name: '基频', value: 50, desc: '工频 50 Hz' },
    { name: '二次谐波', value: 100, desc: '2× 工频' },
    { name: '三次谐波', value: 150, desc: '3× 工频' },
    { name: '轴频边带', value: 50 + f.fr, desc: '50 + 1X' },
  ];
  const peakRows = (mode === 'current' ? currentRows : bearingRows).map((r) => {
    const p = peakNear(bundle.spec, r.value, 9);
    return { ...r, observed: p.freq, mag: p.mag };
  });
  const tfData = stft(signals.vibration.channels.X, 2048, 128, 32);
  const specChart = spectrogramChart(tfData, { width: 840, height: 280, duration: 0.5, fs: 2048 });
  return `<div class="page spectrum-page">
    ${leadBar({
      icon: 'bar',
      title: `${eq.code} ${eq.name} · 频谱与包络分析`,
      text: `特征频率由轴承几何与转速推导：BPFI ${f.bpfi} Hz、BPFO ${f.bpfo} Hz、BSF ${f.bsf} Hz、FTF ${f.ftf} Hz。`,
      aside: `${faultSelectHtml()}${pill(mode === 'envelope' ? '包络谱' : mode === 'current' ? '电流频谱' : 'FFT 频谱', 'good')}`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '内圈特征频率 BPFI', value: String(f.bpfi), unit: 'Hz', icon: 'target', tone: 'rose', delta: '几何推导', trend: 'up', good: true, hint: `${eq.bearing.label} · ${eq.rpm} rpm`, spark: [f.bpfi - 2, f.bpfi - 1, f.bpfi, f.bpfi, f.bpfi, f.bpfi, f.bpfi, f.bpfi] })}
      ${kpiCard({ label: '振动 RMS', value: stats.rms.toFixed(2), unit: 'g', icon: 'activity', tone: 'blue', delta: '0.12', trend: 'up', good: false, hint: '当前窗口', spark: [0.42, 0.48, 0.51, 0.55, 0.58, 0.6, 0.62, 0.66] })}
      ${kpiCard({ label: '峭度', value: stats.kurtosis.toFixed(2), unit: '', icon: 'waveform' in ICONS ? 'waveform' : 'activity', tone: 'violet', delta: '1.4', trend: 'up', good: false, hint: '健康基线 < 3.5', spark: [3.1, 3.4, 3.8, 4.2, 4.6, 5.0, 5.4, 5.9] })}
      ${kpiCard({ label: '异常分数', value: diag.anomaly.toFixed(2), unit: '', icon: 'alert', tone: 'amber', delta: '0.08', trend: 'up', good: false, hint: '模型联合输出', spark: [0.6, 0.66, 0.7, 0.74, 0.78, 0.82, 0.85, 0.87] })}
    </div>

    <div class="grid-12">
      <section class="card span-8 spectrum-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">SPECTRUM & ENVELOPE</span>
            <h3>${mode === 'envelope' ? '包络谱' : mode === 'current' ? '电流频谱' : '振动 FFT 频谱'}</h3>
            <p>${mode === 'current' ? '电流 A 相频谱 · 观察工频及其谐波' : mode === 'envelope' ? '整流包络解调 · 突出冲击重复频率' : '振动加速度频谱 · 观察共振与特征频率'} · 显示范围 0–1024 Hz</p>
          </div>
          <div class="card-tools spectrum-tools">
            <div class="segmented">
              <button type="button" data-spectrum-mode="fft" class="${mode === 'fft' ? 'is-active' : ''}">FFT</button>
              <button type="button" data-spectrum-mode="envelope" class="${mode === 'envelope' ? 'is-active' : ''}">包络谱</button>
              <button type="button" data-spectrum-mode="current" class="${mode === 'current' ? 'is-active' : ''}">电流</button>
            </div>
            ${mode !== 'current' ? `<div class="segmented">${['X', 'Y', 'Z'].map((ax) => `<button type="button" data-spectrum-axis="${ax}" class="${state.spectrum.axis === ax ? 'is-active' : ''}">${ax}</button>`).join('')}</div>` : ''}
          </div>
        </div>
        <div class="spectrum-chart-wrap">${chart}</div>
        <div class="chart-foot"><span>${iconSvg('info')}${mode === 'envelope' ? '全波整流 + 去均值 + FFT' : 'Hann 窗 + 1024 点 FFT'}</span><span>分辨率 ${(2048 / 1024).toFixed(1)} Hz</span><span>特征频率已标注</span></div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CHARACTERISTIC FREQUENCIES</span>
            <h3>${mode === 'current' ? '电流特征分量' : '轴承特征频率'}</h3>
            <p>${mode === 'current' ? '工频与轴频边带' : '理论值与观测峰值对比'}</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('target')}匹配</span></div>
        </div>
        <div class="peak-list">
          ${peakRows
            .map(
              (r) => `<div class="peak-row">
                <span class="peak-code">${r.name}</span>
                <div><strong>${r.value.toFixed(1)} Hz</strong><small>${r.desc}</small></div>
                <span class="peak-observed">${r.observed.toFixed(0)} Hz</span>
                ${pill(r.mag > 0.03 ? '突出' : '弱', r.mag > 0.03 ? 'warn' : 'muted')}
              </div>`
            )
            .join('')}
        </div>
        <div class="bearing-meta">
          <div><span>轴承型号</span><b>${eq.bearing.label}</b></div>
          <div><span>滚动体数</span><b>${eq.bearing.n}</b></div>
          <div><span>轴频 1X</span><b>${f.fr} Hz</b></div>
          <div><span>理论 BPFI</span><b>${f.bpfi} Hz</b></div>
        </div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-7 spec-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">TIME–FREQUENCY</span>
            <h3>STFT 时频图</h3>
            <p>振动 X 通道 · 128 点窗 · 32 点步长</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('scan')}时频注意力</span></div>
        </div>
        <div class="spec-chart-wrap">${specChart}</div>
        <div class="chart-foot"><span>${iconSvg('info')}高亮区域对应共振带与冲击时刻</span><span>频率范围 0–1024 Hz</span></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">TIME-DOMAIN FEATURES</span>
            <h3>时域统计与轴承状态</h3>
            <p>三轴振动与温升的联合观察</p>
          </div>
        </div>
        <div class="td-stat-grid">
          ${[
            ['X 向 RMS', signalStats(signals.vibration.channels.X).rms.toFixed(2), 'g'],
            ['Y 向 RMS', signalStats(signals.vibration.channels.Y).rms.toFixed(2), 'g'],
            ['Z 向 RMS', signalStats(signals.vibration.channels.Z).rms.toFixed(2), 'g'],
            ['峰值因子', stats.crest.toFixed(2), ''],
            ['偏度', stats.skewness.toFixed(2), ''],
            ['轴承温度', (sum(signals.temperature.channels.轴承) / 60).toFixed(1), '°C'],
          ]
            .map((s) => `<div class="td-stat"><span>${s[0]}</span><strong>${s[1]}<small>${s[2]}</small></strong></div>`)
            .join('')}
        </div>
        <div class="fault-insight">
          <span class="fault-insight-icon" style="color:${fault.color}">${iconSvg('sparkles')}</span>
          <div><strong>${fault.name}</strong><p>${faultSignature(fault.id).text}</p></div>
        </div>
        <div class="chart-foot"><span>${iconSvg('shield')}轴承 ${eq.bearing.label}</span><span>健康度 ${diag.health}%</span></div>
      </section>
    </div>
  </div>`;
}

function bindSpectrum(view) {
  view.querySelectorAll('[data-spectrum-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      state.spectrum.mode = el.dataset.spectrumMode;
      refreshPage();
    });
  });
  view.querySelectorAll('[data-spectrum-axis]').forEach((el) => {
    el.addEventListener('click', () => {
      state.spectrum.axis = el.dataset.spectrumAxis;
      refreshPage();
    });
  });
}
