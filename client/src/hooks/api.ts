import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient, apiUpload } from "@/lib/api";
import type {
  BudgetMode,
  BudgetsResponse,
  ChatResponse,
  DashboardResponse,
  HealthResponse,
  SetBudgetResponse,
  UploadResponse,
  User,
  UserRole,
  UsersResponse,
} from "@/lib/types";

export const queryKeys = {
  dashboard: ["dashboard"] as const,
  myDashboard: (developerId: string) => ["dashboard", "me", developerId] as const,
  budgets: ["budgets"] as const,
  users: ["users"] as const,
  health: ["health"] as const,
};

/** Full org-wide dashboard (admin/manager view). */
export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => apiClient<DashboardResponse>("/api/dashboard", { signal }),
  });
}

/** One developer's own scoped dashboard. */
export function useMyDashboard(developerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.myDashboard(developerId ?? ""),
    enabled: !!developerId,
    queryFn: ({ signal }) =>
      apiClient<DashboardResponse>(
        `/api/dashboard/me?developer_id=${encodeURIComponent(developerId!)}`,
        { signal },
      ),
  });
}

/** Dashboard scoped to a single team (powers the per-team budget burn-down). */
export function useTeamDashboard(team: string | undefined) {
  return useQuery({
    queryKey: ["dashboard", "team", team ?? ""],
    enabled: !!team,
    queryFn: ({ signal }) =>
      apiClient<DashboardResponse>(`/api/dashboard?team=${encodeURIComponent(team!)}`, { signal }),
  });
}

export function useBudgets() {
  return useQuery({
    queryKey: queryKeys.budgets,
    queryFn: ({ signal }) => apiClient<BudgetsResponse>("/api/budgets", { signal }),
  });
}

export function useSetBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { team: string; budget_kg: number; mode: BudgetMode }) =>
      apiClient<SetBudgetResponse>("/api/budgets", { method: "PUT", body: input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: ({ signal }) => apiClient<UsersResponse>("/api/users", { signal }),
  });
}

export function useAddUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; role?: UserRole; team?: string; name?: string }) =>
      apiClient<{ status: string; user: User }>("/api/users", { method: "POST", body: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

export function useChat() {
  return useMutation({
    mutationFn: (question: string) =>
      apiClient<ChatResponse>("/api/chat", { method: "POST", body: { question } }),
  });
}

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: ({ signal }) => apiClient<HealthResponse>("/health", { signal }),
    refetchInterval: 15_000,
  });
}

export function useUploadCsv() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => apiUpload<UploadResponse>("/api/upload", file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
      qc.invalidateQueries({ queryKey: queryKeys.health });
    },
  });
}

export function useResetDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiClient<{ status: string; events_stored: number }>("/api/reset", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries(),
  });
}
