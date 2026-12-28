'use strict';

const api = '/api/cobalt';
const form = document.querySelector('#downloadForm');
const urlInput = document.querySelector('#url');
const clearButton = document.querySelector('#clear');
const submit = document.querySelector('#submit');
const result = document.querySelector('#result');
const themeButton = document.querySelector('#themeToggle');
const apiInfo = document.querySelector('#apiInfo');
let pending;

function applyTheme(value) {
  const light = value === 'light';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  themeButton.setAttribute('aria-label', light ? 'Включить тёмную тему' : 'Включить светлую тему');
}

function loadTheme() {
  try {
    applyTheme(localStorage.getItem('supa-theme'));
  } catch {
    applyTheme('dark');
  }
}

loadTheme();
themeButton.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem('supa-theme', next);
  } catch {
    // В приватном режиме тема может действовать только до перезагрузки.
  }
});
window.addEventListener('storage', event => {
  if (event.key === 'supa-theme') applyTheme(event.newValue);
});

async function checkApi() {
  try {
    const response = await fetch(api, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    });
    const info = await response.json();
    if (!response.ok || !info?.cobalt?.version) throw new Error();
    apiInfo.textContent = `cobalt ${info.cobalt.version}`;
    if (Array.isArray(info.cobalt.services) && info.cobalt.services.length) {
      const sources = document.querySelector('#sources');
      sources.hidden = false;
      sources.querySelector('p').textContent = info.cobalt.services.join(' · ');
    }
  } catch {
    apiInfo.textContent = 'Версия API недоступна';
  }
}
checkApi();

function httpUrl(value, allowPath = false) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const relative = allowPath && /^\/(?![\\/])/.test(value);
    if (!relative && !/^https?:\/\//i.test(value.trim())) return null;
    const url = new URL(value, relative ? location.origin : undefined);
    if (url.username || url.password || !['https:', 'http:'].includes(url.protocol)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function show(status, title, detail) {
  result.dataset.status = status;
  const heading = document.createElement('strong');
  heading.textContent = title;
  result.replaceChildren(heading);
  if (detail) {
    const note = document.createElement('p');
    note.textContent = detail;
    result.append(note);
  }
}

function addFile(value, label, filename) {
  const href = httpUrl(value, true);
  if (!href) return;
  const link = document.createElement('a');
  link.className = 'file';
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  if (typeof filename === 'string') link.download = filename;
  result.append(link);
}

function showError(data, status) {
  const code = data?.error?.code;
  const messages = {
    'transfer.empty': 'Cobalt не получил данные. Попробуйте другое качество или формат.',
    'transfer.busy': 'Все потоки заняты. Повторите через минуту.',
    'transfer.unavailable': 'Не удалось получить данные файла. Проверьте источник или попробуйте позже.',
    'error.api.link.invalid': 'Проверьте ссылку и попробуйте ещё раз.',
    'error.api.link.unsupported': 'Этот сайт не поддерживается.',
    'error.api.service.unsupported': 'Этот сервис не поддерживается.',
    'error.api.service.disabled': 'Этот сервис отключён.',
    'error.api.fetch.empty': 'В публикации не найдено доступных медиа.',
    'error.api.fetch.fail': 'Источник не ответил. Попробуйте позже.',
    'error.api.content.private': 'Материал закрыт для общего доступа.',
    'error.api.content.unavailable': 'Материал удалён или недоступен.',
    'error.api.rate_exceeded': 'Слишком много запросов. Попробуйте позже.'
  };
  let message = 'Не удалось получить файл. Проверьте доступность материала.';
  if (status === 429) message = messages['error.api.rate_exceeded'];
  else if (status === 401 || status === 403) message = 'Доступ к API ограничен.';
  else if (status >= 500) message = 'Сервис временно недоступен. Попробуйте позже.';
  if (Object.hasOwn(messages, code)) message = messages[code];
  show('error', message);
  if (code === 'transfer.empty' || code === 'transfer.unavailable') {
    addFile(urlInput.value, 'Открыть оригинал у источника');
    result.querySelector('a')?.classList.replace('file','original');
  }
}

function render(data) {
  switch (data?.status) {
    case 'tunnel':
      show('tunnel', data.verified ? 'Файл доступен' : 'Ссылка на скачивание', data.verified ? 'Начните скачивание в течение 45 секунд. Ссылка одноразовая.' : 'Ссылка временная. Доступность файла зависит от источника.');
      addFile(data.url, data.filename || 'Скачать файл', data.filename || '');
      if (data.verified) {
        const download = result.querySelector('a');
        if (download) {
          download.removeAttribute('target');
          const expire = setTimeout(() => {
            if (download.isConnected) show('expired','Ссылка истекла','Нажмите «Получить файл» ещё раз.');
          },45000);
          download.addEventListener('click', () => {
            clearTimeout(expire);
            setTimeout(() => {
              if (download.isConnected) show('started','Скачивание запрошено','Проверьте загрузки браузера. Для повторной загрузки запросите файл заново.');
            },0);
          },{once:true});
        }
      }
      break;
    case 'redirect':
      show('redirect', 'Прямая ссылка', 'Файл откроется у источника. Если он не отвечает, выберите «Через сервер» и повторите запрос.');
      addFile(data.url, 'Открыть файл');
      break;
    case 'picker': {
      show('picker', 'Выберите файл', 'Каждый файл открывается отдельно.');
      const types = { photo: 'Фото', video: 'Видео', gif: 'Анимация', audio: 'Аудио' };
      if (Array.isArray(data.picker)) {
        data.picker.forEach((item, index) => {
          const type = Object.hasOwn(types, item?.type) ? types[item.type] : 'Файл';
          addFile(item?.url, `${type} ${index + 1}`);
        });
      }
      addFile(data.audio, 'Аудиодорожка', data.audioFilename);
      break;
    }
    case 'local-processing':
      show('local-processing', 'Нужна обработка на устройстве',
        'Эта версия не объединяет дорожки и не преобразует файлы в браузере. Попробуйте другой режим.');
      return;
    default:
      show('error', 'Неожиданный ответ API. Попробуйте позже.');
      return;
  }
  if (!result.querySelector('a')) show('error', 'API не вернул доступных ссылок на файлы.');
}

function setBusy(busy) {
  submit.disabled = busy;
  submit.querySelector('span').textContent = busy ? 'Получаем файл…' : 'Получить файл';
  form.setAttribute('aria-busy', String(busy));
}

function resetResult() {
  pending?.abort();
  pending = null;
  setBusy(false);
  result.replaceChildren();
  delete result.dataset.status;
  clearButton.hidden = !urlInput.value;
  paste.hidden = !navigator.clipboard?.readText || !!urlInput.value;
  const audio = form.elements.mode.value === 'audio';
  document.querySelector('#videoOptions').hidden = audio;
  document.querySelector('#audioOptions').hidden = !audio;
}

const paste = document.querySelector('#paste');
const quality = document.querySelector('#quality');
const format = document.querySelector('#format');
for (const select of [quality,format]) {
  const key = `cobalt-${select.id}`;
  try {
    const saved = localStorage.getItem(key);
    if ([...select.options].some(o=>o.value===saved)) select.value = saved;
  } catch { /* Настройки доступны и без сохранения. */ }
  select.onchange = () => {
    try { localStorage.setItem(key,select.value); } catch { /* Только в этой вкладке. */ }
  };
}
paste.onclick = async () => {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    if (!httpUrl(text) || text.length>4096) throw Error();
    urlInput.value=text;
    resetResult();
  } catch { show('error','Вставьте ссылку вручную в поле выше.'); }
  urlInput.focus();
};
resetResult();
form.addEventListener('input', resetResult);
clearButton.addEventListener('click', () => {
  urlInput.value = '';
  resetResult();
  urlInput.focus();
});
window.addEventListener('pagehide', () => {
  urlInput.value = '';
  resetResult();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (pending) return;
  const url = httpUrl(urlInput.value);
  if (!url) {
    show('error', 'Введите полную ссылку, начинающуюся с https:// или http://.');
    urlInput.focus();
    return;
  }
  const controller = new AbortController();
  pending = controller;
  const timeout = setTimeout(() => controller.abort(), 60000);
  setBusy(true);
  result.replaceChildren();
  delete result.dataset.status;
  try {
    const response = await fetch(api, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
      body: JSON.stringify({
        url,
        alwaysProxy: document.querySelector('#proxy').checked,
        downloadMode: form.elements.mode.value,
        ...(form.elements.mode.value==='audio' ? {audioFormat:format.value} : {videoQuality:quality.value}),
        localProcessing: 'disabled'
      })
    });
    const data = await response.json().catch(error => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
    if (pending !== controller) return;
    if (!response.ok || data?.status === 'error') showError(data, response.status);
    else render(data);
  } catch {
    if (pending === controller) {
      show('error', controller.signal.aborted
        ? 'Сервис не ответил за минуту. Попробуйте ещё раз.'
        : 'Не удалось связаться с API. Проверьте соединение.');
    }
  } finally {
    clearTimeout(timeout);
    if (pending === controller) {
      pending = null;
      setBusy(false);
    }
  }
});
