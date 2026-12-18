package yoneyama.dev.homepage.presentation.image;

import java.io.IOException;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import yoneyama.dev.homepage.application.image.command.uploadimage.UploadImage;
import yoneyama.dev.homepage.application.image.command.uploadimage.UploadImageInput;
import yoneyama.dev.homepage.application.image.command.uploadimage.UploadImageOutput;

@RestController
@RequestMapping("/api/admin/images")
@RequiredArgsConstructor
public class AdminImageController {

  static final String PUBLIC_PATH = "/images/";

  private final UploadImage uploadImage;

  @ResponseStatus(HttpStatus.CREATED)
  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public ResponseEntity<UploadImageResponse> upload(@RequestPart("file") MultipartFile file)
      throws IOException {
    UploadImageOutput output = uploadImage.execute(new UploadImageInput(file.getBytes()));
    String url = PUBLIC_PATH + output.fileName();
    return ResponseEntity.created(URI.create(url))
        .body(new UploadImageResponse(url, output.width(), output.height()));
  }
}
