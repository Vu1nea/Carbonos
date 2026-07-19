import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User as SupabaseUser } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { setAuthTokenGetter } from "@/lib/api";
import type { UserRole } from "@/lib/types";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  team: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /** Demo-only: sign in as a mock user with the chosen role (no backend). */
  signInDemo: (role: UserRole) => void;
  signUp: (
    email: string,
    password: string,
    metadata?: { name?: string; team?: string; role?: UserRole },
  ) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapUser(u: SupabaseUser | undefined | null): AuthUser | null {
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as { name?: string; team?: string; role?: UserRole };
  const email = u.email ?? "";
  return {
    id: u.id,
    email,
    name: meta.name || email.split("@")[0] || "User",
    role: meta.role ?? "developer",
    team: meta.team ?? "Unassigned",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // Demo mode: a mock signed-in user chosen from the login screen (Admin /
  // Developer). Lets us showcase role-based flows without real auth users.
  const [demoUser, setDemoUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("carbonos_demo_user");
      if (raw) setDemoUser(JSON.parse(raw) as AuthUser);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    // apiClient reads the live access token for every request.
    setAuthTokenGetter(async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token;
    });

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
      setAuthTokenGetter(null);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: demoUser ?? mapUser(session?.user),
      session,
      loading: demoUser ? false : loading,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
      },
      signInDemo: (role: UserRole) => {
        const presets: Record<UserRole, AuthUser> = {
          admin: {
            id: "demo-admin", email: "admin@carbonos.io",
            name: "Jessi Huang", role: "admin", team: "Platform",
          },
          manager: {
            id: "demo-manager", email: "manager@carbonos.io",
            name: "Morgan Lee", role: "manager", team: "ML Engineering",
          },
          developer: {
            id: "demo-dev", email: "jess@carbonos.io",
            name: "Jess Huang", role: "developer", team: "Backend",
          },
        };
        const u = presets[role] ?? presets.admin;
        setDemoUser(u);
        try {
          localStorage.setItem("carbonos_demo_user", JSON.stringify(u));
        } catch {
          /* ignore */
        }
      },
      signUp: async (email, password, metadata) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { role: "developer", team: "Unassigned", ...metadata } },
        });
        if (error) throw new Error(error.message);
        // If email confirmation is on, there's a user but no session yet.
        return { needsConfirmation: !data.session };
      },
      signOut: async () => {
        setDemoUser(null);
        try {
          localStorage.removeItem("carbonos_demo_user");
        } catch {
          /* ignore */
        }
        const { error } = await supabase.auth.signOut();
        if (error) throw new Error(error.message);
      },
      resetPassword: async (email) => {
        const redirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw new Error(error.message);
      },
      updatePassword: async (password) => {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw new Error(error.message);
      },
    }),
    [session, loading, demoUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
