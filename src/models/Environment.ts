import mongoose, { Schema, Document } from 'mongoose';
import { Environment } from '@/types';

export interface EnvironmentDocument extends Environment, Document {}

const environmentSchema = new Schema<EnvironmentDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company ID is required']
  },
  instanceId: {
    type: String,
    required: [true, 'Instance ID is required']
  },
  repoName: {
    type: String,
    required: [true, 'Repository name is required'],
    trim: true
  },
  environmentVariables: {
    type: Schema.Types.Mixed,
    default: {}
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
environmentSchema.index({ companyId: 1 });
environmentSchema.index({ instanceId: 1 });
environmentSchema.index({ repoName: 1 });
environmentSchema.index({ status: 1 });

// Compound index for unique repo per company instance
environmentSchema.index({ companyId: 1, instanceId: 1, repoName: 1 }, { unique: true });

export const EnvironmentModel = mongoose.model<EnvironmentDocument>('Environment', environmentSchema); 