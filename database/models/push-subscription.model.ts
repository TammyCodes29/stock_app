import { Schema, model, models, type Document, type Model } from 'mongoose';

export interface PushSubscriptionRecord extends Document {
    userId: string;
    endpoint: string;
    expirationTime: number | null;
    keys: {
        p256dh: string;
        auth: string;
    };
    createdAt: Date;
    updatedAt: Date;
}

const PushSubscriptionSchema = new Schema<PushSubscriptionRecord>(
    {
        userId: { type: String, required: true, index: true },
        endpoint: { type: String, required: true, unique: true },
        expirationTime: { type: Number, default: null },
        keys: {
            p256dh: { type: String, required: true },
            auth: { type: String, required: true },
        },
    },
    { timestamps: true }
);

PushSubscriptionSchema.index({ userId: 1, createdAt: -1 });

export const PushSubscriptionModel: Model<PushSubscriptionRecord> =
    (models?.PushSubscription as Model<PushSubscriptionRecord>) ||
    model<PushSubscriptionRecord>('PushSubscription', PushSubscriptionSchema);