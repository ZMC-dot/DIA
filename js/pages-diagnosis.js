/* 故障智诊 · 融合诊断、可解释分析与模型训练 */

const SHORT_FAULT = { normal: '正常', inner: '内圈', outer: '外圈', ball: '滚动体', imbalance: '不平衡', misalign: '不对中', looseness: '松动', composite: '复合' };

function inferProgressHtml(diag) {
  return `<div class="infer-progress ${state.diagnosis.running ? 'is-running' : ''}">
    <div class="progress"><i id="inferProgress" style="width:${state.diagnosis.running ? state.diagnosis.progress * 100 : 100}%"></i></div>
    <span id="inferText">${state.diagnosis.running ? '推理中…' : '模型就绪'}</span>
  </div>`;
}

function attentionGridHtml(matrix, compact = false) {
  const short = { vibration: '振', current: '电', temperature: '温', acoustic: '声', pressure: '压' };
  return `<div class="att-grid ${compact ? 'is-compact' : ''}">
    <div class="att-corner"></div>
    ${MODALITY_ORDER.map((id) => `<div class="att-col">${short[id]}</div>`).join('')}
    ${matrix
      .map(
        (row, i) => `<div class="att-row">${short[MODALITY_ORDER[i]]}</div>${row
          .map((v, j) => `<div class="att-cell" style="background:color-mix(in srgb, var(--accent) ${Math.round(5 + v * 72)}%, transparent)" data-tip="${esc(MODALITY_LABELS[MODALITY_ORDER[i]] + ' → ' + MODALITY_LABELS[MODALITY_ORDER[j]] + ' · 注意力 ' + (v * 100).toFixed(1) + '%')}">${Math.round(v * 100)}</div>`)
          .join('')}`
      )
      .join('')}
  </div>`;
}

function renderDiagnosis() {
  const eq = currentEquipment();
  const fault = currentFault();
  const diag = currentDiagnosis();
  const signals = getSignals(eq.id, state.fault, state.seed);
  const stats = signalStats(signals.vibration.channels.X);
  const confidence = diag.confidence * 100;
  const missingSet = new Set(state.diagnosis.missing);
  const topProb = diag.confidence * 100;

  return `<div class="page diagnosis-page">
    ${leadBar({
      icon: 'brain',
      title: '多时间序列多模态融合诊断',
      text: '将 5 类模态、12 路通道编码为统一时间 token，经渐进式跨模态注意力融合，输出故障类别、严重度与异常分数。',
      aside: `${faultSelectHtml()}${pill('MTMF-Net v2.4', 'good')}`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '融合置信度', value: topProb.toFixed(1), unit: '%', icon: 'target', tone: 'mint', delta: '0.6pp', trend: 'up', good: true, hint: '当前输入窗口', spark: [91.2, 91.8, 92.2, 92.8, 93.1, 93.5, 93.9, 94.2], valueId: 'diagConf' })}
      ${kpiCard({ label: '严重度', value: (diag.severity * 100).toFixed(0), unit: '%', icon: 'alert', tone: 'rose', delta: '8pp', trend: 'up', good: false, hint: '专家规则标定', spark: [62, 66, 70, 73, 76, 80, 83, 86] })}
      ${kpiCard({ label: '异常分数', value: diag.anomaly.toFixed(2), unit: '', icon: 'activity', tone: 'amber', delta: '0.08', trend: 'up', good: false, hint: '阈值 0.55', spark: [0.61, 0.66, 0.7, 0.73, 0.77, 0.81, 0.84, 0.87] })}
      ${kpiCard({ label: '推理时延', value: String(diag.latency), unit: 'ms', icon: 'clock', tone: 'blue', delta: '2ms', trend: 'down', good: true, hint: '边缘 INT8', spark: [24, 23, 22, 21, 20, 20, 19, 18] })}
    </div>

    <section class="card model-flow-card">
      <div class="card-head">
        <div>
          <span class="card-eyebrow">MODEL ARCHITECTURE</span>
          <h3>MTMF-Net 多时间序列多模态融合网络</h3>
          <p>多速率输入 → 时频对齐 → 模态内编码 → 跨模态注意力 → 多任务输出</p>
        </div>
        <div class="card-tools"><span class="chip">${iconSvg('layers')}5 模态</span><span class="chip">${iconSvg('activity')}12 通道</span><span class="chip">${iconSvg('target')}8 类故障</span></div>
      </div>
      <div class="model-flow">
        ${MODEL_PIPELINE.map(
          (s, i) => `<div class="model-stage">
            <span class="model-stage-no">0${i + 1}</span>
            <span class="model-stage-icon">${iconSvg(s.icon)}</span>
            <strong>${s.name}</strong>
            <p>${s.desc}</p>
            <small>${s.meta}</small>
            ${i < MODEL_PIPELINE.length - 1 ? `<span class="model-arrow">${iconSvg('arrow-right')}</span>` : ''}
          </div>`
        ).join('')}
      </div>
      <div class="model-foot"><span>${iconSvg('info')}时间 token 数 128 · 模态 token 数 5 × 128</span><span>跨模态注意力头数 8 · 融合后维度 256</span></div>
    </section>

    <div class="grid-12">
      <section class="card span-4 diagnosis-result-card ${state.diagnosis.running ? 'is-inferring' : ''}">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">DIAGNOSIS OUTPUT</span>
            <h3>融合诊断结果</h3>
            <p>${eq.code} ${eq.name} · ${eq.area}</p>
          </div>
          <div class="card-tools">${diag.alert ? pill('触发预警', 'danger') : pill('未触发预警', 'good')}</div>
        </div>
        <div class="result-main">
          <div class="result-ring">${chartRing(confidence, { label: '诊断置信度', color: fault.color })}</div>
          <div class="result-copy">
            <span>模型判断</span>
            <h3>${fault.name}</h3>
            ${pill(`严重度 ${(diag.severity * 100).toFixed(0)}%`, fault.tone)}
            <p>${fault.description}</p>
          </div>
        </div>
        <div class="result-metrics">
          <div><span>设备健康</span><strong>${diag.health}<small>%</small></strong></div>
          <div><span>剩余寿命</span><strong>${diag.rul}<small>h</small></strong></div>
          <div><span>异常分数</span><strong>${diag.anomaly.toFixed(2)}</strong></div>
        </div>
        <div class="result-rule">${iconSvg('shield')}<span>${diag.alert ? '置信度高于 0.78，建议生成检修工单。' : '置信度低于 0.78，保持观察并持续采集。'}</span></div>
        <button type="button" class="btn btn-primary btn-block" id="runDiagnosisBtn" ${state.diagnosis.running ? 'disabled' : ''}>${iconSvg(state.diagnosis.running ? 'refresh' : 'play')}${state.diagnosis.running ? '推理中…' : '重新推理'}</button>
        ${inferProgressHtml(diag)}
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MODALITY WEIGHTS</span>
            <h3>模态贡献</h3>
            <p>当前窗口的注意力权重分配</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('git-branch')}Cross-Attention</span></div>
        </div>
        <div class="diag-contrib">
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
        <div class="contrib-note">${iconSvg('info')}振动模态贡献最高，声学与电流提供互补证据。</div>
        <div class="missing-status"><span>输入完整度</span><strong>${5 - state.diagnosis.missing.length} / 5</strong></div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CROSS-MODAL ATTENTION</span>
            <h3>跨模态注意力</h3>
            <p>行：查询模态 · 列：键模态</p>
          </div>
        </div>
        ${attentionGridHtml(diag.attention)}
        <div class="att-legend"><span>低</span><i></i><span>高</span></div>
        <div class="contrib-note">${iconSvg('sparkles')}振动查询关注声学与电流通道，形成“冲击—电气—热”证据链。</div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CLASS PROBABILITY</span>
            <h3>故障类别概率</h3>
            <p>8 类故障候选的归一化概率分布</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('target')}Top-1 ${(diag.confidence * 100).toFixed(1)}%</span></div>
        </div>
        ${probabilityRows(diag.ranking, 8)}
        <div class="chart-foot"><span>${iconSvg('info')}Softmax 输出</span><span>温度缩放校准 1.2</span><span>阈值 0.78</span></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MISSING-MODALITY ROBUSTNESS</span>
            <h3>模态缺失与多尺度</h3>
            <p>关闭部分模态，观察融合置信度变化</p>
          </div>
        </div>
        <div class="scale-bars is-compact-scale">
          <div><span>短时窗</span><div class="progress"><i style="width:${diag.scales.short * 100}%;background:var(--c-3)"></i></div><b>${(diag.scales.short * 100).toFixed(0)}%</b></div>
          <div><span>中时窗</span><div class="progress"><i style="width:${diag.scales.medium * 100}%;background:var(--c-1)"></i></div><b>${(diag.scales.medium * 100).toFixed(0)}%</b></div>
          <div><span>长时窗</span><div class="progress"><i style="width:${diag.scales.long * 100}%;background:var(--c-2)"></i></div><b>${(diag.scales.long * 100).toFixed(0)}%</b></div>
        </div>
        <div class="modality-toggle-grid">
          ${MODALITY_ORDER.map((id) => `<label class="modality-toggle ${missingSet.has(id) ? 'is-off' : ''}"><input type="checkbox" data-missing-toggle="${id}" ${missingSet.has(id) ? '' : 'checked'} ${state.diagnosis.running ? 'disabled' : ''}/><span class="modality-dot" style="background:${MODALITY_COLORS[id]}"></span><span>${MODALITY_LABELS[id]}</span><small>${missingSet.has(id) ? '缺失' : '正常'}</small></label>`).join('')}
        </div>
        <div class="modality-hint">${iconSvg('info')}真实部署中，模态缺失由传感器掉线或通信中断触发；模型通过 missing-modality 训练保持稳健。</div>
      </section>
    </div>
  </div>`;
}

function bindDiagnosis(view) {
  const missingSet = new Set(state.diagnosis.missing);
  view.querySelectorAll('[data-missing-toggle]').forEach((el) => {
    el.addEventListener('change', () => {
      const id = el.dataset.missingToggle;
      if (el.checked) missingSet.delete(id);
      else missingSet.add(id);
      state.diagnosis.missing = [...missingSet];
      refreshPage();
    });
  });
  const run = view.querySelector('#runDiagnosisBtn');
  if (run) {
    run.addEventListener('click', () => {
      if (state.diagnosis.running) return;
      state.diagnosis.running = true;
      state.diagnosis.progress = 0;
      run.disabled = true;
      run.innerHTML = `${iconSvg('refresh')}推理中…`;
      const progress = view.querySelector('#inferProgress');
      const text = view.querySelector('#inferText');
      const bar = view.querySelector('.infer-progress');
      if (bar) bar.classList.add('is-running');
      const steps = ['时间对齐与 token 化', '模态内编码', '跨模态注意力融合', '多任务输出'];
      let step = 0;
      const timer = setInterval(() => {
        step += 1;
        state.diagnosis.progress = step / 4;
        if (progress) progress.style.width = `${(step / 4) * 100}%`;
        if (text) text.textContent = step < 4 ? `${steps[step - 1]}…` : '融合推理完成';
        if (step >= 4) {
          clearInterval(timer);
          state.diagnosis.running = false;
          state.diagnosis.progress = 1;
          state.diagnosis.done = true;
          refreshPage();
          toast('融合诊断完成', `${faultById(state.fault).name} · 置信度 ${(currentDiagnosis().confidence * 100).toFixed(1)}%，已生成检验与检修建议。`, 'good');
        }
      }, 420);
      addPageTimer(timer);
    });
  }
}

/* ----------------------------- 可解释分析 ----------------------------- */

function saliencyBins(values, bins = 48) {
  const size = Math.ceil(values.length / bins);
  const raw = Array.from({ length: bins }, (_, b) => {
    const part = values.slice(b * size, (b + 1) * size);
    if (!part.length) return 0;
    const rms = Math.sqrt(sum(part.map((v) => v * v)) / part.length);
    return rms;
  });
  const max = Math.max(...raw) || 1;
  return raw.map((v) => clamp(v / max, 0, 1));
}

function frequencyBandEnergy(spec) {
  const bands = [
    { name: '0–100 Hz', lo: 0, hi: 100, color: 'var(--c-1)' },
    { name: '100–300 Hz', lo: 100, hi: 300, color: 'var(--c-3)' },
    { name: '300–600 Hz', lo: 300, hi: 600, color: 'var(--c-2)' },
    { name: '600–1024 Hz', lo: 600, hi: 1024, color: 'var(--c-4)' },
  ];
  const sums = bands.map((b) => sum(spec.freqs.map((f, i) => (f >= b.lo && f < b.hi ? spec.mags[i] * spec.mags[i] : 0))));
  const total = sum(sums) || 1;
  return bands.map((b, i) => ({ ...b, value: sums[i] / total }));
}

function renderExplain() {
  const eq = currentEquipment();
  const fault = currentFault();
  const diag = currentDiagnosis();
  const signals = getSignals(eq.id, state.fault, state.seed);
  const wave = signals.vibration.channels.X;
  const bins = saliencyBins(wave, 48);
  const spec = magnitudeSpectrum(wave, 2048, 1024);
  const bands = frequencyBandEnergy(spec);
  const timeBins = saliencyBins(wave, 12);
  const timeAtt = MODALITY_ORDER.map((id, i) => timeBins.map((t) => diag.contributions[i].value * t));
  const flat = timeAtt.flat();
  const maxTimeAtt = Math.max(...flat) || 1;
  const normalizedTime = timeAtt.map((row) => row.map((v) => v / maxTimeAtt));
  const counterfactuals = MODALITY_ORDER.map((id) => {
    const d = diagnosisFor(state.equipment, state.fault, [id]);
    return { id, name: MODALITY_LABELS[id], before: diag.confidence * 100, after: d.confidence * 100, drop: diag.confidence * 100 - d.confidence * 100 };
  }).sort((a, b) => b.drop - a.drop);
  const signature = faultSignature(fault.id);
  const waveChart = signalChart({
    series: [{ name: '振动 X', color: 'var(--c-3)', values: wave, fill: true }],
    xTicks: [0, 0.25, 0.5, 0.75, 1].map((pos) => ({ pos, label: `${(pos * 0.5).toFixed(2).replace(/\.?0+$/, '')} s` })),
    width: 820,
    height: 220,
    yTicks: 4,
  });
  return `<div class="page explain-page">
    ${leadBar({
      icon: 'eye',
      title: '让模型的判断有迹可循',
      text: '通过时间注意力、跨模态注意力与频率带贡献，定位模型关注的波形片段、传感器通道与频带，形成可核查的诊断证据链。',
      aside: `${faultSelectHtml()}${pill('可解释性分析', 'good')}`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '模型置信度', value: (diag.confidence * 100).toFixed(1), unit: '%', icon: 'target', tone: 'mint', delta: 'Top-1', trend: 'up', good: true, hint: fault.name, spark: [92.1, 92.8, 93.2, 93.6, 93.9, 94.0, 94.1, 94.2] })}
      ${kpiCard({ label: '主导模态', value: '振动', unit: '', icon: 'activity', tone: 'blue', delta: `${(diag.contributions[0].value * 100).toFixed(0)}%`, trend: 'up', good: true, hint: 'attention weight', spark: [38, 40, 41, 43, 44, 45, 46, 46] })}
      ${kpiCard({ label: '短时窗注意力', value: (diag.scales.short * 100).toFixed(0), unit: '%', icon: 'clock', tone: 'amber', delta: '0.06', trend: 'up', good: true, hint: '冲击定位', spark: [38, 40, 41, 43, 44, 45, 47, 48] })}
      ${kpiCard({ label: '关键频带', value: '100–300', unit: 'Hz', icon: 'bar', tone: 'violet', delta: `${(bands[1].value * 100).toFixed(0)}%`, trend: 'up', good: true, hint: '能量占比', spark: [35, 38, 40, 42, 44, 46, 47, 48] })}
    </div>

    <div class="grid-12">
      <section class="card span-8 gradcam-card">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">GRAD-CAM · TEMPORAL SALIENCY</span>
            <h3>时间显著性热图</h3>
            <p>振动 X 通道 · 模型关注的时间片段</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('activity')}X 通道</span><span class="chip">${iconSvg('sparkles')}Grad-CAM</span></div>
        </div>
        <div class="chart-wrap">${waveChart}</div>
        <div class="gradcam-wrap">
          <span>0 s</span>
          <div class="gradcam-strip">${bins.map((v, i) => `<i style="background:${specColor(v)}" data-tip="${esc('t=' + ((i / 48) * 0.5).toFixed(3) + ' s · 显著性 ' + Math.round(v * 100) + '%')}"></i>`).join('')}</div>
          <span>0.5 s</span>
        </div>
        <div class="gradcam-legend"><span>低关注</span><i></i><span>高关注</span><span class="gradcam-note">${iconSvg('info')}高亮区对应周期冲击与共振响应</span></div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MULTIMODAL ATTENTION</span>
            <h3>模态—时间注意力</h3>
            <p>5 类模态 × 12 个时间 token</p>
          </div>
        </div>
        <div class="time-att-grid">
          <div class="time-att-corner"></div>
          ${Array.from({ length: 12 }, (_, i) => `<div class="time-att-col">${i + 1}</div>`).join('')}
          ${MODALITY_ORDER.map(
            (id, i) => `<div class="time-att-row" title="${MODALITY_LABELS[id]}">${MODALITY_LABELS[id]}</div>${normalizedTime[i]
              .map((v, j) => `<div class="time-att-cell" style="background:color-mix(in srgb, var(--accent) ${Math.round(4 + v * 82)}%, transparent)" data-tip="${esc(MODALITY_LABELS[id] + ' · token ' + (j + 1) + ' · ' + Math.round(v * 100) + '%')}"></div>`)
              .join('')}`
          ).join('')}
        </div>
        <div class="chart-foot"><span>${iconSvg('info')}注意力权重按显著性归一化</span><span>高亮：关键冲击时刻</span></div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">EVIDENCE CHAIN</span>
            <h3>诊断证据链</h3>
            <p>与 ${fault.name} 对应的多模态证据</p>
          </div>
          <div class="card-tools">${pill('可核查', 'good')}</div>
        </div>
        <div class="evidence-chain">
          ${signature.points.map((p, i) => `<div class="evidence-item"><span class="evidence-no">0${i + 1}</span><p>${p}</p></div>`).join('')}
        </div>
        <div class="evidence-summary">${iconSvg('sparkles')}${signature.text}</div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">FREQUENCY CONTRIBUTION</span>
            <h3>频率带贡献</h3>
            <p>不同频带的能量占比</p>
          </div>
        </div>
        <div class="band-list">
          ${bands
            .map(
              (b) => `<div class="band-row">
                <span>${b.name}</span>
                <div class="progress"><i style="width:${(b.value * 100).toFixed(1)}%;background:${b.color}"></i></div>
                <b>${(b.value * 100).toFixed(1)}%</b>
              </div>`
            )
            .join('')}
        </div>
        <div class="band-insight">${iconSvg('info')}${bands[0].value > 0.35 ? '低频段能量占比较高，需同步排查不平衡与松动。' : '中高频段能量突出，符合轴承局部冲击的频带分布。'}</div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">COUNTERFACTUAL</span>
            <h3>反事实解释</h3>
            <p>如果关闭某一模态，置信度会如何变化</p>
          </div>
        </div>
        <div class="counterfactual-list">
          ${counterfactuals
            .slice(0, 4)
            .map(
              (c) => `<div class="counterfactual-row">
                <span class="counterfactual-name"><i style="background:${MODALITY_COLORS[c.id]}"></i>关闭${c.name}</span>
                <div><span>置信度</span><b>${c.before.toFixed(1)}%</b><i>${iconSvg('arrow-right')}</i><b class="is-drop">${c.after.toFixed(1)}%</b></div>
                <small>下降 ${c.drop.toFixed(1)}pp</small>
              </div>`
            )
            .join('')}
        </div>
        <div class="chart-foot"><span>${iconSvg('info')}振动与声学是最关键的互补模态</span></div>
      </section>
    </div>
  </div>`;
}

function bindExplain() {
  // 可解释页面目前为静态分析视图，保留绑定点便于后续接入真实模型热力图。
}

/* ----------------------------- 模型训练 ----------------------------- */

function epochTicks(epoch) {
  if (epoch <= 1) return [{ pos: 0, label: 'E1' }];
  const vals = [...new Set([1, Math.round(epoch * 0.25), Math.round(epoch * 0.5), Math.round(epoch * 0.75), epoch])];
  return vals.map((v) => ({ pos: (v - 1) / (epoch - 1), label: `E${v}` }));
}

function confusionColor(v) {
  return `color-mix(in srgb, var(--accent) ${Math.round(4 + (v / 100) * 64)}%, transparent)`;
}

function paintTraining(view) {
  const train = state.training;
  const curves = trainingCurves();
  const epoch = clamp(train.epoch, 1, train.max);
  const lossChart = signalChart({
    series: [
      { name: '训练损失', color: 'var(--c-3)', values: curves.trainLoss.slice(0, epoch), fill: true },
      { name: '验证损失', color: 'var(--c-4)', values: curves.valLoss.slice(0, epoch), dash: true },
    ],
    xTicks: epochTicks(epoch),
    width: 820,
    height: 250,
    yTicks: 4,
  });
  const accChart = signalChart({
    series: [{ name: '验证准确率', color: 'var(--c-1)', values: curves.valAcc.slice(0, epoch), fill: true }],
    xTicks: epochTicks(epoch),
    width: 760,
    height: 230,
    yTicks: 4,
  });
  const lossMount = view.querySelector('#lossMount');
  const accMount = view.querySelector('#accMount');
  if (lossMount) lossMount.innerHTML = lossChart;
  if (accMount) accMount.innerHTML = accChart;
  const epochEl = view.querySelector('#trainEpoch');
  if (epochEl) epochEl.textContent = `${epoch}`;
  const trainLoss = view.querySelector('#trainLoss');
  if (trainLoss) trainLoss.textContent = curves.trainLoss[epoch - 1].toFixed(3);
  const valLoss = view.querySelector('#valLoss');
  if (valLoss) valLoss.textContent = curves.valLoss[epoch - 1].toFixed(3);
  const accEl = view.querySelector('#trainAcc');
  if (accEl) accEl.textContent = curves.valAcc[epoch - 1].toFixed(1);
  const f1El = view.querySelector('#trainF1');
  if (f1El) f1El.textContent = curves.valF1[epoch - 1].toFixed(3);
  const btn = view.querySelector('#trainRunBtn');
  if (btn) btn.innerHTML = `${iconSvg(train.running ? 'pause' : train.complete ? 'refresh' : 'play')}${train.running ? '暂停训练' : train.complete ? '重新训练' : '继续训练'}`;
  const chip = view.querySelector('#trainStatusChip');
  if (chip) chip.innerHTML = train.running ? pill('训练中', 'good') : train.complete ? pill('已收敛', 'good') : pill('已暂停', 'warn');
  const progress = view.querySelector('#trainProgress');
  if (progress) progress.style.width = `${(epoch / 80) * 100}%`;
  const progressText = view.querySelector('#trainProgressText');
  if (progressText) progressText.textContent = `${epoch} / 80 epoch`;
}

function bindTraining(view) {
  const train = state.training;
  if (train.running) {
    clearInterval(train.timer);
    train.running = false;
  }
  const run = view.querySelector('#trainRunBtn');
  if (run) {
    run.addEventListener('click', () => {
      if (train.running) {
        clearInterval(train.timer);
        train.running = false;
        paintTraining(view);
        toast('训练已暂停', `当前 epoch ${train.epoch}，可随时继续训练。`, 'info');
        return;
      }
      if (train.complete || train.epoch >= train.max) {
        train.epoch = 1;
        train.complete = false;
      }
      train.running = true;
      paintTraining(view);
      train.timer = setInterval(() => {
        train.epoch = Math.min(train.max, train.epoch + 2);
        if (train.epoch >= train.max) {
          clearInterval(train.timer);
          train.running = false;
          train.complete = true;
          paintTraining(view);
          toast('模型训练收敛', '验证准确率 98.7%，macro-F1 0.981，模型已保存为 v2.4。', 'good');
          return;
        }
        paintTraining(view);
      }, 130);
      addPageTimer(train.timer);
    });
  }
}

function renderTraining() {
  const curves = trainingCurves();
  const epoch = state.training.epoch;
  const matrix = confusionMatrix();
  const cm = confusionMatrix();
  return `<div class="page training-page">
    ${leadBar({
      icon: 'cpu',
      title: '多任务训练与收敛监控',
      text: '以故障分类为主任务，联合严重度回归与异常检测辅助任务，使用 48,000 个多模态窗口进行训练；支持边训练边观察收敛趋势。',
      aside: `${pill('AdamW · 3e-4', 'info')}${pill('80 epoch', 'good')}`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '当前轮次', value: String(epoch), unit: '/ 80', icon: 'refresh', tone: 'blue', delta: '收敛', trend: 'up', good: true, hint: '多模态联合训练', spark: [16, 28, 39, 49, 58, 66, 74, 80], valueId: 'trainEpoch' })}
      ${kpiCard({ label: '训练损失', value: curves.trainLoss[epoch - 1].toFixed(3), unit: '', icon: 'trend-down', tone: 'mint', delta: '0.018', trend: 'down', good: true, hint: 'CE + SupCon + 严重度', spark: [1.02, 0.72, 0.51, 0.37, 0.27, 0.2, 0.14, 0.08], valueId: 'trainLoss' })}
      ${kpiCard({ label: '验证损失', value: curves.valLoss[epoch - 1].toFixed(3), unit: '', icon: 'activity', tone: 'amber', delta: '0.012', trend: 'down', good: true, hint: '早停监控', spark: [0.94, 0.68, 0.5, 0.37, 0.28, 0.21, 0.16, 0.12], valueId: 'valLoss' })}
      ${kpiCard({ label: '验证准确率', value: curves.valAcc[epoch - 1].toFixed(1), unit: '%', icon: 'target', tone: 'mint', delta: '1.4pp', trend: 'up', good: true, hint: 'macro-F1 0.981', spark: [85.2, 89.6, 92.4, 94.1, 95.6, 96.8, 97.8, 98.7], valueId: 'trainAcc' })}
    </div>

    <div class="grid-12">
      <section class="card span-8">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">TRAINING LOSS</span>
            <h3>训练 / 验证损失曲线</h3>
            <p>训练损失与验证损失的收敛过程</p>
          </div>
          <div class="card-tools">
            <span id="trainStatusChip">${state.training.running ? pill('训练中', 'good') : state.training.complete ? pill('已收敛', 'good') : pill('已暂停', 'warn')}</span>
            <button type="button" class="btn btn-primary btn-sm" id="trainRunBtn">${iconSvg(state.training.running ? 'pause' : state.training.complete ? 'refresh' : 'play')}${state.training.running ? '暂停训练' : state.training.complete ? '重新训练' : '继续训练'}</button>
          </div>
        </div>
        <div id="lossMount">${signalChart({
          series: [
            { name: '训练损失', color: 'var(--c-3)', values: curves.trainLoss.slice(0, epoch), fill: true },
            { name: '验证损失', color: 'var(--c-4)', values: curves.valLoss.slice(0, epoch), dash: true },
          ],
          xTicks: epochTicks(epoch),
          width: 820,
          height: 250,
          yTicks: 4,
        })}</div>
        <div class="opt-progress"><div class="progress"><i id="trainProgress" style="width:${(epoch / 80) * 100}%"></i></div><span id="trainProgressText">${epoch} / 80 epoch</span></div>
        <div class="chart-foot"><span>${iconSvg('info')}当前 epoch ${epoch}</span><span>最佳权重保存于 epoch 78</span><span>早停 patience 12</span></div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">HYPERPARAMETERS</span>
            <h3>训练配置</h3>
            <p>多模态融合训练参数</p>
          </div>
        </div>
        <div class="config-list">
          ${[
            ['优化器', 'AdamW'],
            ['学习率', '3e-4 · cosine'],
            ['批大小', '128 个窗口'],
            ['输入窗口', '0.5 s · 12 通道'],
            ['训练 / 验证 / 测试', '6 : 2 : 2'],
            ['损失函数', 'CE + SupCon + L_sev'],
            ['参数量', '3.8 M'],
            ['模型版本', 'MTMF-Net v2.4'],
          ]
            .map((r) => `<div class="config-row"><span>${r[0]}</span><b>${r[1]}</b></div>`)
            .join('')}
        </div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">VALIDATION ACCURACY</span>
            <h3>验证准确率（含 F1）</h3>
            <p>使用验证集观测泛化性能</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('target')}macro-F1 <b id="trainF1">${curves.valF1[epoch - 1].toFixed(3)}</b></span></div>
        </div>
        <div id="accMount">${signalChart({
          series: [{ name: '验证准确率', color: 'var(--c-1)', values: curves.valAcc.slice(0, epoch), fill: true }],
          xTicks: epochTicks(epoch),
          width: 760,
          height: 230,
          yTicks: 4,
        })}</div>
        <div class="chart-foot"><span>${iconSvg('info')}每 10 个 epoch 做一次跨设备验证</span><span>测试集保持 20%</span></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CONFUSION MATRIX</span>
            <h3>混淆矩阵</h3>
            <p>8 类故障的召回与混淆情况</p>
          </div>
          <div class="card-tools">${pill('准确率 98.7%', 'good')}</div>
        </div>
        <div class="confusion-grid">
          <div class="conf-corner"></div>
          ${FAULT_CLASSES.map((f) => `<div class="conf-col">${SHORT_FAULT[f.id]}</div>`).join('')}
          ${FAULT_CLASSES.map(
            (f, i) => `<div class="conf-row">${SHORT_FAULT[f.id]}</div>${matrix[i]
              .map((v, j) => `<div class="conf-cell ${i === j ? 'is-diag' : ''}" style="background:${confusionColor(v)}" data-tip="${esc(f.name + ' → ' + FAULT_CLASSES[j].name + ' · ' + v.toFixed(1) + '%')}">${v.toFixed(0)}</div>`)
              .join('')}`
          ).join('')}
        </div>
        <div class="chart-foot"><span>${iconSvg('info')}行为真实类别 · 列为预测类别</span><span>数值为召回百分比</span></div>
      </section>
    </div>
  </div>`;
}
