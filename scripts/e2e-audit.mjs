#!/usr/bin/env node
/**
 * E2E audit suite for the Unimap API.
 *
 * Exercises every public endpoint group (auth, saved, events, history, rooms,
 * maps, wayfinding, admin, client-logs) plus CORS preflights and the
 * expired-token recovery flow. Every request/response is appended as a JSON
 * line to logs/e2e/run-<timestamp>.log; a human-readable summary is printed
 * and written alongside.
 *
 * Prereqs: docker compose stack up (postgres, redis, mailpit), API running.
 * Usage:   node scripts/e2e-audit.mjs [--base http://localhost:3000/api]
 */
import { execSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const BASE =
  process.argv.includes('--base')
    ? process.argv[process.argv.indexOf('--base') + 1]
    : 'http://localhost:3000/api';
const MAILPIT = 'http://localhost:8025';
const WEB_ORIGIN = 'http://localhost:3001';
const PSQL = `PGPASSWORD=unimap psql -h localhost -U unimap -d unimap -t -A -c`;

const runId = new Date().toISOString().replace(/[:.]/g, '-');
const LOG_DIR = join(ROOT, 'logs', 'e2e');
mkdirSync(LOG_DIR, { recursive: true });
const LOG_FILE = join(LOG_DIR, `run-${runId}.log`);
const SUMMARY_FILE = join(LOG_DIR, `run-${runId}-summary.txt`);

const results = [];

function logLine(obj) {
  appendFileSync(LOG_FILE, `${JSON.stringify(obj)}\n`);
}

function truncate(value, max = 600) {
  const s = typeof value === 'string' ? value : JSON.stringify(value);
  if (s == null) return null;
  return s.length > max ? `${s.slice(0, max)}…(${s.length} chars)` : s;
}

/** Minimal cookie jar (host-scoped; path handling not needed for tests). */
class Jar {
  cookies = new Map();
  absorb(res) {
    const setCookies = res.headers.getSetCookie?.() ?? [];
    for (const sc of setCookies) {
      const [pair] = sc.split(';');
      const eq = pair.indexOf('=');
      if (eq < 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const expiresNow = /max-age=0/i.test(sc) || value === '';
      if (expiresNow) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
  set(name, value) {
    this.cookies.set(name, value);
  }
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }
}

/**
 * Performs one HTTP call, asserts the status, and audit-logs everything.
 * expect: number | number[] — accepted statuses. Omit to record without assert.
 */
async function call(name, method, path, opts = {}) {
  const { jar, body, expect, headers = {}, redirect = 'manual', check } = opts;
  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  const h = { accept: 'application/json', ...headers };
  if (body !== undefined) h['content-type'] = 'application/json';
  if (jar && jar.header()) h.cookie = jar.header();

  let status = 0;
  let resBody = null;
  let errMsg = null;
  let resHeaders = {};
  const startedAt = Date.now();
  try {
    const res = await fetch(url, {
      method,
      headers: h,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect,
    });
    status = res.status;
    resHeaders = Object.fromEntries(res.headers.entries());
    if (jar) jar.absorb(res);
    const text = await res.text();
    try {
      resBody = text ? JSON.parse(text) : null;
    } catch {
      resBody = text.slice(0, 300);
    }
  } catch (e) {
    errMsg = String(e);
  }

  const expected = expect === undefined ? null : Array.isArray(expect) ? expect : [expect];
  let pass = errMsg === null && (expected === null || expected.includes(status));
  let checkNote = null;
  if (pass && typeof check === 'function') {
    try {
      const note = check(resBody, resHeaders);
      if (note !== true && note !== undefined) {
        pass = false;
        checkNote = String(note);
      }
    } catch (e) {
      pass = false;
      checkNote = `check threw: ${String(e)}`;
    }
  }

  results.push({ name, pass, status, expected, note: checkNote ?? errMsg });
  logLine({
    ts: new Date().toISOString(),
    name,
    method,
    url,
    request: body ?? null,
    status,
    expected,
    durationMs: Date.now() - startedAt,
    pass,
    note: checkNote ?? errMsg,
    response: truncate(resBody),
  });
  const mark = pass ? 'PASS' : 'FAIL';
  console.log(`${mark} [${String(status).padStart(3)}] ${name}${checkNote ? ` — ${checkNote}` : ''}${errMsg ? ` — ${errMsg}` : ''}`);
  return { status, body: resBody, headers: resHeaders };
}

function sql(query) {
  return execSync(`${PSQL} "${query.replace(/"/g, '\\"')}"`, { encoding: 'utf8' }).trim();
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchVerificationToken(email) {
  // The email goes through a BullMQ worker, so allow generous delivery time.
  for (let i = 0; i < 40; i += 1) {
    const search = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    ).then((r) => r.json());
    const msg = search.messages?.[0];
    if (msg) {
      const detail = await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`).then((r) => r.json());
      const haystack = `${detail.Text ?? ''}\n${detail.HTML ?? ''}`;
      const m = haystack.match(/token=([A-Za-z0-9._~%-]+)/);
      if (m) return decodeURIComponent(m[1]);
    }
    await sleep(500);
  }
  return null;
}

// ---------------------------------------------------------------------------

async function main() {
  console.log(`E2E audit run ${runId}`);
  console.log(`Log file: ${LOG_FILE}\n`);

  // --- 0. Health & CORS preflights ---------------------------------------
  await call('health', 'GET', '/health', {
    expect: 200,
    check: (b) => b?.status === 'ok' || `unexpected body: ${truncate(b)}`,
  });

  for (const m of ['DELETE', 'PATCH', 'PUT']) {
    await call(`cors preflight allows ${m}`, 'OPTIONS', '/saved/rooms/x', {
      headers: {
        Origin: WEB_ORIGIN,
        'Access-Control-Request-Method': m,
        'Access-Control-Request-Headers': 'content-type',
      },
      expect: [200, 204],
      check: (_b, h) =>
        (h['access-control-allow-methods'] ?? '').includes(m) ||
        `allow-methods missing ${m}: ${h['access-control-allow-methods']}`,
    });
  }

  // --- 1. Guest session ----------------------------------------------------
  const guest = new Jar();
  const guestRes = await call('auth: create guest', 'POST', '/auth/guest', {
    jar: guest,
    expect: 201,
  });
  const guestId = guestRes.body?.userId;

  await call('auth: me (guest session)', 'GET', '/auth/me', {
    jar: guest,
    expect: 200,
    check: (b) => b?.kind === 'authenticated' || `kind=${b?.kind}`,
  });

  // --- 2. Saved rooms/routes CRUD (guest is an authenticated anon user) ----
  const savedRoom = await call('saved: create room', 'POST', '/saved/rooms', {
    jar: guest,
    body: { buildingCode: 'E2E', codeId: 'E2E-101', floorNumber: 1, label: 'E2E room' },
    expect: 201,
  });
  await call('saved: list rooms', 'GET', '/saved/rooms', {
    jar: guest,
    expect: 200,
    check: (b) => (b?.items?.length ?? 0) >= 1 || 'expected ≥1 saved room',
  });
  await call('saved: delete room', 'DELETE', `/saved/rooms/${savedRoom.body?.id}`, {
    jar: guest,
    expect: 204,
  });
  await call('saved: delete room again -> 404', 'DELETE', `/saved/rooms/${savedRoom.body?.id}`, {
    jar: guest,
    expect: 404,
  });

  const savedRoute = await call('saved: create route', 'POST', '/saved/routes', {
    jar: guest,
    body: { buildingCode: 'E2E', fromRoomCode: 'E2E-101', toRoomCode: 'E2E-202' },
    expect: 201,
  });
  await call('saved: list routes', 'GET', '/saved/routes', { jar: guest, expect: 200 });
  await call('saved: delete route', 'DELETE', `/saved/routes/${savedRoute.body?.id}`, {
    jar: guest,
    expect: 204,
  });

  // --- 3. Expired-access-token recovery ------------------------------------
  const expired = new Jar();
  for (const [k, v] of guest.cookies) expired.set(k, v);
  expired.set('unimap_at', 'INVALID.TOKEN.VALUE');
  await call('expired token: GET /saved/rooms -> 401', 'GET', '/saved/rooms', {
    jar: expired,
    expect: 401,
  });
  await call('expired token: POST /auth/refresh -> 200', 'POST', '/auth/refresh', {
    jar: expired,
    expect: 200,
  });
  await call('expired token: retry GET /saved/rooms -> 200', 'GET', '/saved/rooms', {
    jar: expired,
    expect: 200,
  });

  // --- 4. History (uses recovered guest session) ----------------------------
  await call('history: list room-search', 'GET', '/history/room-search', {
    jar: expired,
    expect: 200,
  });
  await call('history: list path', 'GET', '/history/path', { jar: expired, expect: 200 });
  await call('history: clear room-search', 'DELETE', '/history/room-search', {
    jar: expired,
    expect: 204,
  });
  await call('history: clear path', 'DELETE', '/history/path', { jar: expired, expect: 204 });

  // --- 5. Events visibility & guest restrictions ----------------------------
  await call('events: list (guest)', 'GET', '/events', { jar: guest, expect: 200 });
  await call('events: upcoming (guest)', 'GET', '/events/upcoming', { jar: guest, expect: 200 });
  await call('events: guest cannot create -> 403', 'POST', '/events', {
    jar: guest,
    body: {
      title: 'Guest event',
      buildingCode: 'E2E',
      roomCodeId: 'E2E-101',
      startsAt: new Date(Date.now() + 3600_000).toISOString(),
    },
    expect: 403,
  });

  // --- 6. Registration -> mailpit -> verify -> login ------------------------
  const email = `e2e-${Date.now()}@unimap.local`;
  const password = 'E2e-Passw0rd!';
  await call('auth: register', 'POST', '/auth/register', {
    body: { email, password },
    expect: 202,
  });

  const token = await fetchVerificationToken(email);
  const tokenStep = {
    name: 'auth: verification email received (mailpit)',
    pass: Boolean(token),
    status: token ? 200 : 0,
    expected: [200],
    note: token ? null : 'no verification email with token found in mailpit',
  };
  results.push(tokenStep);
  logLine({ ts: new Date().toISOString(), ...tokenStep });
  console.log(`${tokenStep.pass ? 'PASS' : 'FAIL'} [---] ${tokenStep.name}`);

  const user = new Jar();
  if (token) {
    await call('auth: verify email (302 + ?verified=1)', 'GET', `/auth/verify?token=${encodeURIComponent(token)}`, {
      jar: user,
      expect: 302,
      check: (_b, h) =>
        (h.location ?? '').includes('verified=1') || `location=${h.location}`,
    });
    await call('auth: me (after verify, registered)', 'GET', '/auth/me', {
      jar: user,
      expect: 200,
      check: (b) => (b?.isAnonymous === false && b?.email === email) || truncate(b),
    });
  }

  await call('auth: login with password', 'POST', '/auth/login', {
    jar: user,
    body: { email, password },
    expect: 200,
  });

  // --- 7. Personal events CRUD (registered user) ----------------------------
  const event = await call('events: create personal', 'POST', '/events', {
    jar: user,
    body: {
      title: 'E2E personal event',
      description: 'created by e2e audit',
      buildingCode: 'E2E',
      roomCodeId: 'E2E-101',
      floorNumber: 1,
      startsAt: new Date(Date.now() + 3600_000).toISOString(),
      endsAt: new Date(Date.now() + 7200_000).toISOString(),
    },
    expect: 201,
  });
  const eventId = event.body?.id;
  await call('events: detail', 'GET', `/events/${eventId}`, { jar: user, expect: 200 });
  await call('events: update own', 'PATCH', `/events/${eventId}`, {
    jar: user,
    body: { title: 'E2E personal event (renamed)' },
    expect: 200,
  });
  await call('events: guest cannot see foreign personal -> 404', 'GET', `/events/${eventId}`, {
    jar: guest,
    expect: 404,
  });
  await call('events: delete own', 'DELETE', `/events/${eventId}`, { jar: user, expect: 204 });
  await call('events: deleted detail -> 404', 'GET', `/events/${eventId}`, {
    jar: user,
    expect: 404,
  });

  // --- 8. Rooms / maps / wayfinding (data-dependent) -------------------------
  await call('rooms: categories', 'GET', '/rooms/categories', { jar: user, expect: 200 });
  await call('rooms: search q=а', 'GET', '/rooms/search?q=%D0%B0&limit=5', {
    jar: user,
    expect: 200,
  });

  const buildings = await call('maps: list buildings', 'GET', '/maps/buildings', {
    jar: user,
    expect: 200,
  });
  const buildingList = Array.isArray(buildings.body) ? buildings.body : (buildings.body?.items ?? []);
  const live = buildingList.find((b) => (b.floors?.length ?? 0) > 0) ?? buildingList[0];

  if (live) {
    await call(`maps: building ${live.code}`, 'GET', `/maps/buildings/${live.code}`, {
      jar: user,
      expect: 200,
    });
    const detail = await call(
      `maps: building ${live.code} (floors)`,
      'GET',
      `/maps/buildings/${live.code}`,
      { jar: user, expect: 200 },
    );
    const floors = detail.body?.floors ?? [];
    if (floors.length > 0) {
      const fl = floors[0].number;
      await call(`maps: floor ${live.code}/${fl} graph`, 'GET', `/maps/buildings/${live.code}/floors/${fl}`, {
        jar: user,
        expect: 200,
      });
      // The svg endpoint 302-redirects to a presigned storage URL.
      await call(`maps: floor ${live.code}/${fl} svg`, 'GET', `/maps/buildings/${live.code}/floors/${fl}/svg`, {
        jar: user,
        expect: [200, 302, 404],
      });
    }
    const roomsRes = await call(
      `rooms: search in ${live.code}`,
      'GET',
      `/rooms/search?buildingCode=${live.code}&limit=50`,
      { jar: user, expect: 200 },
    );
    const withNodes = (roomsRes.body?.items ?? []).filter((r) => r.primaryNodeId);
    if (withNodes.length >= 2) {
      await call(
        `wayfinding: path ${withNodes[0].codeId} -> ${withNodes[1].codeId}`,
        'POST',
        `/maps/buildings/${live.code}/path`,
        {
          jar: user,
          body: { from: withNodes[0].codeId, to: withNodes[1].codeId },
          expect: [200, 201, 404, 422],
        },
      );
    } else {
      console.log('SKIP        wayfinding: not enough rooms with primaryNodeId');
      logLine({ ts: new Date().toISOString(), name: 'wayfinding: skipped (no graph data)' });
    }
  } else {
    console.log('SKIP        maps detail/wayfinding: no buildings in DB');
    logLine({ ts: new Date().toISOString(), name: 'maps: skipped (no buildings)' });
  }

  // --- 9. Admin: RBAC + admin endpoints --------------------------------------
  await call('admin: guest blocked from /admin/users -> 403', 'GET', '/admin/users', {
    jar: guest,
    expect: 403,
  });
  await call('admin: user blocked from /admin/users -> 403', 'GET', '/admin/users', {
    jar: user,
    expect: 403,
  });

  const userId = sql(`SELECT id FROM users WHERE email='${email}'`);
  sql(`UPDATE users SET role='admin' WHERE id='${userId}'`);
  await call('admin: refresh to pick up admin role', 'POST', '/auth/refresh', {
    jar: user,
    expect: 200,
    check: (b) => b?.role === 'admin' || `role=${b?.role}`,
  });

  await call('admin: list users', 'GET', '/admin/users?limit=5', { jar: user, expect: 200 });
  await call('admin: list buildings', 'GET', '/admin/maps/buildings', { jar: user, expect: 200 });
  await call('admin: list events', 'GET', '/admin/events', { jar: user, expect: 200 });

  const adminEvent = await call('admin: create global event', 'POST', '/admin/events', {
    jar: user,
    body: {
      title: 'E2E global event',
      buildingCode: 'E2E',
      roomCodeId: 'E2E-AULA',
      startsAt: new Date(Date.now() + 3600_000).toISOString(),
      isPublished: true,
    },
    expect: 201,
  });
  const adminEventId = adminEvent.body?.id;
  await call('events: global visible to guest', 'GET', `/events/${adminEventId}`, {
    jar: guest,
    expect: 200,
  });
  await call('admin: patch global event', 'PATCH', `/admin/events/${adminEventId}`, {
    jar: user,
    body: { isPublished: false },
    expect: 200,
  });
  await call('events: unpublished hidden from guest -> 404', 'GET', `/events/${adminEventId}`, {
    jar: guest,
    expect: 404,
  });
  await call('admin: delete global event', 'DELETE', `/admin/events/${adminEventId}`, {
    jar: user,
    expect: 204,
  });

  if (live) {
    const adminRooms = await call(`admin: list rooms ${live.code}`, 'GET', `/admin/rooms/${live.code}`, {
      jar: user,
      expect: 200,
    });
    const firstRoom = (adminRooms.body?.items ?? [])[0];
    if (firstRoom) {
      await call('admin: patch room metadata (PATCH works)', 'PATCH', `/admin/rooms/${live.code}/${firstRoom.codeId}`, {
        jar: user,
        body: { label: firstRoom.label ?? 'E2E label' },
        expect: 200,
      });
    }
  }

  // --- 10. Client-logs sink ----------------------------------------------------
  await call('client-logs: ingest frontend failure report', 'POST', '/client-logs', {
    body: {
      entries: [
        { app: 'web', level: 'error', message: 'E2E synthetic failure', url: '/fake', status: 500 },
      ],
    },
    expect: 202,
  });

  // --- 11. Logout -----------------------------------------------------------
  await call('auth: logout', 'POST', '/auth/logout', { jar: user, expect: 204 });
  await call('auth: me after logout -> guest', 'GET', '/auth/me', {
    jar: user,
    expect: 200,
    check: (b) => b?.kind === 'guest' || `kind=${b?.kind}`,
  });

  // Cleanup test artifacts.
  sql(`DELETE FROM events WHERE building_code='E2E'`);
  sql(`DELETE FROM saved_rooms WHERE building_code='E2E'`);
  sql(`DELETE FROM saved_routes WHERE building_code='E2E'`);
  if (guestId) sql(`DELETE FROM users WHERE id='${guestId}'`);
  if (userId) sql(`DELETE FROM users WHERE id='${userId}'`);

  // --- Summary ----------------------------------------------------------------
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass);
  const lines = [
    '',
    `E2E audit ${runId}`,
    `Total: ${results.length}  Passed: ${passed}  Failed: ${failed.length}`,
    ...failed.map((f) => `  FAIL: ${f.name} (status ${f.status}, expected ${f.expected}) ${f.note ?? ''}`),
    '',
    `Full per-request log: ${LOG_FILE}`,
  ];
  const summary = lines.join('\n');
  console.log(summary);
  writeFileSync(SUMMARY_FILE, summary);
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error('E2E audit crashed:', error);
  logLine({ ts: new Date().toISOString(), fatal: String(error?.stack ?? error) });
  process.exit(2);
});
