package yoneyama.dev.homepage.presentation.http;

import java.time.Duration;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

@Configuration(proxyBeanMethods = false)
public class PublicCaching {

  static final CacheControl PUBLIC_READ =
      CacheControl.maxAge(Duration.ZERO).cachePublic().sMaxAge(Duration.ofMinutes(1));

  public static <T> ResponseEntity<T> ok(T body) {
    return ResponseEntity.ok().cacheControl(PUBLIC_READ).body(body);
  }

  @Bean
  FilterRegistrationBean<ShallowEtagHeaderFilter> publicReadEntityTags() {
    FilterRegistrationBean<ShallowEtagHeaderFilter> registration =
        new FilterRegistrationBean<>(new ShallowEtagHeaderFilter());
    registration.addUrlPatterns(
        "/api/posts", "/api/posts/*", "/api/shelf", "/api/profile", "/api/publisher");
    return registration;
  }
}
