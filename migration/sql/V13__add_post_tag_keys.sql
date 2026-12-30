ALTER TABLE homepage_query.posts_v2 ADD COLUMN tag_keys TEXT[] NOT NULL DEFAULT '{}';

-- [jooq ignore start]
UPDATE homepage_query.posts_v2
SET tag_keys = ARRAY(SELECT lower(tag) FROM unnest(tags) WITH ORDINALITY AS t(tag, position) ORDER BY position);

CREATE INDEX posts_v2_tag_keys_idx ON homepage_query.posts_v2 USING GIN (tag_keys);
DROP INDEX homepage_query.posts_v2_tags_idx;
-- [jooq ignore stop]
