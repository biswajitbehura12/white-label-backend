import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { CompanyModel } from '@/models/Company';

interface AuthRequest extends Request {
  user?: {
    companyId: string;
    email: string;
  };
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token required'
      });
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
    
    // Verify company exists and is active
    const company = await CompanyModel.findById(decoded.companyId);
    if (!company || company.status !== 'active') {
      res.status(401).json({
        success: false,
        message: 'Invalid or inactive company account'
      });
      return;
    }

    req.user = {
      companyId: decoded.companyId,
      email: decoded.email
    };

    next();
  } catch (error) {
    res.status(403).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

export const optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      
      const company = await CompanyModel.findById(decoded.companyId);
      if (company && company.status === 'active') {
        req.user = {
          companyId: decoded.companyId,
          email: decoded.email
        };
      }
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
}; 