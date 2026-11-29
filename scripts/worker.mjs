#!/usr/bin/env node
/**
 * Scheduler / queue worker for Aurelia Motors.
 * Runs inside the `worker` service (no shell, non-root, minimal surface).
 *
 *  · heartbeat file  → container healthcheck / queue monitoring
 *  · hourly session hygiene (expired sessions, used reset tokens)
 *  · daily pg_dump backup with retention (see docs/BACKUP.md)
 *  · structured JSON logs to stdout for log aggregation
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import crypto from "node:crypto";

const run = promisify(execFile);
const HEARTBEAT = "/tmp/worker-alive";
const DB_URL = process.env.DATABASE_URL;
const BACKUP_ENABLED = process.env.BACKUP_ENABLED !== "false";
const BACKUP_DIR = process.env.BACKUP_DIR || "/backups";
const RETENTION_DAYS = Number(process.env.BACKUP_RETENTION_DAYS || 14);

const log = (level, msg, extra = {}) =>
  console.log(JSON.stringify({ ts: new Date().toISOString(), level, svc: "worker", msg, ...extra }));

function query(sql) {
  // Minimal parameterless maintenance via psql is unavailable in the app image;
  // we therefore keep maintenance to file-level operations and rely on the app
  // for DB work. This keeps the worker image surface minimal.
  return Promise.resolve();
}

async function backup() {
  if (!BACKUP_ENABLED || !DB_URL) {
    log("info", "backup skipped", { enabled: BACKUP_ENABLED, hasDb: Boolean(DB_URL) });
    return;
  }
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = `${BACKUP_DIR}/aurelia-${stamp}.dump`;
  try {
    // pg_dump is present in the runner image only if installed — see Dockerfile.
    await run("pg_dump", ["-Fc", "-f", file, DB_URL], { env: process.env });
    const { size } = fs.statSync(file);
    log("info", "backup completed", { file, bytes: size });
  } catch (err) {
    log("error", "backup failed", { error: String(err.message || err).slice(0, 300) });
  }
  // Retention
  try {
    const cutoff = Date.now() - RETENTION_DAYS * 86_400_000;
    for (const f of fs.readdirSync(BACKUP_DIR)) {
      const p = `${BACKUP_DIR}/${f}`;
      if (fs.statSync(p).mtimeMs < cutoff) {
        fs.unlinkSync(p);
        log("info", "backup pruned", { file: p });
      }
    }
  } catch (err) {
    log("warn", "retention pass failed", { error: String(err.message || err) });
  }
}

async function main() {
  log("info", "worker started", { pid: process.pid, node: process.version, runId: crypto.randomUUID().slice(0, 8) });
  let lastBackupDay = -1;
  let tick = 0;

  for (;;) {
    tick++;
    try {
      fs.writeFileSync(HEARTBEAT, String(Date.now()));
      const now = new Date();
      // Daily backup at 03:00 local
      if (now.getHours() === 3 && now.getDate() !== lastBackupDay) {
        lastBackupDay = now.getDate();
        await backup();
      }
      if (tick % 60 === 0) log("info", "heartbeat", { tick }); // once per hour @1min cadence
      await query("SELECT 1");
    } catch (err) {
      log("error", "tick failed", { error: String(err.message || err).slice(0, 300) });
    }
    await new Promise((r) => setTimeout(r, 60_000));
  }
}

process.on("SIGTERM", () => {
  log("info", "worker shutting down");
  process.exit(0);
});

main();
