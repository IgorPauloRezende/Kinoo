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

export interface KinooProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  isPrimary?: boolean;
}

interface StoredProfilesState {
  activeProfileId: string;
  profiles: KinooProfile[];
}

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
  activeAvatarUrl: string | null;
  activeDisplayName: string;
  profiles: KinooProfile[];
  activeProfile: KinooProfile | null;
  selectProfile: (profileId: string) => void;
  addProfile: (params: {name: string; avatarUrl: string | null}) => {
    ok: boolean;
    profile?: KinooProfile;
  };
  updateProfileById: (
    profileId: string,
    params: {
      name: string;
      avatarUrl: string | null;
      preferredPlan?: 'ads' | 'standard' | 'premium';
    },
  ) => Promise<{ok: boolean; error?: string}>;
  deleteProfileById: (profileId: string) => void;
  pendingAuthAction: PendingAuthAction;
  clearPendingAuthAction: () => void;
  setRememberMe: (remember: boolean) => void;
  rememberMe: boolean;
  refreshAccount: () => Promise<void>;
  updateAccountProfile: (params: {
    fullName?: string;
    preferredPlan?: 'ads' | 'standard' | 'premium';
    avatarUrl?: string | null;
  }) => Promise<{ok: boolean; error?: string}>;
  signOutAll: () => Promise<void>;
  setModeratorAuthenticated: (user: FirebaseUser) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MAX_PROFILES = 5;

function getProfilesStorageKey(email: string): string {
  return `kinoo:profiles:v1:${email.trim().toLowerCase()}`;
}

function getLocalAvatarKey(email: string): string {
  return `kinoo:profile-avatar:${email.trim().toLowerCase()}`;
}

function readLocalAvatar(email?: string | null): string | null {
  if (typeof window === 'undefined' || !email) return null;
  try {
    const value = window.localStorage.getItem(getLocalAvatarKey(email));
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function writeLocalAvatar(email: string | null | undefined, avatarUrl: string | null): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    const key = getLocalAvatarKey(email);
    if (!avatarUrl) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, avatarUrl);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function readStoredProfiles(
  email: string | null | undefined,
  primaryFallback: {name: string; avatarUrl: string | null},
): StoredProfilesState | null {
  if (!email) return null;

  const fallbackPrimary: KinooProfile = {
    id: 'primary',
    name: primaryFallback.name,
    avatarUrl: primaryFallback.avatarUrl,
    isPrimary: true,
  };

  if (typeof window === 'undefined') {
    return {activeProfileId: 'primary', profiles: [fallbackPrimary]};
  }

  try {
    const raw = window.localStorage.getItem(getProfilesStorageKey(email));
    if (!raw) {
      return {activeProfileId: 'primary', profiles: [fallbackPrimary]};
    }
    const parsed = JSON.parse(raw) as Partial<StoredProfilesState>;
    const list = Array.isArray(parsed.profiles) ? parsed.profiles : [];
    const valid = list
      .filter(
        (p): p is KinooProfile =>
          Boolean(p) &&
          typeof p.id === 'string' &&
          typeof p.name === 'string' &&
          p.name.trim().length > 0,
      )
      .slice(0, MAX_PROFILES);

    if (valid.length === 0) {
      return {activeProfileId: 'primary', profiles: [fallbackPrimary]};
    }

    // Keep primary profile synced with account metadata if present
    const hasPrimary = valid.some((p) => p.id === 'primary' || p.isPrimary);
    const synced = hasPrimary
      ? valid.map((p) =>
          p.id === 'primary' || p.isPrimary
            ? {
                ...p,
                id: p.id || 'primary',
                isPrimary: true,
                name: primaryFallback.name || p.name,
                avatarUrl:
                  primaryFallback.avatarUrl !== null && primaryFallback.avatarUrl !== undefined
                    ? primaryFallback.avatarUrl
                    : p.avatarUrl,
              }
            : p,
        )
      : [fallbackPrimary, ...valid].slice(0, MAX_PROFILES);

    const activeId =
      typeof parsed.activeProfileId === 'string' &&
      synced.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : synced[0].id;

    return {
      activeProfileId: activeId,
      profiles: synced,
    };
  } catch {
    return {activeProfileId: 'primary', profiles: [fallbackPrimary]};
  }
}

function writeStoredProfiles(
  email: string | null | undefined,
  state: StoredProfilesState,
): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    window.localStorage.setItem(getProfilesStorageKey(email), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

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

const LANGUAGE_STORAGE_KEY = 'kinoo:language:v1';

function readStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'pt';
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'pt' || raw === 'en' || raw === 'es') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'pt';
}

export function AuthProvider({children}: {children: ReactNode}) {
  const [language, setLanguageState] = useState<Language>(() => readStoredLanguage());
  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);
  const [supabaseSession, setSupabaseSession] = useState<Session | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [moderatorUser, setModeratorUser] = useState<FirebaseUser | null>(null);
  const [memberAccount, setMemberAccount] = useState<MemberAccount | null>(null);
  const [backendStatus, setBackendStatus] = useState<AuthBackendStatus | null>(null);
  const [supabaseReady, setSupabaseReady] = useState(() => !supabase);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const authLoading = !(supabaseReady && firebaseReady);
  const [rememberMe, setRememberMeState] = useState<boolean>(() => getRememberMePreference());
  const [pendingAuthAction, setPendingAuthAction] = useState<PendingAuthAction>(() =>
    extractInitialUrlAuthAction(),
  );
  const [profilesState, setProfilesState] = useState<StoredProfilesState>({
    activeProfileId: 'primary',
    profiles: [],
  });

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
          avatarUrl:
            typeof session.user.user_metadata?.avatar_url === 'string' &&
            session.user.user_metadata.avatar_url.trim()
              ? session.user.user_metadata.avatar_url.trim()
              : null,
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
      setSupabaseReady(true);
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
        if (active) setSupabaseReady(true);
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
    const safetyTimer = window.setTimeout(() => {
      setFirebaseReady(true);
    }, 3000);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      window.clearTimeout(safetyTimer);
      if (!user) {
        syncedModeratorUidRef.current = null;
        setModeratorUser(null);
        setFirebaseReady(true);
        return;
      }

      if (!isAuthorizedModerator(user)) {
        syncedModeratorUidRef.current = null;
        setModeratorUser(null);
        setFirebaseReady(true);
        await firebaseSignOut(auth);
        return;
      }

      setModeratorUser(user);
      setFirebaseReady(true);
      if (syncedModeratorUidRef.current !== user.uid) {
        syncedModeratorUidRef.current = user.uid;
        try {
          await syncModeratorSession(user);
        } catch (err) {
          console.error('Failed to sync moderator session:', err);
        }
      }
    });

    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, []);

  const isEmailVerified = Boolean(
    supabaseUser?.email_confirmed_at || moderatorUser?.emailVerified,
  );
  const isAuthenticated = Boolean(supabaseUser || moderatorUser);
  const activeEmail = supabaseUser?.email ?? moderatorUser?.email ?? null;
  const supabaseMetaAvatar =
    typeof supabaseUser?.user_metadata?.avatar_url === 'string' &&
    supabaseUser.user_metadata.avatar_url.trim()
      ? supabaseUser.user_metadata.avatar_url.trim()
      : null;
  const primaryFallbackName =
    memberAccount?.fullName ||
    (typeof supabaseUser?.user_metadata?.full_name === 'string' &&
    supabaseUser.user_metadata.full_name.trim()
      ? supabaseUser.user_metadata.full_name.trim()
      : moderatorUser?.displayName || activeEmail?.split('@')[0] || 'Kinoo');
  const primaryFallbackAvatar =
    memberAccount?.avatarUrl ?? supabaseMetaAvatar ?? readLocalAvatar(activeEmail) ?? null;

  // Hydrate multi-profile list when user signs in or metadata updates
  useEffect(() => {
    if (!activeEmail) {
      setProfilesState({activeProfileId: 'primary', profiles: []});
      return;
    }
    const stored = readStoredProfiles(activeEmail, {
      name: primaryFallbackName,
      avatarUrl: primaryFallbackAvatar,
    });
    if (stored) {
      setProfilesState(stored);
    }
  }, [activeEmail, primaryFallbackName, primaryFallbackAvatar]);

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
    async (params: {
      fullName?: string;
      preferredPlan?: 'ads' | 'standard' | 'premium';
      avatarUrl?: string | null;
    }) => {
      const targetEmail = supabaseUser?.email ?? moderatorUser?.email ?? null;
      if (params.avatarUrl !== undefined && targetEmail) {
        writeLocalAvatar(targetEmail, params.avatarUrl);
      }

      if (targetEmail) {
        setProfilesState((prev) => {
          const nextProfiles = prev.profiles.map((p) =>
            p.id === 'primary' || p.isPrimary
              ? {
                  ...p,
                  name: params.fullName ?? p.name,
                  avatarUrl: params.avatarUrl !== undefined ? params.avatarUrl : p.avatarUrl,
                }
              : p,
          );
          const next = {
            activeProfileId: prev.activeProfileId || 'primary',
            profiles: nextProfiles,
          };
          writeStoredProfiles(targetEmail, next);
          return next;
        });
      }

      let token = supabaseSession?.access_token;
      if (!token && supabase) {
        const {data} = await supabase.auth.getSession();
        token = data.session?.access_token;
      }
      if (!token) {
        if (moderatorUser) {
          return {ok: true};
        }
        return {ok: false, error: 'UNAUTHORIZED'};
      }
      const res = await updateProtectedAccount({
        accessToken: token,
        fullName: params.fullName,
        preferredPlan: params.preferredPlan,
        avatarUrl: params.avatarUrl,
      });
      if (!res.ok || !res.data?.account) {
        return {ok: false, error: res.error ?? 'PROFILE_UPDATE_FAILED'};
      }
      setMemberAccount(res.data.account);
      return {ok: true};
    },
    [supabaseSession?.access_token, supabaseUser?.email, moderatorUser],
  );

  const selectProfile = useCallback(
    (profileId: string) => {
      if (!activeEmail) return;
      setProfilesState((prev) => {
        if (!prev.profiles.some((p) => p.id === profileId)) return prev;
        const next = {...prev, activeProfileId: profileId};
        writeStoredProfiles(activeEmail, next);
        return next;
      });
    },
    [activeEmail],
  );

  const addProfile = useCallback(
    (params: {name: string; avatarUrl: string | null}) => {
      if (!activeEmail) return {ok: false};
      const cleanName = params.name.replace(/\s+/g, ' ').trim();
      if (cleanName.length < 1 || cleanName.length > 40) return {ok: false};
      if (profilesState.profiles.length >= MAX_PROFILES) return {ok: false};

      const created: KinooProfile = {
        id: `profile-${Date.now().toString(36)}`,
        name: cleanName,
        avatarUrl: params.avatarUrl ?? null,
        isPrimary: false,
      };

      const next: StoredProfilesState = {
        activeProfileId: created.id,
        profiles: [...profilesState.profiles, created],
      };
      setProfilesState(next);
      writeStoredProfiles(activeEmail, next);
      return {ok: true, profile: created};
    },
    [activeEmail, profilesState],
  );

  const updateProfileById = useCallback(
    async (
      profileId: string,
      params: {
        name: string;
        avatarUrl: string | null;
        preferredPlan?: 'ads' | 'standard' | 'premium';
      },
    ) => {
      if (!activeEmail) return {ok: false, error: 'UNAUTHORIZED'};
      const cleanName = params.name.replace(/\s+/g, ' ').trim();
      if (cleanName.length < 2 || cleanName.length > 80) {
        return {ok: false, error: 'INVALID_NAME'};
      }

      const target = profilesState.profiles.find((p) => p.id === profileId);
      if (!target) return {ok: false, error: 'NOT_FOUND'};

      setProfilesState((prev) => {
        const next: StoredProfilesState = {
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === profileId ? {...p, name: cleanName, avatarUrl: params.avatarUrl} : p,
          ),
        };
        writeStoredProfiles(activeEmail, next);
        return next;
      });

      if (target.id === 'primary' || target.isPrimary) {
        if (supabaseUser) {
          return updateAccountProfile({
            fullName: cleanName,
            avatarUrl: params.avatarUrl,
            preferredPlan: params.preferredPlan,
          });
        }
        writeLocalAvatar(activeEmail, params.avatarUrl);
      }

      return {ok: true};
    },
    [activeEmail, profilesState.profiles, supabaseUser, updateAccountProfile],
  );

  const deleteProfileById = useCallback(
    (profileId: string) => {
      if (!activeEmail) return;
      setProfilesState((prev) => {
        const target = prev.profiles.find((p) => p.id === profileId);
        if (!target || target.id === 'primary' || target.isPrimary || prev.profiles.length <= 1) {
          return prev;
        }
        const remaining = prev.profiles.filter((p) => p.id !== profileId);
        const nextActive =
          prev.activeProfileId === profileId ? remaining[0]?.id || 'primary' : prev.activeProfileId;
        const next: StoredProfilesState = {
          activeProfileId: nextActive,
          profiles: remaining,
        };
        writeStoredProfiles(activeEmail, next);
        return next;
      });
    },
    [activeEmail],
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
    setProfilesState({activeProfileId: 'primary', profiles: []});
  }, []);

  const setModeratorAuthenticated = useCallback((user: FirebaseUser) => {
    syncedModeratorUidRef.current = user.uid;
    setModeratorUser(user);
  }, []);

  const activeProfile =
    profilesState.profiles.find((p) => p.id === profilesState.activeProfileId) ??
    profilesState.profiles[0] ??
    null;

  const activeAvatarUrl = activeProfile ? activeProfile.avatarUrl : primaryFallbackAvatar;
  const activeDisplayName = activeProfile?.name || primaryFallbackName;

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
      activeAvatarUrl,
      activeDisplayName,
      profiles: profilesState.profiles,
      activeProfile,
      selectProfile,
      addProfile,
      updateProfileById,
      deleteProfileById,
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
      activeAvatarUrl,
      activeDisplayName,
      profilesState.profiles,
      activeProfile,
      selectProfile,
      addProfile,
      updateProfileById,
      deleteProfileById,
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
