package yoneyama.dev.homepage.infrastructure.admin;

import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import yoneyama.dev.homepage.application.admin.command.registerinitialadmin.RegisterInitialAdmin;
import yoneyama.dev.homepage.application.admin.command.registerinitialadmin.RegisterInitialAdminInput;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(InitialAdminProperties.class)
public class InitialAdminConfiguration {

  @Bean
  ApplicationRunner initialAdminRunner(
      InitialAdminProperties properties, RegisterInitialAdmin registerInitialAdmin) {
    return arguments ->
        properties
            .credentials()
            .ifPresent(credentials ->
                registerInitialAdmin.execute(
                    new RegisterInitialAdminInput(
                        credentials.loginId(), credentials.passwordHash())));
  }
}
