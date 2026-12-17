import mongoose, { Schema, Model } from 'mongoose';

/** A clipboard entry. Expires on its own (MongoDB TTL index) unless saved into the vault as an Item. */
export interface IClip {
  _id: string;
  content: string;
  source?: string;      // which machine sent it (from the X-Clip-Source header or "web")
  expiresAt: Date;
  createdAt: Date;
}

export const CLIP_DAYS = 7;
export const CLIP_MAX_BYTES = 1_000_000;

const ClipSchema = new Schema<IClip>({
  content: { type: String, required: true },
  source: { type: String, maxlength: 64 },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + CLIP_DAYS * 86_400_000),
    index: { expireAfterSeconds: 0 },
  },
}, { timestamps: { createdAt: true, updatedAt: false } });

const Clip: Model<IClip> = mongoose.models.Clip || mongoose.model<IClip>('Clip', ClipSchema);

export default Clip;
