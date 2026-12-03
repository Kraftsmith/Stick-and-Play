# Сервер Stick & Play

Аккаунт родителя и облачная копия прогресса. Что и зачем — в [Specs/features/cloud-sync.md](../Specs/features/cloud-sync.md); здесь — как это запустить и развернуть.

## Что где лежит

| Путь | Что это |
|---|---|
| `api/` (корень репозитория) | Функции Vercel. Файлы с `_` в начале — общий код, снаружи не видны |
| `api/_auth.js` | Вход: Better Auth, e-mail и пароль, сброс пароля кодом из письма |
| `api/_db.js`, `api/_http.js` | База (Neon по HTTP); JSON-ответы, CORS, проверка сессии |
| `api/auth.js` | `/api/auth/*` — обработчик Better Auth (путь приходит через rewrite из `vercel.json`) |
| `api/config.js` | `GET /api/config` — какие способы входа включены |
| `api/profiles/index.js`, `api/profiles/[id].js` | Профили: список, запись с проверкой версии, удаление |
| `api/account/delete.js` | Удаление аккаунта (пароль проверяется, если передан) |
| `api/account/sessions.js` | Где выполнен вход; выход на остальных ([account.md](../Specs/features/account.md) 3.6) |
| `api/purge.js`, `api/_purge.js` | Раз в день: удалённые больше 30 дней назад дети, истёкшие сессии и коды. Закрытая функция по расписанию (`vercel.json`, Vercel Schedules) |
| `api/premium.js`, `api/redeem.js` | Премиум, выданный сервером, и промокод ([subscription.md](../Specs/features/subscription.md) 5, 6) |
| `server/auth.sql` | Таблицы входа Better Auth (сгенерированы его CLI) |
| `server/schema.sql` | Таблицы приложения: `profiles`, `promo_codes`, `promo_redemptions`, `premium_grants` |
| `server/promo.mjs` | Промокоды: создать, посмотреть, закрыть (`list`, `add`, `off`) |
| `api/_admin.js`, `api/admin/lines.js`, `api/admin/marks.js` | Админка `/admin/`: реплики и отметки «звучит не так» ([admin.md](../Specs/features/admin.md)); только для адресов из `ADMIN_EMAILS` |
| `api/_voicelines.js` | Все реплики и как они записаны; пишет `app/voice.js` при каждом запуске, руками не править |
| `server/apply.mjs` | Применяет обе схемы к базе |
| `server/dev.mjs` | Локальный сервер: сайт, игра и те же функции |
| `package.json`, `vercel.json` (корень) | Зависимости сервера; регион `fra1`, сборка, rewrite для входа |

Код приложения, который ходит на сервер: `web/js/cloud.js` (синхронизация), `web/js/doc.js` (документ профиля и слияние), `web/js/account.js` (экраны).

## Переменные окружения

Все — в проекте Vercel `stick-and-play` (Settings → Environment Variables). В репозитории и в приложении их нет.

| Переменная | Откуда | Статус |
|---|---|---|
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` и другие `PG*` | Интеграция Neon (Vercel Marketplace), ставит сама; сервер читает их только в Production (ветка `main`) | Есть, все окружения |
| `DATABASE_URL_DEV` | Ветка `dev` в Neon (2026-11-15) | Preview, Development, `.env.local` |
| `BETTER_AUTH_SECRET` | Случайная строка, свой для каждого окружения | Есть, все окружения |
| `BETTER_AUTH_URL` | `https://stickandplay.kids` | Есть, только Production |
| `RESEND_API_KEY` | Ключ Resend (аккаунт Resend владельца, домен `stickandplay.kids` подтверждён 2026-11-15) | **Нет** — см. «Что осталось» |
| `EMAIL_FROM` | Необязательная; по умолчанию `Stick & Play <login@stickandplay.kids>` | — |
| `ADMIN_EMAILS` | Адреса аккаунтов с доступом к `/admin/`, через запятую; адрес должен быть подтверждён кодом ([admin.md](../Specs/features/admin.md) 2). Действует со следующего развёртывания | **Нет** (2026-12-03) |

Вход по e-mail и паролю включается сам, когда есть ключ Resend: без писем нельзя восстановить пароль. Пока ключа в Production нет, `GET /api/config` отдаёт пустой список, и приложение не показывает ни блок «Аккаунт», ни строку «Уже есть аккаунт?». Google и Apple убраны 2026-11-15 (решение владельца).

Только для своего компьютера (в `.env.local` не нужны, задаются при запуске):
- `AUTH_RATE_LIMIT=off` — выключить лимит попыток входа: локально все запросы идут с одного адреса;
- `AUTH_DEV_CODES=on` — печатать код сброса пароля в консоль сервера, даже если ключ Resend есть;
- `ADMIN_EMAILS=<тестовый адрес>` — проверить `/admin/` с тестовым аккаунтом на ветке `dev` (код подтверждения адреса печатается в консоль вместе с `AUTH_DEV_CODES=on`).

## Локальный запуск

```
npm install
vercel env pull .env.local          # переменные окружения Development
node --env-file=.env.local server/dev.mjs
```

Открывается `http://localhost:3210/` (сайт), `http://localhost:3210/play/` (игра), `/api/` — функции. Без ключа Resend код сброса пароля печатается в консоль сервера: `[dev] forget-password code for …`.

`vercel dev` делает то же самое, но на Windows требует права на создание символических ссылок (режим разработчика), поэтому есть `server/dev.mjs`.

## База

Neon Postgres, регион Франкфурт, подключена к проекту через Vercel Marketplace (ресурс `stick-and-play-db`, бесплатный тариф).

Применить схему (к базе из `DATABASE_URL`):

```
node --env-file=.env.local server/apply.mjs
```

Таблицы входа создаются один раз; `schema.sql` можно применять повторно. Если меняется настройка Better Auth (новый плагин, новое поле), таблицы входа обновляются так:

```
npx @better-auth/cli generate --config api/_auth.js --output server/auth.sql
```

и разницу нужно применить к базе вручную.

**Две ветки Neon (2026-11-15).** `main` — база рабочего сайта: её адрес `DATABASE_URL` ставит интеграция Neon, и сервер читает его только в Production. `dev` — для Preview, Development и своего компьютера: адрес в переменной `DATABASE_URL_DEV` (в Vercel для Preview и Development, локально в `.env.local`). Ветка создана в консоли Neon «только схема», без данных: настоящих аккаунтов родителей в ней нет, промокодов тоже. Вне Production сервер без `DATABASE_URL_DEV` не запускается и на `main` не переключается (`api/_db.js`). Схема: `server/apply.mjs` применяет к `dev`, к рабочей базе — с ключом `--production`.

Интеграция Neon по-прежнему подключена ко всем трём окружениям (отвязать её от Preview и Development можно только в настройках ресурса в Vercel); её `DATABASE_URL` вне Production просто не читается. Консоль Neon открывается через Vercel: `vercel integration open neon stick-and-play-db`.

## Развёртывание

**Порядок для 0.7.0 (account.md):** сначала схема в `main` (`server/apply.mjs --production`), потом выкладка: новый сервер читает колонки `name` и `avatar`, старый их не замечает. После выкладки: `vercel schedules list` показывает `purge`, `vercel schedules invoke purge` запускает её один раз.

Репозиторий подключён к проекту Vercel: пуш в `main` выкладывает Production (`https://stickandplay.kids`), пуш в другую ветку — Preview. Вручную: `vercel deploy` (Preview) и `vercel deploy --prod`.

Проверка после выкладки:

```
curl https://stickandplay.kids/api/config        # {"providers":[...]}
curl -i https://stickandplay.kids/api/profiles   # 401 без входа
```

## Что осталось

1. **Resend.** Домен `stickandplay.kids` подтверждён 2026-11-15 (DNS-записи в Namecheap). Осталось положить ключ в переменную `RESEND_API_KEY` в Vercel (Production и Preview) и выложить заново.
2. **RevenueCat**: покупки в магазинах и вызов «delete subscriber» при удалении аккаунта (TASKS 3.1, 3.2, 3.12). Промокод (`POST /api/redeem`) сделан 2026-11-14 и от RevenueCat не зависит.
