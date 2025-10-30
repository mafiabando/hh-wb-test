# Сервис сбора и обновления тарифов Wildberries

Автоматизированный сервис для регулярного получения информации о тарифах коробов Wildberries и сохранения их в PostgreSQL с последующим обновлением Google Sheets таблиц.

## 🎯 Функциональность

- **Ежечасное получение тарифов** с API Wildberries
- **Автоматическое сохранение** данных в PostgreSQL
- **Обновление Google Sheets** с отсортированными данными
- **Docker композиция** для простого запуска
- **CLI инструменты** для управления

## 📋 Требования

- Docker и Docker Compose
- WB API токен (получить на HH.ru)
- Google Service Account credentials (для Google Sheets)

## 🚀 Быстрый запуск

### 1. Клонирование и настройка

```bash
git clone <repository-url>
cd btlz-wb-test
```

### 2. Настройка переменных окружения

Скопируйте пример конфигурации:
```bash
cp example.env .env
```

Отредактируйте `.env` файл:
```env
# База данных (оставить как есть для тестирования)
POSTGRES_PORT=5432
POSTGRES_DB=postgres
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

APP_PORT=5000

# WB API Token (заменить на реальный)
WB_API_TOKEN=your_actual_wb_api_token_here

# Путь к Google Service Account credentials
GOOGLE_CREDENTIALS_PATH=./google-credentials.json
```

### 3. Настройка Google Sheets API

1. Создайте проект в [Google Cloud Console](https://console.cloud.google.com/)
2. Включите Google Sheets API
3. Создайте Service Account и скачайте JSON ключ
4. Переименуйте файл в `google-credentials.json` и поместите в корень проекта
5. Поделитесь доступом к вашим Google Sheets с email Service Account

Пример структуры `google-credentials.json`:
```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n",
  "client_email": "your-service-account@your-project.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
}
```

### 4. Запуск приложения

```bash
docker compose up --build
```

## 📊 Управление Google Sheets

### Добавление новой таблицы

```bash
# В режиме разработки
npm run sheets:dev add "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"

# В продакшене (после сборки)
npm run sheets add "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
```

### Просмотр всех зарегистрированных таблиц

```bash
npm run sheets:dev list
```

### Удаление таблицы

```bash
npm run sheets:dev remove "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
```

### Ручное обновление всех таблиц

```bash
# Обновить данными за сегодня
npm run sheets:dev update

# Обновить данными за конкретную дату
npm run sheets:dev update --date 2024-03-01
```

## ⏰ Расписание выполнения

- **Ежечасно** (в 00 минут) - обновление тарифов WB API
- **Ежедневно** (в 02:00) - обновление Google Sheets данными за вчера
- **Каждые 4 часа** - обновление Google Sheets текущими данными

## 🗄️ Структура базы данных

### Таблица `wb_tariffs`

| Поле | Тип | Описание |
|------|-----|----------|
| id | INTEGER | Первичный ключ |
| date | DATE | Дата тарифов |
| warehouse_name | VARCHAR | Название склада |
| geo_name | VARCHAR | Географическое название |
| box_delivery_base | DECIMAL | Базовая стоимость доставки |
| box_delivery_coeff_expr | DECIMAL | Коэффициент доставки |
| box_delivery_liter | DECIMAL | Стоимость доставки за литр |
| box_delivery_marketplace_base | DECIMAL | Базовая стоимость MP доставки |
| box_delivery_marketplace_coeff_expr | DECIMAL | Коэффициент MP доставки |
| box_delivery_marketplace_liter | DECIMAL | Стоимость MP доставки за литр |
| box_storage_base | DECIMAL | Базовая стоимость хранения |
| box_storage_coeff_expr | DECIMAL | Коэффициент хранения |
| box_storage_liter | DECIMAL | Стоимость хранения за литр |
| created_at | TIMESTAMP | Время создания записи |
| updated_at | TIMESTAMP | Время последнего обновления |

### Таблица `spreadsheets`

| Поле | Тип | Описание |
|------|-----|----------|
| spreadsheet_id | VARCHAR | ID Google Sheets таблицы (первичный ключ) |

## 🛠️ Команды для разработки

```bash
# Запуск в режиме разработки
npm run dev

# Выполнение миграций
npm run knex:dev migrate latest

# Откат миграций
npm run knex:dev migrate rollback

# Создание новой миграции
npm run knex:dev migrate make migration_name

# Сборка проекта
npm run build

# Проверка типов TypeScript
npm run tsc:check
```

## 🐳 Docker команды

```bash
# Полная пересборка и запуск
docker compose up --build --force-recreate

# Запуск в фоне
docker compose up -d

# Просмотр логов
docker compose logs -f app

# Остановка всех контейнеров
docker compose down

# Остановка с удалением volumes
docker compose down -v
```

## 📝 Структура проекта

```
src/
├── app.ts                    # Главный файл приложения
├── cli/                      # CLI инструменты
│   └── sheets-manager.ts     # Управление Google Sheets
├── config/                   # Конфигурация
│   └── env/
│       └── env.ts           # Переменные окружения
├── postgres/                 # База данных
│   ├── knex.ts              # Настройка Knex
│   ├── migrations/          # Миграции БД
│   └── seeds/               # Начальные данные
├── services/                 # Бизнес логика
│   ├── wildberries.service.ts    # Сервис WB API
│   ├── google-sheets.service.ts  # Сервис Google Sheets
│   └── scheduler.service.ts      # Планировщик задач
└── utils/                    # Утилиты
    └── knex.ts              # CLI для Knex
```

## 🔧 Настройка Google Sheets

1. **Создайте Google Sheets таблицу**
2. **Получите ID таблицы** из URL (часть между `/d/` и `/edit`)
3. **Добавьте таблицу в систему**:
   ```bash
   npm run sheets:dev add "ВАШ_SPREADSHEET_ID"
   ```
4. **Дайте доступ Service Account** к таблице (поделиться → добавить email из google-credentials.json)

Данные будут записываться на лист `stocks_coefs` с автоматически созданными заголовками.

## 🚨 Устранение неполадок

### Проблема с подключением к PostgreSQL
```bash
# Проверьте статус контейнеров
docker compose ps

# Проверьте логи PostgreSQL
docker compose logs postgres
```

### Ошибки аутентификации Google Sheets
- Убедитесь, что `google-credentials.json` имеет правильный формат
- Проверьте, что Service Account имеет доступ к таблицам
- Убедитесь, что Google Sheets API включен в проекте

### Ошибки WB API
- Проверьте корректность токена в `.env`
- Убедитесь, что не превышен лимит запросов
- Проверьте формат даты в запросах

## 📊 Мониторинг

Приложение выводит подробные логи в консоль:
- ✅ Успешные операции
- ⚠️ Предупреждения
- ❌ Ошибки с деталями

Следите за логами:
```bash
docker compose logs -f app
```

## 🔒 Безопасность

- Никогда не коммитьте реальные `.env` файлы
- Храните Google credentials в безопасности  
- Используйте минимальные права для Service Account
- Регулярно ротируйте API токены

## 📞 Поддержка

При возникновении проблем:
1. Проверьте логи приложения
2. Убедитесь в корректности всех настроек
3. Проверьте доступность внешних API
4. Убедитесь, что все зависимости установлены

---

**Автор:** lucard17  
**Версия:** 1.0.0  
**Лицензия:** ISC\
Можно использовать как есть или изменять на свой вкус.

Все настройки можно найти в файлах:
- compose.yaml
- dockerfile
- package.json
- tsconfig.json
- src/config/env/env.ts
- src/config/knex/knexfile.ts

## Команды:

Запуск базы данных:
```bash
docker compose up -d --build postgres
```

Для выполнения миграций и сидов не из контейнера:
```bash
npm run knex:dev migrate latest
```

```bash
npm run knex:dev seed run
```
Также можно использовать и остальные команды (`migrate make <name>`,`migrate up`, `migrate down` и т.д.)

Для запуска приложения в режиме разработки:
```bash
npm run dev
```

Запуск проверки самого приложения:
```bash
docker compose up -d --build app
```

Для финальной проверки рекомендую:
```bash
docker compose down --rmi local --volumes
docker compose up --build
```

PS: С наилучшими пожеланиями!
