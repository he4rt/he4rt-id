import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';

export const ATTEMPT_SECONDS = 300;
export const SESSION_SECONDS = 2 * 60 * 60;
export const random = () => randomBytes(32).toString('base64url');
const digest = (value) => createHash('sha256').update(value).digest('hex');

export function productStore(path, product, now = () => Math.floor(Date.now() / 1000)) {
    const db = new DatabaseSync(path);
    db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY,
      issuer TEXT NOT NULL,
      subject TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student','instructor','attendee')),
      UNIQUE (issuer, subject)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES accounts(id),
      central_session TEXT,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      state TEXT PRIMARY KEY,
      binding TEXT NOT NULL,
      nonce TEXT NOT NULL,
      verifier TEXT NOT NULL,
      mode TEXT NOT NULL,
      started INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS selections (
      user_id INTEGER NOT NULL REFERENCES accounts(id),
      entry INTEGER NOT NULL,
      PRIMARY KEY (user_id, entry)
    );
  `);
    if (!db.prepare("SELECT 1 FROM pragma_table_info('sessions') WHERE name='central_session'").get()) {
        db.exec('ALTER TABLE sessions ADD COLUMN central_session TEXT');
    }

    function logout(key) {
        if (key) db.prepare('DELETE FROM sessions WHERE hash=?').run(digest(key));
    }
    function begin({ state, binding, nonce, verifier, mode }) {
        db.prepare('DELETE FROM attempts WHERE started<=?').run(now() - ATTEMPT_SECONDS);
        db.prepare('INSERT INTO attempts VALUES (?, ?, ?, ?, ?, ?)').run(
            state,
            digest(binding),
            nonce,
            verifier,
            mode,
            now(),
        );
    }
    function consume(state, binding) {
        if (!state || !binding) return;
        return db
            .prepare(`DELETE FROM attempts WHERE state=? AND binding=? AND started>? RETURNING *`)
            .get(state, digest(binding), now() - ATTEMPT_SECONDS);
    }
    function login({ iss, sub, session }, previous) {
        const key = random();
        db.exec('BEGIN IMMEDIATE');
        try {
            logout(previous);
            db.prepare('DELETE FROM sessions WHERE expires<=?').run(now());
            db.prepare('INSERT INTO accounts(issuer,subject,role) VALUES (?,?,?) ON CONFLICT DO NOTHING').run(
                iss,
                sub,
                product === 'academy' ? 'student' : 'attendee',
            );
            const { id } = db.prepare('SELECT id FROM accounts WHERE issuer=? AND subject=?').get(iss, sub);
            db.prepare('INSERT INTO sessions(hash,user_id,expires,central_session) VALUES (?, ?, ?, ?)').run(
                digest(key),
                id,
                now() + SESSION_SECONDS,
                session,
            );
            db.exec('COMMIT');
            return key;
        } catch (error) {
            db.exec('ROLLBACK');
            throw error;
        }
    }
    function reference(key) {
        if (!key) return;
        return db
            .prepare(`
          SELECT subject AS sub, central_session AS session FROM accounts JOIN sessions ON sessions.user_id=accounts.id
          WHERE hash=? AND expires>?
        `)
            .get(digest(key), now());
    }
    function user(key) {
        if (!key) return;
        const account = db
            .prepare(
                `
      SELECT id,role FROM accounts JOIN sessions ON sessions.user_id=accounts.id
      WHERE hash=? AND expires>? AND central_session IS NOT NULL
    `,
            )
            .get(digest(key), now());
        if (!account) return;
        const selections = db.prepare('SELECT entry FROM selections WHERE user_id=?').all(account.id);
        return { ...account, selections: selections.map((row) => row.entry) };
    }
    function owns(id, { iss, sub }) {
        return !!db.prepare('SELECT 1 FROM accounts WHERE id=? AND issuer=? AND subject=?').get(id, iss, sub);
    }
    function changeRole(id) {
        if (product !== 'academy') throw new Error('Papel gerenciado pela Conf');
        db.prepare(
            `UPDATE accounts SET role=CASE role WHEN 'instructor' THEN 'student' ELSE 'instructor' END WHERE id=?`,
        ).run(id);
    }
    function toggle(id, entry) {
        if (!db.prepare('DELETE FROM selections WHERE user_id=? AND entry=?').run(id, entry).changes) {
            db.prepare('INSERT INTO selections VALUES (?,?)').run(id, entry);
        }
    }
    return { begin, consume, login, logout, reference, user, owns, changeRole, toggle, close: () => db.close() };
}
