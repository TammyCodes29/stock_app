import assert from 'node:assert/strict';
import test from 'node:test';
import {
    DEFAULT_EMAIL_NOTIFICATION_PREFERENCES,
    isEmailNotificationPreferences,
    normalizeEmailNotificationPreferences,
} from './preferences-types.ts';

test('existing accounts without email preferences keep all recurring email categories enabled', () => {
    assert.deepEqual(normalizeEmailNotificationPreferences(undefined), DEFAULT_EMAIL_NOTIFICATION_PREFERENCES);
});

test('email preferences normalize missing or invalid values to enabled defaults', () => {
    assert.deepEqual(normalizeEmailNotificationPreferences({ dailyNews: false, priceAlerts: 'off' }), {
        dailyNews: false,
        priceAlerts: true,
        volumeAlerts: true,
    });
});

test('email preference updates require a boolean choice for every recurring category', () => {
    assert.equal(isEmailNotificationPreferences(DEFAULT_EMAIL_NOTIFICATION_PREFERENCES), true);
    assert.equal(isEmailNotificationPreferences({ dailyNews: false, priceAlerts: true }), false);
    assert.equal(isEmailNotificationPreferences({ dailyNews: false, priceAlerts: true, volumeAlerts: 'yes' }), false);
});