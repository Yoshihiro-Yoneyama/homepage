CREATE SCHEMA homepage_publisher;

CREATE TABLE homepage_publisher.publisher (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    version INTEGER NOT NULL CHECK (version > 0),
    name VARCHAR(100) NOT NULL,
    address VARCHAR(300) NOT NULL,
    phone VARCHAR(26) NOT NULL,
    email VARCHAR(254) NOT NULL,
    siren VARCHAR(9) NOT NULL,
    vat_number VARCHAR(13),
    updated_at TIMESTAMPTZ NOT NULL
);
