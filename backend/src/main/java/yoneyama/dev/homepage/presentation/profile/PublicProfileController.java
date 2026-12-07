package yoneyama.dev.homepage.presentation.profile;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfile;

@RestController
@RequiredArgsConstructor
public class PublicProfileController {

  private final FindProfile findProfile;

  @GetMapping("/api/profile")
  public ProfileResponse find() {
    return ProfileResponse.from(findProfile.execute());
  }
}
