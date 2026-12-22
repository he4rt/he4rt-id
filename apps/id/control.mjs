import { connect } from 'node:net';
import { join } from 'node:path';

const [command, id] = process.argv.slice(2);
if (command === 'approve' && !/^app[a-f0-9]{24}$/.test(id ?? '')) {
    console.error('Informe o client_id que aparece em pending.');
    process.exit(2);
}
const socket = connect(join(process.env.HE4RT_HOME, 'control.sock'));
socket.setTimeout(15000, () => socket.destroy(Error()));
socket.on('connect', () => socket.write(command + ' ' + (id ?? '') + '\n'));
socket.on('error', () => {
    console.error('He4rt ID indisponível. Consulte scripts/he4rt-id logs.');
    process.exitCode = 1;
});
let output = '';
socket.on('data', (part) => (output += part));
socket.on('end', () => {
    const data = JSON.parse(output);
    console.log(JSON.stringify(data, null, 2));
    if (data.error || data.approved === false) process.exitCode = 1;
});
