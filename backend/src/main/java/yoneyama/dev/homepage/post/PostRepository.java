package yoneyama.dev.homepage.post;

import static yoneyama.dev.homepage.jooq.Tables.POSTS;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;
import yoneyama.dev.homepage.jooq.tables.records.PostsRecord;

@Repository
@RequiredArgsConstructor
public class PostRepository {

  private final DSLContext dsl;

  public List<PostResponse> findAll() {
    return dsl.selectFrom(POSTS)
        // created_at が同じ行(同じトランザクションで登録した行など)は、id で順番を決める
        .orderBy(POSTS.CREATED_AT.desc(), POSTS.ID.desc())
        .fetch(PostRepository::toResponse);
  }

  public PostResponse create(PostRequest request) {
    // id と created_at は DB が自動で入れる。RETURNING で、入った値ごと受け取る
    PostsRecord record = dsl.insertInto(POSTS)
        .set(POSTS.TITLE, request.title())
        .set(POSTS.BODY, request.body())
        .returning()
        .fetchOne();
    return toResponse(record);
  }

  private static PostResponse toResponse(PostsRecord r) {
    return new PostResponse(r.getId(), r.getTitle(), r.getBody(), r.getCreatedAt());
  }
}
