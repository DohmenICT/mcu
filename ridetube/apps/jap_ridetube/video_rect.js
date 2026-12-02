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

function videoAspect(rect, place, id8) {
    const size = String(rect).split('x').map(Number);
    const aspect = size[0] / size[1];
    if (id8 && place && place.full && place.w === 1920 && place.h === 720) return aspect * 4 / 3;
    return aspect;
}

module.exports = { decoderRect, videoAspect };
