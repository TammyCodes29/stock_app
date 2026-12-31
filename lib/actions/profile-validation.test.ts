import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAvatarImage } from './profile-validation.ts';

test('accepts a supported local PNG image data URL', () => {
    const image = 'data:image/png;base64,iVBORw0KGgo=';
    assert.deepEqual(parseAvatarImage(image), {
        success: true,
        image,
    });
});

test('accepts WebP signature bytes and rejects a mismatched RIFF payload', () => {
    const webp = `data:image/webp;base64,${Buffer.from('RIFF0000WEBP').toString('base64')}`;
    const invalidWebp = `data:image/webp;base64,${Buffer.from('RIFF0000NOPE').toString('base64')}`;

    assert.deepEqual(parseAvatarImage(webp), { success: true, image: webp });
    assert.deepEqual(parseAvatarImage(invalidWebp), { success: false });
});

test('treats an empty value or null as removing the avatar', () => {
    assert.deepEqual(parseAvatarImage('  '), { success: true, image: null });
    assert.deepEqual(parseAvatarImage(null), { success: true, image: null });
});

test('rejects remote URLs, unsupported types, malformed bytes, and oversized images', () => {
    const oversizedPng = Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        Buffer.alloc(512 * 1024),
    ]).toString('base64');
    assert.deepEqual(parseAvatarImage('https://example.com/avatar.png'), { success: false });
    assert.deepEqual(parseAvatarImage('data:image/svg+xml;base64,PHN2Zz4='), { success: false });
    assert.deepEqual(parseAvatarImage('data:image/png;base64,not-an-image'), { success: false });
    assert.deepEqual(parseAvatarImage(`data:image/png;base64,${oversizedPng}`), { success: false });
    assert.deepEqual(parseAvatarImage(42), { success: false });
});