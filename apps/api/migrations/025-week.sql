CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE weekly_intervals (
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_minute integer NOT NULL,
  end_minute integer NOT NULL,
  CHECK (0 <= start_minute AND start_minute < end_minute AND end_minute <= 1440),
  EXCLUDE USING gist (
    day_of_week WITH =,
    int4range(start_minute, end_minute, '[)') WITH &&
  )
);

INSERT INTO weekly_intervals (day_of_week, start_minute, end_minute)
SELECT day_of_week, 540, 1080 FROM generate_series(1, 5) AS day_of_week;
