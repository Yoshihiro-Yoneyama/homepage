# Node.jsの公式イメージを使用して、Alpine Linuxベースの軽量な環境を構築
FROM node:26-alpine AS build
WORKDIR /app/frontend

# 依存関係のインストール。API の型の生成は TypeScript 7 では動かず TypeScript 6 で動かすので、別に入れる
COPY frontend/tools/openapi/package.json frontend/tools/openapi/package-lock.json ./tools/openapi/
RUN npm ci --prefix tools/openapi
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

# API の型は api/openapi.json から、構成図は .mmd から生成する。ビルドは最初に検査（Biome、TypeScript、Steiger）を流す
COPY api/openapi.json /app/api/openapi.json
COPY frontend/ ./
RUN npm run build

# index.html に埋め込まれたスクリプトのハッシュから、CSP のヘッダーを作る（ビルドごとに中身が変わるため）
COPY web/scripts/csp.mjs /app/web/scripts/csp.mjs
RUN node /app/web/scripts/csp.mjs build/client/index.html /app/csp.conf

# Nginxの公式イメージを使用して、軽量なWebサーバー環境を構築
FROM nginx:stable-alpine
COPY web/conf/default.conf /etc/nginx/conf.d/default.conf
COPY web/conf/snippets/ /etc/nginx/snippets/
COPY --from=build /app/csp.conf /etc/nginx/snippets/csp.conf
COPY --from=build /app/frontend/build/client /usr/share/nginx/html
EXPOSE 80
