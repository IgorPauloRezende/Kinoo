import {type Session, type User as SupabaseUser} from '@supabase/supabase-js';
import {onAuthStateChanged, signOut as firebaseSignOut, type User as FirebaseUser} from 'firebase/auth';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {auth, isAuthorizedModerator, syncModeratorSession} from '../firebase';
import type {Language} from '../i18n';
import {
  type AuthBackendStatus,
  fetchAuthStatus,
  fetchProtectedAccount,
  type MemberAccount,
  sendWelcomeEmailAuthenticated,
  updateProtectedAccount,
} from '../lib/authApi';
import {
  getRememberMePreference,
  isSupabaseBrowserConfigured,
  setRememberMePreference,
  supabase,
} from '../lib/supabaseClient';

export type PendingAuthAction =
  | {type: 'confirm-email'; token: string}
  | {type: 'reset-password'; token: string}
  | null;

interface AuthContextValue {
  supabaseUser: SupabaseUser | null;
  supabaseSession: Session | null;
  moderatorUser: FirebaseUser | null;
  memberAccount: MemberAccount | null;
  backendStatus: AuthBackendStatus | null;
  authLoading: boolean;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  activeEmail: string | null;
  pendingAuthAction: PendingAuthAction;
  clearPendingAuthAction: () => void;
  setRememberMe: (remember: boolean) => void;
  rememberMe: boolean;
  refreshAccount: () => Promise<void>;
  updateAccountProfile: (params: {
    fullName?: string;
    preferredPlan?: 'ads' | 'standard' | 'premium';
  }) => Promise<{ok: boolean; error?: string}>;
  signOutAll: () => Promise<void>;
  setModeratorAuthenticated: (user: FirebaseUser) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractInitialUrlAuthAction(): PendingAuthAction {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('kinoo_auth');
  const token = params.get('token')?.trim() ?? '';

  if ((mode === 'confirm' || mode === 'reset') && token.length >= 16) {
    params.delete('kinoo_auth');
    params.delete('token');
    const cleanSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    return mode === 'confirm'
      ? {type: 'confirm-email', token}
      : {type: 'reset-password', token};
  }

  return null;
}

export function AuthProvider({children}: {children: ReactNode}) {
  const [language, setLanguage] = useState<Language>('pt');
  const [supabaseSession, setSupabaseSession] = useState<Session | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [moderatorUser, setModeratorUser] = useState<FirebaseUser | null>(null);
  const [memberAccount, setMemberAccount] = useState<MemberAccount | null>(null);
  const [backendStatus, setBackendStatus] = useState<AuthBackendStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [rememberMe, setRememberMeState] = useState<boolean>(() => getRememberMePreference());
  const [pendingAuthAction, setPendingAuthAction] = useState<PendingAuthAction>(() =>
    extractInitialUrlAuthAction(),
  );

  const syncedModeratorUidRef = useRef<string | null>(null);
  const welcomeSyncedUidRef = useRef<string | null>(null);

  const loadProtectedAccount = useCallback(
    async (session: Session | null, activeLang: Language) => {
      if (!session?.access_token || !session.user?.email_confirmed_at) {
        setMemberAccount(null);
        return;
      }

      const res = await fetchProtectedAccount(session.access_token);
      if (res.ok && res.data?.account) {
        setMemberAccount(res.data.account);
      } else {
        setMemberAccount({
          id: session.user.id,
          email: session.user.email ?? '',
          fullName:
            typeof session.user.user_metadata?.full_name === 'string' &&
            session.user.user_metadata.full_name.trim()
              ? session.user.user_metadata.full_name.trim()
              : session.user.email?.split('@')[0] || 'Membro Kinoo',
          preferredPlan:
            session.user.user_metadata?.preferred_plan === 'ads' ||
            session.user.user_metadata?.preferred_plan === 'standard' ||
            session.user.user_metadata?.preferred_plan === 'premium'
              ? session.user.user_metadata.preferred_plan
              : 'premium',
          emailVerified: Boolean(session.user.email_confirmed_at),
          emailVerifiedAt: session.user.email_confirmed_at ?? null,
          createdAt: session.user.created_at ?? null,
        });
      }

      if (welcomeSyncedUidRef.current !== session.user.id) {
        welcomeSyncedUidRef.current = session.user.id;
        void sendWelcomeEmailAuthenticated({
          accessToken: session.access_token,
          locale: activeLang,
        });
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    void fetchAuthStatus().then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setBackendStatus(res.data);
      } else {
        setBackendStatus({
          ok: false,
          supabaseConfigured: isSupabaseBrowserConfigured(),
          supabaseServerConfigured: false,
          supabaseClientConfigured: isSupabaseBrowserConfigured(),
          resendConfigured: false,
          authReady: false,
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    void supabase.auth
      .getSession()
      .then(async ({data}) => {
        if (!active) return;
        const session = data.session ?? null;
        setSupabaseSession(session);
        setSupabaseUser(session?.user ?? null);
        if (session) {
          await loadProtectedAccount(session, language);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const {
      data: {subscription},
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSupabaseSession(nextSession ?? null);
      setSupabaseUser(nextSession?.user ?? null);
      if (nextSession) {
        void loadProtectedAccount(nextSession, language);
      } else {
        welcomeSyncedUidRef.current = null;
        setMemberAccount(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [language, loadProtectedAccount]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        syncedModeratorUidRef.current = null;
        setModeratorUser(null);
        return;
      }

      if (!isAuthorizedModerator(user)) {
        syncedModeratorUidRef.current = null;
        setModeratorUser(null);
        await firebaseSignOut(auth);
        return;
      }

      setModeratorUser(user);
      if (syncedModeratorUidRef.current !== user.uid) {
        syncedModeratorUidRef.current = user.uid;
        try {
          await syncModeratorSession(user);
        } catch (err) {
          console.error('Failed to sync moderator session:', err);
        }
      }
    });

    return unsubscribe;
  }, []);

  const setRememberMe = useCallback((remember: boolean) => {
    setRememberMeState(remember);
    setRememberMePreference(remember);
  }, []);

  const clearPendingAuthAction = useCallback(() => {
    setPendingAuthAction(null);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!supabase) return;
    const {data} = await supabase.auth.refreshSession();
    const nextSession = data.session ?? null;
    setSupabaseSession(nextSession);
    setSupabaseUser(nextSession?.user ?? null);
    await loadProtectedAccount(nextSession, language);
  }, [language, loadProtectedAccount]);

  const updateAccountProfile = useCallback(
    async (params: {fullName?: string; preferredPlan?: 'ads' | 'standard' | 'premium'}) => {
      let token = supabaseSession?.access_token;
      if (!token && supabase) {
        const {data} = await supabase.auth.getSession();
        token = data.session?.access_token;
      }
      if (!token) {
        return {ok: false, error: 'UNAUTHORIZED'};
      }
      const res = await updateProtectedAccount({
        accessToken: token,
        fullName: params.fullName,
        preferredPlan: params.preferredPlan,
      });
      if (!res.ok || !res.data?.account) {
        return {ok: false, error: res.error ?? 'PROFILE_UPDATE_FAILED'};
      }
      setMemberAccount(res.data.account);
      return {ok: true};
    },
    [supabaseSession?.access_token],
  );

  const signOutAll = useCallback(async () => {
    const tasks: Promise<unknown>[] = [];
    if (supabase) {
      tasks.push(supabase.auth.signOut());
    }
    if (auth.currentUser) {
      tasks.push(firebaseSignOut(auth));
    }
    await Promise.allSettled(tasks);
    syncedModeratorUidRef.current = null;
    welcomeSyncedUidRef.current = null;
    setSupabaseSession(null);
    setSupabaseUser(null);
    setModeratorUser(null);
    setMemberAccount(null);
  }, []);

  const setModeratorAuthenticated = useCallback((user: FirebaseUser) => {
    syncedModeratorUidRef.current = user.uid;
    setModeratorUser(user);
  }, []);

  const isEmailVerified = Boolean(
    supabaseUser?.email_confirmed_at || moderatorUser?.emailVerified,
  );
  const isAuthenticated = Boolean(supabaseUser || moderatorUser);
  const activeEmail = supabaseUser?.email ?? moderatorUser?.email ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      supabaseUser,
      supabaseSession,
      moderatorUser,
      memberAccount,
      backendStatus,
      authLoading,
      isAuthenticated,
      isEmailVerified,
      activeEmail,
      pendingAuthAction,
      clearPendingAuthAction,
      setRememberMe,
      rememberMe,
      refreshAccount,
      updateAccountProfile,
      signOutAll,
      setModeratorAuthenticated,
      language,
      setLanguage,
    }),
    [
      supabaseUser,
      supabaseSession,
      moderatorUser,
      memberAccount,
      backendStatus,
      authLoading,
      isAuthenticated,
      isEmailVerified,
      activeEmail,
      pendingAuthAction,
      clearPendingAuthAction,
      setRememberMe,
      rememberMe,
      refreshAccount,
      updateAccountProfile,
      signOutAll,
      setModeratorAuthenticated,
      language,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
