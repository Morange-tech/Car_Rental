-- Runs once on first container start (docker-entrypoint-initdb.d).
-- Keeps fresh environments identical to production.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Applied after the bookings table exists (created by drizzle-kit push).
-- The DO block makes this idempotent for restored/seeded databases.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_no_overlap'
  ) THEN
    ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap
      EXCLUDE USING gist (
        vehicle_id WITH =,
        tstzrange(pickup_at, return_at, '[)') WITH &&
      )
      WHERE (status IN ('pending_payment', 'confirmed', 'active'));
  END IF;
END $$;
