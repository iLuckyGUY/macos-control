# macOS Control MCP Server

## Режим запуска

Через Docker Hub:
```json
"macos-control": {
  "command": "docker",
  "args": ["run", "-i", "--rm", "iluckyguy/macos-control:latest"]
}
```

## CI/CD — Docker Hub + GitHub Actions

Автоматическая сборка и публикация при пуше в `main` или теге `v*`.

**Secrets в GitHub** (уже добавлены):
- `DOCKER_USERNAME` = `iluckyguy`
- `DOCKER_PASSWORD` = Docker PAT

## Обновление локально

```bash
docker pull iluckyguy/macos-control:latest
```

## Безопасность

Все чувствительные данные — только через GitHub Secrets. Никаких PAT/токенов в коде, коммитах, слоях Docker-образа. Игноры (.gitignore, .dockerignore) блокируют `*_pat_*`, `*token*`, `.env.*`.

## Reusable pattern

Шаблон для Docker CI/CD в любом проекте — см. `/Users/iHome/Developer/.claude/skills/docker-cicd/SKILL.md`
