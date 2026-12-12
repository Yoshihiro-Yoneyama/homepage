CREATE TABLE homepage_query.posts_v2 (
    id UUID PRIMARY KEY,
    version INTEGER NOT NULL CHECK (version > 0),
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED', 'UNPUBLISHED')),
    slug VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(100) NOT NULL,
    body TEXT NOT NULL,
    tags TEXT[] NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    first_published_at TIMESTAMPTZ
);

-- [jooq ignore start]
CREATE INDEX posts_v2_tags_idx ON homepage_query.posts_v2 USING GIN (tags);
CREATE INDEX posts_v2_published_order_idx ON homepage_query.posts_v2 (first_published_at DESC, slug DESC) WHERE status = 'PUBLISHED';
CREATE INDEX posts_v2_updated_order_idx ON homepage_query.posts_v2 (updated_at DESC, id DESC);
-- [jooq ignore stop]

ALTER TABLE homepage_query.projection_checkpoints ADD COLUMN built_at TIMESTAMPTZ;

INSERT INTO homepage_query.projection_checkpoints (name, position) VALUES ('posts_v2', 0);
