package yoneyama.dev.homepage.presentation.profile;

import yoneyama.dev.homepage.application.profile.query.findprofile.FindProfileOutput;

public record AdminProfileResponse(int version, ProfileResponse profile) {

  static AdminProfileResponse from(FindProfileOutput profile) {
    return new AdminProfileResponse(profile.version(), ProfileResponse.from(profile));
  }
}
