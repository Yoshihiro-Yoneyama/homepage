# 1:JDK と Gradle で、jar を作る。ビルド用の道具が必要なので、大きいイメージを使う
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app

# 依存関係の取得を先に行う(ソースを変えても、この層はキャッシュが効く)
COPY backend/gradlew backend/settings.gradle.kts backend/build.gradle.kts ./
COPY backend/gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null

# ソースコードをコピーして、jar を作る
COPY migration/sql /migration/sql
COPY backend/src src
RUN ./gradlew --no-daemon bootJar -x test

# 2:完成した jar だけを、軽い JRE のイメージにコピーする。Pi に置くイメージが小さくなり、Pi に Java を入れる必要もなくなる
FROM eclipse-temurin:25-jre
WORKDIR /app

# root ではなく、専用ユーザーで動かす
RUN useradd --system --create-home app
USER app

# jar をコピーする
COPY --from=build /app/build/libs/*-SNAPSHOT.jar app.jar

# 8080 番ポートを開ける
EXPOSE 8080

# 起動コマンドを指定する
ENTRYPOINT ["java", "-jar", "app.jar"]