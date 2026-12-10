import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { Food, FoodInput } from '../types';

const foodsCol = () => collection(db, 'foods');

const fromDoc = (id: string, d: Record<string, any>): Food => ({
  id,
  name: d.name ?? '',
  price: Number(d.price ?? 0),
  cookTime: d.cookTime ?? '',
  tags: d.tags ?? [],
  origins: d.origins ?? [],
  imageUrl: d.imageUrl ?? '',
  stars: Number(d.stars ?? 3),
  favorite: !!d.favorite,
  createdBy: d.createdBy ?? '',
  createdAt: Number(d.createdAt ?? 0),
});

/** GET (list) */
export async function listFoods(): Promise<Food[]> {
  const snap = await getDocs(foodsCol());
  return snap.docs.map((s) => fromDoc(s.id, s.data())).sort((a, b) => b.createdAt - a.createdAt);
}

/** GET (single) */
export async function getFood(id: string): Promise<Food | null> {
  const snap = await getDoc(doc(db, 'foods', id));
  return snap.exists() ? fromDoc(snap.id, snap.data()) : null;
}

/** POST */
export async function createFood(input: FoodInput, uid: string): Promise<string> {
  const ref = await addDoc(foodsCol(), { ...input, createdBy: uid, createdAt: Date.now() });
  return ref.id;
}

/** PUT / PATCH */
export async function updateFood(id: string, input: FoodInput): Promise<void> {
  await updateDoc(doc(db, 'foods', id), { ...input });
}

/** DELETE */
export async function deleteFood(id: string): Promise<void> {
  await deleteDoc(doc(db, 'foods', id));
}

// The six dishes from the original Foodhaven web app.
const SAMPLE: FoodInput[] = [
  { name: 'Pizza Pepperoni', cookTime: '10-20', price: 10, favorite: false, origins: ['italy'], stars: 4.5, imageUrl: 'asset:food-1', tags: ['FastFood', 'Pizza', 'Lunch'] },
  { name: 'Meatball', cookTime: '20-30', price: 20, favorite: true, origins: ['persia', 'middle east', 'china'], stars: 5, imageUrl: 'asset:food-2', tags: ['SlowFood', 'Lunch'] },
  { name: 'Hamburger', cookTime: '10-15', price: 5, favorite: false, origins: ['germany', 'us'], stars: 3.5, imageUrl: 'asset:food-3', tags: ['FastFood', 'Hamburger'] },
  { name: 'Fried Potatoes', cookTime: '15-20', price: 2, favorite: true, origins: ['belgium', 'france'], stars: 3, imageUrl: 'asset:food-4', tags: ['FastFood', 'Fry'] },
  { name: 'Chicken Soup', cookTime: '40-50', price: 11, favorite: false, origins: ['india', 'asia'], stars: 3.5, imageUrl: 'asset:food-5', tags: ['SlowFood', 'Soup'] },
  { name: 'Vegetables Pizza', cookTime: '40-50', price: 9, favorite: false, origins: ['italy'], stars: 4, imageUrl: 'asset:food-6', tags: ['FastFood', 'Pizza', 'Lunch'] },
];

export async function seedSampleFoods(uid: string): Promise<void> {
  const batch = writeBatch(db);
  const now = Date.now();
  SAMPLE.forEach((f, i) => {
    batch.set(doc(foodsCol()), { ...f, createdBy: uid, createdAt: now - i });
  });
  await batch.commit();
}
