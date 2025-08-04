import mongoose, { Schema, Document } from 'mongoose';
import { MongoDBSetup } from '@/types';

export interface MongoDBSetupDocument extends MongoDBSetup, Document {}

const mongoDBSetupSchema = new Schema<MongoDBSetupDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company ID is required']
  },
  instanceId: {
    type: String,
    required: [true, 'Instance ID is required']
  },
  connectionString: {
    type: String,
    required: [true, 'Connection string is required'],
    trim: true
  },
  databaseName: {
    type: String,
    required: [true, 'Database name is required'],
    trim: true,
    lowercase: true
  },
  adminUser: {
    username: {
      type: String,
      required: [true, 'Admin username is required'],
      trim: true
    },
    password: {
      type: String,
      required: [true, 'Admin password is required'],
      trim: true
    }
  },
  replicaSet: {
    name: {
      type: String,
      required: [true, 'Replica set name is required'],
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