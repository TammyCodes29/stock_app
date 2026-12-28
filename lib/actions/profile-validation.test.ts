import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAvatarImageUrl } from './profile-validation.ts';

test('accepts and normalizes HTTPS avatar URLs', () => {
    assert.deepEqual(parseAvatarImageUrl(' https://example.com/avatar.png '), {
        success: true,
        image: 'https://example.com/avatar.png',
    });
});

test('treats an empty URL as removing the avatar', () => {
    assert.deepEqual(parseAvatarImageUrl('  '), { success: true, image: null });
    assert.deepEqual(parseAvatarImageUrl(null), { success: true, image: null });
});

test('rejects non-HTTPS, malformed, credentialed, and oversized URLs', () => {
    assert.deepEqual(parseAvatarImageUrl('http://example.com/avatar.png'), { success: false });
    assert.deepEqual(parseAvatarImageUrl('javascript:alert(1)'), { success: false });
    assert.deepEqual(parseAvatarImageUrl('https://user:password@example.com/avatar.png'), { success: false });
    assert.deepEqual(parseAvatarImageUrl('not a URL'), { success: false });
    assert.deepEqual(parseAvatarImageUrl(`https://example.com/${'a'.repeat(2048)}`), { success: false });
    assert.deepEqual(parseAvatarImageUrl(42), { success: false });
});