import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensurePlayerProfile, verifyAdminOnServer } from '../lib/casinoService';
import { PRIMARY_ADMIN_EMAIL, UserProfile } from '../types/casino';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [serverIsAdmin, setServerIsAdmin] = useState(false);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setServerIsAdmin(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        await ensurePlayerProfile(firebaseUser);
        const adminCheck = await verifyAdminOnServer();
        setServerIsAdmin(adminCheck);
      } catch (err) {
        console.error('Auth bootstrap error:', err);
      }

      const userPath = `users/${firebaseUser.uid}`;
      unsubProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snapshot) => {
          if (snapshot.exists()) {
            setProfile(snapshot.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        },
        (error) => {
          setLoading(false);
          handleFirestoreError(error, OperationType.GET, userPath);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  const isAdmin = Boolean(
    user &&
      (serverIsAdmin ||
        profile?.role === 'admin' ||
        (user.emailVerified && user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL))
  );

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
