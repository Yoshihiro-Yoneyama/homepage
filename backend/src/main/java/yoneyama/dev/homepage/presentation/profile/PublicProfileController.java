package yoneyama.dev.homepage.presentation.profile;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfile;
import yoneyama.dev.homepage.presentation.http.PublicCaching;

@RestController
@RequiredArgsConstructor
public class PublicProfileController {

  private final FindProfile findProfile;

  @GetMapping("/api/profile")
  public ResponseEntity<ProfileResponse> find() {
    return PublicCaching.ok(ProfileResponse.from(findProfile.execute()));
  }
}
