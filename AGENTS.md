# macOS Control MCP Server

## Запуск

Через Docker (образ на Docker Hub):
```json
{
  "mcpServers": {
    "macos-control": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "iluckyguy/macos-control:latest"
      ]
    }
  }
}
```

## Сборка и публикация образа

```bash
docker build -t ${DOCKER_USERNAME}/macos-control:latest .
docker push ${DOCKER_USERNAME}/macos-control:latest
```

## GitHub Actions

Репозиторий: `https://github.com/${GITHUB_USERNAME}/macos-control`

В Secrets добавить:
- `DOCKER_USERNAME` — логин на Docker Hub
- `DOCKER_PASSWORD` — Docker PAT (токен доступа)

## Обновление

```bash
docker pull ${DOCKER_USERNAME}/macos-control:latest
```
