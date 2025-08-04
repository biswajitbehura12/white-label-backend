import mongoose, { Schema, Document } from 'mongoose';
import { Domain } from '@/types';

export interface DomainDocument extends Domain, Document {}

const domainSchema = new Schema<DomainDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company ID is required']
  },
  instanceId: {
    type: String,
    required: [true, 'Instance ID is required']
  },
  domainName: {
    type: String,
    required: [true, 'Domain name is required'],
    trim: true,
    lowercase: true
  },
  subdomains: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  sslCertificate: {
    certificateArn: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'expired'],
      default: 'pending'
    },
    expiryDate: {
      type: Date
    }
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'inactive'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Index for faster queries
domainSchema.index({ companyId: 1 });
domainSchema.index({ instanceId: 1 });
domainSchema.index({ domainName: 1 });
domainSchema.index({ status: 1 });

export const DomainModel = mongoose.model<DomainDocument>('Domain', domainSchema); 