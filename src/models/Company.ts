import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { Company } from '@/types';

export interface CompanyDocument extends Company, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const companySchema = new Schema<CompanyDocument>({
  name: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long'],
    select: false
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'suspended'],
    default: 'pending'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Hash password before saving
companySchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Compare password method
companySchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Virtual for company KYC
companySchema.virtual('kyc', {
  ref: 'CompanyKYC',
  localField: '_id',
  foreignField: 'companyId',
  justOne: true
});

// Virtual for company credentials
companySchema.virtual('credentials', {
  ref: 'CompanyCredentials',
  localField: '_id',
  foreignField: 'companyId',
  justOne: true
});

// Virtual for instances
companySchema.virtual('instances', {
  ref: 'Instance',
  localField: '_id',
  foreignField: 'companyId'
});

export const CompanyModel = mongoose.model<CompanyDocument>('Company', companySchema); 