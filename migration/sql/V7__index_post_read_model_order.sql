-- [jooq ignore start]
CREATE INDEX posts_published_order_idx ON homepage_query.posts (first_published_at DESC, slug DESC) WHERE status = 'PUBLISHED';
CREATE INDEX posts_updated_order_idx ON homepage_query.posts (updated_at DESC, id DESC);
-- [jooq ignore stop]
