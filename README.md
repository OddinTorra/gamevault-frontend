# GameVault

Веб-приложение для управления персональной коллекцией видеоигр.

Лабораторная работа 7  разработка интерфейса для сервера.

## Веб-приложение

https://oddintorra.github.io/gamevault-frontend/

## Возможности

- Добавление, редактирование и удаление игр.
- Поиск и фильтрация коллекции.
- Отслеживание статуса прохождения.
- Расчёт статистики и среднего рейтинга.
- Настройка адреса REST API с сохранением в localStorage.

## Запуск backend

Docker-образ сервера из лабораторной работы 6:

    ghcr.io/oddintorra/gamevault-backend:latest

Запустите Docker на компьютере, с которого открывается браузер:

    docker pull ghcr.io/oddintorra/gamevault-backend:latest
    docker run --rm -p 127.0.0.1:3001:3000 ghcr.io/oddintorra/gamevault-backend:latest

Откройте веб-приложение и укажите адрес REST API:

    http://127.0.0.1:3001

Нажмите Сохранить и подключиться.

## Технологии

- React
- JavaScript
- Node.js и npm
- Vite
- Vitest
- ESLint
- REST API
- GitHub Actions
- GitHub Pages

## Локальная разработка

    npm ci
    npm run dev

## Проверки и сборка

    npm test
    npm run lint
    npm run build

## CI/CD

GitHub Actions выполняет автоматическое тестирование,
проверку кода и production-сборку приложения.
При обновлении основной ветки приложение автоматически
публикуется на GitHub Pages.

CI checks run on pull requests to main.
