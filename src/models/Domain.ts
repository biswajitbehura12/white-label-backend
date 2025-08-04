import mongoose, { Schema, Document } from 'mongoose';
import { Domain } from '@/types';

export interface DomainDocument extends Domain, Document<any, any, any> {}

const domainSchema = new Schema<DomainDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  instanceId: {
    type: String,
    required: true
  },
  domainName: {
    type: String,
    required: true,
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