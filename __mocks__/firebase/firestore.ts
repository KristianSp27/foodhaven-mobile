import { backend, col, maybeFail, maybeFailCollection, newId } from '../../test-utils/fakeBackend';

export const getFirestore = () => ({});
export const collection = (_db: any, name: string) => ({ type: 'col', name });
export const doc = (a: any, ...rest: string[]) => {
  if (a.type === 'col') return { type: 'doc', col: a.name, id: newId() };
  return { type: 'doc', col: rest[0], id: rest[1] };
};
export const where = (field: string, op: string, value: any) => ({ field, op, value });
export const query = (c: any, ...constraints: any[]) => ({ type: 'query', col: c.name, constraints });

const snap = (id: string, data: any) => ({ id, exists: () => data !== undefined, data: () => (data ? { ...data } : undefined) });

export const addDoc = async (c: any, data: any) => {
  maybeFail();
  const id = newId();
  col(c.name).set(id, { ...data });
  backend.calls.push(`add:${c.name}`);
  return { id };
};
export const setDoc = async (ref: any, data: any) => {
  maybeFail();
  col(ref.col).set(ref.id, { ...data });
};
export const getDoc = async (ref: any) => {
  maybeFail();
  return snap(ref.id, col(ref.col).get(ref.id));
};
export const getDocs = async (q: any) => {
  maybeFail();
  const name = q.name ?? q.col;
  maybeFailCollection(name);
  let entries = [...col(name).entries()];
  (q.constraints ?? []).forEach((c: any) => {
    if (c.op === '==') entries = entries.filter(([, d]) => d[c.field] === c.value);
  });
  return { docs: entries.map(([id, d]) => snap(id, d)) };
};
export const updateDoc = async (ref: any, data: any) => {
  maybeFail();
  const existing = col(ref.col).get(ref.id);
  if (!existing) throw Object.assign(new Error('not-found'), { code: 'not-found' });
  col(ref.col).set(ref.id, { ...existing, ...data });
  backend.calls.push(`update:${ref.col}`);
};
export const deleteDoc = async (ref: any) => {
  maybeFail();
  col(ref.col).delete(ref.id);
  backend.calls.push(`delete:${ref.col}`);
};
export const writeBatch = () => {
  const ops: Array<() => void> = [];
  return {
    set: (ref: any, data: any) => ops.push(() => col(ref.col).set(ref.id, { ...data })),
    commit: async () => {
      maybeFail();
      ops.forEach((o) => o());
    },
  };
};
