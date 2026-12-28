import assert from 'node:assert/strict';
import test from 'node:test';
import { isAdminEmail } from './admin.ts';

test('admin access uses a normalized server-side email allowlist', () => {
    const original = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = ' owner@example.com, ADMIN@example.com ';
    assert.equal(isAdminEmail('OWNER@example.com'), true);
    assert.equal(isAdminEmail('user@example.com'), false);
    assert.equal(isAdminEmail(null), false);
    if (original === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = original;
});

test('admin access is disabled when the allowlist is empty', () => {
    const original = process.env.ADMIN_EMAILS;
    delete process.env.ADMIN_EMAILS;
    assert.equal(isAdminEmail('owner@example.com'), false);
    if (original !== undefined) process.env.ADMIN_EMAILS = original;
});