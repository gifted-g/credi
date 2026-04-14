// Authentication types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'agent' | 'customer';
  status: 'active' | 'inactive' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
  role: 'agent' | 'customer';
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

// Admin types
export interface Agent {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'inactive' | 'suspended';
  cashBalance: number;
  totalTransactions: number;
  createdAt: string;
}

export interface AdminMetrics {
  totalAgents: number;
  totalCustomers: number;
  totalTransactions: number;
  totalVolume: number;
  pendingReconciliations: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
}

// Agent types
export interface CashPosition {
  balance: number;
  available: number;
  reserved: number;
  currency: string;
  lastUpdated: string;
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'transfer' | 'payment';
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  description: string;
  timestamp: string;
  reference: string;
}

export interface ReconciliationReport {
  id: string;
  period: string;
  status: 'pending' | 'completed' | 'discrepancy';
  totalDebits: number;
  totalCredits: number;
  difference: number;
  createdAt: string;
}

// Customer types
export interface CustomerProfile {
  id: string;
  email: string;
  name: string;
  phone: string;
  kycStatus: 'pending' | 'verified' | 'rejected';
  accountBalance: number;
  createdAt: string;
}

export interface CustomerTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'transfer' | 'payment';
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  timestamp: string;
  description: string;
  balance: number;
}

// Error types
export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
  details?: Record<string, unknown>;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
