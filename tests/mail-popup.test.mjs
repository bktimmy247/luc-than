import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const css = read('src/ui/mail-hall.css');
const runtime = read('src/ui/mail-hall-runtime.js');

test('Hòm thư is a popup, not a full-screen takeover', () => {
  // The root is only the dimming scrim: a translucent background with a
  // centred card inside it, so the hub stays visible above and below.
  assert.match(css, /#hvMailRoot\{[^}]*background:rgba\([^)]*\.\d\d?\)/);
  assert.doesNotMatch(css, /#hvMailRoot\{[^}]*background:#f3e4c4/);
  assert.match(css, /\.hv-mail-panel\{[^}]*max-width:560px/);
  assert.match(css, /\.hv-mail-panel\{[^}]*max-height:calc\(100dvh/);
  assert.match(css, /\.hv-mail-panel\{[^}]*border-radius/);
});

test('popup body scrolls inside the card and the card is a dialog', () => {
  assert.match(css, /\.hv-mail-stage\{[^}]*overflow-y:auto/);
  assert.match(css, /\.hv-mail-stage\{[^}]*min-height:0/);
  assert.match(runtime, /role="dialog"/);
  assert.match(runtime, /aria-modal="true"/);
});

test('the scrim closes the popup but clicks inside the card do not', () => {
  assert.match(runtime, /closest\(['"]\.hv-mail-panel['"]\)\)\s*navTo\(['"]hub['"]\)/);
  // Never a document-level listener: the hall owns its own events.
  assert.doesNotMatch(runtime, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
});
