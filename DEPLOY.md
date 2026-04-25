# 🚀 Инструкция по развёртыванию Kùzu SaaS

> **Бюджет:** $5/mo на VPS  
> **Время развёртывания:** ~10 минут

---

## 📋 Минимальные требования

| Ресурс | Минимум | Рекомендуется |
|--------|---------|---------------|
| CPU | 1 vCPU | 2 vCPU |
| RAM | 512 MB | 1 GB |
| Диск | 5 GB | 20 GB |
| ОС | Linux x64 | Ubuntu 22.04 |
| Docker | 24+ | 24+ |

## 🎯 Вариант 1: Docker (Рекомендуется)

### 1. Установка Docker

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Выйти и зайти заново (или newgrp docker)
```

### 2. Клонирование и запуск

```bash
git clone https://github.com/YOUR_USER/kuzu-saas.git
cd kuzu-saas

# Установить API ключ
export API_KEY="$(openssl rand -hex 32)"

# Запустить
docker-compose up -d

# Проверить
curl -H "Authorization: Bearer $API_KEY" http://localhost:3000/health
```

### 3. (Опционально) Reverse Proxy с Caddy

```bash
# Раскомментировать Caddy в docker-compose.yml
docker-compose --profile proxy up -d
```

### 4. Настройка домена (Caddy auto-TLS)

Раскомментируйте секцию домена в `Caddyfile` и замените `your-domain.com`:

```caddyfile
your-domain.com {
    reverse_proxy kuzu-saas:3000
    encode gzip
}
```

> **Caddy автоматически получит SSL-сертификат через Let's Encrypt!**

---

## 🖥 Вариант 2: Прямая установка на Linux

### 1. Системные зависимости

```bash
# Node.js 20+
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt install -y nodejs build-essential cmake python3

# Проверка
node --version  # >= 20
npm --version
```

### 2. Установка

```bash
git clone https://github.com/YOUR_USER/kuzu-saas.git
cd kuzu-saas
cp .env.example .env
nano .env  # Настроить API_KEY и лимиты

npm install --production
npm start
```

### 3. PM2 для production

```bash
npm install -g pm2
pm2 start src/server.js --name kuzu-saas
pm2 save
pm2 startup  # Автозапуск при перезагрузке
```

---

## 🔐 Безопасность

### Firewall (UFW)

```bash
sudo ufw allow 22/tcp        # SSH
sudo ufw allow 80/tcp        # HTTP
sudo ufw allow 443/tcp       # HTTPS
sudo ufw allow 3000/tcp      # API (только если без reverse proxy)
sudo ufw enable
```

### Регулярные обновления

```bash
# Через Docker Watchtower (автоматически)
docker run -d \
  --name watchtower \
  -v /var/run/docker.sock:/var/run/docker.sock \
  containrrr/watchtower \
  --interval 86400  # Раз в сутки
```

---

## 📊 Мониторинг

```bash
# Логи Docker
docker logs -f kuzu-saas

# Метрики API
curl -H "Authorization: Bearer $API_KEY" http://localhost:3000/api/stats

# Health check
curl http://localhost:3000/health
```

---

## 🐛 Отладка

```bash
# Проверить что сервер отвечает
curl -v http://localhost:3000/health

# Проверить SQLite метаданные
docker exec -it kuzu-saas sqlite3 /data/metadata.db "SELECT * FROM databases;"

# Сбросить всё
docker-compose down -v && docker-compose up -d
```

---

## 💰 Пример стоимости ($5 VPS)

| Провайдер | Цена | Спецификация |
|-----------|------|--------------|
| **Hetzner** CX22 | €3.99/мес | 2 vCPU, 4GB RAM, 40GB SSD |
| **DigitalOcean** Basic | $6/мес | 1 vCPU, 1GB RAM, 25GB SSD |
| **Vultr** Regular Cloud | $6/мес | 1 vCPU, 1GB RAM, 25GB SSD |
| **Oracle Cloud** Always Free | $0 | 4 ARM OCPU, 24GB RAM, 200GB |

> 💡 **Рекомендация:** Hetzner CX22 — лучший вариант по цене/качеству.
> Oracle Cloud Always Free подойдёт для полноценного production с натяжкой.

---

## ✅ Чеклист перед production

- [ ] Сгенерирован надёжный API_KEY (`openssl rand -hex 32`)
- [ ] Настроен reverse proxy (Caddy/Nginx)
- [ ] Включён SSL/TLS (auto через Caddy)
- [ ] Настроен firewall (только 80, 443, 22 порты)
- [ ] Настроена автоматическая перезагрузка (Docker restart/PM2)
- [ ] Создан бэкап данных (cron + rsync/S3)
- [ ] Ограничен доступ по IP (Cloudflare/UFW)
- [ ] Мониторинг через health endpoint