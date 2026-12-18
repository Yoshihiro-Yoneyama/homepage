package yoneyama.dev.homepage.presentation.openapi;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;
import yoneyama.dev.homepage.TestcontainersConfiguration;

@SpringBootTest(properties = "springdoc.api-docs.enabled=true")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class OpenApiSpecTests {

  private static final JsonMapper PRETTY =
      JsonMapper.builder().enable(SerializationFeature.INDENT_OUTPUT).build();

  @Autowired MockMvc mockMvc;

  @Test
  void コミット済みの仕様書が今のAPIと一致する() throws Exception {
    Path committed = Path.of(System.getProperty("openapi.file"));
    String generated = generate();

    if (Boolean.getBoolean("openapi.update")) {
      Files.writeString(committed, generated);
    }

    assertThat(committed).as("api/openapi.json がない。./gradlew updateOpenApi で書き出す").exists();
    assertThat(Files.readString(committed))
        .as("API と仕様書がずれている。./gradlew updateOpenApi で api/openapi.json を更新する")
        .isEqualTo(generated);
  }

  private String generate() throws Exception {
    String json =
        mockMvc.perform(get("/v3/api-docs")).andReturn().getResponse().getContentAsString();
    return PRETTY.writeValueAsString(PRETTY.readTree(json)) + "\n";
  }
}
