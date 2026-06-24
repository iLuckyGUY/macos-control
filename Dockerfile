FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src/ ./src/

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app
USER nodejs

LABEL org.opencontainers.image.title="macos-control MCP Server"
LABEL org.opencontainers.image.description="MCP server for controlling macOS"
LABEL org.opencontainers.image.version="2.0.0"

CMD ["node", "src/index.js"]
