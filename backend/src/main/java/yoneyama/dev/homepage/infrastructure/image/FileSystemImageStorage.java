package yoneyama.dev.homepage.infrastructure.image;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermission;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.Set;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;
import yoneyama.dev.homepage.application.image.ImageStorage;
import yoneyama.dev.homepage.domain.image.ImageName;

@Component
@EnableConfigurationProperties(ImageProperties.class)
public class FileSystemImageStorage implements ImageStorage {

  private static final Set<PosixFilePermission> READABLE_BY_WEB_SERVER =
      PosixFilePermissions.fromString("rw-r--r--");

  private final Path directory;

  public FileSystemImageStorage(ImageProperties properties) {
    this.directory = properties.directory().toAbsolutePath().normalize();
  }

  @Override
  public void store(ImageName name, byte[] content) {
    Path target = directory.resolve(name.fileName());
    if (Files.exists(target)) {
      return;
    }
    try {
      Files.createDirectories(directory);
      Path temporary = Files.createTempFile(directory, ".upload-", ".tmp");
      try {
        Files.write(temporary, content);
        Files.setPosixFilePermissions(temporary, READABLE_BY_WEB_SERVER);
        Files.move(temporary, target, StandardCopyOption.ATOMIC_MOVE);
      } finally {
        Files.deleteIfExists(temporary);
      }
    } catch (IOException e) {
      throw new UncheckedIOException(e);
    }
  }
}
