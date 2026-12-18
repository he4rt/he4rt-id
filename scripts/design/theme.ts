import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { lint, type ResolvedValue } from '@google/design.md/linter';

export const designPath = resolve('DESIGN.md');
export const themePath = resolve('resources/css/theme.generated.css');

function cssName(key: string) {
    return key.replaceAll('.', '-').replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
}

export function renderTheme(source: string) {
    const { designSystem, findings } = lint(source, { filePath: designPath });
    const problems = findings.filter((finding) => finding.severity !== 'info');
    if (problems.length) {
        throw new Error(problems.map(({ rule, message }) => `DESIGN.md [${rule}] ${message}`).join('\n'));
    }

    const tokens = new Map<string, string>();
    function emit(key: string, value: ResolvedValue) {
        const name = '--ds-' + cssName(key);
        if (!/^--ds-[a-z0-9-]+$/.test(name) || tokens.has(name)) {
            throw new Error(`Invalid or duplicate DESIGN.md token: ${key}`);
        }

        if (typeof value === 'object') {
            switch (value.type) {
                case 'color':
                    tokens.set(
                        name,
                        value.a == null ? value.hex : `rgb(${value.r} ${value.g} ${value.b} / ${value.a})`,
                    );
                    return;
                case 'dimension':
                    tokens.set(name, `${value.value}${value.unit}`);
                    return;
                case 'typography':
                case 'motion':
                    for (const [prop, part] of Object.entries(value)) {
                        if (prop !== 'type' && part !== undefined) {
                            emit(`${key}.${prop}`, prop === 'fontFamily' ? JSON.stringify(part) : part);
                        }
                    }
                    return;
            }
        }
        tokens.set(name, String(value));
    }

    for (const [key, value] of designSystem.symbolTable) {
        emit(key, value);
    }
    for (const [key, component] of designSystem.components) {
        for (const [prop, value] of component.properties) {
            emit(`components.${key}.${prop}`, value);
        }
    }

    const bridge = readFileSync('resources/css/heroui.css', 'utf8');
    for (const [, name] of bridge.matchAll(/var\((--ds-[\w-]+)/g)) {
        if (!tokens.has(name)) throw new Error(`DESIGN.md is missing a token used by heroui.css: ${name}`);
    }
    const declarations = Array.from(tokens, ([name, value]) => {
        if (/[;{}\r\n]|\/\*/.test(value)) throw new Error(`Invalid CSS value for ${name}`);
        return `    ${name}: ${value};`;
    });
    return ['/* Generated from DESIGN.md by npm run design:build. */', ':root {', ...declarations, '}', ''].join('\n');
}

export function buildTheme(check = false) {
    const css = renderTheme(readFileSync(designPath, 'utf8'));
    if (existsSync(themePath) && readFileSync(themePath, 'utf8') === css) return;
    if (check) throw new Error('The theme is out of date. Run npm run design:build and commit theme.generated.css.');
    writeFileSync(themePath, css);
}
