package yoneyama.dev.homepage.application.post.query;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import yoneyama.dev.homepage.TestcontainersConfiguration;
import yoneyama.dev.homepage.application.post.PostNotFoundException;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjection;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjectionInput;
import yoneyama.dev.homepage.application.post.projection.projectposts.ProjectPosts;
import yoneyama.dev.homepage.application.post.projection.resumepostprojection.ResumePostProjection;
import yoneyama.dev.homepage.application.post.query.checkpostreadmodel.CheckPostReadModel;
import yoneyama.dev.homepage.application.post.query.checkpostreadmodel.CheckPostReadModelInput;
import yoneyama.dev.homepage.application.post.query.checkpostreadmodel.CheckPostReadModelOutput;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPost;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPostInput;
import yoneyama.dev.homepage.application.post.query.findadminpost.FindAdminPostOutput;
import yoneyama.dev.homepage.application.post.query.findpublishedpost.FindPublishedPost;
import yoneyama.dev.homepage.application.post.query.findpublishedpost.FindPublishedPostInput;
import yoneyama.dev.homepage.application.post.query.findshelf.FindShelf;
import yoneyama.dev.homepage.application.post.query.findshelf.FindShelfInput;
import yoneyama.dev.homepage.application.post.query.findshelf.FindShelfOutput;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPosts;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPostsInput;
import yoneyama.dev.homepage.application.post.query.listadminposts.ListAdminPostsOutput;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPosts;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPostsInput;
import yoneyama.dev.homepage.application.post.query.listpublishedposts.ListPublishedPostsOutput;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.IdGenerator;
import yoneyama.dev.homepage.domain.InvalidValueException;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.PostRepository;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;

@SpringBootTest(properties = "homepage.projection.auto-run=false")
@Import(TestcontainersConfiguration.class)
class PostQueriesTests {

  private static final Instant DRAFTED_AT = Instant.parse("2026-12-01T00:00:00Z");
  private static final long FAR_AHEAD = Long.MAX_VALUE;

  @Autowired ListPublishedPosts listPublishedPosts;

  @Autowired FindPublishedPost findPublishedPost;

  @Autowired FindShelf findShelf;

  @Autowired ListAdminPosts listAdminPosts;

  @Autowired FindAdminPost findAdminPost;

  @Autowired CheckPostReadModel checkPostReadModel;

  @Autowired ProjectPosts projectPosts;

  @Autowired HaltPostProjection haltPostProjection;

  @Autowired ResumePostProjection resumePostProjection;

  @Autowired PostRepository repository;

  @Autowired IdGenerator idGenerator;

  @Autowired PlatformTransactionManager transactionManager;

  TransactionTemplate transaction;

  @BeforeEach
  void setUp() {
    transaction = new TransactionTemplate(transactionManager);
  }

  @AfterEach
  void resume() {
    resumePostProjection.execute();
  }

  @Test
  void 公開中の記事だけを最初に公開した日時の新しい順に返す() {
    String tag = uniqueTag();
    Id<Post> older = publishedPost(tag, Instant.parse("2026-12-02T00:00:00Z"));
    Id<Post> newer = publishedPost(tag, Instant.parse("2026-12-03T00:00:00Z"));
    draftedPost(tag);
    Id<Post> unpublished = publishedPost(tag, Instant.parse("2026-12-04T00:00:00Z"));
    append(unpublished, 2, new PostUnpublished(unpublished, Instant.parse("2026-12-05T00:00:00Z")));
    drain();

    ListPublishedPostsOutput output =
        listPublishedPosts.execute(new ListPublishedPostsInput(Optional.empty(), Optional.of(tag)));

    assertThat(output.posts())
        .extracting(PublishedPostSummary::slug)
        .containsExactly(slugOf(newer), slugOf(older));
    assertThat(output.nextCursor()).isEmpty();
  }

  @Test
  void タグを付けると大文字と小文字を区別せずにそのタグの記事だけを書いたとおりのタグで返す() {
    String key = uniqueTag();
    String written = "AI-" + key;
    Id<Post> tagged = publishedPost(written, DRAFTED_AT);
    publishedPost(uniqueTag(), DRAFTED_AT);
    drain();

    ListPublishedPostsOutput output =
        listPublishedPosts.execute(
            new ListPublishedPostsInput(Optional.empty(), Optional.of("aI-" + key)));

    assertThat(output.posts())
        .extracting(PublishedPostSummary::slug)
        .containsExactly(slugOf(tagged));
    assertThat(output.posts().getFirst().tags()).containsExactly(written);
  }

  @Test
  void 棚もタグの大文字と小文字を区別せずに絞り書いたとおりのタグで返す() {
    String key = uniqueTag();
    String written = "AI-" + key;
    Id<Post> tagged = publishedPost(written, DRAFTED_AT);
    drain();

    FindShelfOutput shelf = findShelf.execute(newestShelf("aI-" + key));

    assertThat(shelf.count()).isEqualTo(1);
    assertThat(shelf.books()).extracting(Book::slug).containsExactly(slugOf(tagged));
    assertThat(shelf.books().getFirst().tags()).containsExactly(written);
  }

  @Test
  void 大文字と小文字だけが違うタグは一覧で1つにまとめ最後に公開した記事の書き方で返す() {
    String key = uniqueTag();
    String older = "AI-" + key;
    String newer = "Ai-" + key;
    publishedPost(older, Instant.parse("2026-12-02T00:00:00Z"));
    publishedPost(newer, Instant.parse("2026-12-03T00:00:00Z"));
    publishedPost(older, Instant.parse("2026-12-01T00:00:00Z"));
    drain();

    List<String> tags = findShelf.execute(newestUntaggedShelf()).tags();

    assertThat(tags).contains(newer).doesNotContain(older, "ai-" + key);
  }

  @Test
  void 管理用の1件はタグを書いたとおりに返す() {
    String written = "Spring-" + uniqueTag();
    Id<Post> id = draftedPost(written);
    drain();

    FindAdminPostOutput output = findAdminPost.execute(new FindAdminPostInput(idOf(id), 0));

    assertThat(output.post().tags()).containsExactly(written);
  }

  @Test
  void 一覧は20件ずつで続きがあれば次のカーソルを返す() {
    String tag = uniqueTag();
    IntStream.range(0, CursorPage.SIZE + 1)
        .forEach(index -> publishedPost(tag, DRAFTED_AT.plusSeconds(index)));
    drain();

    ListPublishedPostsOutput first =
        listPublishedPosts.execute(new ListPublishedPostsInput(Optional.empty(), Optional.of(tag)));
    ListPublishedPostsOutput second =
        listPublishedPosts.execute(
            new ListPublishedPostsInput(first.nextCursor(), Optional.of(tag)));

    assertThat(first.posts()).hasSize(CursorPage.SIZE);
    assertThat(first.nextCursor()).isPresent();
    assertThat(second.posts()).hasSize(1);
    assertThat(second.nextCursor()).isEmpty();
    assertThat(slugsOf(first, second)).doesNotHaveDuplicates().hasSize(CursorPage.SIZE + 1);
  }

  @Test
  void 公開した日時が同じ記事もslugの順で重複も抜けもなく続きを読める() {
    String tag = uniqueTag();
    IntStream.range(0, CursorPage.SIZE + 1)
        .forEach(index -> publishedPost(tag, DRAFTED_AT, new Slug("s-" + UUID.randomUUID())));
    drain();

    ListPublishedPostsOutput first =
        listPublishedPosts.execute(new ListPublishedPostsInput(Optional.empty(), Optional.of(tag)));
    ListPublishedPostsOutput second =
        listPublishedPosts.execute(
            new ListPublishedPostsInput(first.nextCursor(), Optional.of(tag)));

    assertThat(slugsOf(first, second)).doesNotHaveDuplicates().hasSize(CursorPage.SIZE + 1);
  }

  @Test
  void 読んでいる途中に新しい記事が公開されても続きのページはずれない() {
    String tag = uniqueTag();
    IntStream.range(0, CursorPage.SIZE + 1)
        .forEach(index -> publishedPost(tag, DRAFTED_AT.plusSeconds(index)));
    drain();
    ListPublishedPostsOutput first =
        listPublishedPosts.execute(new ListPublishedPostsInput(Optional.empty(), Optional.of(tag)));

    publishedPost(tag, DRAFTED_AT.plusSeconds(1_000));
    drain();
    ListPublishedPostsOutput second =
        listPublishedPosts.execute(
            new ListPublishedPostsInput(first.nextCursor(), Optional.of(tag)));

    assertThat(second.posts()).hasSize(1);
    assertThat(second.posts().getFirst().firstPublishedAt()).isEqualTo(DRAFTED_AT);
    assertThat(slugsOf(first, second)).doesNotHaveDuplicates();
  }

  @ParameterizedTest
  @ValueSource(
      strings = {"not-base64!", "bm90LWEtY3Vyc29y", "MjAyNi0xMi0wMVQwMDowMDowMFp-Tm90IEEgU2x1Zw"})
  void 形式が正しくないカーソルはカーソルの値の違反にする(String cursor) {
    assertThatThrownBy(() ->
            listPublishedPosts.execute(
                new ListPublishedPostsInput(Optional.of(cursor), Optional.empty())))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("cursor"));
  }

  @Test
  void 管理用の一覧もカーソルで重複も抜けもなく続きを読める() {
    Instant base = Instant.parse("2200-01-01T00:00:00Z");
    List<String> ids =
        IntStream.range(0, CursorPage.SIZE + 1)
            .mapToObj(index -> idOf(draftedPost(uniqueTag(), base.plusSeconds(index))))
            .toList();
    drain();

    ListAdminPostsOutput first =
        listAdminPosts.execute(
            new ListAdminPostsInput(startingBefore(base.plusSeconds(CursorPage.SIZE + 1)), 0));
    ListAdminPostsOutput second =
        listAdminPosts.execute(new ListAdminPostsInput(first.nextCursor(), 0));

    assertThat(first.posts())
        .extracting(AdminPostSummary::id)
        .containsExactlyElementsOf(ids.reversed().subList(0, CursorPage.SIZE));
    assertThat(second.posts().getFirst().id()).isEqualTo(ids.getFirst());
  }

  @Test
  void 公開中の記事をslugで本文付きで返す() {
    Instant publishedAt = Instant.parse("2026-12-02T00:00:00Z");
    Id<Post> id = publishedPost(uniqueTag(), publishedAt);
    drain();

    PublishedPost post = findPublishedPost.execute(new FindPublishedPostInput(slugOf(id))).post();

    assertThat(post.title()).isEqualTo("はじめての記事");
    assertThat(post.body()).isEqualTo("# Hello");
    assertThat(post.firstPublishedAt()).isEqualTo(publishedAt);
    assertThat(post.updatedAt()).isEqualTo(DRAFTED_AT);
  }

  @Test
  void 番号のない棚はいちばん新しい棚で本を古い順に返す() {
    String tag = uniqueTag();
    List<Id<Post>> ids = publishedPosts(tag, Shelf.SIZE + 2);
    drain();

    FindShelfOutput shelf = findShelf.execute(newestShelf(tag));

    assertThat(shelf.number()).isEqualTo(2);
    assertThat(shelf.count()).isEqualTo(2);
    assertThat(shelf.books())
        .extracting(Book::slug)
        .containsExactly(slugOf(ids.get(Shelf.SIZE)), slugOf(ids.get(Shelf.SIZE + 1)));
  }

  @Test
  void 新しい記事が公開されても前の棚の本は変わらない() {
    String tag = uniqueTag();
    publishedPosts(tag, Shelf.SIZE);
    drain();
    FindShelfOutput before = findShelf.execute(shelf(1, tag));

    publishedPost(tag, DRAFTED_AT.plusSeconds(1_000));
    drain();
    FindShelfOutput after = findShelf.execute(shelf(1, tag));

    assertThat(before.count()).isEqualTo(1);
    assertThat(after.count()).isEqualTo(2);
    assertThat(after.books()).hasSize(Shelf.SIZE).isEqualTo(before.books());
  }

  @Test
  void 非公開にした本は抜けて後ろの本が詰まり公開し直すと元の場所に戻る() {
    String tag = uniqueTag();
    List<Id<Post>> ids = publishedPosts(tag, 3);
    Id<Post> middle = ids.get(1);
    append(middle, 2, new PostUnpublished(middle, DRAFTED_AT.plusSeconds(100)));
    drain();
    assertThat(findShelf.execute(newestShelf(tag)).books())
        .extracting(Book::slug)
        .containsExactly(slugOf(ids.get(0)), slugOf(ids.get(2)));

    append(middle, 3, new PostPublished(middle, DRAFTED_AT.plusSeconds(200)));
    drain();

    assertThat(findShelf.execute(newestShelf(tag)).books())
        .extracting(Book::slug)
        .containsExactlyElementsOf(ids.stream().map(PostQueriesTests::slugOf).toList());
  }

  @Test
  void 本は題名とタグと公開日とコードポイントで数えた本文の長さを持つ() {
    String tag = uniqueTag();
    Slug slug = new Slug("s-" + UUID.randomUUID());
    publishedPost(tag, DRAFTED_AT, slug, new Body("朝の🐦"));
    drain();

    assertThat(findShelf.execute(newestShelf(tag)).books())
        .containsExactly(new Book(slug.value(), "はじめての記事", List.of(tag), DRAFTED_AT, 3));
  }

  @Test
  void 本が1冊もなくても空の棚が1つある() {
    FindShelfOutput shelf = findShelf.execute(newestShelf(uniqueTag()));

    assertThat(shelf.number()).isEqualTo(1);
    assertThat(shelf.count()).isEqualTo(1);
    assertThat(shelf.books()).isEmpty();
  }

  @Test
  void まだない棚は本を持たず棚の数で分かる() {
    String tag = uniqueTag();
    publishedPosts(tag, 1);
    drain();

    FindShelfOutput shelf = findShelf.execute(shelf(Integer.MAX_VALUE, tag));

    assertThat(shelf.books()).isEmpty();
    assertThat(shelf.number()).isGreaterThan(shelf.count());
  }

  @ParameterizedTest
  @ValueSource(ints = {0, -1})
  void 一より小さい棚の番号は番号の値の違反にする(int number) {
    assertThatThrownBy(
            () -> findShelf.execute(new FindShelfInput(Optional.of(number), Optional.empty())))
        .isInstanceOfSatisfying(
            InvalidValueException.class, e -> assertThat(e.valueName()).isEqualTo("number"));
  }

  @Test
  void タグで絞ってもタグは公開中のすべての記事から多い順に1つずつ返す() {
    String many = uniqueTag();
    String few = uniqueTag();
    String hidden = uniqueTag();
    publishedPosts(many, 2);
    publishedPosts(few, 1);
    draftedPost(hidden);
    drain();

    assertThat(findShelf.execute(newestShelf(few)).tags())
        .containsSubsequence(many, few)
        .doesNotContain(hidden)
        .doesNotHaveDuplicates();
  }

  @Test
  void 絞らない棚は下書きと非公開の記事を本にも棚の数にもタグにも入れない() {
    String visibleTag = uniqueTag();
    String draftTag = uniqueTag();
    String unpublishedTag = uniqueTag();
    Id<Post> visible = publishedPost(visibleTag, DRAFTED_AT);
    List<Id<Post>> drafts =
        IntStream.range(0, Shelf.SIZE).mapToObj(index -> draftedPost(draftTag)).toList();
    Id<Post> unpublished = publishedPost(unpublishedTag, Instant.parse("1000-01-01T00:00:00Z"));
    append(unpublished, 2, new PostUnpublished(unpublished, DRAFTED_AT));
    drain();

    FindShelfOutput newest = findShelf.execute(newestUntaggedShelf());
    List<String> slugs =
        IntStream.rangeClosed(1, newest.count())
            .mapToObj(number -> findShelf.execute(untaggedShelf(number)))
            .flatMap(shelf -> shelf.books().stream())
            .map(Book::slug)
            .toList();

    assertThat(newest.books()).isNotEmpty();
    assertThat(slugs)
        .contains(slugOf(visible))
        .doesNotContain(slugOf(unpublished))
        .doesNotContainAnyElementsOf(drafts.stream().map(PostQueriesTests::slugOf).toList());
    assertThat(newest.tags()).contains(visibleTag).doesNotContain(draftTag, unpublishedTag);
  }

  @Test
  void 下書きと非公開の記事と形式が正しくないslugは見つからない() {
    Id<Post> drafted = draftedPost(uniqueTag());
    Id<Post> unpublished = publishedPost(uniqueTag(), DRAFTED_AT);
    append(unpublished, 2, new PostUnpublished(unpublished, DRAFTED_AT));
    drain();

    Stream.of(slugOf(drafted), slugOf(unpublished), "Not A Slug")
        .forEach(slug ->
            assertThatThrownBy(() -> findPublishedPost.execute(new FindPublishedPostInput(slug)))
                .isInstanceOf(PostNotFoundException.class));
  }

  @Test
  void 管理用の一覧は下書きも含めて更新日時の新しい順に返す() {
    Id<Post> older = draftedPost(uniqueTag(), Instant.parse("2100-01-01T00:00:00Z"));
    Id<Post> newer = draftedPost(uniqueTag(), Instant.parse("2100-01-02T00:00:00Z"));
    drain();

    ListAdminPostsOutput output =
        listAdminPosts.execute(
            new ListAdminPostsInput(startingBefore(Instant.parse("2100-01-03T00:00:00Z")), 0));

    assertThat(output.posts())
        .extracting(AdminPostSummary::id)
        .startsWith(idOf(newer), idOf(older));
    assertThat(output.posts().getFirst().status()).isEqualTo("DRAFT");
    assertThat(output.readModelStatus()).isEqualTo(ReadModelStatus.CAUGHT_UP);
  }

  @Test
  void 管理用の1件は本文とバージョンを返す() {
    Id<Post> id = draftedPost(uniqueTag());
    long position = append(id, 1, new PostPublished(id, DRAFTED_AT));
    drain();

    FindAdminPostOutput output = findAdminPost.execute(new FindAdminPostInput(idOf(id), position));

    assertThat(output.post().version()).isEqualTo(2);
    assertThat(output.post().status()).isEqualTo("PUBLISHED");
    assertThat(output.post().body()).isEqualTo("# Hello");
    assertThat(output.readModelStatus()).isEqualTo(ReadModelStatus.CAUGHT_UP);
  }

  @Test
  void 追いついているのに見つからない記事と形式が正しくないIDは見つからない() {
    Stream.of(UUID.randomUUID().toString(), "not-a-uuid")
        .forEach(id ->
            assertThatThrownBy(() -> findAdminPost.execute(new FindAdminPostInput(id, 0)))
                .isInstanceOf(PostNotFoundException.class));
  }

  @Test
  void 追いつかないまま見つからなければ待ったあとで遅れていることを返す() {
    Id<Post> id = draftedPost(uniqueTag());
    Instant start = Instant.now();

    assertThatThrownBy(() -> findAdminPost.execute(new FindAdminPostInput(idOf(id), FAR_AHEAD)))
        .isInstanceOfSatisfying(
            ReadModelNotReadyException.class,
            e -> assertThat(e.status()).isEqualTo(ReadModelStatus.LAGGING));
    assertThat(Duration.between(start, Instant.now()))
        .isGreaterThanOrEqualTo(PostReadModelFreshness.WAIT_LIMIT);
  }

  @Test
  void 追いつかなくても見つかれば遅れていることと一緒に返す() {
    Id<Post> id = draftedPost(uniqueTag());
    drain();

    FindAdminPostOutput output = findAdminPost.execute(new FindAdminPostInput(idOf(id), FAR_AHEAD));

    assertThat(output.post().id()).isEqualTo(idOf(id));
    assertThat(output.readModelStatus()).isEqualTo(ReadModelStatus.LAGGING);
  }

  @Test
  void 止まっていれば待たずに止まっていることを返す() {
    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalStateException"));
    Instant start = Instant.now();

    ListAdminPostsOutput output =
        listAdminPosts.execute(new ListAdminPostsInput(Optional.empty(), FAR_AHEAD));

    assertThat(output.readModelStatus()).isEqualTo(ReadModelStatus.HALTED);
    assertThat(Duration.between(start, Instant.now()))
        .isLessThan(PostReadModelFreshness.WAIT_LIMIT);
  }

  @Test
  void 状態の確認は待たずに今の状態を返す() {
    Id<Post> id = draftedPost(uniqueTag());
    long position = append(id, 1, new PostPublished(id, DRAFTED_AT));
    drain();

    assertThat(checkPostReadModel.execute(new CheckPostReadModelInput(position)))
        .isEqualTo(new CheckPostReadModelOutput(ReadModelStatus.CAUGHT_UP));
    assertThat(checkPostReadModel.execute(new CheckPostReadModelInput(FAR_AHEAD)))
        .isEqualTo(new CheckPostReadModelOutput(ReadModelStatus.LAGGING));

    haltPostProjection.execute(new HaltPostProjectionInput("java.lang.IllegalStateException"));
    assertThat(checkPostReadModel.execute(new CheckPostReadModelInput(0)))
        .isEqualTo(new CheckPostReadModelOutput(ReadModelStatus.HALTED));
  }

  private Id<Post> draftedPost(String tag) {
    return draftedPost(tag, DRAFTED_AT);
  }

  private Id<Post> draftedPost(String tag, Instant draftedAt) {
    Id<Post> id = idGenerator.generate();
    append(
        id,
        0,
        Post.draft(
            id,
            new Slug(slugOf(id)),
            new Title("はじめての記事"),
            new Body("# Hello"),
            new Tags(List.of(new Tag(tag))),
            draftedAt));
    return id;
  }

  private Id<Post> publishedPost(String tag, Instant publishedAt) {
    Id<Post> id = draftedPost(tag);
    append(id, 1, new PostPublished(id, publishedAt));
    return id;
  }

  private List<Id<Post>> publishedPosts(String tag, int count) {
    return IntStream.range(0, count)
        .mapToObj(index -> publishedPost(tag, DRAFTED_AT.plusSeconds(index)))
        .toList();
  }

  private Id<Post> publishedPost(String tag, Instant publishedAt, Slug slug) {
    return publishedPost(tag, publishedAt, slug, new Body("# Hello"));
  }

  private Id<Post> publishedPost(String tag, Instant publishedAt, Slug slug, Body body) {
    Id<Post> id = idGenerator.generate();
    append(
        id,
        0,
        Post.draft(
            id, slug, new Title("はじめての記事"), body, new Tags(List.of(new Tag(tag))), DRAFTED_AT));
    append(id, 1, new PostPublished(id, publishedAt));
    return id;
  }

  private long append(Id<Post> id, int expectedVersion, PostEvent... events) {
    return Objects.requireNonNull(
        transaction.execute(status -> repository.append(id, expectedVersion, List.of(events))));
  }

  private void drain() {
    Stream.generate(projectPosts::execute).filter(output -> !output.hasMore()).findFirst();
  }

  private Optional<String> startingBefore(Instant updatedAt) {
    return Optional.of(new AdminPostCursor(updatedAt, idGenerator.generate()).encode());
  }

  private static FindShelfInput newestShelf(String tag) {
    return new FindShelfInput(Optional.empty(), Optional.of(tag));
  }

  private static FindShelfInput shelf(int number, String tag) {
    return new FindShelfInput(Optional.of(number), Optional.of(tag));
  }

  private static FindShelfInput newestUntaggedShelf() {
    return new FindShelfInput(Optional.empty(), Optional.empty());
  }

  private static FindShelfInput untaggedShelf(int number) {
    return new FindShelfInput(Optional.of(number), Optional.empty());
  }

  private static List<String> slugsOf(ListPublishedPostsOutput... pages) {
    return Stream.of(pages)
        .flatMap(page -> page.posts().stream())
        .map(PublishedPostSummary::slug)
        .toList();
  }

  private static String uniqueTag() {
    return "t" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
  }

  private static String slugOf(Id<Post> id) {
    return "p-" + id.value();
  }

  private static String idOf(Id<Post> id) {
    return id.value().toString();
  }
}
