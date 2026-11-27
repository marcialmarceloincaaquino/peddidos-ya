import type { ProfileRow, SelfSignupRole } from '@pedidos-ya/shared';
import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { supabase } from '@/lib/supabase';

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: SelfSignupRole;
}

interface AuthState {
  status: AuthStatus;
  session: Session | null;
  profile: ProfileRow | null;
  initialize: () => Promise<void>;
  loadProfile: (userId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<void>;
  signOut: () => Promise<void>;
}

let listenerStarted = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'initializing',
  session: null,
  profile: null,

  initialize: async () => {
    if (listenerStarted) return;
    listenerStarted = true;

    const { data } = await supabase.auth.getSession();
    set({ session: data.session ?? null });

    if (data.session) {
      await get().loadProfile(data.session.user.id);
      set({ status: 'authenticated' });
    } else {
      set({ status: 'unauthenticated', profile: null });
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session });
      if (session) {
        void get().loadProfile(session.user.id);
        set({ status: 'authenticated' });
      } else {
        set({ status: 'unauthenticated', profile: null });
      }
    });
  },

  loadProfile: async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.warn('[auth] no se pudo cargar el perfil:', error.message);
      set({ profile: null });
      return;
    }

    set({ profile: data });
  },

  refreshProfile: async () => {
    const userId = get().session?.user.id;
    if (userId) await get().loadProfile(userId);
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);

    if (data.session) {
      set({ session: data.session });
      await get().loadProfile(data.session.user.id);
      set({ status: 'authenticated' });
    }
  },

  signUp: async ({ email, password, fullName, phone, role }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, phone: phone ?? null, role },
      },
    });
    if (error) throw new Error(error.message);

    if (data.session) {
      set({ session: data.session });
      await get().loadProfile(data.session.user.id);
      set({ status: 'authenticated' });
    }
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    set({ status: 'unauthenticated', session: null, profile: null });
  },
}));
