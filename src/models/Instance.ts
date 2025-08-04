import mongoose, { Schema, Document } from 'mongoose';
import { Instance } from '@/types';

export interface InstanceDocument extends Instance, Document {}

const instanceSchema = new Schema<InstanceDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company ID is required']
  },
  instanceId: {
    type: String,
    required: [true, 'Instance ID is required'],
    unique: true
  },
  publicIp: {
    type: String,
    required: [true, 'Public IP is required'],
    trim: true
  },
  privateIp: {
    type: String,
    required: [true, 'Private IP is required'],
    trim: true
  },
  instanceType: {
    type: String,
    required: [true, 'Instance type is required'],
    trim: true
  },
  status: {
    type: String,
    enum: ['creating', 'running', 'stopped', 'terminated'],
    default: 'creating'
  },
  region: {
    type: String,
    required: [true, 'Region is required'],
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