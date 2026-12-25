/* 故障智诊 · 应用壳层、路由与全局交互 */

const PAGES = {
  overview: { title: '诊断总览', eyebrow: '诊断工作台 / OVERVIEW', render: renderOverview, bind: bindOverview },
  monitoring: { title: '实时监测', eyebrow: '诊断工作台 / MONITORING', render: renderMonitoring, bind: bindMonitoring },
  spectrum: { title: '频谱分析', eyebrow: '诊断工作台 / SPECTRUM', render: renderSpectrum, bind: bindSpectrum },
  diagnosis: { title: '融合诊断', eyebrow: '诊断工作台 / FUSION DIAGNOSIS', render: renderDiagnosis, bind: bindDiagnosis },
  explain: { title: '可解释分析', eyebrow: '诊断工作台 / EXPLAINABILITY', render: renderExplain, bind: bindExplain },
  training: { title: '模型训练', eyebrow: '模型与数据 / TRAINING', render: renderTraining, bind: bindTraining },
  evaluation: { title: '性能评估', eyebrow: '模型与数据 / EVALUATION', render: renderEvaluation, bind: bindEvaluation },
  dataset: { title: '数据样本', eyebrow: '模型与数据 / DATASET', render: renderDataset, bind: bindDataset },
  deployment: { title: '部署推理', eyebrow: '工程落地 / DEPLOYMENT', render: renderDeployment, bind: bindDeployment },
  about: { title: '模型说明', eyebrow: '工程落地 / MODEL CARD', render: renderAbout, bind: bindAbout },
};

const TOUR_ORDER = ['overview', 'monitoring', 'spectrum', 'diagnosis', 'explain', 'training', 'evaluation', 'dataset', 'deployment', 'about'];
let pageTimers = [];
let tourTimer = null;

function addPageTimer(id) {
  pageTimers.push(id);
}

function clearPageTimers() {
  pageTimers.forEach((id) => {
    clearInterval(id);
    clearTimeout(id);
  });
  pageTimers = [];
}

function parsePage() {
  const raw = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
  return PAGES[raw] ? raw : 'overview';
}

function updateClock() {
  const now = new Date();
  const timeEl = document.querySelector('#clockTime');
  const dateEl = document.querySelector('#clockDate');
  if (timeEl) timeEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (dateEl) dateEl.textContent = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
}

function updateTopbarDevice() {
  const eq = currentEquipment();
  const fault = faultById(state.fault);
  const nameEl = document.querySelector('#deviceName');
  const codeEl = document.querySelector('#deviceCode');
  const dotEl = document.querySelector('#deviceDot');
  if (nameEl) nameEl.textContent = eq.name;
  if (codeEl) codeEl.textContent = eq.code;
  if (dotEl) {
    dotEl.className = `device-select-dot tone-${fault.tone}`;
  }
}

function route() {
  clearPageTimers();
  closeDrawer();
  closeMobileNav();
  const page = parsePage();
  const meta = PAGES[page];
  if (state.diagnosis.running) {
    state.diagnosis.running = false;
    state.diagnosis.progress = 0;
  }
  if (state.training.running) {
    state.training.running = false;
  }
  state.page = page;
  document.body.dataset.page = page;
  document.querySelectorAll('.nav-item').forEach((item) => {
    const active = item.dataset.page === page;
    item.classList.toggle('is-active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  document.querySelector('#pageTitle').textContent = meta.title;
  document.querySelector('#eyebrow').textContent = meta.eyebrow;
  document.title = `${meta.title} · 故障智诊`;
  updateTopbarDevice();
  const view = document.querySelector('#view');
  try {
    view.innerHTML = meta.render();
    hydrateIcons(view);
    meta.bind(view);
    view.classList.remove('page-enter');
    void view.offsetWidth;
    view.classList.add('page-enter');
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="error-state"><span>${iconSvg('alert')}</span><h2>页面渲染出现异常</h2><p>${esc(err.message || String(err))}</p></div>`;
  }
  const main = document.querySelector('.main');
  if (main) main.scrollTo({ top: 0, behavior: 'auto' });
}

function refreshPage() {
  const main = document.querySelector('.main');
  const top = main ? main.scrollTop : 0;
  route();
  if (main) main.scrollTop = top;
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('cmies-guard-theme-paper', theme);
  } catch (err) {
    /* 本地存储不可用不影响演示 */
  }
  const btn = document.querySelector('#themeBtn');
  if (btn) {
    btn.innerHTML = theme === 'dark' ? iconSvg('sun') : iconSvg('moon');
    btn.setAttribute('aria-label', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    btn.title = theme === 'dark' ? '切换到浅色主题' : '切换到深色主题';
  }
}

function openDrawer({ kicker, title, body }) {
  const drawer = document.querySelector('#drawer');
  const scrim = document.querySelector('#scrim');
  const drawerBody = document.querySelector('#drawerBody');
  document.querySelector('#drawerKicker').textContent = kicker || '';
  document.querySelector('#drawerTitle').textContent = title || '';
  drawerBody.innerHTML = body || '';
  drawerBody.scrollTop = 0;
  hydrateIcons(drawerBody);
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  scrim.classList.add('is-open');
  const close = document.querySelector('#drawerClose');
  if (close) setTimeout(() => close.focus({ preventScroll: true }), 80);
}

function closeDrawer() {
  const drawer = document.querySelector('#drawer');
  const scrim = document.querySelector('#scrim');
  if (drawer) {
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
  }
  if (scrim && !document.querySelector('#app')?.classList.contains('nav-open')) scrim.classList.remove('is-open');
}

function closeMobileNav() {
  const app = document.querySelector('#app');
  if (app) app.classList.remove('nav-open');
  const scrim = document.querySelector('#scrim');
  if (scrim && !document.querySelector('#drawer')?.classList.contains('is-open')) scrim.classList.remove('is-open');
}

function deviceDrawerHtml() {
  return `<div class="drawer-device-list">
    ${EQUIPMENTS.map((eq) => {
      const fault = faultById(eq.defaultFault);
      return `<button type="button" class="device-row ${state.equipment === eq.id ? 'is-active' : ''}" data-drawer-device="${eq.id}">
        <span class="device-symbol tone-${fault.tone}">${iconSvg(eq.icon)}</span>
        <span class="device-main"><strong>${eq.name}</strong><small>${eq.code} · ${eq.area} · ${fault.name}</small></span>
        <span class="device-health"><b>${eq.health}</b><small>%</small><i class="progress"><em style="width:${eq.health}%" class="bg-${healthTone(eq.health)}"></em></i></span>
      </button>`;
    }).join('')}
  </div>
  <div class="drawer-note">${iconSvg('info')}切换设备后，诊断场景、信号窗口与频谱分析将同步更新。</div>`;
}

function openDeviceDrawer() {
  openDrawer({ kicker: 'MONITORED EQUIPMENT', title: '监测设备', body: deviceDrawerHtml() });
}

function openNotifications() {
  const body = `<div class="notification-list">
    ${NOTIFICATIONS.map(
      (n) => `<div class="notification-item">
        <span class="notification-icon tone-${n.tone}">${iconSvg(n.tone === 'warn' ? 'alert' : n.tone === 'danger' ? 'alert' : 'circle-check')}</span>
        <div><div class="notification-head"><strong>${n.title}</strong><span>${n.time}</span></div><p>${n.text}</p></div>
      </div>`
    ).join('')}
  </div>
  <div class="drawer-note">${iconSvg('info')}通知由诊断引擎、模型版本管理与设备告警实时生成。</div>`;
  openDrawer({ kicker: 'NOTIFICATIONS', title: '诊断通知', body });
  const badge = document.querySelector('.badge-dot');
  if (badge) badge.classList.add('is-hidden');
}

function toast(title, text, tone = 'info') {
  const root = document.querySelector('#toastRoot');
  if (!root) return;
  const item = document.createElement('div');
  item.className = `toast-item toast-${tone}`;
  item.innerHTML = `<span class="toast-icon">${iconSvg(tone === 'good' ? 'check' : tone === 'warn' || tone === 'danger' ? 'alert' : 'radio')}</span>
    <div class="toast-copy"><strong>${title}</strong><p>${text}</p></div>
    <button type="button" class="toast-close" aria-label="关闭通知">${iconSvg('close')}</button>`;
  root.appendChild(item);
  const remove = () => {
    item.classList.add('is-leaving');
    setTimeout(() => item.remove(), 240);
  };
  item.querySelector('.toast-close').addEventListener('click', remove);
  setTimeout(remove, 4200);
  while (root.children.length > 3) root.firstElementChild.remove();
}

function downloadText(filename, text) {
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function setTour(active) {
  state.tour = active;
  const btn = document.querySelector('#tourBtn');
  const pillEl = document.querySelector('#tourPill');
  if (btn) {
    btn.innerHTML = active ? iconSvg('pause') : iconSvg('play');
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.title = active ? '停止自动演示' : '自动演示';
  }
  if (pillEl) pillEl.classList.toggle('is-visible', active);
  if (tourTimer) {
    clearInterval(tourTimer);
    tourTimer = null;
  }
  if (active) {
    toast('自动演示已开启', '将每 10 秒切换到下一个诊断模块，可随时暂停。', 'info');
    tourTimer = setInterval(() => {
      const i = TOUR_ORDER.indexOf(state.page);
      location.hash = `#/${TOUR_ORDER[(i + 1) % TOUR_ORDER.length]}`;
    }, 10000);
  }
}

function initTooltip() {
  const tip = document.querySelector('#tooltip');
  if (!tip) return;
  let current = null;
  const move = (e) => {
    const pad = 14;
    let x = e.clientX + pad;
    let y = e.clientY - 12;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    if (x + w > window.innerWidth - 10) x = e.clientX - w - pad;
    if (y - h < 10) y = e.clientY + pad + h;
    tip.style.left = `${Math.max(8, x)}px`;
    tip.style.top = `${Math.max(8, y - h)}px`;
  };
  document.addEventListener('pointerover', (e) => {
    const target = e.target.closest('[data-tip]');
    if (!target) return;
    current = target;
    tip.textContent = target.dataset.tip;
    tip.classList.add('is-visible');
    move(e);
  });
  document.addEventListener('pointermove', (e) => {
    if (current && tip.classList.contains('is-visible')) move(e);
  });
  document.addEventListener('pointerout', (e) => {
    if (!e.target.closest('[data-tip]')) return;
    current = null;
    tip.classList.remove('is-visible');
  });
  window.addEventListener('scroll', () => {
    current = null;
    tip.classList.remove('is-visible');
  }, true);
}

function initShell() {
  hydrateIcons(document);
  setTheme(document.documentElement.dataset.theme || 'light');
  updateClock();
  setInterval(updateClock, 1000);

  document.querySelector('#menuBtn')?.addEventListener('click', () => {
    const app = document.querySelector('#app');
    const isOpen = app.classList.toggle('nav-open');
    document.querySelector('#scrim').classList.toggle('is-open', isOpen);
  });
  document.querySelector('#themeBtn')?.addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });
  document.querySelector('#bellBtn')?.addEventListener('click', openNotifications);
  document.querySelector('#deviceBtn')?.addEventListener('click', openDeviceDrawer);
  document.querySelector('#drawerClose')?.addEventListener('click', closeDrawer);
  document.querySelector('#scrim')?.addEventListener('click', () => {
    const drawerOpen = document.querySelector('#drawer')?.classList.contains('is-open');
    if (drawerOpen) closeDrawer();
    else closeMobileNav();
  });
  document.querySelector('#tourBtn')?.addEventListener('click', () => setTour(!state.tour));

  document.querySelector('#drawerBody')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-drawer-device]');
    if (!btn) return;
    const eq = equipmentById(btn.dataset.drawerDevice);
    state.equipment = eq.id;
    state.fault = eq.defaultFault;
    state.diagnosis.missing = [];
    state.seed = 20261224;
    closeDrawer();
    refreshPage();
    toast('已切换监测设备', `${eq.code} ${eq.name} · 默认健康状态：${faultById(eq.defaultFault).name}。`, 'info');
  });

  document.addEventListener('change', (e) => {
    if (!e.target.matches('[data-fault-select]')) return;
    state.fault = e.target.value;
    state.diagnosis.missing = [];
    refreshPage();
    toast('模拟场景已切换', `当前注入场景：${faultById(state.fault).name}。`, 'info');
  });

  document.querySelectorAll('.nav-item').forEach((item) => {
    item.addEventListener('click', () => {
      if (state.tour) setTour(false);
      closeMobileNav();
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      closeMobileNav();
      if (state.tour) setTour(false);
    }
  });
  initTooltip();
  window.addEventListener('hashchange', route);
  route();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initShell);
} else {
  initShell();
}
