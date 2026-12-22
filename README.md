# Kremen_mini_app

Telegram Mini App для @kremen_barbershop_app, Санкт-Петербург.
Открывайте через кнопку бота. Статическая сборка размещена на https://app8811346423.tgcloud.ai/

- src и public — React, Vite и материалы интерфейса.
- tgcloud — команда /start, каталог и свободное время YCLIENTS. Последний загруженный каталог хранится в KV. Время запрашивается при открытии расписания.
- server — локальная версия API. Для разработки задайте YCLIENTS_PARTNER_TOKEN и YCLIENTS_BRANCH_ID в .env.
- Облачный партнёрский ключ хранится в приватном KV проекта под именем yclients. Не публикуйте его в Git.

Node 24. Установите зависимости через npm ci. Проверки — npm test и npm run build.
Для обновления облака выполните npx tgcloud login, npx tgcloud fetch, npx tgcloud status и npm run deploy.
