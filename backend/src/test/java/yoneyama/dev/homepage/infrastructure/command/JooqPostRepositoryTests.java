package yoneyama.dev.homepage.infrastructure.command;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.domain.VersionConflictException;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.DuplicateSlugException;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.PostRepository;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class JooqPostRepositoryTests {

  private static final Instant NOW = Instant.parse("2026-12-02T00:00:00Z");
  private static final Title TITLE = new Title("はじめての記事");
  private static final Body BODY = new Body("# Hello");
  private static final Tags TAGS = new Tags(List.of(new Tag("java")));

  @Autowired PostRepository repository;

  @Autowired IdGenerator idGenerator;

  @Test
  void 追記すると最後に書いたイベントのpositionを返す() {
    Id<Post> id = idGenerator.generate();

    long drafted = repository.append(id, 0, List.of(drafted(id, "positioned-post")));
    long published =
        repository.append(id, 1, List.of(new PostPublished(id, NOW), new PostUnpublished(id, NOW)));

    assertThat(drafted).isPositive();
    assertThat(published).isEqualTo(drafted + 2);
  }

  @Test
  void 追記するイベントがなければpositionは0を返す() {
    assertThat(repository.append(idGenerator.generate(), 0, List.of())).isZero();
  }

  @Test
  void 保存した記事を読み込むと保存した状態に戻る() {
    Id<Post> id = idGenerator.generate();
    repository.append(id, 0, List.of(drafted(id, "saved-post"), new PostPublished(id, NOW)));

    Post post = repository.findById(id).orElseThrow();

    assertThat(post.id()).isEqualTo(id);
    assertThat(post.version()).isEqualTo(2);
    assertThat(post.publish(NOW)).isEmpty();
    assertThat(post.edit(new Slug("saved-post"), TITLE, BODY, TAGS, NOW)).isEmpty();
  }

  @Test
  void 続けて追記したイベントも読み込める() {
    Id<Post> id = idGenerator.generate();
    repository.append(id, 0, List.of(drafted(id, "appended-post")));
    Post drafted = repository.findById(id).orElseThrow();
    repository.append(id, drafted.version(), drafted.publish(NOW));

    assertThat(repository.findById(id).orElseThrow().version()).isEqualTo(2);
  }

  @Test
  void 保存していない記事は見つからない() {
    assertThat(repository.findById(idGenerator.generate())).isEmpty();
  }

  @Test
  void 期待するバージョンが違うと追記できない() {
    Id<Post> id = idGenerator.generate();
    repository.append(id, 0, List.of(drafted(id, "conflict-post")));

    assertThatThrownBy(() -> repository.append(id, 0, List.of(new PostPublished(id, NOW))))
        .isInstanceOf(VersionConflictException.class);
  }

  @Test
  void ほかの記事が使っているslugでは作れない() {
    Id<Post> first = idGenerator.generate();
    Id<Post> second = idGenerator.generate();
    repository.append(first, 0, List.of(drafted(first, "taken-slug")));

    assertThatThrownBy(() -> repository.append(second, 0, List.of(drafted(second, "taken-slug"))))
        .isInstanceOf(DuplicateSlugException.class);
  }

  @Test
  void ほかの記事が使っているslugには変更できない() {
    Id<Post> first = idGenerator.generate();
    Id<Post> second = idGenerator.generate();
    repository.append(first, 0, List.of(drafted(first, "first-slug")));
    repository.append(second, 0, List.of(drafted(second, "second-slug")));

    assertThatThrownBy(() -> repository.append(second, 1, List.of(edited(second, "first-slug"))))
        .isInstanceOf(DuplicateSlugException.class);
  }

  @Test
  void slugを変更すると元のslugはほかの記事が使える() {
    Id<Post> first = idGenerator.generate();
    Id<Post> second = idGenerator.generate();
    repository.append(first, 0, List.of(drafted(first, "old-slug")));
    repository.append(first, 1, List.of(edited(first, "new-slug")));

    repository.append(second, 0, List.of(drafted(second, "old-slug")));

    assertThat(repository.findById(second)).isPresent();
  }

  @Test
  void 自分のslugのまま編集できる() {
    Id<Post> id = idGenerator.generate();
    repository.append(id, 0, List.of(drafted(id, "own-slug")));

    repository.append(
        id,
        1,
        List.of(new PostEdited(id, new Slug("own-slug"), new Title("改訂版"), BODY, TAGS, NOW)));

    assertThat(repository.findById(id).orElseThrow().version()).isEqualTo(2);
  }

  @Test
  void イベントがなければ何も追記しない() {
    Id<Post> id = idGenerator.generate();

    repository.append(id, 0, List.of());

    assertThat(repository.findById(id)).isEmpty();
  }

  @Test
  @Transactional(propagation = Propagation.NOT_SUPPORTED)
  void トランザクションの外では追記できない() {
    Id<Post> id = idGenerator.generate();

    assertThatThrownBy(() -> repository.append(id, 0, List.of(drafted(id, "no-transaction"))))
        .isInstanceOf(IllegalTransactionStateException.class);
  }

  private static PostDrafted drafted(Id<Post> id, String slug) {
    return Post.draft(id, new Slug(slug), TITLE, BODY, TAGS, NOW);
  }

  private static PostEdited edited(Id<Post> id, String slug) {
    return new PostEdited(id, new Slug(slug), TITLE, BODY, TAGS, NOW);
  }
}
