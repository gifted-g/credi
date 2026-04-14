import { create } from 'zustand';
import { CashPosition, Transaction, ReconciliationReport } from '@/lib/types';
import { agentAPI } from '@/lib/api/endpoints';

interface AgentState {
  cashPosition: CashPosition | null;
  transactions: Transaction[];
  reconciliationReport: ReconciliationReport | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
  };

  // Actions
  fetchCashPosition: () => Promise<void>;
  fetchTransactions: (page?: number) => Promise<void>;
  deposit: (amount: number, description: string) => Promise<void>;
  withdraw: (amount: number, description: string) => Promise<void>;
  transfer: (toAgentId: string, amount: number, description: string) => Promise<void>;
  fetchReconciliationReport: (period: string) => Promise<void>;
  submitReconciliation: (reportId: string, data: Partial<ReconciliationReport>) => Promise<void>;
  clearError: () => void;
}

export const useAgentStore = create<AgentState>((set) => ({
  cashPosition: null,
  transactions: [],
  reconciliationReport: null,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
  },

  fetchCashPosition: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await agentAPI.getCashPosition();
      set({
        cashPosition: response.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch cash position';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  fetchTransactions: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await agentAPI.getTransactions(page, 20);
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

  deposit: async (amount: number, description: string) => {
    set({ isLoading: true, error: null });
    try {
      await agentAPI.deposit(amount, description);
      // Refresh cash position and transactions
      const positionResponse = await agentAPI.getCashPosition();
      const transactionsResponse = await agentAPI.getTransactions(1, 20);
      set({
        cashPosition: positionResponse.data,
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
      await agentAPI.withdraw(amount, description);
      // Refresh cash position and transactions
      const positionResponse = await agentAPI.getCashPosition();
      const transactionsResponse = await agentAPI.getTransactions(1, 20);
      set({
        cashPosition: positionResponse.data,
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

  transfer: async (toAgentId: string, amount: number, description: string) => {
    set({ isLoading: true, error: null });
    try {
      await agentAPI.transfer(toAgentId, amount, description);
      // Refresh cash position and transactions
      const positionResponse = await agentAPI.getCashPosition();
      const transactionsResponse = await agentAPI.getTransactions(1, 20);
      set({
        cashPosition: positionResponse.data,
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

  fetchReconciliationReport: async (period: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await agentAPI.getReconciliationReport(period);
      set({
        reconciliationReport: response.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to fetch reconciliation report';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  submitReconciliation: async (reportId: string, data: Partial<ReconciliationReport>) => {
    set({ isLoading: true, error: null });
    try {
      await agentAPI.submitReconciliation(reportId, data);
      const response = await agentAPI.getReconciliationReport(data.period || '');
      set({
        reconciliationReport: response.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to submit reconciliation';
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
