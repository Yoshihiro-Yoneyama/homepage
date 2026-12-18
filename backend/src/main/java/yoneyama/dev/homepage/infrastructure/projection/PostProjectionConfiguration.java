package yoneyama.dev.homepage.infrastructure.projection;

import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import yoneyama.dev.homepage.application.post.projection.haltpostprojection.HaltPostProjection;
import yoneyama.dev.homepage.application.post.projection.markpostreadmodelbuilt.MarkPostReadModelBuilt;
import yoneyama.dev.homepage.application.post.projection.projectposts.ProjectPosts;
import yoneyama.dev.homepage.application.post.projection.resumepostprojection.ResumePostProjection;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnBooleanProperty("homepage.projection.auto-run")
public class PostProjectionConfiguration {

  @Bean
  PostProjectionRunner postProjectionRunner(
      ProjectPosts projectPosts,
      HaltPostProjection haltPostProjection,
      ResumePostProjection resumePostProjection,
      MarkPostReadModelBuilt markPostReadModelBuilt) {
    return new PostProjectionRunner(
        projectPosts, haltPostProjection, resumePostProjection, markPostReadModelBuilt);
  }
}
