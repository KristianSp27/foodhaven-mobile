import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateAuthProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Profile } from '../types';

type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  /** true until Firebase has restored (or not) the saved session on app start */
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; address: string }) => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (data: { name: string; address: string; photo?: string }) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadProfile(user: User): Promise<Profile> {
  const snap = await getDoc(doc(db, 'users', user.uid));
  const d = snap.exists() ? snap.data() : {};
  return {
    uid: user.uid,
    name: d.name ?? user.displayName ?? '',
    email: d.email ?? user.email ?? '',
    address: d.address ?? '',
    photo: d.photo ?? '',
    isAdmin: !!d.isAdmin,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Firebase restores the persisted session here -> automatic login after restart.
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          setProfile(await loadProfile(u));
        } catch {
          setProfile({ uid: u.uid, name: u.displayName ?? '', email: u.email ?? '', address: '', photo: '', isAdmin: false });
        }
      } else {
        setProfile(null);
      }
      setInitializing(false);
    });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const register = useCallback(async ({ name, email, password, address }: { name: string; email: string; password: string; address: string }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateAuthProfile(cred.user, { displayName: name.trim() });
    await setDoc(doc(db, 'users', cred.user.uid), {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      address: address.trim(),
      photo: '',
      isAdmin: false,
    });
    setProfile(await loadProfile(cred.user));
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveProfile = useCallback(
    async (data: { name: string; address: string; photo?: string }) => {
      if (!user) return;
      const patch: Record<string, string> = { name: data.name.trim(), address: data.address.trim() };
      if (data.photo !== undefined) patch.photo = data.photo;
      await updateDoc(doc(db, 'users', user.uid), patch);
      await updateAuthProfile(user, { displayName: patch.name });
      setProfile(await loadProfile(user));
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, profile, initializing, login, register, logout, saveProfile }),
    [user, profile, initializing, login, register, logout, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
