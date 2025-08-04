import mongoose, { Schema, Document } from 'mongoose';
import { Deployment } from '@/types';

export interface DeploymentDocument extends Deployment, Document<any, any, any> {}

const deploymentSchema = new Schema<DeploymentDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  instanceId: {
    type: String,
    required: true
  },
  repoName: {
    type: String,
    required: true,
    trim: true
  },
  branch: {
    type: String,
    required: true,
    trim: true,
    default: 'main'
  },
  commitHash: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'deploying', 'success', 'failed'],
    default: 'pending'
  },
  logs: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true
});

// Index for faster queries
deploymentSchema.index({ companyId: 1 });
deploymentSchema.index({ instanceId: 1 });
deploymentSchema.index({ repoName: 1 });
deploymentSchema.index({ status: 1 });
deploymentSchema.index({ createdAt: -1 });

export const DeploymentModel = mongoose.model<DeploymentDocument>('Deployment', deploymentSchema); 