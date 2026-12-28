import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const dbModuleUrl = new URL('../server/db.js', import.meta.url).href;

function runDbInit(dbPath) {
  const result = spawnSync(
    process.execPath,
    ['--input-type=module', '-e', `import {db} from ${JSON.stringify(dbModuleUrl)}; db.close();`],
    {
      cwd: projectRoot,
      env: {...process.env, DB_PATH: dbPath},
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, `Khởi tạo DB thất bại: ${result.stderr}`);
}

test('Task 1: DB mới có cột attendees trong bảng bookings', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'attendees-new-db-'));
  const dbPath = join(tempDir, 'new.db');
  try {
    runDbInit(dbPath);
    const db = new DatabaseSync(dbPath);
    try {
      const columns = db.prepare('PRAGMA table_info(bookings)').all();
      const attendeesCol = columns.find((col) => col.name === 'attendees');
      assert.ok(attendeesCol, 'Bảng bookings phải có cột attendees');
      assert.equal(attendeesCol.type.toUpperCase(), 'INTEGER');
      assert.equal(attendeesCol.notnull, 0, 'Cột attendees phải cho phép NULL để tương thích lịch cũ');
    } finally {
      db.close();
    }
  } finally {
    rmSync(tempDir, {recursive: true, force: true});
  }
});

test('Task 1: DB cũ chưa có cột attendees vẫn nâng cấp an toàn, giữ nguyên lịch cũ và chạy lại idempotent', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'attendees-legacy-db-'));
  const dbPath = join(tempDir, 'legacy.db');
  try {
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE rooms (id INTEGER PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL);
      CREATE TABLE bookings (
        id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id), owner TEXT NOT NULL,
        title TEXT NOT NULL, date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'booked', series_id TEXT
      );
      INSERT INTO rooms (id, name, capacity) VALUES (1, 'Phòng Sen', 6);
      INSERT INTO bookings (room_id, owner, title, date, start_time, end_time, status)
      VALUES (1, 'Nam', 'Lịch cũ trước nâng cấp', '2026-12-20', '09:00', '10:00', 'booked');
    `);
    legacy.close();

    // Lần 1: migration
    runDbInit(dbPath);
    // Lần 2: đảm bảo chạy lại không lỗi
    runDbInit(dbPath);

    const upgraded = new DatabaseSync(dbPath);
    try {
      const columns = upgraded.prepare('PRAGMA table_info(bookings)').all();
      assert.ok(columns.some((col) => col.name === 'attendees'), 'DB cũ sau nâng cấp phải có cột attendees');

      const rows = upgraded.prepare('SELECT id, title, owner, status, attendees FROM bookings').all();
      assert.equal(rows.length, 1);
      assert.equal(rows[0].title, 'Lịch cũ trước nâng cấp');
      assert.equal(rows[0].owner, 'Nam');
      assert.equal(rows[0].status, 'booked');
      assert.equal(rows[0].attendees, null);
    } finally {
      upgraded.close();
    }
  } finally {
    rmSync(tempDir, {recursive: true, force: true});
  }
});

test('Task 2: validateAttendees kiểm số nguyên từ 1 đến sức chứa phòng', async () => {
  const {validateAttendees} = await import('../src/attendees.js');

  assert.deepEqual(validateAttendees(1, 6), {ok: true, value: 1});
  assert.deepEqual(validateAttendees(6, 6), {ok: true, value: 6});
  assert.deepEqual(validateAttendees('4', 6), {ok: true, value: 4});

  for (const invalid of [0, -1, 1.5, 'abc', '', null, undefined, NaN]) {
    const res = validateAttendees(invalid, 6);
    assert.equal(res.ok, false, `Giá trị ${String(invalid)} phải bị từ chối`);
    assert.match(res.error, /số nguyên/i);
  }

  const over = validateAttendees(7, 6);
  assert.equal(over.ok, false);
  assert.match(over.error, /6/);
});
