import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { home, origins, names, secret } from './settings.mjs';
import { required } from './workers.mjs';
import { hash, random } from './http.mjs';

export const builtins = Object.entries(origins).map(([id, origin]) => ({
    id,
    name: names[id],
    origin,
    callback: origin + '/callback',
    internal: true,
    status: 'active',
}));
export class Store {
    constructor(op, path = join(home, 'registry.sqlite')) {
        this.op = op;
        this.db = new DatabaseSync(path);
        this.db.exec(`
      PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS apps(id TEXT PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,callback TEXT NOT NULL UNIQUE,status TEXT NOT NULL DEFAULT 'pending');
      CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY,binding TEXT NOT NULL,client TEXT NOT NULL,created INTEGER NOT NULL,body TEXT NOT NULL,account INTEGER,reauth INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS withdrawn(account INTEGER,client TEXT,PRIMARY KEY(account,client));
      CREATE TABLE IF NOT EXISTS events(account INTEGER NOT NULL,client TEXT,action TEXT NOT NULL,at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS recent ON events(account,at);
    `);
    }
    async reconcile() {
        // Após interrupção, concluir remoções antes de expor os endpoints.
        for (const { id, status } of this.db
            .prepare("SELECT id,status FROM apps WHERE status IN ('creating','disabling')")
            .all()) {
            await required(this.op('disable', { client_id: id }));
            if (status === 'creating') this.db.prepare('DELETE FROM apps WHERE id=?').run(id);
            else this.db.prepare("UPDATE apps SET status='disabled' WHERE id=?").run(id);
        }
    }
    async ready() {
        await this.reconcile();
        for (const { id, callback } of builtins)
            await required(this.op('register', { client_id: id, callback, secret: secret(id) }));
    }
    lookup(id) {
        return (
            builtins.find((a) => a.id === id) ??
            this.db.prepare("SELECT * FROM apps WHERE id=? AND status='active'").get(id)
        );
    }
    list(owner) {
        return this.db.prepare('SELECT * FROM apps WHERE owner=? ORDER BY rowid DESC').all(owner);
    }
    pending() {
        return this.db.prepare("SELECT id,owner,name,callback FROM apps WHERE status='pending'").all();
    }
    async create(owner, name, callback) {
        const id = 'app' + randomBytes(12).toString('hex');
        const token = randomBytes(32).toString('hex');
        this.db
            .prepare("INSERT INTO apps(id,owner,name,callback,status) VALUES(?,?,?,?,'creating')")
            .run(id, owner, name, callback);
        try {
            await required(this.op('register', { client_id: id, secret: token, callback }));
        } catch (e) {
            this.db.prepare('DELETE FROM apps WHERE id=?').run(id);
            throw e;
        }
        this.db.prepare("UPDATE apps SET status='pending' WHERE id=?").run(id);
        return { id, token };
    }
    approve(id) {
        return this.db.prepare("UPDATE apps SET status='active' WHERE id=? AND status='pending'").run(id).changes === 1;
    }
    changing = new Set();
    async change(owner, id, action) {
        if (!['rotate', 'disable'].includes(action) || this.changing.has(id)) return null;
        this.changing.add(id);
        try {
            return await this.#change(owner, id, action);
        } finally {
            this.changing.delete(id);
        }
    }
    async #change(owner, id, action) {
        const app = this.db
            .prepare("SELECT * FROM apps WHERE owner=? AND id=? AND status IN ('pending','active','disabling')")
            .get(owner, id);
        if (!app || (app.status === 'disabling' && action !== 'disable')) return null;
        this.db.prepare('DELETE FROM attempts WHERE client=?').run(id);
        if (action === 'disable') {
            this.db.prepare("UPDATE apps SET status='disabling' WHERE id=?").run(id);
            await required(this.op('disable', { client_id: id }));
            this.db.prepare("UPDATE apps SET status='disabled' WHERE id=?").run(id);
            return { id };
        }
        const token = randomBytes(32).toString('hex');
        await required(this.op('register', { client_id: id, callback: app.callback, secret: token }));
        return { id, token };
    }
    start(body, binding, account, reauth) {
        const id = random();
        this.db.prepare('DELETE FROM attempts WHERE created<=?').run(Date.now() - 300000);
        this.db
            .prepare('INSERT INTO attempts(id,binding,client,body,created,account,reauth) VALUES(?,?,?,?,?,?,?)')
            .run(id, hash(binding), body.client_id, JSON.stringify(body), Date.now(), account ?? null, Number(reauth));
        return id;
    }
    attempt(id, binding) {
        if (!id || !binding || !/^[A-Za-z0-9_-]{43}$/.test(id)) return null;
        const item = this.db
            .prepare('SELECT * FROM attempts WHERE id=? AND binding=? AND created>?')
            .get(id, hash(binding), Date.now() - 300000);
        if (!item || !this.lookup(item.client)) return null;
        return { ...item, body: JSON.parse(item.body) };
    }
    bind(id, account) {
        return (
            this.db
                .prepare('UPDATE attempts SET account=? WHERE id=? AND (account IS NULL OR account=?)')
                .run(account, id, account).changes === 1
        );
    }
    restart(id) {
        this.db.prepare('UPDATE attempts SET reauth=2 WHERE id=? AND reauth=1').run(id);
    }
    complete(id, account) {
        return (
            this.db
                .prepare('DELETE FROM attempts WHERE id=? AND account=? AND created>?')
                .run(id, account, Date.now() - 300000).changes === 1
        );
    }
    event(user, action, client = null) {
        this.db.prepare('INSERT INTO events VALUES(?,?,?,?)').run(user, client, action, Date.now());
        this.db.prepare('DELETE FROM events WHERE at<?').run(Date.now() - 30 * 86400000);
    }
    recent(account) {
        return this.db.prepare('SELECT * FROM events WHERE account=? ORDER BY rowid DESC LIMIT 8').all(account);
    }
    withdrawn(account, client) {
        return !!this.db.prepare('SELECT 1 FROM withdrawn WHERE account=? AND client=?').get(account, client);
    }
    allow(account, client) {
        this.db.prepare('DELETE FROM withdrawn WHERE account=? AND client=?').run(account, client);
    }
    async revoke(user_id, client_id) {
        this.db.prepare('INSERT OR IGNORE INTO withdrawn VALUES(?,?)').run(user_id, client_id);
        this.db.prepare('DELETE FROM attempts WHERE account=? AND client=?').run(user_id, client_id);
        await required(this.op('revoke', { user_id, client_id }));
        this.event(user_id, 'Acesso retirado', client_id);
    }
    async grants(user_id) {
        return (await required(this.op('grants', { user_id }))).clients;
    }
}
