import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';
import { supabase } from '../lib/supabase';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  fetchUser: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            console.error('Supabase login error:', error);
            throw new Error(error.message || 'Login failed');
          }

          if (!data.user || !data.session) {
            throw new Error('Login failed - no session created');
          }

          // Fetch the user's profile
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();

          if (profileError) {
            console.error('Profile fetch error:', profileError);
            throw new Error('Failed to fetch user profile');
          }

          const user: User = {
            id: data.user.id,
            email: data.user.email!,
            name: profile?.name || email.split('@')[0],
            role: profile?.role || 'developer',
            avatar: profile?.avatar || null,
          };

          set({ user, token: data.session.access_token, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          set({ isLoading: false });
          const message = error?.message || error?.toString() || 'Login failed';
          throw new Error(message);
        }
      },

      register: async (email: string, password: string, name: string) => {
        set({ isLoading: true });
        try {
          console.log('Attempting registration for:', email);

          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                name,
              },
            },
          });

          if (error) {
            console.error('Supabase signup error:', error);
            throw new Error(error.message || 'Registration failed');
          }

          console.log('Signup response:', { user: data.user?.id, session: !!data.session });

          // Check if user needs email confirmation
          if (!data.session) {
            // User exists but needs email confirmation - sign them in anyway for demo purposes
            // In production, you'd show "Check your email to confirm"
            console.log('No session - user may need email confirmation');

            // Try to sign in immediately (Supabase might allow it without confirmation)
            const signInResult = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (signInResult.error) {
              // Registration succeeded but email confirmation required
              set({ isLoading: false });
              throw new Error('Account created! Please check your email to confirm your account, then try logging in.');
            }

            if (signInResult.data.session && signInResult.data.user) {
              const user: User = {
                id: signInResult.data.user.id,
                email: signInResult.data.user.email!,
                name: name,
                role: 'developer',
                avatar: null,
              };
              set({ user, token: signInResult.data.session.access_token, isAuthenticated: true, isLoading: false });
              return;
            }

            set({ isLoading: false });
            throw new Error('Account created! Please check your email to confirm your account.');
          }

          if (!data.user) {
            throw new Error('Registration failed - no user returned');
          }

          // Wait for the trigger to create the profile
          await new Promise(resolve => setTimeout(resolve, 1000));

          // Fetch the profile (should be created by trigger)
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();

          if (profileError) {
            console.error('Profile fetch error after registration:', profileError);
          }

          const user: User = {
            id: data.user.id,
            email: data.user.email!,
            name: profile?.name || name,
            role: profile?.role || 'developer',
            avatar: profile?.avatar || null,
          };

          set({ user, token: data.session?.access_token || null, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          set({ isLoading: false });
          console.error('Registration error:', error);
          const message = error?.message || error?.toString() || 'Registration failed';
          throw new Error(typeof message === 'string' ? message : 'Registration failed');
        }
      },

      logout: async () => {
        await supabase.auth.signOut();
        set({ user: null, token: null, isAuthenticated: false });
      },

      fetchUser: async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession();

          if (!session) {
            set({ isAuthenticated: false, user: null });
            return;
          }

          const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();

          if (error) {
            console.error('Profile fetch error:', error);
          }

          const user: User = {
            id: session.user.id,
            email: session.user.email!,
            name: profile?.name || session.user.email!.split('@')[0],
            role: profile?.role || 'developer',
            avatar: profile?.avatar || null,
          };

          set({ user, token: session.access_token, isAuthenticated: true });
        } catch (err) {
          console.error('fetchUser error:', err);
          await supabase.auth.signOut();
          set({ user: null, token: null, isAuthenticated: false });
        }
      },

      setUser: (user: User) => {
        set({ user });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Listen for auth state changes
supabase.auth.onAuthStateChange((event, session) => {
  (async () => {
    if (event === 'SIGNED_OUT') {
      useAuthStore.getState().logout();
    } else if (event === 'SIGNED_IN' && session) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      const user: User = {
        id: session.user.id,
        email: session.user.email!,
        name: profile?.name || session.user.email!.split('@')[0],
        role: profile?.role || 'developer',
        avatar: profile?.avatar || null,
      };

      useAuthStore.getState().setUser(user);
    }
  })();
});
