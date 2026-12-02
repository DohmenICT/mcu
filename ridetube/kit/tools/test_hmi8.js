'use strict';

const assert = require('assert');
const hmi8 = require('../runtime/hmi8');

assert.strictEqual(hmi8.active(null), false);
assert.strictEqual(hmi8.active({ getByName: () => null }), false);
assert.strictEqual(hmi8.active({ getByName: (name) => name === 'KIT_HMI_ID8' ? {} : null }), true);

const id8Button = { _uiDescription: { rows: [{ PrimaryText: {}, FrequencyText: {} }] } };
const id8Label = { _uiDescription: { rows: [{ Text: {} }] } };
assert.strictEqual(hmi8.cell(true, id8Button, 'Text'), 'PrimaryText');
assert.strictEqual(hmi8.cell(true, id8Button, 'Text2ndRow'), 'FrequencyText');
assert.strictEqual(hmi8.cell(true, id8Label, 'Text'), 'Text');
assert.strictEqual(hmi8.cell(false, id8Button, 'Text1stCol'), 'Text1stCol');
assert.strictEqual(hmi8.cell(true, id8Button, 'Graphic'), 'Graphic');

console.log('hmi8 runtime: all ok');
