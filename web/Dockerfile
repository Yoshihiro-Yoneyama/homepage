# Node.jsの公式イメージを使用して、Alpine Linuxベースの軽量な環境を構築
FROM node:24-alpine AS build
WORKDIR /app

# 依存関係のインストール
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Nginxの公式イメージを使用して、軽量なWebサーバー環境を構築

FROM nginx:stable-alpine
COPY web/conf/ /etc/nginx/conf.d/
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80