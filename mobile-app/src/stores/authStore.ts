import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ApiUser, SelfSignupRole } from '@pedidos-ya/shared';
import { create } from 'zustand';

import { loginWithPassword, registerCustomer } from '@/services/api/auth';

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

const STORAGE_KEY = 'pedidosya.api.session';

export interface ApiSession {
  user: ApiUser;
}

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: SelfSignupRole;
}

interface AuthState {
  status: AuthStatus;
  session: ApiSession | null;
  profile: ApiUser | null;
  initialize: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<void>;
  signOut: () => Promise<void>;
}

let initialized = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'initializing',
  session: null,
  profile: null,

  initialize: async () => {
    if (initialized) return;
    initialized = true;

    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        set({ status: 'unauthenticated', session: null, profile: null });
        return;
      }

      const user = JSON.parse(raw) as ApiUser;
      set({
        status: 'authenticated',
        session: { user },
        profile: user,
      });
    } catch {
      await AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
      set({ status: 'unauthenticated', session: null, profile: null });
    }
  },

  refreshProfile: async () => {
    // La sesión REST es ligera: el perfil vive en memoria y en AsyncStorage.
    const user = get().session?.user ?? null;
    set({ profile: user });
  },

  signIn: async (email, password) => {
    const { user } = await loginWithPassword(email.trim(), password);

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ status: 'authenticated', session: { user }, profile: user });
  },

  signUp: async (params) => {
    const { user } = await registerCustomer({
      full_name: params.fullName.trim(),
      email: params.email.trim(),
      phone: params.phone?.trim() || null,
      password: params.password,
      role: params.role,
    });

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    set({ status: 'authenticated', session: { user }, profile: user });
  },

  signOut: async () => {
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
    set({ status: 'unauthenticated', session: null, profile: null });
  },
}));
