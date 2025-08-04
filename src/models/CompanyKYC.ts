import mongoose, { Schema, Document } from 'mongoose';
import { CompanyKYC } from '@/types';

export interface CompanyKYCDocument extends CompanyKYC, Document<any, any, any> {}

const companyKYCSchema = new Schema<CompanyKYCDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    unique: true
  },
  gstNumber: {
    type: String,
    required: true,
    trim: true,
    match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Please enter a valid GST number']
  },
  panNumber: {
    type: String,
    required: true,
    trim: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please enter a valid PAN number']
  },
  bankDetails: {
    accountNumber: {
      type: String,
      required: true,
      trim: true,
      minlength: [9, 'Account number must be at least 9 digits'],
      maxlength: [18, 'Account number cannot exceed 18 digits']
    },
    ifscCode: {
      type: String,
      required: true,
      trim: true,
      match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Please enter a valid IFSC code']
    },
    bankName: {
      type: String,
      required: true,
      trim: true
    },
    accountHolderName: {
      type: String,
      required: true,
      trim: true
    }
  },
  documents: {
    gstCertificate: {
      type: String,
      required: true
    },
    panCard: {
      type: String,
      required: true
    },
    bankStatement: {
      type: String,
      required: true
    }
  },
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Index for faster queries
companyKYCSchema.index({ companyId: 1 });
companyKYCSchema.index({ status: 1 });

export const CompanyKYCModel = mongoose.model<CompanyKYCDocument>('CompanyKYC', companyKYCSchema); 