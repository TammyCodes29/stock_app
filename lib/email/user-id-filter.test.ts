import assert from 'node:assert/strict';
import test from 'node:test';
import { ObjectId } from 'mongodb';
import { createUserIdFilter } from './user-id-filter.ts';

test('user lookup matches string IDs and ObjectId-backed Better Auth records', () => {
    const userId = '0123456789abcdef01234567';
    const alternatives = createUserIdFilter(userId).$or ?? [];

    assert.deepEqual(alternatives[0], { id: userId });
    assert.equal(alternatives.some((filter) => {
        const id = (filter as { _id?: unknown })._id;
        return id instanceof ObjectId && id.equals(new ObjectId(userId));
    }), true);
});

test('user lookup does not attempt ObjectId conversion for non-ObjectId IDs', () => {
    const userId = 'better-auth-user-id';

    assert.deepEqual(createUserIdFilter(userId).$or, [{ id: userId }]);
});