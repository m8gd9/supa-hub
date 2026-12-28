# supa-hub

Каталог личных сервисов supa.dog и минимальный фронтенд для Cobalt.

## Что внутри

- `apps/home` — статическая главная с каталогом сервисов, поиском, фильтрами и статусами.
- `apps/cobalt` — веб-интерфейс Cobalt (отдельный upstream-проект: https://github.com/imputnet/cobalt, AGPL-3.0).
- `server` — раздача статики, прокси `/api/cobalt`, выдача временных ссылок на скачивание и `/api/status`.
- `tests/status.test.js` — тест формирования статусов.

## Запуск

Требуется Node.js 20.19+.

```bash
npm start                 # главная и Cobalt на localhost
npm run status            # отдельный HTTP-эндпоинт /api/status
npm test
npm run build             # сборка статики в .local/release
```

## Настройки

Все параметры читаются из окружения (`server/config.js`):

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `HOME_PORT`, `COBALT_PORT`, `STATUS_PORT`, `MEDIA_PORT`, `GATEWAY_PORT` | `3191`–`3196` | Порты локальных серверов |
| `BIND_HOST` | `127.0.0.1` | Интерфейс прослушивания |
| `COBALT_API_URL` | `http://127.0.0.1:9000` | Адрес API Cobalt |
| `COBALT_PUBLIC_ORIGIN` | `https://cobalt.supa.dog` | Публичный origin Cobalt для проверки Origin и ссылок `/tunnel` |
| `COBALT_GATEWAY_HOST` | `cobalt.supa.dog` | Host для режима `--gateway` |
| `STATUS_TARGETS` | `[]` | JSON-массив проверок: `[{"host":"music.supa.dog","url":"https://music.supa.dog/health","mode":"health"}]` |

Пример:

```bash
export COBALT_API_URL=http://127.0.0.1:9000
export COBALT_PUBLIC_ORIGIN=https://cobalt.supa.dog
export STATUS_TARGETS='[{"host":"music.supa.dog","url":"https://music.supa.dog/health","mode":"health"}]'
npm start
```

Без `STATUS_TARGETS` статусы не опрашиваются, а `/api/status` возвращает `{}`.

## Каталог

Список сервисов лежит в `server/catalog.json`, шаблон главной — в `apps/home/index.html`.
Cobalt в этом репозитории не изменяется; его лицензия и исходники доступны в отдельном репозитории `m8gd9/cobalt`.
