/* 故障智诊 · 性能评估、数据样本、部署推理与模型说明 */

function renderEvaluation() {
  const radar = chartRadar({
    axes: ['准确率', 'Macro-F1', '早期召回', '抗噪性', '缺失鲁棒', '推理效率'],
    series: [
      { name: 'MTMF-Net', color: 'var(--c-1)', values: [98.7, 98.1, 96.4, 92.4, 89.2, 95.8] },
      { name: 'Late Fusion', color: 'var(--c-3)', values: [96.8, 96.4, 93.2, 89.5, 78.4, 86.0] },
      { name: '1D-CNN', color: 'var(--c-5)', values: [91.2, 90.2, 86.1, 82.5, 72.0, 92.0] },
    ],
    max: 100,
  });
  const noiseChart = signalChart({
    series: [
      { name: 'MTMF-Net', color: 'var(--c-1)', values: NOISE_ROBUSTNESS.ours, fill: true },
      { name: 'Late Fusion 基线', color: 'var(--c-3)', values: NOISE_ROBUSTNESS.baseline, dash: true },
    ],
    xTicks: NOISE_ROBUSTNESS.labels.map((label, i) => ({ pos: i / (NOISE_ROBUSTNESS.labels.length - 1), label })),
    width: 760,
    height: 250,
    yMin: 70,
    yMax: 100,
    yTicks: 4,
  });
  return `<div class="page evaluation-page">
    ${leadBar({
      icon: 'bar',
      title: '多维度性能评估',
      text: '在 8 类故障、6 台设备、5 类模态的测试集上，对比单模态模型与不同融合策略，并评估噪声、缺失模态和跨设备泛化能力。',
      aside: `<button type="button" class="btn btn-soft btn-sm" id="exportEvalBtn">${iconSvg('download')}导出评估摘要</button>${pill('48,000 窗口', 'info')}`,
    })}
    <div class="kpi-grid cols-6">
      ${kpiCard({ label: '准确率', value: '98.7', unit: '%', icon: 'target', tone: 'mint', delta: '1.9pp', trend: 'up', good: true, hint: '较 Late Fusion', spark: [96.2, 96.8, 97.2, 97.6, 97.9, 98.2, 98.5, 98.7] })}
      ${kpiCard({ label: 'Macro-F1', value: '0.981', unit: '', icon: 'bar', tone: 'blue', delta: '0.017', trend: 'up', good: true, hint: '8 类均衡', spark: [0.958, 0.963, 0.968, 0.972, 0.975, 0.978, 0.98, 0.981] })}
      ${kpiCard({ label: '早期故障召回', value: '96.4', unit: '%', icon: 'alert', tone: 'rose', delta: '3.1pp', trend: 'up', good: true, hint: '严重度 < 0.7', spark: [90.1, 91.8, 92.6, 93.5, 94.4, 95.1, 95.8, 96.4] })}
      ${kpiCard({ label: '误报率', value: '1.2', unit: '%', icon: 'shield', tone: 'violet', delta: '0.4pp', trend: 'down', good: true, hint: '误报 / 总告警', spark: [2.5, 2.3, 2.0, 1.8, 1.6, 1.5, 1.3, 1.2] })}
      ${kpiCard({ label: '平均推理时延', value: '18', unit: 'ms', icon: 'clock', tone: 'amber', delta: '2ms', trend: 'down', good: true, hint: '边缘 INT8', spark: [23, 22, 21, 20, 20, 19, 18, 18] })}
      ${kpiCard({ label: '模型参数量', value: '3.8', unit: 'M', icon: 'brain', tone: 'gold', delta: '0.0', trend: 'up', good: true, hint: '5 模态融合', spark: [3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.8] })}
    </div>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">METHOD COMPARISON</span>
            <h3>方法对比</h3>
            <p>相同数据划分与训练预算下的准确率 / F1</p>
          </div>
          <div class="card-tools">${pill('MTMF-Net 最优', 'good')}</div>
        </div>
        <div class="method-list">
          ${EVAL_METHODS.map(
            (m) => `<div class="method-row ${m.name === 'MTMF-Net' ? 'is-best' : ''}">
              <span class="method-name">${m.name === 'MTMF-Net' ? iconSvg('sparkles') : ''}${m.name}</span>
              <div class="method-track"><i style="width:${m.acc}%;background:${m.color}"></i></div>
              <b>${m.acc.toFixed(1)}%</b>
              <small>F1 ${m.f1.toFixed(3)}</small>
            </div>`
          ).join('')}
        </div>
        <div class="chart-foot"><span>${iconSvg('info')}准确率提升来自跨模态注意力与缺失模态训练</span><span>同一测试集</span></div>
        <div class="method-insights">
          <div><span>相对 Late Fusion</span><strong>+1.9<small>pp</small></strong></div>
          <div><span>相对 1D-CNN</span><strong>+7.5<small>pp</small></strong></div>
          <div><span>边缘推理时延</span><strong>18<small>ms</small></strong></div>
        </div>
        <div class="method-note">${iconSvg('sparkles')}<p>跨模态注意力让振动冲击与电流、声学证据相互校验，在早期轴承故障与低信噪比工况下提升最明显。</p></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CAPABILITY RADAR</span>
            <h3>综合能力雷达</h3>
            <p>准确、鲁棒、可部署的多维比较</p>
          </div>
        </div>
        ${legendHtml([
          { name: 'MTMF-Net', color: 'var(--c-1)' },
          { name: 'Late Fusion', color: 'var(--c-3)' },
          { name: '1D-CNN', color: 'var(--c-5)' },
        ])}
        <div class="chart-wrap">${radar}</div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-6">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MISSING MODALITY</span>
            <h3>模态缺失鲁棒性</h3>
            <p>关闭单一模态时的准确率</p>
          </div>
          <div class="card-tools">${pill('最关键：振动', 'warn')}</div>
        </div>
        <div class="missing-bars">
          ${MISSING_MODALITY.map(
            (m) => `<div class="missing-bar-row">
              <span>${m.name}</span>
              <div class="progress"><i style="width:${m.acc}%;background:${m.acc > 96 ? 'var(--c-1)' : m.acc > 90 ? 'var(--c-2)' : 'var(--c-4)'}"></i></div>
              <b>${m.acc.toFixed(1)}%</b>
            </div>`
          ).join('')}
        </div>
        <div class="chart-foot"><span>${iconSvg('info')}缺失模态通过时间掩码与跨模态重构保持稳健</span><span>平均下降 4.2pp</span></div>
      </section>

      <section class="card span-6">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">NOISE ROBUSTNESS</span>
            <h3>抗噪性能</h3>
            <p>不同信噪比下的准确率</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('activity')}SNR −10 → 20 dB</span></div>
        </div>
        <div class="chart-wrap">${noiseChart}</div>
        <div class="chart-foot"><span>${iconSvg('info')}在 −10 dB 仍保持 92.4% 准确率</span><span>基线 78.2%</span></div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CROSS-DEVICE GENERALIZATION</span>
            <h3>跨设备泛化</h3>
            <p>在源设备训练、目标设备测试的迁移结果</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>迁移任务</th><th>源设备准确率</th><th>目标设备准确率</th><th>衰减</th><th>判定</th></tr></thead>
            <tbody>
              ${CROSS_DEVICE.map(
                (r) => `<tr><td><b>${r.name}</b></td><td>${r.source.toFixed(1)}%</td><td>${r.target.toFixed(1)}%</td><td>${(r.source - r.target).toFixed(1)}pp</td><td>${pill(r.source - r.target < 3 ? '可接受' : '需微调', r.source - r.target < 3 ? 'good' : 'warn')}</td></tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-foot"><span><i class="live-dot"></i>跨设备衰减均值 1.9pp</span><span>每台设备需少量微调样本</span></div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">EVALUATION SUMMARY</span>
            <h3>评估结论</h3>
            <p>面向工程落地的综合判断</p>
          </div>
        </div>
        <div class="conclusion-list">
          <div><span class="conclusion-no">01</span><p>多模态融合显著优于单模态模型，准确率提升 7.5pp。</p></div>
          <div><span class="conclusion-no">02</span><p>缺失振动模态是主要风险点，需通过冗余传感器设计规避。</p></div>
          <div><span class="conclusion-no">03</span><p>跨设备衰减平均 1.9pp，少量目标域样本即可完成适配。</p></div>
          <div><span class="conclusion-no">04</span><p>18 ms 端到端时延满足 1 s 级在线诊断窗口。</p></div>
        </div>
      </section>
    </div>
  </div>`;
}

function bindEvaluation(view) {
  const exportBtn = view.querySelector('#exportEvalBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const lines = [
        'MTMF-Net 设备故障诊断评估摘要（演示数据）',
        '',
        '方法,准确率(%),Macro-F1',
        ...EVAL_METHODS.map((m) => `${m.name},${m.acc.toFixed(1)},${m.f1.toFixed(3)}`),
        '',
        '模态缺失测试,准确率(%)',
        ...MISSING_MODALITY.map((m) => `${m.name},${m.acc.toFixed(1)}`),
        '',
        '跨设备测试,源设备(%),目标设备(%)',
        ...CROSS_DEVICE.map((r) => `${r.name},${r.source.toFixed(1)},${r.target.toFixed(1)}`),
      ];
      downloadText('MTMF-Net_评估摘要.csv', lines.join('\n'));
      toast('评估摘要已导出', '已生成多模态融合模型性能评估 CSV。', 'good');
    });
  }
}

/* ----------------------------- 数据样本 ----------------------------- */

function renderDataset() {
  const sample = SAMPLES.find((s) => s.id === state.sample) || SAMPLES[0];
  const sampleEq = equipmentById(sample.equipment);
  const sampleFault = faultById(sample.fault);
  const sampleSignals = generateSignals(sampleEq, sample.fault, 20261224);
  const waveChart = signalChart({
    series: [
      { name: '振动 X', color: 'var(--c-3)', values: sampleSignals.vibration.channels.X, fill: true },
      { name: '电流 A', color: 'var(--c-2)', values: sampleSignals.current.channels.A.map((v) => v / 60), dash: true },
    ],
    xTicks: [0, 0.25, 0.5, 0.75, 1].map((pos) => ({ pos, label: `${pos * 0.5}s` })),
    width: 760,
    height: 240,
    yTicks: 4,
  });
  const maxCount = Math.max(...DATASET_CLASS_DIST.map((c) => c.count));
  return `<div class="page dataset-page">
    ${leadBar({
      icon: 'database',
      title: '多模态故障样本库',
      text: '覆盖 6 台设备、8 类故障、5 类模态、12 路通道，经重采样、滑窗、归一化与增强形成 48,000 个训练窗口。',
      aside: `${pill('48,000 窗口', 'info')}${pill('6 : 2 : 2 划分', 'good')}`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '样本窗口', value: '48,000', unit: '个', icon: 'database', tone: 'blue', delta: '12%', trend: 'up', good: true, hint: '较上一版本', spark: [36, 38, 40, 42, 44, 45, 47, 48] })}
      ${kpiCard({ label: '覆盖设备', value: '6', unit: '台', icon: 'server', tone: 'mint', delta: '1', trend: 'up', good: true, hint: '含能源站设备', spark: [4, 4, 5, 5, 5, 6, 6, 6] })}
      ${kpiCard({ label: '模态 / 通道', value: '5 / 12', unit: '', icon: 'layers', tone: 'violet', delta: '5 类', trend: 'up', good: true, hint: '多速率同步采集', spark: [3, 3, 4, 4, 5, 5, 5, 5] })}
      ${kpiCard({ label: '标注一致性', value: '0.97', unit: '', icon: 'shield', tone: 'amber', delta: '0.01', trend: 'up', good: true, hint: '专家复核 + 交叉校验', spark: [0.91, 0.92, 0.93, 0.94, 0.95, 0.96, 0.96, 0.97] })}
    </div>

    <section class="card dataset-pipeline-card">
      <div class="card-head">
        <div>
          <span class="card-eyebrow">DATA PIPELINE</span>
          <h3>样本构建流水线</h3>
          <p>从多源原始信号到可训练的多模态窗口</p>
        </div>
        <div class="card-tools"><span class="chip">${iconSvg('activity')}多速率采集</span></div>
      </div>
      <div class="data-pipeline">
        ${DATASET_PIPELINE.map(
          (s, i) => `<div class="data-pipe-step">
            <span class="data-pipe-icon">${iconSvg(s.icon)}</span>
            <strong>${s.name}</strong>
            <small>${s.meta}</small>
            ${i < DATASET_PIPELINE.length - 1 ? `<span class="data-pipe-arrow">${iconSvg('arrow-right')}</span>` : ''}
          </div>`
        ).join('')}
      </div>
    </section>

    <div class="grid-12">
      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">CLASS DISTRIBUTION</span>
            <h3>故障类别分布</h3>
            <p>8 类样本的窗口数量</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('bar')}均衡采样</span></div>
        </div>
        <div class="class-dist-list">
          ${DATASET_CLASS_DIST.map((c) => {
            const fault = faultById(c.id);
            return `<div class="class-dist-row">
              <span class="class-dist-name"><i style="background:${fault.color}"></i>${fault.name}</span>
              <div class="progress"><i style="width:${(c.count / maxCount) * 100}%;background:${fault.color}"></i></div>
              <b>${c.count.toLocaleString('zh-CN')}</b>
            </div>`;
          }).join('')}
        </div>
        <div class="augment-row"><span>增强策略</span><em>时移</em><em>加噪</em><em>幅值缩放</em><em>模态丢弃</em><em>Mixup</em></div>
      </section>

      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">SAMPLE PLAYBACK</span>
            <h3>样本回放</h3>
            <p>${sample.id} · ${sampleEq.name} · ${sampleFault.name}</p>
          </div>
          <div class="card-tools">${pill(sample.split, sample.split === '测试' ? 'good' : 'info')}${pill(`SNR ${sample.snr}`, 'info')}</div>
        </div>
        <div class="sample-meta">
          <span>${iconSvg('server')}${sampleEq.code}</span>
          <span>${iconSvg('layers')}${sample.windows} 个窗口</span>
          <span>${iconSvg('clock')}${sample.date}</span>
        </div>
        <div class="chart-wrap">${waveChart}</div>
        <div class="chart-foot"><span>${iconSvg('info')}振动与归一化电流叠加显示</span><span>窗口 0.5 s · 多模态同步</span></div>
      </section>
    </div>

    <div class="grid-12">
      <section class="card span-8">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">SAMPLE LIBRARY</span>
            <h3>样本清单</h3>
            <p>点击样本载入回放</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('database')}8 / 48,000</span></div>
        </div>
        <div class="table-wrap">
          <table class="data-table sample-table">
            <thead><tr><th>样本编号</th><th>设备</th><th>故障标签</th><th>SNR</th><th>窗口数</th><th>划分</th><th>采集日期</th></tr></thead>
            <tbody>
              ${SAMPLES.map(
                (s) => `<tr class="clickable-row ${s.id === sample.id ? 'is-selected' : ''}" data-sample="${s.id}">
                  <td><span class="mono">${s.id}</span></td>
                  <td>${equipmentById(s.equipment).name}</td>
                  <td>${pill(faultById(s.fault).name, faultById(s.fault).tone)}</td>
                  <td>${s.snr}</td>
                  <td>${s.windows}</td>
                  <td>${s.split}</td>
                  <td class="mono">${s.date}</td>
                </tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-foot"><span><i class="live-dot"></i>样本库持续增量更新</span><span>按设备 / 故障 / SNR 分层抽样</span></div>
      </section>

      <section class="card span-4">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">INPUT SPEC</span>
            <h3>多模态输入规范</h3>
            <p>不同采样率的信号统一入模</p>
          </div>
        </div>
        <div class="spec-list">
          ${SIGNAL_CONFIG.map(
            (s) => `<div class="spec-row">
              <span class="spec-icon" style="color:${s.color}">${iconSvg(s.icon)}</span>
              <div><strong>${s.name}</strong><small>${s.channels.join(' / ')} · ${fsLabel(s.fs)}</small></div>
              <b>${s.duration}s</b>
            </div>`
          ).join('')}
        </div>
        <div class="spec-note">${iconSvg('info')}温度以 1 Hz 采集，振动 / 电流 / 声学以 kHz 级采集，经时间插值与掩码对齐。</div>
      </section>
    </div>
  </div>`;
}

function bindDataset(view) {
  view.querySelectorAll('[data-sample]').forEach((row) => {
    row.addEventListener('click', () => {
      state.sample = row.dataset.sample;
      refreshPage();
    });
  });
}

/* ----------------------------- 部署推理 ----------------------------- */

function renderDeployment() {
  return `<div class="page deployment-page">
    ${leadBar({
      icon: 'server',
      title: '边缘推理与工程部署',
      text: '模型以 INT8 量化形式部署在矿区边缘网关，断网可本地推理；诊断结果与原始窗口按策略回传云端，形成版本管理与样本回流。',
      aside: `${pill('Edge + Cloud', 'good')}${pill('MTMF-Net v2.4', 'info')}`,
    })}
    <div class="kpi-grid cols-4">
      ${kpiCard({ label: '端到端推理时延', value: '18', unit: 'ms', icon: 'clock', tone: 'blue', delta: '2ms', trend: 'down', good: true, hint: '含预处理与后处理', spark: [23, 22, 21, 20, 19, 18, 18, 18] })}
      ${kpiCard({ label: '推理吞吐', value: '1,240', unit: '窗/s', icon: 'activity', tone: 'mint', delta: '180', trend: 'up', good: true, hint: '单张边缘 GPU', spark: [860, 920, 980, 1040, 1100, 1160, 1200, 1240] })}
      ${kpiCard({ label: '模型体积', value: '7.8', unit: 'MB', icon: 'database', tone: 'violet', delta: 'INT8', trend: 'down', good: true, hint: 'FP32 → INT8', spark: [15.6, 13.2, 11.4, 10.1, 9.2, 8.6, 8.1, 7.8] })}
      ${kpiCard({ label: '内存占用', value: '42', unit: 'MB', icon: 'cpu', tone: 'amber', delta: '6MB', trend: 'down', good: true, hint: '网关侧推理', spark: [58, 55, 52, 49, 47, 45, 43, 42] })}
    </div>

    <section class="card deployment-flow-card">
      <div class="card-head">
        <div>
          <span class="card-eyebrow">DEPLOYMENT ARCHITECTURE</span>
          <h3>云边协同诊断架构</h3>
          <p>从传感器采集到诊断闭环</p>
        </div>
        <div class="card-tools"><span class="chip">${iconSvg('shield')}本地闭环</span></div>
      </div>
      <div class="deploy-flow">
        ${DEPLOY_STEPS.map(
          (s, i) => `<div class="deploy-step">
            <span class="deploy-step-no">0${i + 1}</span>
            <span class="deploy-icon">${iconSvg(s.icon)}</span>
            <strong>${s.title}</strong>
            <p>${s.text}</p>
            ${i < DEPLOY_STEPS.length - 1 ? `<span class="deploy-arrow">${iconSvg('arrow-right')}</span>` : ''}
          </div>`
        ).join('')}
      </div>
    </section>

    <div class="grid-12">
      <section class="card span-6">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">API CONTRACT</span>
            <h3>推理接口示例</h3>
            <p>一次请求对应一个设备窗口</p>
          </div>
          <div class="card-tools"><span class="chip">${iconSvg('terminal')}POST /v2/diagnose</span></div>
        </div>
        <pre class="code-block"><code>{
  "device": "FAN-01",
  "window": "0.5s",
  "modalities": ["vibration", "current", "temperature", "acoustic", "pressure"],
  "mode": "online"
}</code></pre>
        <pre class="code-block is-response"><code>{
  "fault": "inner_race",
  "confidence": 0.942,
  "severity": 0.86,
  "alert": true,
  "modality_weights": {"vibration": 0.46, "acoustic": 0.19, "current": 0.20, "temperature": 0.10, "pressure": 0.05}
}</code></pre>
        <div class="chart-foot"><span>${iconSvg('shield')}请求签名与设备白名单</span><span>返回时延 P95 &lt; 40 ms</span></div>
      </section>

      <section class="card span-6">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MODEL VERSIONS</span>
            <h3>模型版本管理</h3>
            <p>灰度发布 · 一键回滚</p>
          </div>
          <div class="card-tools">${pill('v2.4 在线', 'good')}</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>版本</th><th>上线日期</th><th>准确率</th><th>更新说明</th><th>状态</th></tr></thead>
            <tbody>
              ${MODEL_VERSIONS.map(
                (v, i) => `<tr><td><span class="mono">${v.version}</span></td><td>${v.date}</td><td>${v.acc.toFixed(1)}%</td><td>${v.note}</td><td>${pill(i === 0 ? '在线' : '归档', i === 0 ? 'good' : 'muted')}</td></tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
        <div class="deploy-cta">
          <button type="button" class="btn btn-primary" id="dispatchReportBtn">${iconSvg('file-text')}生成诊断报告</button>
          <button type="button" class="btn btn-soft" id="exportReportBtn">${iconSvg('download')}导出模型部署清单</button>
        </div>
        <div class="deploy-note">${iconSvg('info')}演示环境仅模拟部署与报告流程，未连接真实模型服务。</div>
      </section>
    </div>
  </div>`;
}

function bindDeployment(view) {
  const exportBtn = view.querySelector('#exportReportBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const rows = [
        'MTMF-Net 部署清单（演示）',
        '模型,MTMF-Net v2.4',
        '参数量,3.8M',
        '输入,5 模态 12 通道 多速率时间序列',
        '输出,8 类故障 / 严重度 / 异常分数',
        '量化,INT8',
        '模型体积,7.8MB',
        '内存占用,42MB',
        '端到端时延,18ms',
        '吞吐,1240 窗/s',
      ];
      downloadText('MTMF-Net_部署清单.csv', rows.join('\n'));
      toast('部署清单已导出', '已生成模型输入输出、体积与性能指标清单。', 'good');
    });
  }
  const reportBtn = view.querySelector('#dispatchReportBtn');
  if (reportBtn) {
    reportBtn.addEventListener('click', () => {
      reportBtn.disabled = true;
      reportBtn.innerHTML = `${iconSvg('refresh')}生成中…`;
      setTimeout(() => {
        reportBtn.disabled = false;
        reportBtn.innerHTML = `${iconSvg('file-text')}生成诊断报告`;
        toast('诊断报告已生成', '已生成当前设备窗口的诊断摘要与检修建议，可在真实系统中推送至工单平台。', 'good');
      }, 850);
    });
  }
}

/* ----------------------------- 模型说明 ----------------------------- */

function renderAbout() {
  return `<div class="page about-page">
    <section class="about-hero">
      <div class="about-hero-copy">
        <div class="hero-kicker"><span></span>MODEL CARD · MTMF-NET</div>
        <h2>多时间序列<br><span class="hero-em">多模态融合</span><br>故障诊断网络</h2>
        <p>面向矿山旋转设备，将振动、电流、温度、声学与过程量统一建模，以跨模态注意力实现早期故障的可解释诊断。</p>
        <div class="about-meta">
          <span><b>5</b> 类模态</span>
          <span><b>12</b> 路通道</span>
          <span><b>8</b> 类故障</span>
          <span><b>3.8M</b> 参数</span>
        </div>
      </div>
      <div class="about-hero-side">
        <div class="about-emblem">${iconSvg('brain')}</div>
        <div class="about-side-label">MULTI-TIME-SERIES · MULTIMODAL FUSION</div>
        <h3>局部冲击<br>长程依赖<br>跨模态证据</h3>
        <p>多尺度 TCN × 稀疏 Transformer × 渐进式跨模态注意力</p>
      </div>
    </section>

    <section class="card about-goal">
      <div class="about-goal-head">
        <span class="card-eyebrow">DESIGN PRINCIPLE</span>
        <h3>设计原则</h3>
      </div>
      <p>不同模态的采样率、时间尺度与故障敏感度差异显著。MTMF-Net 先在各模态内部提取局部冲击与长程退化特征，再通过跨模态注意力让“振动—电流—温度—声学—过程量”相互校验，并支持缺失模态下的稳健推理。</p>
      <div class="goal-tags"><span>多速率对齐</span><span>多尺度编码</span><span>跨模态注意力</span><span>缺失模态鲁棒</span><span>可解释输出</span></div>
    </section>

    <section class="card">
      <div class="card-head">
        <div>
          <span class="card-eyebrow">CORE MECHANISMS</span>
          <h3>三项核心机制</h3>
          <p>从时序编码到知识融合，再到工程可用性</p>
        </div>
        <div class="card-tools">${pill('模型 v2.4', 'info')}</div>
      </div>
      <div class="research-grid model-feature-grid">
        <article class="research-card">
          <div class="research-top"><span class="research-no">01</span><span class="research-line"></span></div>
          <span class="research-en">MULTI-SCALE TEMPORAL ENCODING</span>
          <h4>多尺度时序编码</h4>
          <p>多分支 TCN 捕获不同时间尺度的冲击与趋势，稀疏 Transformer 建模长程依赖；时频分支补充频谱与包络信息。</p>
          <div class="research-tags"><span>TCN</span><span>Transformer</span><span>STFT 分支</span></div>
        </article>
        <article class="research-card">
          <div class="research-top"><span class="research-no">02</span><span class="research-line"></span></div>
          <span class="research-en">PROGRESSIVE CROSS-MODAL ATTENTION</span>
          <h4>渐进式跨模态注意力</h4>
          <p>振动作为查询，电流、温度、声学与过程量作为键值，逐层融合多源证据，并以门控机制抑制噪声模态。</p>
          <div class="research-tags"><span>Cross-Attention</span><span>Gated Fusion</span><span>模态权重</span></div>
        </article>
        <article class="research-card">
          <div class="research-top"><span class="research-no">03</span><span class="research-line"></span></div>
          <span class="research-en">MISSING-MODALITY ROBUSTNESS</span>
          <h4>缺失模态鲁棒训练</h4>
          <p>训练阶段随机丢弃模态，结合跨模态重构与一致性约束，使模型在传感器掉线时仍能给出可靠诊断。</p>
          <div class="research-tags"><span>模态掩码</span><span>跨模态重构</span><span>一致性</span></div>
        </article>
        <article class="research-card">
          <div class="research-top"><span class="research-no">04</span><span class="research-line"></span></div>
          <span class="research-en">EXPLAINABLE & DEPLOYABLE</span>
          <h4>可解释与可部署</h4>
          <p>输出模态贡献、时间显著性与频带贡献；通过 INT8 量化与算子融合适配边缘网关，满足在线诊断时延。</p>
          <div class="research-tags"><span>Grad-CAM</span><span>INT8</span><span>18 ms</span></div>
        </article>
      </div>
    </section>

    <div class="grid-12">
      <section class="card span-7">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">PIPELINE</span>
            <h3>网络结构</h3>
            <p>输入 → 模态编码 → 融合 → 多任务输出</p>
          </div>
        </div>
        <div class="model-flow is-vertical">
          ${MODEL_PIPELINE.map(
            (s, i) => `<div class="model-stage">
              <span class="model-stage-no">0${i + 1}</span>
              <span class="model-stage-icon">${iconSvg(s.icon)}</span>
              <strong>${s.name}</strong>
              <p>${s.desc}</p>
              <small>${s.meta}</small>
            </div>`
          ).join('')}
        </div>
        <div class="formula-row">
          <div><span>模态编码</span><code>hₘ = TCNₘ(xₘ) + Transformerₘ(xₘ)</code></div>
          <div><span>跨模态融合</span><code>z = Gated(CrossAttn(Qᵥ, Kₘ, Vₘ))</code></div>
          <div><span>多任务输出</span><code>ŷ = Softmax(MLP(z)), ŝ = Sigmoid(MLP(z))</code></div>
        </div>
      </section>

      <section class="card span-5">
        <div class="card-head">
          <div>
            <span class="card-eyebrow">MODEL CARD</span>
            <h3>模型卡</h3>
            <p>当前演示版本的输入输出与边界</p>
          </div>
        </div>
        <div class="model-card-list">
          ${MODEL_CARD.map((r) => `<div class="model-card-row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}
        </div>
      </section>
    </div>

    <section class="card">
      <div class="card-head">
        <div>
          <span class="card-eyebrow">LOSS & TRAINING</span>
          <h3>多任务目标</h3>
          <p>分类、对比与严重度回归联合优化</p>
        </div>
        <div class="card-tools">${pill('CE + SupCon + L_sev', 'info')}</div>
      </div>
      <div class="loss-grid">
        <div><span>L_cls</span><strong>故障分类交叉熵</strong><p>8 类故障的类别概率监督。</p></div>
        <div><span>L_con</span><strong>跨模态对比损失</strong><p>拉近同一样本的模态表示，拉开不同故障样本。</p></div>
        <div><span>L_sev</span><strong>严重度回归损失</strong><p>连续严重度标签的平滑 L1 约束。</p></div>
        <div><span>L_rec</span><strong>缺失模态重构</strong><p>随机丢弃模态后重构表示，提升鲁棒性。</p></div>
      </div>
    </section>

    <div class="about-disclaimer">${iconSvg('info')}本页面为设备故障深度学习诊断的演示原型：合成信号与代理推理用于展示系统流程，不含真实矿山训练数据或已训练深度网络权重。</div>
  </div>`;
}

function bindAbout() {}
