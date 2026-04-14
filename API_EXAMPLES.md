import { create } from 'zustand';
import { AdminMetrics, Agent, Transaction, ReconciliationReport } from '@/lib/types';
import { adminAPI } from '@/lib/api/endpoints';

interface AdminState {
  metrics: AdminMetrics | null;
  agents: Agent[];
  transactions: Transaction[];
  reconciliations: ReconciliationReport[];
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
  };

  // Actions
  fetchMetrics: () => Promise<void>;
  fetchAgents: (page?: number) => Promise<void>;
  createAgent: (data: Partial<Agent>) => Promise<void>;
  updateAgent: (id: string, data: Partial<Agent>) => Promise<void>;
  deactivateAgent: (id: string) => Promise<void>;
  fetchTransactions: (page?: number) => Promise<void>;
  fetchReconciliations: (page?: number) => Promise<void>;
  clearError: () => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  metrics: null,
  agents: [],
  transactions: [],
  reconciliations: [],
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
  },

  fetchMetrics: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await adminAPI.getMetrics();
      set({
        metrics: response.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch metrics';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  fetchAgents: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await adminAPI.getAgents(page, 10);
      set({
        agents: response.data.data,
        pagination: {
          page: response.data.pagination.page,
          limit: response.data.pagination.limit,
          total: response.data.pagination.total,
        },
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch agents';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  createAgent: async (data: Partial<Agent>) => {
    set({ isLoading: true, error: null });
    try {
      await adminAPI.createAgent(data);
      // Refresh agents list
      const response = await adminAPI.getAgents(1, 10);
      set({
        agents: response.data.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create agent';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  updateAgent: async (id: string, data: Partial<Agent>) => {
    set({ isLoading: true, error: null });
    try {
      await adminAPI.updateAgent(id, data);
      // Refresh agents list
      const response = await adminAPI.getAgents(1, 10);
      set({
        agents: response.data.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update agent';
      set({
        error: errorMessage,
        isLoading: false,
      });
      throw error;
    }
  },

  deactivateAgent: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await adminAPI.deactivateAgent(id);
      // Refresh agents list
      const response = await adminAPI.getAgents(1, 10);
      set({
        agents: response.data.data,
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to deactivate agent';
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
      const response = await adminAPI.getTransactions(page, 20);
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

  fetchReconciliations: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await adminAPI.getReconciliations(page, 10);
      set({
        reconciliations: response.data.data,
        pagination: {
          page: response.data.pagination.page,
          limit: response.data.pagination.limit,
          total: response.data.pagination.total,
        },
        isLoading: false,
      });
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to fetch reconciliations';
      set({
        error: errorMessage,
        isLoading: false,
      });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
