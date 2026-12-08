package yoneyama.dev.homepage.infrastructure.image;

import static yoneyama.dev.homepage.jooq.homepage_image.Tables.IMAGES;

import java.time.ZoneOffset;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.domain.image.Image;
import yoneyama.dev.homepage.domain.image.ImageRepository;

@Repository
@RequiredArgsConstructor
public class JooqImageRepository implements ImageRepository {

  private final DSLContext dsl;

  @Override
  @Transactional(propagation = Propagation.MANDATORY)
  public void save(Image image) {
    dsl.insertInto(IMAGES)
        .set(IMAGES.HASH, image.name().hash())
        .set(IMAGES.FORMAT, image.name().format().name())
        .set(IMAGES.WIDTH, image.width())
        .set(IMAGES.HEIGHT, image.height())
        .set(IMAGES.BYTE_SIZE, image.byteSize())
        .set(IMAGES.CREATED_AT, image.createdAt().atOffset(ZoneOffset.UTC))
        .onConflictDoNothing()
        .execute();
  }
}
