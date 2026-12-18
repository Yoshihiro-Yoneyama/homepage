package yoneyama.dev.homepage.presentation.profile;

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
import yoneyama.dev.homepage.application.profile.command.saveprofile.SaveProfile;
import yoneyama.dev.homepage.application.profile.command.saveprofile.SaveProfileInput;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfile;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfileOutput;
import yoneyama.dev.homepage.presentation.http.EntityTags;
import yoneyama.dev.homepage.presentation.http.ReturnsEntityTag;

@RestController
@RequestMapping("/api/admin/profile")
@RequiredArgsConstructor
public class AdminProfileController {

  private final FindProfile findProfile;
  private final SaveProfile saveProfile;

  @GetMapping
  @ReturnsEntityTag
  public ResponseEntity<AdminProfileResponse> find() {
    FindProfileOutput profile = findProfile.execute();
    return ResponseEntity.ok()
        .eTag(EntityTags.of(profile.version()))
        .body(AdminProfileResponse.from(profile));
  }

  @PutMapping
  @ReturnsEntityTag
  public ResponseEntity<SaveProfileResponse> save(
      @RequestHeader(name = HttpHeaders.IF_MATCH, required = false) @Nullable String ifMatch,
      @RequestHeader(name = HttpHeaders.IF_NONE_MATCH, required = false)
          @Nullable String ifNoneMatch,
      @Valid @RequestBody SaveProfileRequest request) {
    SaveProfileInput input =
        new SaveProfileInput(
            EntityTags.requireVersionOrAbsence(ifMatch, ifNoneMatch),
            requireNonNull(request.name()),
            requireNonNull(request.bio()),
            requireNonNull(request.links()).stream()
                .map(link ->
                    new SaveProfileInput.Link(
                        requireNonNull(link.label()), requireNonNull(link.url())))
                .toList(),
            requireNonNull(request.career()).stream()
                .map(entry ->
                    new SaveProfileInput.CareerEntry(
                        requireNonNull(entry.start()),
                        Optional.ofNullable(entry.end()),
                        requireNonNull(entry.organization()),
                        requireNonNull(entry.role()),
                        requireNonNull(entry.description())))
                .toList());
    int version = saveProfile.execute(input).version();
    return ResponseEntity.ok().eTag(EntityTags.of(version)).body(new SaveProfileResponse(version));
  }
}
