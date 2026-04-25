# Kùzu SaaS — Self-Hosted Graph Database as a Service

<p align="center">
  <img src="https://kuzudb.com/img/kuzu-logo.svg" alt="Kùzu Logo" width="200"/>
</p>

<p align="center">
  <b>Быстрый, колоночный, встраиваемый графовый движок</b><br/>
  <i>На базе <a href="https://github.com/kuzudb/kuzu">KùzuDB</a> — Open Source MIT</i>
</p>

---

## 🚀 О проекте

**Kùzu SaaS** — production-ready REST API-обёртка над KùzuDB, которая позволяет:
- Развёртывать графовую базу данных в один клик (Docker)
- Управлять базами данных через REST API (CRUD, Cypher-запросы)
- Встраивать в микросервисную архитектуру
- Масштабироваться горизонтально

## 📦 Быстрый старт

```bash
# 1. Клонировать
git clone https://github.com/YOUR_USER/kuzu-saas.git
cd kuzu-saas

# 2. Запустить
docker-compose up -d

# 3. Проверить
curl http://localhost:3000/health
```

## 🔧 Архитектура

```
┌─────────────┐    ┌──────────────┐    ┌──────────┐
│  Клиент     │───▶│  REST API    │───▶│ KùzuDB   │
│  (HTTP)     │◀───│  (Fastify)   │◀───│ (Embed)  │
└─────────────┘    └──────────────┘    └──────────┘
                           │
                    ┌──────┴──────┐
                    │   SQLite     │
                    │  (метаданные)│
                    └─────────────┘
```

## 📋 API Endpoints

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/health` | Health check |
| POST | `/api/databases` | Создать БД |
| GET | `/api/databases` | Список БД |
| DELETE | `/api/databases/:id` | Удалить БД |
| POST | `/api/query` | Выполнить Cypher-запрос |
| GET | `/api/stats` | Статистика использования |

## 🛡 Безопасность

- API Key авторизация (Bearer Token)
- Rate Limiting (100 req/min)
- Изоляция баз данных по tenant'ам
- Read-only режим для аналитики
- Input validation (Cypher injection protection)

## 📈 Монетизация (Open Core)

| Tier | Цена | Лимиты |
|------|------|--------|
| **Community** | Бесплатно | 1 БД, 100MB, 1000 запросов/день |
| **Pro** | $29/мес | 10 БД, 10GB, безлимит |
| **Enterprise** | $199/мес | Неограниченно, SLA, поддержка |

## 🐳 Docker

```bash
# Сборка
docker build -t kuzu-saas .

# Запуск
docker run -d \
  -p 3000:3000 \
  -v kuzu-data:/data \
  -e API_KEY=your-secret-key \
  -e MAX_DATABASES=10 \
  kuzu-saas
```

## 📄 Лицензия

- **KùzuDB**: MIT License
- **Kùzu SaaS API**: MIT License
- **Enterprise фичи**: Проприетарная

---

<p align="center">
  <i>Built with ❤️ on top of <a href="https://github.com/kuzudb/kuzu">KùzuDB</a></i>
</p>