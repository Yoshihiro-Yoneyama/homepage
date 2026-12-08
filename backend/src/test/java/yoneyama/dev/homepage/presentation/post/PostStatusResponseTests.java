package yoneyama.dev.homepage.presentation.post;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import org.junit.jupiter.api.Test;
import yoneyama.dev.homepage.domain.post.PostStatus;

class PostStatusResponseTests {

  @Test
  void 応答の状態は記事の状態と同じ名前をすべて持つ() {
    assertThat(Arrays.stream(PostStatusResponse.values()).map(Enum::name))
        .containsExactlyElementsOf(Arrays.stream(PostStatus.values()).map(Enum::name).toList());
  }
}
