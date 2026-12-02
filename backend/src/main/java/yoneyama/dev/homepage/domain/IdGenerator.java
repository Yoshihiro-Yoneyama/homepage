package yoneyama.dev.homepage.domain;

public interface IdGenerator {

  <A extends Aggregate> Id<A> generate();
}
