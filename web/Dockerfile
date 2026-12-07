# Node.jsの公式イメージを使用して、Alpine Linuxベースの軽量な環境を構築
FROM node:26-alpine AS build
WORKDIR /app/frontend

# 依存関係のインストール。API の型の生成は TypeScript 5 が必要なので、別に入れる
COPY frontend/tools/openapi/package.json frontend/tools/openapi/package-lock.json ./tools/openapi/
RUN npm ci --prefix tools/openapi
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

# API の型は api/openapi.json から生成する。ビルドは最初に検査（Biome、TypeScript、Steiger）を流す
COPY api/openapi.json /app/api/openapi.json
COPY frontend/ ./
RUN npm run build

# Nginxの公式イメージを使用して、軽量なWebサーバー環境を構築
FROM nginx:stable-alpine
COPY web/conf/ /etc/nginx/conf.d/
COPY --from=build /app/frontend/build/client /usr/share/nginx/html
EXPOSE 80
