# Etapa 1: Compilar Angular bajo el subprefijo /sentinel/
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json ./
RUN npm install --registry=https://registry.npmjs.org/ --no-audit --no-fund

COPY . .
RUN npx ng build --configuration production --base-href /sentinel/ --output-path=dist/sentinel-ui

# Etapa 2: Servidor estático ligero en Node (sin Nginx ni dependencias globales)
FROM node:20-alpine
WORKDIR /app

COPY --from=builder /app/dist/sentinel-ui/browser ./browser
COPY server.mjs ./server.mjs

EXPOSE 4200

CMD ["node", "server.mjs"]