package yoneyama.dev.homepage.presentation.publisher;

import static java.util.Objects.requireNonNull;

import jakarta.validation.Valid;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.publisher.command.savepublisher.SavePublisher;
import yoneyama.dev.homepage.application.publisher.command.savepublisher.SavePublisherInput;
import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisher;
import yoneyama.dev.homepage.application.publisher.query.findpublisher.FindPublisherOutput;
import yoneyama.dev.homepage.presentation.http.EntityTags;
import yoneyama.dev.homepage.presentation.http.ReturnsEntityTag;

@RestController
@RequestMapping("/api/admin/publisher")
@RequiredArgsConstructor
public class AdminPublisherController {

  private final FindPublisher findPublisher;
  private final SavePublisher savePublisher;

  @GetMapping
  @ReturnsEntityTag
  public ResponseEntity<AdminPublisherResponse> findPublisherWithVersion() {
    FindPublisherOutput publisher = findPublisher.execute();
    return ResponseEntity.ok()
        .eTag(EntityTags.of(publisher.version()))
        .body(AdminPublisherResponse.from(publisher));
  }

  @PutMapping
  @ReturnsEntityTag
  public ResponseEntity<SavePublisherResponse> savePublisher(
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) @Nullable String ifMatch,
      @RequestHeader(name = HttpHeaders.IF_NONE_MATCH, required = false)
          @Nullable String ifNoneMatch,
      @Valid @RequestBody SavePublisherRequest request) {
    SavePublisherInput input =
        new SavePublisherInput(
            EntityTags.requireVersionOrAbsence(ifMatch, ifNoneMatch),
            requireNonNull(request.name()),
            Optional.ofNullable(request.address()),
            requireNonNull(request.phone()),
            requireNonNull(request.email()),
            requireNonNull(request.siren()),
            Optional.ofNullable(request.vatNumber()));
    int version = savePublisher.execute(input).version();
    return ResponseEntity.ok()
        .eTag(EntityTags.of(version))
        .body(new SavePublisherResponse(version));
  }
}
