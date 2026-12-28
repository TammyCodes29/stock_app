export type VolumeSpike = {
    currentVolume: number;
    averageVolume: number;
    multiplier: number;
};

export function calculateVolumeSpike(
    volumes: readonly number[],
    multiplier = 2,
    lookback = 20
): VolumeSpike | null {
    if (!Number.isFinite(multiplier) || multiplier <= 1 || !Number.isInteger(lookback) || lookback < 1) return null;
    if (volumes.length < 2) return null;

    const currentVolume = volumes[volumes.length - 1];
    const history = volumes.slice(Math.max(0, volumes.length - lookback - 1), -1);
    if (!Number.isFinite(currentVolume) || currentVolume <= 0 || history.length === 0
        || history.some((volume) => !Number.isFinite(volume) || volume < 0)) return null;

    const averageVolume = history.reduce((sum, volume) => sum + volume, 0) / history.length;
    if (!Number.isFinite(averageVolume) || averageVolume <= 0) return null;
    return { currentVolume, averageVolume, multiplier };
}

export function isVolumeAlertTriggered(currentVolume: number, averageVolume: number, multiplier: number) {
    if (!Number.isFinite(currentVolume) || currentVolume <= 0) return false;
    if (!Number.isFinite(averageVolume) || averageVolume <= 0) return false;
    if (!Number.isFinite(multiplier) || multiplier <= 1) return false;
    return currentVolume >= averageVolume * multiplier;
}