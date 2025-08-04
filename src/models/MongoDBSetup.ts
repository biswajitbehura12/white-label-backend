import mongoose, { Schema, Document } from 'mongoose';
import { MongoDBSetup } from '@/types';

export interface MongoDBSetupDocument extends MongoDBSetup, Document<any, any, any> {}

const mongoDBSetupSchema = new Schema<MongoDBSetupDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  instanceId: {
    type: String,
    required: true
  },
  connectionString: {
    type: String,
    required: true,
    trim: true
  },
  databaseName: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  adminUser: {
    username: {
      type: String,
      required: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      trim: true
    }
  },
  replicaSet: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    members: [{
      type: String,
      trim: true
    }]
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'failed'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Index for faster queries
mongoDBSetupSchema.index({ companyId: 1 });
mongoDBSetupSchema.index({ instanceId: 1 });
mongoDBSetupSchema.index({ status: 1 });

export const MongoDBSetupModel = mongoose.model<MongoDBSetupDocument>('MongoDBSetup', mongoDBSetupSchema); 