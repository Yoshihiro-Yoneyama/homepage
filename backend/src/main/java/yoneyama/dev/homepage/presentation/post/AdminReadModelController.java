package yoneyama.dev.homepage.presentation.post;

import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.post.query.checkpostreadmodel.CheckPostReadModel;
import yoneyama.dev.homepage.application.post.query.checkpostreadmodel.CheckPostReadModelInput;

@RestController
@RequiredArgsConstructor
public class AdminReadModelController {

  private final CheckPostReadModel checkPostReadModel;

  @GetMapping("/api/admin/read-models/posts")
  public ReadModelResponse checkPosts(@RequestParam(defaultValue = "0") @Min(0) long minPosition) {
    return ReadModelResponse.from(
        checkPostReadModel.execute(new CheckPostReadModelInput(minPosition)).status());
  }
}
