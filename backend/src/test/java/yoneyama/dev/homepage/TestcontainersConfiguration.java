package yoneyama.dev.homepage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * テスト用の PostgreSQL を立てる設定。
 * イメージは build.gradle.kts が docker-compose.yaml の db から読み取って渡す(バージョンの管理は compose だけ)。
 * @ServiceConnection で、接続先をこのコンテナに自動で差し替える。
 */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

  @Bean
  @ServiceConnection
  PostgreSQLContainer postgresContainer(@Value("${test.postgres.image}") String image) {
    return new PostgreSQLContainer(DockerImageName.parse(image));
  }
}
