import mongoose, { Schema, Document } from 'mongoose';
import { CompanyKYC } from '@/types';

export interface CompanyKYCDocument extends CompanyKYC, Document {}

const companyKYCSchema = new Schema<CompanyKYCDocument>({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company ID is required'],
    unique: true
  },
  gstNumber: {
    type: String,
    required: [true, 'GST number is required'],
    trim: true,
    match: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Please enter a valid GST number']
  },
  panNumber: {
    type: String,
    required: [true, 'PAN number is required'],
    trim: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please enter a valid PAN number']
  },
  bankDetails: {
    accountNumber: {
      type: String,
      required: [true, 'Account number is required'],
      trim: true,
      minlength: [9, 'Account number must be at least 9 digits'],
      maxlength: [18, 'Account number cannot exceed 18 digits']
    },
    ifscCode: {
      type: String,
      required: [true, 'IFSC code is required'],
      trim: true,
      match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Please enter a valid IFSC code']
    },
    bankName: {
      type: String,
      required: [true, 'Bank name is required'],
      trim: true
    },
    accountHolderName: {
      type: String,
      required: [true, 'Account holder name is required'],
      trim: true
    }
  },
  documents: {
    gstCertificate: {
      type: String,
      required: [true, 'GST certificate is required']
    },
    panCard: {
      type: String,
      required: [true, 'PAN card is required']
    },
    bankStatement: {
      type: String,
      required: [true, 'Bank statement is required']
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