# 1:JDK と Gradle で、jar を作る。ビルド用の道具が必要なので、大きいイメージを使う
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app

# 依存関係の取得を先に行う(ソースを変えても、この層はキャッシュが効く)
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null

# ソースコードをコピーしてビルド
COPY src src
RUN ./gradlew --no-daemon bootJar -x test

# 2:完成した jar だけを、軽い JRE のイメージにコピーする。Pi に置くイメージが小さくなり、Pi に Java を入れる必要もなくなる
FROM eclipse-temurin:25-jre
WORKDIR /app

# root ではなく、専用ユーザーで動かす
RUN useradd --system --create-home app
USER app

COPY --from=build /app/build/libs/*-SNAPSHOT.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]