(function prepare(init) {
  const html = document.documentElement;
  function get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  const system = matchMedia('(prefers-color-scheme: light)');
  const storedTheme = get('supa-theme');
  const automatic = !['light','dark'].includes(storedTheme);
  html.dataset.theme = automatic ? (system.matches ? 'light' : 'dark') : storedTheme;
  document.addEventListener('DOMContentLoaded', ()=>init(html,get,system,automatic), {once:true});
})(function init(html,get,system,automatic) {
  function save(key, value) {
    try { localStorage.setItem(key,value); }
    catch { showToast('Настройка действует до перезагрузки'); }
  }
  const toggle = document.getElementById('themeToggle');
  function applyTheme(theme) {
    html.dataset.theme = theme;
    const dark = theme === 'dark';
    document.getElementById('themeIcon').textContent = dark ? 'light_mode' : 'dark_mode';
    toggle.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
    toggle.setAttribute('aria-label',toggle.title);
  }
  applyTheme(html.dataset.theme);
  toggle.hidden = false;
  system.addEventListener('change',()=>{ if (automatic) applyTheme(system.matches ? 'light' : 'dark'); });
  toggle.addEventListener('click', () => {
    automatic = false;
    const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    save('supa-theme', next);
  });

  // Toast
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  let toastTimer = null;
  function showToast(msg) {
    toastText.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  const find = id => document.getElementById(id);
  const services = find('services');
  const query = find('query');
  const cards = [...services.children];
  const filters = [...find('filters').children];
  const pinKey = 'supa-pins-v1';
  const pins = new Set();
  try {
    const stored = JSON.parse(get(pinKey));
    if (Array.isArray(stored)) for (const card of cards) {
      if (stored.includes(card.dataset.host)) pins.add(card.dataset.host);
    }
  } catch { /* Повреждённая настройка не должна скрывать каталог. */ }
  const normalize = s => s.toLowerCase().replaceAll('ё','е').trim();
  const index = new Map(cards.map(card => [card,normalize([
    card.dataset.host,card.dataset.group,card.dataset.keys,card.querySelector('.name').textContent,
    card.querySelector('.proj-desc').textContent
  ].join(' '))]));
  let group = 'Все';
  function filter() {
    const terms = normalize(query.value).split(/\s+/);
    let matches = 0;
    for (const card of cards) {
      card.hidden = (group !== 'Все' && group !== card.dataset.group)
        || !terms.every(term => index.get(card).includes(term));
      if (!card.hidden) matches++;
    }
    filters.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.textContent===group)));
    find('count').textContent = `${matches} из ${cards.length}`;
    find('empty').hidden = matches !== 0;
  }
  function sortCards() {
    const rank = card => Number(pins.has(card.dataset.host));
    for (const card of [...cards].sort((a,b)=>rank(b)-rank(a))) {
      const pinned = !!rank(card);
      const button = card.querySelector('.pin');
      button.hidden = false;
      button.setAttribute('aria-pressed',String(pinned));
      button.title = pinned ? 'Открепить' : 'Закрепить в начале списка';
      button.setAttribute('aria-label',`${button.title}: ${card.querySelector('.name').textContent}`);
      services.append(card);
    }
  }
  for (const card of cards) {
    const host = card.dataset.host;
    const pin = card.querySelector('.pin');
    pin.onclick = event => {
      if (pins.has(host)) pins.delete(host); else pins.add(host);
      sortCards();
      pin.focus({preventScroll:event.detail!==0});
      showToast(pins.has(host) ? 'Закреплено в начале списка' : 'Откреплено');
      save(pinKey,JSON.stringify([...pins]));
    };
  }
  filters.forEach(btn => btn.onclick = () => {group=btn.textContent; filter();});
  query.oninput = filter;
  find('reset').onclick = () => {group='Все'; query.value=''; filter(); query.focus();};
  document.addEventListener('keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    if (e.key==='/' && e.target!==query) {e.preventDefault(); query.focus();}
    if (e.key==='Escape' && e.target===query) {e.preventDefault(); query.value='';filter();}
    if (e.key==='Enter' && e.target===query) services.querySelector('.service:not([hidden]) a')?.click();
  });
  sortCards();
  filter();
  find('controls').hidden=false;

  const labels = {up:'Доступен',down:'Недоступен',maintenance:'Обслуживание',pending:'Проверяется'};
  let busy = false;
  async function refresh() {
    if (busy || document.hidden) return;
    busy=true;
    let states = {};
    try {
      const res = await fetch('/api/status',{signal:AbortSignal.timeout(6500)});
      if (res.ok) states = await res.json();
    } catch { /* При потере связи сбрасываем старые отметки. */ }
    let online=0, known=0;
    for (const card of cards) {
      const beat = states?.[card.dataset.host];
      const state = beat && Date.now()-beat.time<=180000 && Object.hasOwn(labels,beat.state) ? beat.state : 'unknown';
      if (state==='up') online++;
      if (state!=='unknown') known++;
      const mark=card.querySelector('.health');
      mark.hidden=false;
      mark.dataset.state=state;
      mark.textContent=labels[state] || 'Нет данных';
      mark.title=state==='unknown' ? 'Нет свежей проверки' : `${beat.source} · ${new Date(beat.time).toLocaleTimeString('ru')}`;
    }
    find('summary').textContent=known ? `Доступно ${online} из ${known} проверенных` : 'Статус сервисов';
    busy=false;
  }
  refresh();
  setInterval(refresh,60000);
  document.addEventListener('visibilitychange',refresh);
});
