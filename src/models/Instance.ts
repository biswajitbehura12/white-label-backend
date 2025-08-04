import mongoose, { Schema, Document } from 'mongoose';
import { Instance } from '@/types';

export interface InstanceDocument extends Instance, Document<any, any, any> {}

const instanceSchema = new Schema<InstanceDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  instanceId: {
    type: String,
    required: true,
    unique: true
  },
  publicIp: {
    type: String,
    required: true,
    trim: true
  },
  privateIp: {
    type: String,
    required: true,
    trim: true
  },
  instanceType: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['creating', 'running', 'stopped', 'terminated'],
    default: 'creating'
  },
  region: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

// Index for faster queries
instanceSchema.index({ companyId: 1 });
instanceSchema.index({ instanceId: 1 });
instanceSchema.index({ status: 1 });

export const InstanceModel = mongoose.model<InstanceDocument>('Instance', instanceSchema); 