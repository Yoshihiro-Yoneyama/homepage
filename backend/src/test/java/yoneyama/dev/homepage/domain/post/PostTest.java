package yoneyama.dev.homepage.domain.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.PostRuleViolationException.Reason;

class PostTest {

  private static final Instant NOW = Instant.parse("2026-12-02T00:00:00Z");
  private static final Id<Post> ID = Id.of("01a22916-1e8d-792d-bc48-b77efaa4ba3c");
  private static final Slug SLUG = new Slug("hello-world");
  private static final Title TITLE = new Title("はじめての記事");
  private static final Body BODY = new Body("# Hello");
  private static final Tags TAGS = new Tags(List.of(new Tag("java")));
  private static final PostDrafted DRAFTED = new PostDrafted(ID, SLUG, TITLE, BODY, TAGS, NOW);
  private static final PostPublished PUBLISHED = new PostPublished(ID, NOW);
  private static final PostUnpublished UNPUBLISHED = new PostUnpublished(ID, NOW);
  private static final PostDeleted DELETED = new PostDeleted(ID, NOW);

  @Test
  void draftはPostDraftedを返す() {
    assertThat(Post.draft(ID, SLUG, TITLE, BODY, TAGS, NOW)).isEqualTo(DRAFTED);
  }

  @Test
  void draftは同じ引数なら同じイベントを返す() {
    assertThat(Post.draft(ID, SLUG, TITLE, BODY, TAGS, NOW))
        .isEqualTo(Post.draft(ID, SLUG, TITLE, BODY, TAGS, NOW));
  }

  @Test
  void 下書きを公開するとPostPublishedを返す() {
    assertThat(post(DRAFTED).publish(NOW)).containsExactly(PUBLISHED);
  }

  @Test
  void 非公開の記事を再び公開できる() {
    assertThat(post(DRAFTED, PUBLISHED, UNPUBLISHED).publish(NOW)).containsExactly(PUBLISHED);
  }

  @Test
  void 公開中の記事を公開してもイベントは発生しない() {
    assertThat(post(DRAFTED, PUBLISHED).publish(NOW)).isEmpty();
  }

  @Test
  void 公開中の記事を非公開にするとPostUnpublishedを返す() {
    assertThat(post(DRAFTED, PUBLISHED).unpublish(NOW)).containsExactly(UNPUBLISHED);
  }

  @Test
  void 非公開の記事を非公開にしてもイベントは発生しない() {
    assertThat(post(DRAFTED, PUBLISHED, UNPUBLISHED).unpublish(NOW)).isEmpty();
  }

  @Test
  void 下書きは非公開にできない() {
    assertThatThrownBy(() -> post(DRAFTED).unpublish(NOW))
        .isInstanceOfSatisfying(
            PostRuleViolationException.class,
            e -> assertThat(e.reason()).isEqualTo(Reason.NOT_PUBLISHED));
  }

  @Test
  void 下書きのあいだはslugを変更できる() {
    Slug newSlug = new Slug("renamed-post");

    assertThat(post(DRAFTED).edit(newSlug, TITLE, BODY, TAGS, NOW))
        .containsExactly(new PostEdited(ID, newSlug, TITLE, BODY, TAGS, NOW));
  }

  @Test
  void 公開したことのある記事はslugを変更できない() {
    Post post = post(DRAFTED, PUBLISHED, UNPUBLISHED);

    assertThatThrownBy(() -> post.edit(new Slug("renamed-post"), TITLE, BODY, TAGS, NOW))
        .isInstanceOfSatisfying(
            PostRuleViolationException.class,
            e -> assertThat(e.reason()).isEqualTo(Reason.SLUG_LOCKED));
  }

  @Test
  void 公開中の記事もタイトルと本文とタグは編集できる() {
    Title newTitle = new Title("改訂版");
    Body newBody = new Body("# Revised");
    Tags newTags = new Tags(List.of(new Tag("spring")));

    assertThat(post(DRAFTED, PUBLISHED).edit(SLUG, newTitle, newBody, newTags, NOW))
        .containsExactly(new PostEdited(ID, SLUG, newTitle, newBody, newTags, NOW));
  }

  @Test
  void 内容が変わらない編集ではイベントは発生しない() {
    assertThat(post(DRAFTED).edit(SLUG, TITLE, BODY, TAGS, NOW)).isEmpty();
  }

  @Test
  void 大文字と小文字だけを変えたタグの編集はイベントにする() {
    Tags capitalized = new Tags(List.of(new Tag("Java")));

    assertThat(post(DRAFTED).edit(SLUG, TITLE, BODY, capitalized, NOW))
        .containsExactly(new PostEdited(ID, SLUG, TITLE, BODY, capitalized, NOW));
  }

  @Test
  void 下書きを削除するとPostDeletedを返す() {
    assertThat(post(DRAFTED).delete(NOW)).containsExactly(DELETED);
  }

  @Test
  void 削除した記事を削除してもイベントは発生しない() {
    assertThat(post(DRAFTED, DELETED).delete(NOW)).isEmpty();
  }

  @Test
  void 削除した記事は編集も公開も非公開もできない() {
    Post post = post(DRAFTED, PUBLISHED, DELETED);

    assertThatThrownBy(() -> post.edit(SLUG, new Title("x"), BODY, TAGS, NOW))
        .isInstanceOfSatisfying(
            PostRuleViolationException.class,
            e -> assertThat(e.reason()).isEqualTo(Reason.DELETED));
    assertThatThrownBy(() -> post.publish(NOW))
        .isInstanceOfSatisfying(
            PostRuleViolationException.class,
            e -> assertThat(e.reason()).isEqualTo(Reason.DELETED));
    assertThatThrownBy(() -> post.unpublish(NOW))
        .isInstanceOfSatisfying(
            PostRuleViolationException.class,
            e -> assertThat(e.reason()).isEqualTo(Reason.DELETED));
  }

  @Test
  void 復元した記事のversionは適用したイベントの数になる() {
    Post post = post(DRAFTED, PUBLISHED, UNPUBLISHED);

    assertThat(post.id()).isEqualTo(ID);
    assertThat(post.version()).isEqualTo(3);
  }

  @Test
  void 復元した記事には編集の内容が反映されている() {
    Title newTitle = new Title("改訂版");
    Post post = post(DRAFTED, new PostEdited(ID, SLUG, newTitle, BODY, TAGS, NOW));

    assertThat(post.edit(SLUG, newTitle, BODY, TAGS, NOW)).isEmpty();
  }

  @Test
  void 振る舞いを呼んでも記事自身は変わらない() {
    Post post = post(DRAFTED);

    post.publish(NOW);

    assertThat(post.publish(NOW)).containsExactly(PUBLISHED);
    assertThat(post.version()).isEqualTo(1);
  }

  @Test
  void 最初のイベントがPostDraftedでなければ復元できない() {
    assertThatThrownBy(() -> Post.reconstitute(List.of()))
        .isInstanceOf(IllegalArgumentException.class);
    assertThatThrownBy(() -> Post.reconstitute(List.of(PUBLISHED)))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void PostDraftedが2回あると復元できない() {
    assertThatThrownBy(() -> Post.reconstitute(List.of(DRAFTED, DRAFTED)))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  @SuppressWarnings("NullAway")
  void イベントは必須の値が欠けていると作れない() {
    assertThatThrownBy(() -> new PostPublished(null, NOW)).isInstanceOf(NullPointerException.class);
    assertThatThrownBy(() -> new PostEdited(ID, SLUG, null, BODY, TAGS, NOW))
        .isInstanceOf(NullPointerException.class);
  }

  private static Post post(PostEvent... history) {
    return Post.reconstitute(List.of(history));
  }
}
