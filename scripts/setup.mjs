import { execFileSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

if (!existsSync('.env')) {
    copyFileSync('.env.example', '.env', constants.COPYFILE_EXCL);
}

function laravel(command) {
    execFileSync('cargo', ['run', '--quiet', '--locked', '--', command], { stdio: 'inherit' });
}

const env = parseEnv(readFileSync('.env', 'utf8'));
if (!env.APP_KEY && !process.env.APP_KEY) laravel('key:generate');
laravel('migrate');
