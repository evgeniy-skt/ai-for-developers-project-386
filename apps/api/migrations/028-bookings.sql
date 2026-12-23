CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  event_type_id uuid NOT NULL REFERENCES event_types(id),
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  guest_name text NOT NULL CHECK (char_length(guest_name) BETWEEN 1 AND 100),
  guest_email text CHECK (char_length(guest_email) BETWEEN 1 AND 254),
  guest_phone text CHECK (guest_phone ~ '^\+[1-9][0-9]{1,14}$'),
  management_key_hash bytea NOT NULL UNIQUE,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  cancelled_at timestamptz,
  cancelled_by text CHECK (cancelled_by IN ('guest', 'owner')),
  CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL)),
  CHECK ((status = 'cancelled') = (cancelled_by IS NOT NULL)),
  CHECK (start_at < end_at)
);
