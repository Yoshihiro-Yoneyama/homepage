package yoneyama.dev.homepage.application.image.command.uploadimage;

import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import yoneyama.dev.homepage.application.image.ImageProcessor;
import yoneyama.dev.homepage.application.image.ImageProcessor.ProcessedImage;
import yoneyama.dev.homepage.application.image.ImageStorage;
import yoneyama.dev.homepage.domain.image.Image;
import yoneyama.dev.homepage.domain.image.ImageName;
import yoneyama.dev.homepage.domain.image.ImageRepository;

@Service
@RequiredArgsConstructor
public class UploadImage {

  private final ImageProcessor processor;
  private final ImageStorage storage;
  private final ImageRepository repository;
  private final Clock clock;

  @Transactional
  public UploadImageOutput execute(UploadImageInput input) {
    ProcessedImage processed = processor.process(input.content());
    ImageName name = ImageName.of(processed.content(), processed.format());
    storage.store(name, processed.content());
    repository.save(
        new Image(
            name,
            processed.width(),
            processed.height(),
            processed.content().length,
            clock.instant()));
    return new UploadImageOutput(name.fileName(), processed.width(), processed.height());
  }
}
