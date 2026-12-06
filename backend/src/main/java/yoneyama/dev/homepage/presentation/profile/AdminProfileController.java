package yoneyama.dev.homepage.presentation.profile;

import static java.util.Objects.requireNonNull;

import jakarta.validation.Valid;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.profile.command.saveprofile.SaveProfile;
import yoneyama.dev.homepage.application.profile.command.saveprofile.SaveProfileInput;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfile;

@RestController
@RequestMapping("/api/admin/profile")
@RequiredArgsConstructor
public class AdminProfileController {

  private final FindProfile findProfile;
  private final SaveProfile saveProfile;

  @GetMapping
  public AdminProfileResponse find() {
    return AdminProfileResponse.from(findProfile.execute());
  }

  @PutMapping
  public SaveProfileResponse save(@Valid @RequestBody SaveProfileRequest request) {
    SaveProfileInput input = new SaveProfileInput(
        requireNonNull(request.version()),
        requireNonNull(request.name()),
        requireNonNull(request.bio()),
        requireNonNull(request.links()).stream()
            .map(link -> new SaveProfileInput.Link(requireNonNull(link.label()), requireNonNull(link.url())))
            .toList(),
        requireNonNull(request.career()).stream()
            .map(entry -> new SaveProfileInput.CareerEntry(requireNonNull(entry.start()), Optional.ofNullable(entry.end()),
                requireNonNull(entry.organization()), requireNonNull(entry.role()), requireNonNull(entry.description())))
            .toList());
    return new SaveProfileResponse(saveProfile.execute(input).version());
  }
}
