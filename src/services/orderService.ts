import { addDoc, collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase';
import { Order, OrderInput, OrderStatus } from '../types';

const fromDoc = (id: string, d: Record<string, any>): Order => ({
  id,
  userId: d.userId,
  name: d.name ?? '',
  address: d.address ?? '',
  location: d.location ?? null,
  deliveryTime: Number(d.deliveryTime ?? 0),
  contactless: !!d.contactless,
  paymentMethod: d.paymentMethod ?? 'CASH',
  items: d.items ?? [],
  totalPrice: Number(d.totalPrice ?? 0),
  status: d.status ?? 'NEW',
  createdAt: Number(d.createdAt ?? 0),
});

export async function listMyOrders(uid: string): Promise<Order[]> {
  const snap = await getDocs(query(collection(db, 'orders'), where('userId', '==', uid)));
  return snap.docs.map((s) => fromDoc(s.id, s.data())).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getOrder(id: string): Promise<Order | null> {
  const snap = await getDoc(doc(db, 'orders', id));
  return snap.exists() ? fromDoc(snap.id, snap.data()) : null;
}

export async function createOrder(input: OrderInput): Promise<string> {
  const ref = await addDoc(collection(db, 'orders'), { ...input, createdAt: Date.now() });
  return ref.id;
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await updateDoc(doc(db, 'orders', id), { status });
}
