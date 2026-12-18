package yoneyama.dev.homepage.application.post.command;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.application.post.command.deletepost.DeletePost;
import yoneyama.dev.homepage.application.post.command.deletepost.DeletePostInput;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPost;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostInput;
import yoneyama.dev.homepage.application.post.command.draftpost.DraftPostOutput;
import yoneyama.dev.homepage.application.post.command.editpost.EditPost;
import yoneyama.dev.homepage.application.post.command.editpost.EditPostInput;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPost;
import yoneyama.dev.homepage.application.post.command.publishpost.PublishPostInput;
import yoneyama.dev.homepage.application.post.command.unpublishpost.UnpublishPost;
import yoneyama.dev.homepage.application.post.command.unpublishpost.UnpublishPostInput;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.post.DuplicateSlugException;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException.Reason;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class PostCommandsTests {

  @Autowired DraftPost draftPost;

  @Autowired EditPost editPost;

  @Autowired PublishPost publishPost;

  @Autowired UnpublishPost unpublishPost;

  @Autowired DeletePost deletePost;

  @Test
  void 作成から削除までの操作ごとにバージョンが1ずつ増える() {
    DraftPostOutput drafted = draft("lifecycle-post");
    String id = drafted.postId();

    assertThat(drafted.version()).isEqualTo(1);
    assertThat(
            editPost
                .execute(
                    new EditPostInput(id, 1, "lifecycle-post", "改訂版", "# Revised", List.of("java")))
                .version())
        .isEqualTo(2);
    assertThat(publishPost.execute(new PublishPostInput(id, 2)).version()).isEqualTo(3);
    assertThat(unpublishPost.execute(new UnpublishPostInput(id, 3)).version()).isEqualTo(4);
    assertThat(deletePost.execute(new DeletePostInput(id, 4)).version()).isEqualTo(5);
  }

  @Test
  void すでに公開中の記事を公開してもバージョンは変わらない() {
    String id = draft("already-published").postId();
    publishPost.execute(new PublishPostInput(id, 1));

    assertThat(publishPost.execute(new PublishPostInput(id, 2)).version()).isEqualTo(2);
  }

  @Test
  void 古いバージョンでは操作できない() {
    String id = draft("stale-version").postId();
    publishPost.execute(new PublishPostInput(id, 1));

    assertThatThrownBy(() -> unpublishPost.execute(new UnpublishPostInput(id, 1)))
        .isInstanceOf(VersionConflictException.class);
  }

  @Test
  void 存在しない記事は見つからない() {
    assertThatThrownBy(() ->
            publishPost.execute(new PublishPostInput("01a22916-1e8d-792d-bc48-b77efaa4ba3c", 1)))
        .isInstanceOf(PostNotFoundException.class);
  }

  @Test
  void 形式が正しくないIDも見つからない扱いにする() {
    assertThatThrownBy(() -> publishPost.execute(new PublishPostInput("not-a-uuid", 1)))
        .isInstanceOf(PostNotFoundException.class);
  }

  @Test
  void 削除した記事は公開できない() {
    String id = draft("deleted-post").postId();
    deletePost.execute(new DeletePostInput(id, 1));

    assertThatThrownBy(() -> publishPost.execute(new PublishPostInput(id, 2)))
        .isInstanceOfSatisfying(
            PostRuleViolationException.class,
            e -> assertThat(e.reason()).isEqualTo(Reason.DELETED));
  }

  @Test
  void 値の制約に反する入力は値の名前付きで拒否する() {
    assertThatThrownBy(
            () -> draftPost.execute(new DraftPostInput("ok-slug", " ", "# Body", List.of())))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("title"));
  }

  @Test
  void ほかの記事が使っているslugでは作れない() {
    draft("taken-by-command");

    assertThatThrownBy(() -> draft("taken-by-command")).isInstanceOf(DuplicateSlugException.class);
  }

  private DraftPostOutput draft(String slug) {
    return draftPost.execute(new DraftPostInput(slug, "はじめての記事", "# Hello", List.of("java")));
  }
}
