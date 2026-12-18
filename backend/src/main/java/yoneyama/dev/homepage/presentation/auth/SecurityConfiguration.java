package yoneyama.dev.homepage.presentation.auth;

import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.savedrequest.NullRequestCache;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;
import org.springframework.web.servlet.HandlerExceptionResolver;
import yoneyama.dev.homepage.application.admin.query.findadmincredentials.FindAdminCredentials;
import yoneyama.dev.homepage.application.admin.query.findadmincredentials.FindAdminCredentialsInput;

@Configuration(proxyBeanMethods = false)
public class SecurityConfiguration {

  static final int ADMIN_PASSWORD_BCRYPT_COST = 12;

  static final String ADMIN_ROLE = "ADMIN";

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      SecurityContextRepository securityContextRepository,
      CsrfTokenRepository csrfTokenRepository,
      @Qualifier("handlerExceptionResolver") HandlerExceptionResolver exceptionResolver) {
    return http.authorizeHttpRequests(authorize ->
            authorize
                .requestMatchers("/api/admin/**", "/api/logout")
                .hasRole(ADMIN_ROLE)
                .anyRequest()
                .permitAll())
        .csrf(csrf ->
            csrf.csrfTokenRepository(csrfTokenRepository).ignoringRequestMatchers("/api/login"))
        .securityContext(context -> context.securityContextRepository(securityContextRepository))
        .exceptionHandling(exceptions ->
            exceptions
                .authenticationEntryPoint((request, response, exception) ->
                    exceptionResolver.resolveException(request, response, null, exception))
                .accessDeniedHandler((request, response, exception) ->
                    exceptionResolver.resolveException(request, response, null, exception)))
        .logout(logout ->
            logout
                .logoutUrl("/api/logout")
                .logoutSuccessHandler(
                    new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
        .requestCache(cache -> cache.requestCache(new NullRequestCache()))
        .formLogin(AbstractHttpConfigurer::disable)
        .httpBasic(AbstractHttpConfigurer::disable)
        .build();
  }

  @Bean
  SecurityContextRepository securityContextRepository() {
    return new HttpSessionSecurityContextRepository();
  }

  @Bean
  CsrfTokenRepository csrfTokenRepository() {
    return new HttpSessionCsrfTokenRepository();
  }

  @Bean
  CookieSerializer cookieSerializer() {
    DefaultCookieSerializer serializer = new DefaultCookieSerializer();
    serializer.setUseHttpOnlyCookie(true);
    serializer.setUseSecureCookie(true);
    serializer.setSameSite("Strict");
    return serializer;
  }

  @Bean
  PasswordEncoder passwordEncoder() {
    PasswordEncoder bcrypt = new BCryptPasswordEncoder(ADMIN_PASSWORD_BCRYPT_COST);
    return new DelegatingPasswordEncoder("bcrypt", Map.of("bcrypt", bcrypt));
  }

  @Bean
  UserDetailsService adminUserDetailsService(FindAdminCredentials findAdminCredentials) {
    return loginId ->
        findAdminCredentials
            .execute(new FindAdminCredentialsInput(loginId))
            .map(credentials ->
                User.withUsername(credentials.adminId())
                    .password(credentials.passwordHash())
                    .roles(ADMIN_ROLE)
                    .build())
            .orElseThrow(() -> new UsernameNotFoundException("管理者が見つかりません"));
  }

  @Bean
  AuthenticationManager authenticationManager(
      UserDetailsService userDetailsService, PasswordEncoder passwordEncoder) {
    DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
    provider.setPasswordEncoder(passwordEncoder);
    return new ProviderManager(provider);
  }
}
