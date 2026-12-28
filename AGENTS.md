# Админка переписки

## Стек и структура

React, TypeScript, Vite и npm. Production-размещение — Render Static Site из ветки `week4`.

- `src/App.tsx` — список диалогов, переписка, пагинация, состояния загрузки и ошибок, отображение фото и переключение темы.
- `src/use-api-request.ts` — загрузка, отмена и повтор запроса. Диалоги и сообщения хранят результаты в отдельных экземплярах хука.
- `src/api/admin-api.ts` — типы ответов, `getDialogs`, `getMessages` и обработка HTTP-ошибок.
- `src/App.css` и `src/index.css` — стили экрана, темы и адаптивная раскладка.

## Работа с API

Запросы к Supabase выполняй через `src/api/admin-api.ts`. Сохраняй идентификаторы Telegram строками. При выборе диалога сбрасывай страницу на первую. Размер страницы приходит в ответе API.

[Контракт API бэкенда](https://github.com/hesse1/supabase-bot-project/blob/week4/docs/api/admin-api.md)

## Отображение сообщений

- Распознавай маркер `[фото]` только в сообщениях с ролью `assistant`. Для роли `user` выводи исходный текст.
- В общей ленте показывай имя диалога и `@username`, если он есть. При совпадении полной подписи добавляй `chatId` ко всем совпавшим подписям.

## Запуск и проверка

```bash
npm ci
npm run dev
npm run lint
npm run build
```

`npm run build` проверяет TypeScript и собирает сайт в `dist`.

## Окружение и Render

- `VITE_API_BASE_URL` — базовый адрес Edge Functions, включая `/functions/v1`.
- Локально задай его в `.env.local` как `http://127.0.0.1:54321/functions/v1`.
- На Render задай `https://<project-ref>.supabase.co/functions/v1` в переменных окружения. Команда сборки — `npm ci && npm run build`, каталог публикации — `dist`.
- В Git храни `.env.example` с пустым значением. Браузер вызывает API без ключей и токенов.
