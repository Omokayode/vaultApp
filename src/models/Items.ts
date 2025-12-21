import mongoose, { Schema, Model } from 'mongoose';

export type ItemType = 'command' | 'link' | 'script';

export interface IItem {
  _id: string;
  type: ItemType;
  title: string;
  content: string;  // Command text, URL, or script code
  description?: string;  // Optional description
  tags: string[];
  language?: string;  // For scripts: bash, python, javascript, etc.
  favorite?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ItemSchema = new Schema<IItem>({
  type: { 
    type: String, 
    enum: ['command', 'link', 'script'],
    required: true,
    default: 'command'
  },
  title: { 
    type: String, 
    required: true 
  },
  content: { 
    type: String, 
    required: true 
  },
  description: {
    type: String
  },
  tags: [{ 
    type: String 
  }],
  language: {
    type: String
  },
  favorite: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
});

// Create indexes for better search performance
ItemSchema.index({ title: 'text', content: 'text', description: 'text' });
ItemSchema.index({ type: 1 });
ItemSchema.index({ tags: 1 });
ItemSchema.index({ favorite: 1 });

const Item: Model<IItem> = mongoose.models.Item || mongoose.model<IItem>('Item', ItemSchema);

export default Item;