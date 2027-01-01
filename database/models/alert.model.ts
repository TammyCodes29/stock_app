import { Schema, model, models, type Document, type Model } from 'mongoose';

export type PriceAlertDeliveryStatus = 'pending' | 'claimed' | 'sending' | 'sent' | 'skipped' | 'failed' | 'unknown';

export interface StockAlert extends Document {
    userId: string;
    email: string;
    symbol: string;
    company: string;
    alertName: string;
    alertType: 'upper' | 'lower';
    threshold: number;
    active: boolean;
    deliveryStatus: PriceAlertDeliveryStatus;
    createdAt: Date;
    triggeredAt?: Date;
    triggeredPrice?: number;
    claimToken?: string;
    claimStartedAt?: Date;
    sendingStartedAt?: Date;
}

const StockAlertSchema = new Schema<StockAlert>(
    {
        userId: { type: String, required: true, index: true },
        email: { type: String, required: true, lowercase: true, trim: true },
        symbol: { type: String, required: true, uppercase: true, trim: true, index: true },
        company: { type: String, required: true, trim: true },
        alertName: { type: String, required: true, trim: true },
        alertType: { type: String, enum: ['upper', 'lower'], required: true },
        threshold: { type: Number, required: true, min: 0 },
        active: { type: Boolean, default: true, index: true },
        deliveryStatus: { type: String, enum: ['pending', 'claimed', 'sending', 'sent', 'skipped', 'failed', 'unknown'], default: 'pending', index: true },
        triggeredAt: { type: Date },
        triggeredPrice: { type: Number },
        claimToken: { type: String },
        claimStartedAt: { type: Date },
        sendingStartedAt: { type: Date },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

StockAlertSchema.index({ userId: 1, symbol: 1, active: 1 });
StockAlertSchema.index({ active: 1, deliveryStatus: 1, symbol: 1 });

export const StockAlertModel: Model<StockAlert> =
    (models?.StockAlert as Model<StockAlert>) || model<StockAlert>('StockAlert', StockAlertSchema);