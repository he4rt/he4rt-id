import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { registry } from './registry.mjs';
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
    constructor(op, path = join(home, 'registry.sqlite'), adapter = registry) {
        this.op = op;
        this.registry = adapter;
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
    async ready() {
        // Existing SQLite installations are a read-only source for the first import.
        for (const row of this.db.prepare('SELECT * FROM apps').all()) await this.registry('clients', row);
        await this.registry('reconcile');
        for (const { id, callback } of builtins)
            await required(this.op('register', { client_id: id, callback, secret: secret(id) }));
    }
    async lookup(id) {
        const builtin = builtins.find((a) => a.id === id);
        if (builtin) return builtin;
        if (!/^app[a-f0-9]{24}$/.test(id)) return null;
        return (await this.registry('lookup', { client_id: id })).app;
    }
    discard(id) {
        this.db.prepare('DELETE FROM attempts WHERE client=?').run(id);
    }
    start(body, binding, account, reauth) {
        const id = random();
        this.db.prepare('DELETE FROM attempts WHERE created<=?').run(Date.now() - 300000);
        this.db
            .prepare('INSERT INTO attempts(id,binding,client,body,created,account,reauth) VALUES(?,?,?,?,?,?,?)')
            .run(id, hash(binding), body.client_id, JSON.stringify(body), Date.now(), account ?? null, Number(reauth));
        return id;
    }
    async attempt(id, binding) {
        if (!id || !binding || !/^[A-Za-z0-9_-]{43}$/.test(id)) return null;
        const item = this.db
            .prepare('SELECT * FROM attempts WHERE id=? AND binding=? AND created>?')
            .get(id, hash(binding), Date.now() - 300000);
        if (!item || !(await this.lookup(item.client))) return null;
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
    async event(account, action, client_id) {
        await this.registry('activity', { account, action, client_id });
    }
    async recent(account) {
        const current = await this.registry('recent', { account });
        this.db.prepare('DELETE FROM events WHERE at<?').run(Date.now() - 30 * 86400000);
        const history = this.db
            .prepare('SELECT * FROM events WHERE account=? ORDER BY rowid DESC LIMIT 8')
            .all(account);
        return [...current, ...history].slice(0, 8);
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
        await this.event(user_id, 'Acesso retirado', client_id);
    }
    async grants(user_id) {
        return (await required(this.op('grants', { user_id }))).clients;
    }
}
