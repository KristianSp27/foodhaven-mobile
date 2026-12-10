import { backend, maybeFail, notifyAuth } from '../../test-utils/fakeBackend';

const fakeAuth = {};
export const getAuth = () => fakeAuth;
export const initializeAuth = () => fakeAuth;

const fail = (code: string): never => {
  throw Object.assign(new Error(code), { code });
};

export const createUserWithEmailAndPassword = async (_a: any, email: string, password: string) => {
  maybeFail();
  if (backend.accounts.has(email)) fail('auth/email-already-in-use');
  if (password.length < 6) fail('auth/weak-password');
  const uid = 'uid-' + (backend.accounts.size + 1);
  backend.accounts.set(email, { uid, password });
  backend.currentUser = { uid, email, displayName: null };
  backend.persistedUser = backend.currentUser;
  notifyAuth();
  return { user: backend.currentUser };
};

export const signInWithEmailAndPassword = async (_a: any, email: string, password: string) => {
  maybeFail();
  const acc = backend.accounts.get(email);
  if (!acc || acc.password !== password) fail('auth/invalid-credential');
  backend.currentUser = { uid: acc!.uid, email, displayName: null };
  backend.persistedUser = backend.currentUser;
  notifyAuth();
  return { user: backend.currentUser };
};

export const signOut = async () => {
  backend.currentUser = null;
  backend.persistedUser = null;
  notifyAuth();
};

export const updateProfile = async (user: any, data: { displayName?: string }) => {
  if (data.displayName !== undefined) user.displayName = data.displayName;
};

export const onAuthStateChanged = (_a: any, cb: (u: any) => void) => {
  backend.listeners.add(cb);
  // Firebase restores the persisted session asynchronously on start.
  Promise.resolve().then(() => {
    if (!backend.currentUser && backend.persistedUser) backend.currentUser = backend.persistedUser;
    cb(backend.currentUser);
  });
  return () => backend.listeners.delete(cb);
};
