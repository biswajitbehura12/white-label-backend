import mongoose, { Schema, Document } from 'mongoose';
import { Deployment } from '@/types';

export interface DeploymentDocument extends Deployment, Document {}

const deploymentSchema = new Schema<DeploymentDocument>({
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
  branch: {
    type: String,
    required: [true, 'Branch name is required'],
    trim: true,
    default: 'main'
  },
  commitHash: {
    type: String,
    required: [true, 'Commit hash is required'],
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