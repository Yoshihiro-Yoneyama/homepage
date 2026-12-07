package yoneyama.dev.homepage.presentation.openapi;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.PathItem.HttpMethod;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.ArraySchema;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import yoneyama.dev.homepage.presentation.error.ApiError;
import yoneyama.dev.homepage.presentation.error.InvalidField;

@Configuration(proxyBeanMethods = false)
public class OpenApiConfiguration {

  static final String SESSION_SCHEME = "session";
  static final String CSRF_SCHEME = "csrf";
  static final String PROBLEM_SCHEMA = "Problem";
  static final String INVALID_FIELD_SCHEMA = "InvalidField";
  private static final String PROBLEM_MEDIA_TYPE = "application/problem+json";
  private static final String ADMIN_PATH_PREFIX = "/api/admin/";
  private static final String LOGOUT_PATH = "/api/logout";

  @Bean
  OpenAPI homepageOpenApi() {
    return new OpenAPI()
        .info(new Info().title("homepage API").version("1"))
        .servers(List.of(new Server().url("/")))
        .components(new Components()
            .addSecuritySchemes(SESSION_SCHEME, new SecurityScheme().type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.COOKIE).name("SESSION"))
            .addSecuritySchemes(CSRF_SCHEME, new SecurityScheme().type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.HEADER).name("X-CSRF-TOKEN")));
  }

  @Bean
  OpenApiCustomizer homepageOpenApiCustomizer() {
    return openApi -> {
      openApi.getComponents()
          .addSchemas(INVALID_FIELD_SCHEMA, invalidFieldSchema())
          .addSchemas(PROBLEM_SCHEMA, problemSchema());
      openApi.getPaths().addPathItem(LOGOUT_PATH, new PathItem().post(new Operation()
          .operationId("logout")
          .responses(new ApiResponses().addApiResponse("204", new ApiResponse().description("No Content")))));
      openApi.getPaths().forEach((path, item) -> item.readOperationsMap().forEach((method, operation) -> {
        operation.getResponses().addApiResponse("default", problemResponse());
        if (isAdminOnly(path)) {
          operation.setSecurity(List.of(securityFor(method)));
        }
      }));
    };
  }

  private static boolean isAdminOnly(String path) {
    return path.startsWith(ADMIN_PATH_PREFIX) || path.equals(LOGOUT_PATH);
  }

  private static SecurityRequirement securityFor(HttpMethod method) {
    SecurityRequirement requirement = new SecurityRequirement().addList(SESSION_SCHEME);
    return method == HttpMethod.GET ? requirement : requirement.addList(CSRF_SCHEME);
  }

  private static ApiResponse problemResponse() {
    return new ApiResponse()
        .description("Problem Details（RFC 9457）。種類は code で表す")
        .content(new Content().addMediaType(PROBLEM_MEDIA_TYPE,
            new MediaType().schema(new Schema<>().$ref("#/components/schemas/" + PROBLEM_SCHEMA))));
  }

  @SuppressWarnings("rawtypes")
  private static Schema<?> problemSchema() {
    Map<String, Schema> properties = Map.of(
        "type", new StringSchema(),
        "title", new StringSchema(),
        "status", new IntegerSchema(),
        "instance", new StringSchema(),
        "code", new StringSchema()._enum(Arrays.stream(ApiError.values()).map(ApiError::name).toList()),
        "errors", new ArraySchema().items(new Schema<>().$ref("#/components/schemas/" + INVALID_FIELD_SCHEMA)));
    return new ObjectSchema().properties(properties).required(List.of("title", "status", "code"));
  }

  @SuppressWarnings("rawtypes")
  private static Schema<?> invalidFieldSchema() {
    Map<String, Schema> properties = Map.of(
        "field", new StringSchema(),
        "code", new StringSchema()._enum(List.of(InvalidField.REQUIRED, InvalidField.INVALID)));
    return new ObjectSchema().properties(properties).required(List.of("field", "code"));
  }
}
