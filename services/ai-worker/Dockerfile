FROM node:20-alpine AS builder
WORKDIR /app

COPY shared/ ./shared/
COPY services/ai-worker/package.json ./services/ai-worker/
WORKDIR /app/services/ai-worker
RUN npm install

COPY services/ai-worker/ ./
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/services/ai-worker/dist ./dist
COPY --from=builder /app/services/ai-worker/node_modules ./node_modules

EXPOSE 3002
CMD ["node", "dist/services/ai-worker/src/index.js"]
