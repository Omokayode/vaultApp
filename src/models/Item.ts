import mongoose, { Schema, Model } from 'mongoose';

export type ItemType = 'command' | 'link' | 'script';

export interface IItem {
  _id: string;
  type: ItemType;
  title: string;
  content: string;
  description?: string;
  tags: string[];
  language?: string;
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

const Item: Model<IItem> = mongoose.models.Item || mongoose.model<IItem>('Item', ItemSchema);

export default Item;
