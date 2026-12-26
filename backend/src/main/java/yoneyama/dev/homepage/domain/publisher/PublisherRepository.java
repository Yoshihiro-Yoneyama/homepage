package yoneyama.dev.homepage.domain.publisher;

import java.util.Optional;

public interface PublisherRepository {

  Optional<Publisher> find();

  void save(Publisher publisher, int expectedVersion);
}
