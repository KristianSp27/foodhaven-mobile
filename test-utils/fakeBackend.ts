/** In-memory stand-in for Firebase Auth + Firestore, shared by the mocks in __mocks__/. */
type Data = Record<string, any>;

export const backend = {
  collections: {} as Record<string, Map<string, Data>>,
  accounts: new Map<string, { uid: string; password: string }>(),
  currentUser: null as null | { uid: string; email: string; displayName: string | null },
  /** user restored from disk at app start (simulates Firebase persistence) */
  persistedUser: null as null | { uid: string; email: string; displayName: string | null },
  listeners: new Set<(u: any) => void>(),
  failNext: null as null | string,
  /** fail the next read of one specific collection, e.g. { col: 'foods', code: 'unavailable' } */
  failCollection: null as null | { col: string; code: string },
  nextId: 1,
  calls: [] as string[],
};

export function resetBackend() {
  backend.collections = {};
  backend.accounts = new Map();
  backend.currentUser = null;
  backend.persistedUser = null;
  backend.listeners = new Set();
  backend.failNext = null;
  backend.failCollection = null;
  backend.nextId = 1;
  backend.calls = [];
}

export function col(name: string) {
  return (backend.collections[name] ??= new Map());
}

export function maybeFail() {
  if (backend.failNext) {
    const code = backend.failNext;
    backend.failNext = null;
    throw Object.assign(new Error(code), { code });
  }
}

export function maybeFailCollection(name: string) {
  if (backend.failCollection?.col === name) {
    const { code } = backend.failCollection;
    backend.failCollection = null;
    throw Object.assign(new Error(code), { code });
  }
}

export function newId() {
  return 'id' + String(backend.nextId++).padStart(4, '0');
}

export function notifyAuth() {
  backend.listeners.forEach((l) => l(backend.currentUser));
}

/** Put a document straight into the store (test setup). */
export function seedDoc(collection: string, id: string, data: Data) {
  col(collection).set(id, { ...data });
}

export function seedUser(uid: string, email: string, password: string, profile: Data = {}) {
  backend.accounts.set(email, { uid, password });
  seedDoc('users', uid, { name: 'Test User', email, address: '12 Test Street, Sofia', photo: '', isAdmin: false, ...profile });
}
