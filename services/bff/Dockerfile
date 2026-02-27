FROM node:20-alpine AS builder
WORKDIR /app

COPY shared/ ./shared/
COPY services/bff/package.json ./services/bff/
WORKDIR /app/services/bff
RUN npm install

COPY services/bff/ ./
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/services/bff/dist ./dist
COPY --from=builder /app/services/bff/node_modules ./node_modules

EXPOSE 3001
CMD ["node", "dist/services/bff/src/index.js"]
