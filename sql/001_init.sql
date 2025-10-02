CREATE TABLE IF NOT EXISTS urls (
    id SERIAL PRIMARY KEY,
    url TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('NEW','PROCESSING','DONE','ERROR')) DEFAULT 'NEW',
    http_code INTEGER NULL
);

CREATE INDEX IF NOT EXISTS idx_urls_status ON urls (status);

INSERT INTO urls (url) VALUES
    ('https://google.com'),
    ('https://reddit.com'),
    ('https://yandex.ru'),
    ('https://google.com'),
    ('https://reddit.com'),
    ('https://yandex.ru'),
    ('https://google.com'),
    ('https://reddit.com'),
    ('https://yandex.ru'),
    ('https://google.com'),
    ('https://reddit.com'),
    ('ht://yandex.ru');
