'use strict';

const assert = require('assert');
const { decoderRect } = require('./video_rect');

const box = { w: 1576, h: 432 };

assert.strictEqual(decoderRect({ full: true, w: 1920, h: 720 }, box, true), '1280x720');
assert.strictEqual(decoderRect({ full: true, w: 1920, h: 720 }, box, false), '1920x720');
assert.strictEqual(decoderRect({ full: false, scale: 1.2 }, box, true), '1892x518');

console.log('video rectangle tests passed');
