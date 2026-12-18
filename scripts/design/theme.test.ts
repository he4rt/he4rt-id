import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { designPath, renderTheme } from './theme.ts';

const source = readFileSync(designPath, 'utf8');

await test('resolves edited references, typography, spacing and motion into CSS', () => {
    const edited = source
        .replace('fontSize: 1.125rem', 'fontSize: 1.25rem')
        .replace(/^  compact: .+$/m, '  compact: 19px')
        .replace(/^    fontFamily: .+$/m, '    fontFamily: "Example Sans"')
        .replace(/^    duration: .+$/m, '    duration: 75ms');
    const css = renderTheme(edited);
    assert.match(css, /--ds-typography-section-title-font-size: 1.25rem;/);
    assert.match(css, /--ds-components-panel-content-compact-padding: 19px;/);
    assert.match(css, /--ds-typography-body-font-family: "Example Sans";/);
    assert.match(css, /--ds-motion-state-change-duration: 75ms;/);
});

await test('rejects unresolved references and missing bridge inputs', () => {
    assert.throws(() => renderTheme(source.replace('{colors.primary}', '{colors.not-found}')), /broken-ref/);
    assert.throws(() => renderTheme(source.replace(/^  base: .+$/m, '')), /--ds-rounded-base/);
});

await test('rejects inaccessible text on a component surface', () => {
    const edited = source.replace('textColor: "{colors.on-primary}"', 'textColor: "{colors.primary}"');
    assert.throws(() => renderTheme(edited), /contrast-ratio/);
});

await test('rejects duplicate CSS names after flattening the token hierarchy', () => {
    const edited = source.replace('spacing:\n', 'spacing:\n  sheet-gap: 4px\n  sheetGap: 8px\n');
    assert.throws(() => renderTheme(edited), /duplicate DESIGN.md token/);
});
