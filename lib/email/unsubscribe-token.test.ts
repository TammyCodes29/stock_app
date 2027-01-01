import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmailUnsubscribeToken, verifyEmailUnsubscribeToken } from './unsubscribe-token.ts';

const secret = 'test-secret-with-enough-entropy-for-this-unit-test';

test('email unsubscribe token round-trips the user and category without exposing either in the URL', () => {
    const token = createEmailUnsubscribeToken('user-123', 'dailyNews', secret);
    assert.deepEqual(verifyEmailUnsubscribeToken(token, secret), { userId: 'user-123', category: 'dailyNews' });
    assert.equal(token.includes('user-123'), false);
});

test('email unsubscribe token rejects tampering, malformed claims, and a different secret', () => {
    const token = createEmailUnsubscribeToken('user-123', 'priceAlerts', secret);
    const [iv, payload, tag] = token.split('.');
    const tamperedTag = `${tag[0] === 'A' ? 'B' : 'A'}${tag.slice(1)}`;
    assert.equal(verifyEmailUnsubscribeToken(`${iv}.${payload}.${tamperedTag}`, secret), null);
    assert.equal(verifyEmailUnsubscribeToken(token, 'another-secret'), null);
    assert.equal(verifyEmailUnsubscribeToken('not-a-token', secret), null);
});

test('email unsubscribe token rejects invalid categories and missing encryption configuration', () => {
    assert.throws(() => createEmailUnsubscribeToken('user-123', 'dailyNews', ''));
    assert.throws(() => createEmailUnsubscribeToken('user-123', 'welcome' as 'dailyNews', secret));
});