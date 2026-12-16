// ====== НАСТРОЙКИ, КОТОРЫЕ НУЖНО ПОМЕНЯТЬ ======
// Ссылка на приложение в Telegram (после /newapp в @BotFather):
const APP_LINK_TG = 'https://t.me/ВАШ_БОТ/ВАШ_SHORT_NAME';
// Диплинк приложения в MAX (имя бота на платформе MAX для партнёров):
const APP_LINK_MAX = 'https://max.ru/se1000009051_bot?startapp';
// Ссылка на сообщество ВКонтакте:
const VK_LINK = 'https://vk.ru/rosgvardszo';
// ================================================

// ---------- Определение платформы: Telegram / MAX / обычный браузер ----------
// Мосты грузятся динамически и параллельно, с таймаутом: блокирующий <script>
// или render-blocking стили могли подвесить страницу белым экраном в WebView MAX.
let TG = null;
let MAX = null;
let inTG = false;

function loadScript(src, timeout) {
  return new Promise(resolve => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    const s = document.createElement('script');
    s.src = src;
    s.onload = finish;
    s.onerror = finish;
    setTimeout(finish, timeout);
    document.head.appendChild(s);
  });
}

async function detectPlatform() {
  // Сначала Telegram (внутри Telegram он отвечает мгновенно), и только если это
  // не Telegram — грузим мост MAX. Так в MAX не тратим время на telegram.org,
  // а в браузере общий таймаут остаётся небольшим.
  await loadScript('https://telegram.org/js/telegram-web-app.js', 1000);
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (!(tg && tg.initData)) {
    await loadScript('https://st.max.ru/js/max-web-app.js', 1800);
  }
  if (tg && tg.initData) {
    TG = tg;
    inTG = true;
    try {
      TG.ready();
      TG.expand();
      if (TG.isVersionAtLeast('6.1')) {
        TG.setHeaderColor('#140a0d');
        TG.setBackgroundColor('#140a0d');
      }
    } catch (e) {}
  } else if (window.WebApp && (window.WebApp.initData || (window.WebApp.initDataUnsafe && window.WebApp.initDataUnsafe.user))) {
    MAX = window.WebApp;
    try {
      if (MAX.ready) MAX.ready();
      if (MAX.expand) MAX.expand();
    } catch (e) {}
  }
}

const env = () => (inTG ? 'tg' : MAX ? 'max' : 'web');
const bridge = () => (inTG ? TG : MAX);

// ---------- Хранилище: Telegram CloudStorage / MAX DeviceStorage / localStorage ----------
function localGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function localSet(key, val) {
  try { localStorage.setItem(key, val); } catch (e) {}
}

const store = {
  get(key) {
    return new Promise(resolve => {
      const local = localGet(key);
      if (inTG && TG.CloudStorage && TG.isVersionAtLeast && TG.isVersionAtLeast('6.9')) {
        let done = false;
        const timeout = setTimeout(() => { if (!done) { done = true; resolve(local); } }, 1500);
        TG.CloudStorage.getItem(key, (err, val) => {
          if (done) return;
          done = true; clearTimeout(timeout);
          resolve(!err && val ? val : local);
        });
        return;
      }
      if (MAX && MAX.DeviceStorage) {
        let done = false;
        const timeout = setTimeout(() => { if (!done) { done = true; resolve(local); } }, 1500);
        MAX.DeviceStorage.getItem(key)
          .then(res => {
            if (done) return;
            done = true; clearTimeout(timeout);
            resolve(res && res.value ? res.value : local);
          })
          .catch(() => { if (!done) { done = true; clearTimeout(timeout); resolve(local); } });
        return;
      }
      resolve(local);
    });
  },
  set(key, val) {
    localSet(key, val);
    if (inTG && TG.CloudStorage) TG.CloudStorage.setItem(key, val);
    if (MAX && MAX.DeviceStorage) MAX.DeviceStorage.setItem(key, val).catch(() => {});
  }
};

// ---------- Вспомогательные функции ----------
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const DAY = 86400000;

function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function toInputValue(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}
function plural(n, forms) {
  n = Math.abs(n) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}
function haptic(type) {
  try {
    if (inTG && TG.HapticFeedback) TG.HapticFeedback.notificationOccurred(type);
    else if (MAX && MAX.HapticFeedback) MAX.HapticFeedback.notificationOccurred(type).catch(() => {});
    else if (navigator.vibrate) navigator.vibrate(30);
  } catch (e) {}
}
function tapHaptic() {
  try {
    if (inTG && TG.HapticFeedback) TG.HapticFeedback.impactOccurred('light');
    else if (MAX && MAX.HapticFeedback) MAX.HapticFeedback.impactOccurred('light').catch(() => {});
    else if (navigator.vibrate) navigator.vibrate(10);
  } catch (e) {}
}
function alertMsg(text) {
  if (inTG && TG.showAlert) TG.showAlert(text); else alert(text);
}
function backButton() {
  const b = bridge();
  return b && b.BackButton ? b.BackButton : null;
}
function fmtDate(d) {
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}
function fmtPercent(p) {
  return p.toFixed(2).replace('.', ',') + '%';
}
function icon(id) {
  return `<svg class="ic"><use href="#${id}"/></svg>`;
}
// пользовательские иконки: если файла нет — показываем встроенный SVG
function iconFallback(img) {
  img.style.display = 'none';
  const svg = img.nextElementSibling;
  if (svg) svg.style.display = 'block';
}
function customIcon(folder, n, svgId) {
  return `<img src="assets/${folder}/${n}.png?v=1" alt="" onerror="iconFallback(this)">` +
         `<svg class="ic" style="display:none"><use href="#${svgId}"/></svg>`;
}

const QUOTES = [
  'Служу Российской Федерации!',
  'Дисциплина — фундамент службы.',
  'Верность присяге укрепляется каждым днём службы.',
  'Спокойствие граждан — результат вашей службы.',
  'Честь имею.',
  'Выдержка и дисциплина — качества военнослужащего.',
  'Порядок в мыслях — порядок в службе.',
  'Долг исполнен — честь сохранена.',
  'Служба срочная — честь постоянная.',
  'Дом ждёт. Служба завершится в срок.'
];

// Формальные периоды службы (по проценту пройденного срока)
const PERIODS = [
  { at: 0,   name: 'Начальный период службы',  icon: 'i-shield' },
  { at: 50,  name: 'Экватор пройден',          icon: 'i-star' },
  { at: 75,  name: 'Завершающий период',       icon: 'i-flag' },
  { at: 90,  name: 'Подготовка к увольнению',  icon: 'i-doc' },
  { at: 100, name: 'Уволен в запас',           icon: 'i-home' }
];

const MILESTONES = [
  { icon: 'i-star',  name: 'Экватор службы',          sub: 'половина срока пройдена' },
  { icon: 'i-clock', name: 'Рубеж ста дней',          sub: 'до увольнения сто дней',    offset: 100 },
  { icon: 'i-cal',   name: 'Последний месяц службы',  sub: 'до увольнения тридцать дней', offset: 30 },
  { icon: 'i-flag',  name: 'Последняя неделя службы', sub: 'до увольнения семь дней',   offset: 7 },
  { icon: 'i-home',  name: 'Увольнение в запас',      sub: 'окончание срока службы',    offset: 0 }
];

let startDate = null, endDate = null, timerId = null;
let lastDays = -1, quoteIdx = -1, celebrated = false, finished = false;
let userName = '—';

// ---------- Вкладки ----------
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    if (tab.classList.contains('active')) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    $(tab.dataset.screen).classList.remove('hidden');
    tapHaptic();
    window.scrollTo(0, 0);
  });
});

// ---------- Экраны ----------
function showSetup(canCancel) {
  clearInterval(timerId);
  $('app').classList.add('hidden');
  $('setup').classList.remove('hidden');
  $('cancelBtn').classList.toggle('hidden', !canCancel);
  if (startDate) $('startDate').value = toInputValue(startDate);
  if (endDate)   $('endDate').value   = toInputValue(endDate);

  const bb = backButton();
  if (bb && canCancel) {
    bb.show();
    bb.onClick(cancelEdit);
  }
}

function cancelEdit() {
  const bb = backButton();
  if (bb) { bb.hide(); bb.offClick(cancelEdit); }
  showMain();
}

function showMain() {
  $('setup').classList.add('hidden');
  $('app').classList.remove('hidden');
  lastDays = -1;
  finished = false;
  $('tagSerial').textContent = '№ СЗО-' + toInputValue(startDate).replace(/-/g, '');
  $('tagDone').classList.add('hidden');
  setQuote(new Date().getDate() % QUOTES.length);
  renderDoc();
  tick();
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

function setQuote(idx) {
  quoteIdx = idx;
  $('quote').textContent = '«' + QUOTES[idx] + '»';
}

// ---------- Карточка военнослужащего ----------
function renderDoc() {
  $('docName').textContent = userName;
  $('docStart').textContent = fmtDate(startDate);
  $('docEnd').textContent = fmtDate(endDate);
  const totalDays = Math.round((endDate - startDate) / DAY);
  $('docTerm').textContent = `${totalDays} ${plural(totalDays, ['день', 'дня', 'дней'])}`;
}

// ---------- Этапы ----------
function milestoneList() {
  const total = endDate - startDate;
  return MILESTONES.map((m, i) => ({
    ...m,
    idx: i,
    date: i === 0 ? new Date(+startDate + total / 2) : new Date(+endDate - m.offset * DAY)
  })).filter(m => m.date > startDate);
}

function renderMilestones() {
  const now = new Date();
  const list = milestoneList();
  let nextFound = false, next = null;

  $('milestones').innerHTML = list.map(m => {
    const done = now >= m.date;
    let cls = '', state;
    if (done) {
      cls = 'done'; state = 'ПРОЙДЕНО';
    } else {
      const d = Math.ceil((m.date - now) / DAY);
      state = `ЧЕРЕЗ ${d} ${plural(d, ['ДЕНЬ', 'ДНЯ', 'ДНЕЙ'])}`;
      if (!nextFound) { cls = 'next'; nextFound = true; next = { m, d }; }
    }
    return `<div class="ms ${cls}">
      <div class="ms-icon">${customIcon('stages', m.idx + 1, m.icon)}</div>
      <div class="ms-body"><b>${m.name}</b><span>${m.sub} · ${fmtDate(m.date)}</span></div>
      <div class="ms-state">${state}</div>
    </div>`;
  }).join('');

  if (next) {
    $('ntName').textContent = next.m.name;
    $('ntDays').textContent = next.d;
    $('ntDaysLabel').textContent = plural(next.d, ['день до этапа', 'дня до этапа', 'дней до этапа']);
    $('ntDate').textContent = 'дата этапа: ' + fmtDate(next.m.date);
  } else {
    $('ntName').textContent = 'Служба завершена';
    $('ntDays').textContent = '0';
    $('ntDaysLabel').textContent = 'дней';
    $('ntDate').textContent = 'все этапы пройдены';
  }
}

// ---------- Период службы ----------
function renderPeriod(percent) {
  let idx = 0;
  for (let i = 0; i < PERIODS.length; i++) if (percent >= PERIODS[i].at) idx = i;
  const period = PERIODS[idx];
  $('periodName').textContent = period.name;
  $('periodIcon').innerHTML = customIcon('periods', idx + 1, period.icon);

  const next = PERIODS[idx + 1];
  const total = endDate - startDate;
  if (percent >= 100) {
    $('periodNext').textContent = 'Срок службы исполнен полностью.';
    $('periodBarFill').style.width = '100%';
  } else if (next) {
    const nextDate = new Date(+startDate + total * next.at / 100);
    const d = Math.max(1, Math.ceil((nextDate - new Date()) / DAY));
    $('periodNext').textContent = `Следующий период: «${next.name}» — через ${d} ${plural(d, ['день', 'дня', 'дней'])}`;
    $('periodBarFill').style.width = Math.max(0, Math.min(100, (percent - period.at) / (next.at - period.at) * 100)) + '%';
  }
}

// ---------- Сводка ----------
function renderStats(daysLeft, passedDays) {
  $('passedDays').textContent = passedDays.toLocaleString('ru-RU');
  $('leftDays').textContent = daysLeft.toLocaleString('ru-RU');
  $('weeksLeft').textContent = Math.floor(daysLeft / 7);

  let weekends = Math.floor(daysLeft / 7) * 2;
  const rest = daysLeft - Math.floor(daysLeft / 7) * 7;
  const today = new Date().getDay();
  for (let i = 0; i < rest; i++) {
    const wd = (today + i) % 7;
    if (wd === 0 || wd === 6) weekends++;
  }
  $('weekendsLeft').textContent = weekends.toLocaleString('ru-RU');
}

// ---------- Логика таймера ----------
function tick() {
  const now = new Date();
  const total = endDate - startDate;
  const left = endDate - now;

  let percent = ((now - startDate) / total) * 100;
  percent = Math.max(0, Math.min(100, percent));
  $('tagPercent').textContent = fmtPercent(percent);
  $('barFill').style.width = percent + '%';
  $('percent').textContent = fmtPercent(percent);
  $('docPercent').textContent = fmtPercent(percent);

  if (left <= 0) {
    finished = true;
    $('statusText').textContent = 'УВОЛЕН В ЗАПАС';
    $('sysStatus').textContent = 'СЛУЖБА ЗАВЕРШЕНА';
    $('tagDone').classList.remove('hidden');
    $('days').textContent = '0';
    $('daysLabel').textContent = 'срок службы исполнен';
    $('ch').textContent = '00'; $('cm').textContent = '00'; $('cs').textContent = '00';
    $('passedInfo').textContent = 'Поздравляем с увольнением в запас!';
    $('quote').textContent = '«Служу Российской Федерации!»';
    renderPeriod(100);
    if (lastDays !== 0) {
      lastDays = 0;
      renderStats(0, Math.round(total / DAY));
      renderMilestones();
    }
    clearInterval(timerId);
    if (!celebrated) { celebrated = true; haptic('success'); launchConfetti(); }
    return;
  }

  const days = Math.floor(left / DAY);
  const hours = Math.floor(left / 3600000) % 24;
  const mins = Math.floor(left / 60000) % 60;
  const secs = Math.floor(left / 1000) % 60;

  $('days').textContent = days;
  $('daysLabel').textContent = plural(days, ['день', 'дня', 'дней']) + ' до увольнения';
  $('ch').textContent = pad(hours);
  $('cm').textContent = pad(mins);
  $('cs').textContent = pad(secs);
  const status = now < startDate ? 'СЛУЖБА ПРЕДСТОИТ' : 'СЛУЖБА ИДЁТ';
  $('statusText').textContent = status;
  $('sysStatus').textContent = status;

  const passedDays = Math.max(0, Math.floor((now - startDate) / DAY));
  const totalDays = Math.round(total / DAY);
  $('passedInfo').textContent = now < startDate
    ? 'Служба ещё не началась'
    : `Пройдено ${passedDays} из ${totalDays} дней · увольнение ${fmtDate(endDate)}`;

  if (days !== lastDays) {
    lastDays = days;
    renderPeriod(percent);
    renderStats(Math.ceil(left / DAY), passedDays);
    renderMilestones();
  }
}

// ---------- Конфетти (сдержанное, золотое) ----------
const confettiCanvas = $('confetti');
const cctx = confettiCanvas.getContext('2d');
let confettiParts = [], confettiRaf = null;

function launchConfetti() {
  const dpr = window.devicePixelRatio || 1;
  confettiCanvas.width = innerWidth * dpr;
  confettiCanvas.height = innerHeight * dpr;
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = ['#d4af37', '#f0d68a', '#7a202c', '#efe7db', '#a8842c'];
  for (let i = 0; i < 120; i++) {
    confettiParts.push({
      x: Math.random() * innerWidth,
      y: -20 - Math.random() * innerHeight * .5,
      w: 5 + Math.random() * 5,
      h: 3 + Math.random() * 6,
      vx: (Math.random() - .5) * 2,
      vy: 1.6 + Math.random() * 2.6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - .5) * .2,
      color: colors[i % colors.length]
    });
  }
  if (!confettiRaf) confettiLoop();
}

function confettiLoop() {
  cctx.clearRect(0, 0, innerWidth, innerHeight);
  confettiParts = confettiParts.filter(p => p.y < innerHeight + 30);
  for (const p of confettiParts) {
    p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += .015;
    cctx.save();
    cctx.translate(p.x, p.y);
    cctx.rotate(p.rot);
    cctx.fillStyle = p.color;
    cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    cctx.restore();
  }
  if (confettiParts.length) {
    confettiRaf = requestAnimationFrame(confettiLoop);
  } else {
    confettiRaf = null;
    cctx.clearRect(0, 0, innerWidth, innerHeight);
  }
}

// ---------- События ----------
$('startDate').addEventListener('change', () => {
  const s = $('startDate').value;
  if (!s) return;
  if (!$('endDate').value) $('endDate').value = toInputValue(addMonths(parseDate(s), 12));
});

document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const s = $('startDate').value;
    if (!s) return alertMsg('Сначала укажите дату начала службы');
    const months = Number(chip.dataset.months);
    $('endDate').value = toInputValue(addMonths(parseDate(s), months));
    tapHaptic();
  });
});

$('saveBtn').addEventListener('click', () => {
  const s = $('startDate').value, e = $('endDate').value;
  if (!s || !e) return alertMsg('Укажите обе даты');
  if (parseDate(e) <= parseDate(s)) return alertMsg('Дата увольнения должна быть позже начала службы');

  startDate = parseDate(s);
  endDate = parseDate(e);
  store.set('dmb_start', s);
  store.set('dmb_end', e);
  celebrated = false;
  haptic('success');
  const bb = backButton();
  if (bb) { bb.hide(); bb.offClick(cancelEdit); }
  showMain();
});

$('cancelBtn').addEventListener('click', cancelEdit);
$('editBtn').addEventListener('click', () => { tapHaptic(); showSetup(true); });

$('quotePanel').addEventListener('click', () => {
  let idx;
  do { idx = Math.floor(Math.random() * QUOTES.length); } while (idx === quoteIdx);
  setQuote(idx);
  tapHaptic();
});

$('tagScene').addEventListener('click', () => {
  tapHaptic();
  const swing = $('tagSwing');
  swing.classList.remove('swing');
  void swing.offsetWidth;
  swing.classList.add('swing');
  if (finished) launchConfetti();
});
$('tagSwing').addEventListener('animationend', () => $('tagSwing').classList.remove('swing'));

$('vkBtn').addEventListener('click', e => {
  if (inTG && TG.openLink) {
    e.preventDefault();
    TG.openLink(VK_LINK);
  } else if (MAX && MAX.openLink) {
    e.preventDefault();
    MAX.openLink(VK_LINK);
  }
});

$('shareBtn').addEventListener('click', () => {
  const now = new Date();
  const left = Math.max(0, Math.ceil((endDate - now) / DAY));
  const percent = Math.max(0, Math.min(100, (now - startDate) / (endDate - startDate) * 100));
  const text = left > 0
    ? `Сводка по сроку службы: пройдено ${fmtPercent(percent)}, до увольнения в запас ${left} ${plural(left, ['день', 'дня', 'дней'])}.`
    : 'Срок службы исполнен. Уволен в запас!';
  tapHaptic();
  if (inTG && TG.openTelegramLink) {
    const url = 'https://t.me/share/url?url=' + encodeURIComponent(APP_LINK_TG) + '&text=' + encodeURIComponent(text);
    TG.openTelegramLink(url);
  } else if (MAX && MAX.shareMaxContent) {
    MAX.shareMaxContent({ text, link: APP_LINK_MAX }).catch(() => {
      if (MAX.shareContent) MAX.shareContent({ text, link: APP_LINK_MAX }).catch(() => {});
    });
  } else {
    const url = 'https://t.me/share/url?url=' + encodeURIComponent(APP_LINK_TG) + '&text=' + encodeURIComponent(text);
    window.open(url, '_blank');
  }
});

// ---------- Старт ----------
(async function init() {
  await detectPlatform();
  try {
    const user = inTG
      ? (TG.initDataUnsafe && TG.initDataUnsafe.user)
      : (MAX && MAX.initDataUnsafe && MAX.initDataUnsafe.user);
    if (user && user.first_name) {
      userName = user.first_name + (user.last_name ? ' ' + user.last_name : '');
      $('operator').textContent = 'ВОЕННОСЛУЖАЩИЙ: ' + userName.toUpperCase();
    }
  } catch (e) {}

  const note = $('storageNote');
  if (note) {
    if (env() === 'max') note.textContent = 'Сведения хранятся в вашем аккаунте MAX (хранилище устройства) и не передаются третьим лицам.';
    else if (env() === 'tg') note.textContent = 'Сведения хранятся в вашем аккаунте Telegram (CloudStorage) и не передаются третьим лицам.';
    else note.textContent = 'Сведения хранятся локально в этом браузере и не передаются третьим лицам.';
  }

  const s = await store.get('dmb_start');
  const e = await store.get('dmb_end');
  if (s && e) {
    startDate = parseDate(s);
    endDate = parseDate(e);
    showMain();
  } else {
    showSetup(false);
  }
})();
