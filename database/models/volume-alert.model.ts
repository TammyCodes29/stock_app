import { Schema, model, models, type Document, type Model } from 'mongoose';

export type VolumeAlertDeliveryStatus = 'pending' | 'claimed' | 'sending' | 'sent' | 'skipped' | 'failed' | 'unknown';

export interface StockVolumeAlert extends Document {
    userId: string;
    email: string;
    symbol: string;
    company: string;
    thresholdMultiplier: number;
    active: boolean;
    deliveryStatus: VolumeAlertDeliveryStatus;
    createdAt: Date;
    triggeredAt?: Date;
    currentVolume?: number;
    averageVolume?: number;
    claimToken?: string;
    claimStartedAt?: Date;
    sendingStartedAt?: Date;
}

const StockVolumeAlertSchema = new Schema<StockVolumeAlert>(
    {
        userId: { type: String, required: true, index: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        symbol: { type: String, required: true, uppercase: true, trim: true, index: true },
        company: { type: String, required: true, trim: true },
        thresholdMultiplier: { type: Number, required: true, min: 1.01, max: 100 },
        active: { type: Boolean, default: true, index: true },
        deliveryStatus: { type: String, enum: ['pending', 'claimed', 'sending', 'sent', 'skipped', 'failed', 'unknown'], default: 'pending', index: true },
        triggeredAt: { type: Date },
        currentVolume: { type: Number },
        averageVolume: { type: Number },
        claimToken: { type: String },
        claimStartedAt: { type: Date },
        sendingStartedAt: { type: Date },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

StockVolumeAlertSchema.index({ active: 1, deliveryStatus: 1, symbol: 1 });
StockVolumeAlertSchema.index({ userId: 1, symbol: 1, active: 1 });

export const StockVolumeAlertModel: Model<StockVolumeAlert> =
    (models?.StockVolumeAlert as Model<StockVolumeAlert>) || model<StockVolumeAlert>('StockVolumeAlert', StockVolumeAlertSchema);