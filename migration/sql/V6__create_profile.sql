CREATE SCHEMA homepage_profile;

CREATE TABLE homepage_profile.profile (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    version INTEGER NOT NULL CHECK (version > 0),
    name VARCHAR(50) NOT NULL,
    bio TEXT NOT NULL,
    links JSONB NOT NULL,
    career JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);
