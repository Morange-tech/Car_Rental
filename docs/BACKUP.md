# Backup & Restore Guide — Aurelia Motors

## What is backed up

| Data | Where | Mechanism |
|---|---|---|
| PostgreSQL (`app_db`) | volume `pgdata` | nightly `pg_dump -Fc` by the `worker` service |
| Redis (cache/sessions index) | volume `redisdata` | AOF persistence; **disposable** — losing it costs no business data |
| Media (CDN URLs) | external CDN | images are URL-referenced in the DB; back up the CDN bucket separately |

Session tokens are stored server-side, but a lost Redis only degrades caching — the
source of truth is PostgreSQL.

## Automatic backups (production)

The `worker` service runs `scripts/worker.mjs`, which at **03:00 daily**:

1. `pg_dump -Fc -f /backups/aurelia-<timestamp>.dump "$DATABASE_URL"`
2. prunes files older than `BACKUP_RETENTION_DAYS` (default 14)
3. logs a structured line: `{"level":"info","msg":"backup completed","file":…,"bytes":…}`

Mount a persistent/remote volume at `/backups` in `docker-compose.yml` and ship it off-host
(e.g. `rclone sync /backups s3:…` or your object-store CSI). **Backups that live on the
same disk as the database are not backups.**

```yaml
# compose example — attach a host path or named volume
worker:
  volumes:
    - ./backups:/backups
```

## Manual backup

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' \
  > "aurelia-$(date +%F-%H%M).dump"
```

## Restore procedure

```bash
# 1. Stop the application (avoid writes during restore)
docker compose stop app worker

# 2. Restore into a clean database
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' \
  < backups/aurelia-2026-03-01-0300.dump

# 3. Re-apply invariants (idempotent)
docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f - < docker/postgres-init.sql

# 4. Start and verify
docker compose up -d
curl -fsS http://localhost/api/health
```

### Point-in-time guidance
`pg_dump` is a full logical snapshot. For PITR, enable WAL archiving
(`archive_mode=on` + WAL shipping or your managed provider's PITR) and test a restore
**quarterly** into a scratch stack:

```bash
docker compose -p aurelia-restore up -d db   # isolated project name
# restore dump → run smoke tests → tear down
docker compose -p aurelia-restore down -v
```

## Recovery objectives (targets)

* **RPO** ≤ 24 h with daily dumps (≤ 5 min with WAL/PITR enabled).
* **RTO** < 30 min: restore + `drizzle-kit push` + health check.

## Migration/restore checklist

- [ ] Dump taken and verified (`pg_restore -l file | head`)
- [ ] Off-host copy present
- [ ] Restore tested in an isolated stack this quarter
- [ ] Invariants re-applied (`docker/postgres-init.sql`)
- [ ] Health endpoint green after restore
- [ ] Login + booking flow smoke-tested
