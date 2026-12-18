package yoneyama.dev.homepage.infrastructure.image;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import yoneyama.dev.homepage.domain.image.ImageFormat;
import yoneyama.dev.homepage.domain.image.ImageName;

class FileSystemImageStorageTests {

  @TempDir Path directory;

  @Test
  void 中身をハッシュの名前で保存してWebサーバーが読めるようにする() throws IOException {
    byte[] content = {1, 2, 3};
    ImageName name = ImageName.of(content, ImageFormat.PNG);

    storage().store(name, content);

    Path stored = directory.resolve(name.fileName());
    assertThat(Files.readAllBytes(stored)).containsExactly(1, 2, 3);
    assertThat(PosixFilePermissions.toString(Files.getPosixFilePermissions(stored)))
        .isEqualTo("rw-r--r--");
  }

  @Test
  void 同じ画像を二度保存しても一つのままで一時ファイルを残さない() throws IOException {
    byte[] content = {4, 5, 6};
    ImageName name = ImageName.of(content, ImageFormat.JPEG);

    storage().store(name, content);
    storage().store(name, content);

    try (Stream<Path> files = Files.list(directory)) {
      assertThat(files.map(path -> path.getFileName().toString())).containsExactly(name.fileName());
    }
  }

  private FileSystemImageStorage storage() {
    return new FileSystemImageStorage(new ImageProperties(directory));
  }
}
