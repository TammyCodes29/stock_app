import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateVolumeSpike, isVolumeAlertTriggered } from './volume-alerts.ts';

test('volume spike compares the current session to prior sessions only', () => {
    assert.deepEqual(calculateVolumeSpike([100, 200, 300], 2), {
        currentVolume: 300,
        averageVolume: 150,
        multiplier: 2,
    });
});

test('volume alerts trigger at their multiplier and reject unusable history', () => {
    assert.equal(isVolumeAlertTriggered(300, 150, 2), true);
    assert.equal(isVolumeAlertTriggered(299, 150, 2), false);
    assert.equal(isVolumeAlertTriggered(0, 150, 2), false);
    assert.equal(calculateVolumeSpike([100], 1), null);
});