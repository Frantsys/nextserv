# Versão web do app (Expo), servida pelo nginx
FROM node:24-slim AS builder
WORKDIR /build

ENV CI=1 EXPO_NO_TELEMETRY=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY app.json tsconfig.json ./
COPY assets assets
COPY src src
# Endereço da API visto pelo navegador; fica gravado no JavaScript gerado
ARG EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_MAP_STYLE_URL
RUN npx expo export -p web

# Roda sem root, na porta 8080
FROM nginxinc/nginx-unprivileged:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /build/dist /usr/share/nginx/html

EXPOSE 8080
