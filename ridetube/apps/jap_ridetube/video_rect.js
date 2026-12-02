'use strict';

function even(v, max) {
    return Math.min(max, Math.max(16, Math.round(v / 2) * 2));
}

function decoderRect(place, box, id8) {
    const s = (place && place.scale) || 1;
    if (place && place.full && id8) {
        return even(Math.min(2048, place.h * 16 / 9), 2048) + 'x' + even(place.h, 2048);
    }
    if (place && place.full) return even(place.w, 2048) + 'x' + even(place.h, 2048);
    return even(box.w * s, 1920) + 'x' + even(box.h * s, 720);
}

module.exports = { decoderRect };
