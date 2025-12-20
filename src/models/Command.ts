import mongoose, { Schema, Model } from 'mongoose';

export interface ICommand {
  _id: string;
  title: string;
  command: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const CommandSchema = new Schema<ICommand>({
  title: { 
    type: String, 
    required: true 
  },
  command: { 
    type: String, 
    required: true 
  },
  tags: [{ 
    type: String 
  }],
}, {
  timestamps: true,
});

const Command: Model<ICommand> = mongoose.models.Command || mongoose.model<ICommand>('Command', CommandSchema);

export default Command;
