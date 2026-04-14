import { create } from 'zustand';
import { CustomerProfile, CustomerTransaction } from '@/lib/types';
import { customerAPI } from '@/lib/api/endpoints';

interface CustomerState {
  profile: CustomerProfile | null;
  transactions: CustomerTransaction[];
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
  };

  // Actions
  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<CustomerProfile>) => Promise<void>;
  fetchTransactions: (page?: number) => Promise<void>;
  getTransaction: (id: string) => Promise<CustomerTransaction | null>;
  deposit: (amount: number, description: string) => Promise<void>;
  withdraw: (amount: number, description: string) => Promise<void>;
  transfer: (toCustomerId: string, amount: number, description: string) => Promise<void>;
  clearError: () => void;
}

export const useCustomerStore = create<CustomerState>((set) => ({
  profile: null,
  transactions: [],
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
  },

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await customerAPI.getProfile();
      set({
        profile: response.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch profile';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  updateProfile: async (data: Partial<CustomerProfile>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await customerAPI.updateProfile(data);
      set({
        profile: response.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update profile';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  fetchTransactions: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await customerAPI.getTransactions(page, 20);
      set({
        transactions: response.data.data,
        pagination: {
          page: response.data.pagination.page,
          limit: response.data.pagination.limit,
          total: response.data.pagination.total,
        },
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch transactions';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  getTransaction: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await customerAPI.getTransaction(id);
      set({ isLoading: false });
      return response.data;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch transaction';
      set({
        error: errorMessage,
        isLoading: false,
      });
      return null;
    }
  },

  deposit: async (amount: number, description: string) => {
    set({ isLoading: true, error: null });
    try {
      await customerAPI.deposit(amount, description);
      // Refresh profile and transactions
      const profileResponse = await customerAPI.getProfile();
      const transactionsResponse = await customerAPI.getTransactions(1, 20);
      set({
        profile: profileResponse.data,
        transactions: transactionsResponse.data.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Deposit failed';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  withdraw: async (amount: number, description: string) => {
    set({ isLoading: true, error: null });
    try {
      await customerAPI.withdraw(amount, description);
      // Refresh profile and transactions
      const profileResponse = await customerAPI.getProfile();
      const transactionsResponse = await customerAPI.getTransactions(1, 20);
      set({
        profile: profileResponse.data,
        transactions: transactionsResponse.data.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Withdrawal failed';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  transfer: async (toCustomerId: string, amount: number, description: string) => {
    set({ isLoading: true, error: null });
    try {
      await customerAPI.transfer(toCustomerId, amount, description);
      // Refresh profile and transactions
      const profileResponse = await customerAPI.getProfile();
      const transactionsResponse = await customerAPI.getTransactions(1, 20);
      set({
        profile: profileResponse.data,
        transactions: transactionsResponse.data.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Transfer failed';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
