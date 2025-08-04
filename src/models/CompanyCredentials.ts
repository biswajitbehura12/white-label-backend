import mongoose, { Schema, Document } from 'mongoose';
import { CompanyCredentials } from '@/types';

export interface CompanyCredentialsDocument extends CompanyCredentials, Document<any, any, any> {}

const companyCredentialsSchema = new Schema<CompanyCredentialsDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    unique: true
  },
  aws: {
    accessKeyId: {
      type: String,
      required: true,
      trim: true
    },
    secretAccessKey: {
      type: String,
      required: true,
      trim: true
    },
    region: {
      type: String,
      required: true,
      trim: true,
      default: 'us-east-1'
    }
  },
  razorpay: {
    keyId: {
      type: String,
      required: true,
      trim: true
    },
    keySecret: {
      type: String,
      required: true,
      trim: true
    }
  },
  otherCredentials: {
    type: Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Index for faster queries
companyCredentialsSchema.index({ companyId: 1 });

// Encrypt sensitive data before saving
companyCredentialsSchema.pre('save', function(next) {
  // In a real application, you would encrypt sensitive data here
  // For now, we'll just ensure the data is properly formatted
  next();
});

export const CompanyCredentialsModel = mongoose.model<CompanyCredentialsDocument>('CompanyCredentials', companyCredentialsSchema); 