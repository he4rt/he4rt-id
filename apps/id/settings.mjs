import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const home = process.env.HE4RT_HOME ?? join(homedir(), '.local/state/he4rt-id');
export const passwordOnly = existsSync(join(home, 'local-password-only'));
export const issuer = 'https://id.he4rt.localhost:19443';
export const origins = {
    academy: 'https://academy.he4rt.localhost:19101',
    conf: 'https://conf.he4rt.localhost:19102',
    developers: 'https://developers.he4rt.localhost:19103',
};
export const names = { academy: 'He4rt Academy', conf: 'He4rt Conf', developers: 'He4rt Developers' };
export const secret = (id) => readFileSync(join(home, id + '.secret'), 'utf8').trim();
export const cert = join(home, 'tls.pem');
export const key = join(home, 'tls.key');
export const tls = () => ({ cert: readFileSync(cert), key: readFileSync(key) });
