CREATE SCHEMA homepage_image;

CREATE TABLE homepage_image.images (
    hash VARCHAR(64) PRIMARY KEY CHECK (CHAR_LENGTH(hash) = 64),
    format VARCHAR(10) NOT NULL CHECK (format IN ('JPEG', 'PNG')),
    width INTEGER NOT NULL CHECK (width > 0),
    height INTEGER NOT NULL CHECK (height > 0),
    byte_size INTEGER NOT NULL CHECK (byte_size > 0),
    created_at TIMESTAMPTZ NOT NULL
);
