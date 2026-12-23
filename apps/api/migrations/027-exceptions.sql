CREATE TABLE schedule_exceptions (
  local_date date PRIMARY KEY CHECK (local_date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31')
);

CREATE TABLE exception_intervals (
  local_date date NOT NULL REFERENCES schedule_exceptions ON DELETE CASCADE,
  start_minute integer NOT NULL,
  end_minute integer NOT NULL,
  CHECK (0 <= start_minute AND start_minute < end_minute AND end_minute <= 1440),
  EXCLUDE USING gist (
    local_date WITH =,
    int4range(start_minute, end_minute, '[)') WITH &&
  )
);
