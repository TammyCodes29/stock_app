import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePushSubscription } from './validation.ts';

const validSubscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/subscription-token',
    expirationTime: null,
    keys: { p256dh: 'A'.repeat(65), auth: 'B'.repeat(22) },
};

test('push subscriptions accept HTTPS browser push-provider endpoints and valid keys', () => {
    assert.deepEqual(parsePushSubscription(validSubscription), validSubscription);
});

test('push subscriptions reject non-HTTPS and non-provider endpoints to prevent SSRF', () => {
    assert.equal(parsePushSubscription({ ...validSubscription, endpoint: 'http://fcm.googleapis.com/send/token' }), null);
    assert.equal(parsePushSubscription({ ...validSubscription, endpoint: 'https://127.0.0.1/admin' }), null);
    assert.equal(parsePushSubscription({ ...validSubscription, endpoint: 'https://attacker.example/push' }), null);
});

test('push subscriptions reject malformed key and expiration data', () => {
    assert.equal(parsePushSubscription({ ...validSubscription, keys: { p256dh: 'bad', auth: 'short' } }), null);
    assert.equal(parsePushSubscription({ ...validSubscription, expirationTime: Number.NaN }), null);
});