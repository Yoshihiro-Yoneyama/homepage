package yoneyama.dev.homepage.presentation.auth;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.presentation.error.ApiError;
import yoneyama.dev.homepage.presentation.error.ApiException;

@RestController
@RequiredArgsConstructor
public class AuthController {

  private final AuthenticationManager authenticationManager;
  private final SecurityContextRepository securityContextRepository;
  private final CsrfTokenRepository csrfTokenRepository;
  private final SecurityContextHolderStrategy securityContextHolderStrategy =
      SecurityContextHolder.getContextHolderStrategy();

  @PostMapping("/api/login")
  public ResponseEntity<CsrfTokenResponse> login(
      @Valid @RequestBody LoginRequest login,
      @Parameter(hidden = true) CsrfToken csrfToken,
      HttpServletRequest request,
      HttpServletResponse response) {
    Authentication authentication;
    try {
      authentication =
          authenticationManager.authenticate(
              UsernamePasswordAuthenticationToken.unauthenticated(
                  Objects.requireNonNull(login.loginId()),
                  Objects.requireNonNull(login.password())));
    } catch (AuthenticationException e) {
      throw new ApiException(ApiError.LOGIN_FAILED);
    }
    if (request.getSession(false) != null) {
      request.changeSessionId();
    }
    SecurityContext context = securityContextHolderStrategy.createEmptyContext();
    context.setAuthentication(authentication);
    securityContextHolderStrategy.setContext(context);
    securityContextRepository.saveContext(context, request, response);
    csrfTokenRepository.saveToken(null, request, response);
    return ResponseEntity.ok(toResponse(csrfToken));
  }

  @GetMapping("/api/admin/session")
  public CsrfTokenResponse session(@Parameter(hidden = true) CsrfToken csrfToken) {
    return toResponse(csrfToken);
  }

  private static CsrfTokenResponse toResponse(CsrfToken csrfToken) {
    return new CsrfTokenResponse(csrfToken.getHeaderName(), csrfToken.getToken());
  }
}
