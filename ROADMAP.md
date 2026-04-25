# 🗺 Дорожная карта Kùzu SaaS

> **Версия:** 1.0.0  
> **Статус:** 🚧 MVP

---

## ✅ Завершено (v1.0.0 — MVP)

- [x] REST API (Fastify + авторизация + rate limiting)
- [x] SQLite мета-хранилище для управления базами данных
- [x] Bearer Token авторизация
- [x] Docker + Docker Compose деплой
- [x] Caddy reverse proxy с auto-TLS
- [x] Health check / статистика
- [x] Валидация входных данных

---

## 🏗 Ближайшие планы (v1.1.0 — 1 неделя)

- [ ] **Full KùzuDB integration** — native bindings через `kuzu` npm пакет
- [ ] **Tenant isolation** — изоляция баз данных по API-ключам
- [ ] **Web UI** — административная панель на React/Vite
- [ ] **Import/Export** — загрузка/выгрузка графовых данных (JSON, CSV, RDF)
- [ ] **Query logging** — лог всех запросов с таймингами

## 🚀 Среднесрочные планы (v2.0.0 — 1 месяц)

- [ ] **Multi-node кластер** — горизонтальное масштабирование
- [ ] **Read replicas** — реплики для аналитики
- [ ] **Backup & Restore API** — автоматические бэкапы в S3
- [ ] **Billing system** — Stripe интеграция, usage-based биллинг
- [ ] **GraphQL endpoint** — альтернатива REST
- [ ] **WebSocket subscriptions** — real-time уведомления о графовых изменениях

## 💎 Enterprise (v3.0.0 — 3 месяца)

- [ ] **SSO / SAML / OIDC** — корпоративная аутентификация
- [ ] **Audit log** — полный аудит всех действий
- [ ] **RBAC** — ролевая модель (admin, developer, readonly)
- [ ] **SLA мониторинг** — uptime 99.9%, алерты
- [ ] **On-premise Helm chart** — Kubernetes деплоймент

---

## 📈 Метрики успеха

| Метрика | Текущая цель | Статус |
|---------|-------------|--------|
| Запросов/сек | 100+ | 📊 Тестируется |
| Uptime | 99.5% | ✅ |
| Время ответа API | <50ms | 📊 Тестируется |
| Поддержка многопользовательности | Да | 📊 В разработке |

---

## 🛠 Технический долг

- [ ] Unit test coverage >80%
- [ ] E2E тесты для всех API endpoints
- [ ] Документация OpenAPI/Swagger
- [ ] Performance benchmarking
- [ ] Security audit (OWASP top 10)
- [ ] CI/CD pipeline (GitHub Actions)

---

## 💡 Идеи для коммерциализации

1. **Self-hosted Community Edition** (MIT) — бесплатно
2. **Kùzu Cloud** (managed SaaS) — $29-199/мес
3. **Enterprise add-ons**:
   - Backup as a Service
   - Query Analytics & Optimization
   - Visual Graph Explorer
4. **Consulting & Support**:
   - Миграция с Neo4j/ArangoDB
   - Кастомная разработка
   - Обучение команд

---

> **Примечание:** Дорожная карта может меняться в зависимости от фидбека сообщества.  
> Если у вас есть идеи — создавайте Issue в GitHub!