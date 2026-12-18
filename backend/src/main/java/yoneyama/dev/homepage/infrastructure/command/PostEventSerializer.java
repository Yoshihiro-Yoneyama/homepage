package yoneyama.dev.homepage.infrastructure.command;

import java.time.Instant;
import java.util.List;
import org.jooq.JSONB;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;
import yoneyama.dev.homepage.domain.Id;
import yoneyama.dev.homepage.domain.post.Body;
import yoneyama.dev.homepage.domain.post.Post;
import yoneyama.dev.homepage.domain.post.PostEvent;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDeleted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostDrafted;
import yoneyama.dev.homepage.domain.post.PostEvent.PostEdited;
import yoneyama.dev.homepage.domain.post.PostEvent.PostPublished;
import yoneyama.dev.homepage.domain.post.PostEvent.PostUnpublished;
import yoneyama.dev.homepage.domain.post.Slug;
import yoneyama.dev.homepage.domain.post.Tag;
import yoneyama.dev.homepage.domain.post.Tags;
import yoneyama.dev.homepage.domain.post.Title;
import yoneyama.dev.homepage.jooq.homepage_command.tables.records.EventsRecord;

class PostEventSerializer {

  private static final int CURRENT_VERSION = 1;
  private static final JSONB EMPTY_PAYLOAD = JSONB.valueOf("{}");

  private final JsonMapper mapper =
      JsonMapper.builder()
          .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
          .enable(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES)
          .enable(DeserializationFeature.FAIL_ON_NULL_CREATOR_PROPERTIES)
          .build();

  record ContentPayload(String slug, String title, String body, List<String> tags) {}

  record EmptyPayload() {}

  SerializedEvent serialize(PostEvent event) {
    return switch (event) {
      case PostDrafted drafted ->
          new SerializedEvent(
              "PostDrafted",
              CURRENT_VERSION,
              toJson(content(drafted.slug(), drafted.title(), drafted.body(), drafted.tags())));
      case PostEdited edited ->
          new SerializedEvent(
              "PostEdited",
              CURRENT_VERSION,
              toJson(content(edited.slug(), edited.title(), edited.body(), edited.tags())));
      case PostPublished _ -> new SerializedEvent("PostPublished", CURRENT_VERSION, EMPTY_PAYLOAD);
      case PostUnpublished _ ->
          new SerializedEvent("PostUnpublished", CURRENT_VERSION, EMPTY_PAYLOAD);
      case PostDeleted _ -> new SerializedEvent("PostDeleted", CURRENT_VERSION, EMPTY_PAYLOAD);
    };
  }

  PostEvent deserialize(EventsRecord row) {
    return deserialize(
        new Id<>(row.getAggregateId()),
        row.getOccurredAt().toInstant(),
        new SerializedEvent(row.getEventType(), row.getEventVersion(), row.getPayload()));
  }

  PostEvent deserialize(Id<Post> postId, Instant occurredAt, SerializedEvent event) {
    if (event.version() != CURRENT_VERSION) {
      throw new IllegalStateException("%s の版 %d は読めません".formatted(event.type(), event.version()));
    }
    return switch (event.type()) {
      case "PostDrafted" -> {
        ContentPayload content = fromJson(event.payload(), ContentPayload.class);
        yield new PostDrafted(
            postId,
            new Slug(content.slug()),
            new Title(content.title()),
            new Body(content.body()),
            tags(content),
            occurredAt);
      }
      case "PostEdited" -> {
        ContentPayload content = fromJson(event.payload(), ContentPayload.class);
        yield new PostEdited(
            postId,
            new Slug(content.slug()),
            new Title(content.title()),
            new Body(content.body()),
            tags(content),
            occurredAt);
      }
      case "PostPublished" -> withEmptyPayload(event, new PostPublished(postId, occurredAt));
      case "PostUnpublished" -> withEmptyPayload(event, new PostUnpublished(postId, occurredAt));
      case "PostDeleted" -> withEmptyPayload(event, new PostDeleted(postId, occurredAt));
      default -> throw new IllegalStateException("未知のイベントです: " + event.type());
    };
  }

  private static ContentPayload content(Slug slug, Title title, Body body, Tags tags) {
    return new ContentPayload(
        slug.value(),
        title.value(),
        body.markdown(),
        tags.values().stream().map(Tag::value).toList());
  }

  private static Tags tags(ContentPayload content) {
    return new Tags(content.tags().stream().map(Tag::new).toList());
  }

  private PostEvent withEmptyPayload(SerializedEvent event, PostEvent postEvent) {
    fromJson(event.payload(), EmptyPayload.class);
    return postEvent;
  }

  private JSONB toJson(Object payload) {
    return JSONB.valueOf(mapper.writeValueAsString(payload));
  }

  private <T> T fromJson(JSONB json, Class<T> type) {
    return mapper.readValue(json.data(), type);
  }
}
