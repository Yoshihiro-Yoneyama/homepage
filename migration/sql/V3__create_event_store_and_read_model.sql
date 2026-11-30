CREATE SCHEMA homepage_command;
CREATE SCHEMA homepage_query;

CREATE TABLE homepage_command.events (
    position BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    aggregate_type VARCHAR(100) NOT NULL,
    aggregate_id UUID NOT NULL,
    version INTEGER NOT NULL CHECK (version > 0),
    event_type VARCHAR(100) NOT NULL,
    event_version INTEGER NOT NULL CHECK (event_version > 0),
    payload JSONB NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL,
    UNIQUE (aggregate_id, version)
);

-- [jooq ignore start]
CREATE FUNCTION homepage_command.reject_event_modification() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'homepage_command.events is append-only';
END;
$$;

CREATE TRIGGER events_append_only
    BEFORE UPDATE OR DELETE OR TRUNCATE ON homepage_command.events
    FOR EACH STATEMENT EXECUTE FUNCTION homepage_command.reject_event_modification();
-- [jooq ignore stop]

CREATE TABLE homepage_command.post_slugs (
    slug VARCHAR(50) PRIMARY KEY,
    post_id UUID NOT NULL UNIQUE
);

CREATE TABLE homepage_query.projection_checkpoints (
    name VARCHAR(100) PRIMARY KEY,
    position BIGINT NOT NULL CHECK (position >= 0)
);
