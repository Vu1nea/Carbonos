import { useAuth } from "./useAuth";
import type { User } from "@/lib/types";

/**
 * The current signed-in user driving the avatar + role-gating.
 * Backed by the Supabase session (role/team come from user metadata).
 */
export function useCurrentUser(): { user: User | undefined; isLoading: boolean } {
  const { user, loading } = useAuth();
  return { user: user ?? undefined, isLoading: loading };
}
