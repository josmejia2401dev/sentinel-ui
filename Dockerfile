# Etapa 1: Compilar Angular
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json ./
RUN npm install --registry=https://registry.npmjs.org/ --no-audit --no-fund

COPY . .
RUN npx ng build --configuration production --output-path=dist/sentinel-ui

# Etapa 2: Servidor estático ligero en Node (sin Nginx)
FROM node:20-alpine
WORKDIR /app

RUN npm install -g serve
COPY --from=builder /app/dist/sentinel-ui/browser ./browser

EXPOSE 4200

CMD ["serve", "-s", "browser", "-l", "4200"]
