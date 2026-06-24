Отлично! Давайте сделаем это по-взрослому! 🚀

## 1. Подготовка проекта для Docker Hub

Создайте структуру проекта:

```
macos-control/
├── src/
│   └── index.js
├── package.json
├── package-lock.json
├── Dockerfile
├── .dockerignore
└── README.md
```

### .dockerignore
```
node_modules
npm-debug.log
.env
.git
.DS_Store
*.log
```

### Обновленный Dockerfile (мультистейдж для оптимизации)

```dockerfile
# Сборка
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY src/ ./src/

# Финальный образ
FROM node:18-alpine

WORKDIR /app

# Копируем только нужные файлы из сборщика
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src

# Создаем непривилегированного пользователя
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

# Метки для Docker Hub
LABEL org.opencontainers.image.title="macos-control MCP Server"
LABEL org.opencontainers.image.description="MCP server for controlling macOS"
LABEL org.opencontainers.image.version="1.0.0"

CMD ["node", "src/index.js"]
```

## 2. Сборка и пуш в Docker Hub

```bash
# Логинимся в Docker Hub
docker login

# Собираем образ с тегом
docker build -t YOUR_USERNAME/macos-control-mcp:latest .
docker build -t YOUR_USERNAME/macos-control-mcp:1.0.0 .

# Пушим
docker push YOUR_USERNAME/macos-control-mcp:latest
docker push YOUR_USERNAME/macos-control-mcp:1.0.0
```

## 3. Обновление конфигурации для использования из Docker Hub

```json
{
  "mcpServers": {
    "MCP_DOCKER": {
      "command": "docker",
      "args": [
        "mcp",
        "gateway",
        "run",
        "--profile",
        "luckyguy_connect"
      ]
    },
    "macos-control": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "--name",
        "macos-control",
        "YOUR_USERNAME/macos-control-mcp:latest"
      ]
    }
  },
  // ... остальная конфигурация
}
```

## 4. GitHub Actions для автоматического деплоя

Создайте `.github/workflows/docker-publish.yml`:

```yaml
name: Docker Build and Publish

on:
  push:
    branches: [ "main" ]
    tags: [ 'v*' ]
  pull_request:
    branches: [ "main" ]

env:
  REGISTRY: docker.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Log in to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=ref,event=branch
            type=ref,event=pr
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}
            type=sha,format=short

      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          context: .
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
```

## 5. Расширенная конфигурация для разных сценариев

### Базовая (без доступа к файлам)
```json
"macos-control": {
  "command": "docker",
  "args": [
    "run",
    "-i",
    "--rm",
    "YOUR_USERNAME/macos-control-mcp:latest"
  ]
}
```

### С доступом к домашней директории
```json
"macos-control": {
  "command": "docker",
  "args": [
    "run",
    "-i",
    "--rm",
    "-v",
    "$HOME:/home/user",
    "-e",
    "USER_HOME=/home/user",
    "YOUR_USERNAME/macos-control-mcp:latest"
  ]
}
```

### С пользовательскими переменными
```json
"macos-control": {
  "command": "docker",
  "args": [
    "run",
    "-i",
    "--rm",
    "-e",
    "MCP_LOG_LEVEL=debug",
    "-e",
    "MCP_CONFIG_PATH=/config",
    "-v",
    "$HOME/.mcp:/config",
    "YOUR_USERNAME/macos-control-mcp:latest"
  ]
}
```

## 6. Docker Compose вариант (для разработки)

Создайте `docker-compose.yml`:

```yaml
version: '3.8'

services:
  macos-control:
    image: YOUR_USERNAME/macos-control-mcp:latest
    container_name: macos-control
    stdin_open: true
    volumes:
      - ~/Claude:/workspace
      - /var/run/docker.sock:/var/run/docker.sock # если нужен доступ к Docker
    environment:
      - NODE_ENV=production
      - LOG_LEVEL=info
    restart: unless-stopped
```

## 7. Полная конфигурация Claude Desktop

```json
{
  "mcpServers": {
    "MCP_DOCKER": {
      "command": "docker",
      "args": [
        "mcp",
        "gateway",
        "run",
        "--profile",
        "luckyguy_connect"
      ]
    },
    "macos-control": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-v",
        "/Users/iHome:/host",
        "-e",
        "HOST_PATH=/host",
        "YOUR_USERNAME/macos-control-mcp:latest"
      ]
    }
  },
  "coworkUserFilesPath": "/Users/iHome/Claude",
  "preferences": {
    "coworkScheduledTasksEnabled": false,
    "coworkHipaaRestricted": false,
    "ccdScheduledTasksEnabled": false,
    "bypassPermissionsGateByAccount": {
      "a456ba3d-501c-40b5-8676-1b439f6e1a42": false
    },
    "coworkWebSearchEnabled": true,
    "coworkModelAutoFallbackByAccount": {
      "a456ba3d-501c-40b5-8676-1b439f6e1a42": true
    },
    "remoteToolsDeviceName": "mac-mini-cloudweb-local",
    "epitaxyPrefs": {
      "ccd-sessions-filter": {
        "state": {
          "selectedProjects": []
        },
        "version": 0
      },
      "starred-local-code-sessions": [],
      "starred-cowork-spaces": [],
      "starred-session-groups": [],
      "dframe-local-slice": {
        "pinnedOrder": [],
        "customGroupAssignments": {},
        "customGroupOrder": {}
      }
    }
  }
}
```

## 8. Скрипт для обновления

Создайте `update.sh`:

```bash
#!/bin/bash

# Pull latest image
docker pull YOUR_USERNAME/macos-control-mcp:latest

# Restart Claude Desktop (macOS)
killall "Claude" && open -a "Claude"

echo "Updated to latest macos-control MCP server!"
```

## 9. Плюсы такого подхода

✅ **Портабельность** - работает на любой ОС с Docker  
✅ **Версионирование** - теги для разных версий  
✅ **CI/CD** - автоматическая сборка при пушах  
✅ **Изоляция** - зависимости изолированы в контейнере  
✅ **Легкость обновления** - один `docker pull`  
✅ **Безопасность** - непривилегированный пользователь в контейнере  

Теперь ваш MCP сервер действительно готов к продакшену! 🎉