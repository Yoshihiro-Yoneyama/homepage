CREATE TABLE homepage_query.posts (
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
CREATE INDEX posts_tags_idx ON homepage_query.posts USING GIN (tags);
-- [jooq ignore stop]

ALTER TABLE homepage_query.projection_checkpoints ADD COLUMN failed_at TIMESTAMPTZ;
ALTER TABLE homepage_query.projection_checkpoints ADD COLUMN failure VARCHAR(200);

INSERT INTO homepage_query.projection_checkpoints (name, position) VALUES ('posts', 0);
