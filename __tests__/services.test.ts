import { createFood, deleteFood, getFood, listFoods, seedSampleFoods, updateFood } from '../src/services/foodService';
import { createOrder, getOrder, listMyOrders, setOrderStatus } from '../src/services/orderService';
import { backend } from '../test-utils/fakeBackend';
import type { FoodInput, OrderInput } from '../src/types';

const food: FoodInput = { name: 'Soup', price: 4.5, cookTime: '10-20', tags: ['Soup'], origins: ['bg'], imageUrl: '', stars: 4, favorite: false };

describe('foodService CRUD', () => {
  test('POST then GET list and single', async () => {
    const id = await createFood(food, 'u1');
    const list = await listFoods();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id, name: 'Soup', price: 4.5, createdBy: 'u1' });
    expect(await getFood(id)).toMatchObject({ id, name: 'Soup' });
  });

  test('GET unknown id returns null', async () => {
    expect(await getFood('nope')).toBeNull();
  });

  test('list is newest first', async () => {
    const a = await createFood({ ...food, name: 'A' }, 'u1');
    await new Promise((r) => setTimeout(r, 5));
    const b = await createFood({ ...food, name: 'B' }, 'u1');
    expect((await listFoods()).map((f) => f.id)).toEqual([b, a]);
  });

  test('PUT/PATCH updates fields but keeps owner', async () => {
    const id = await createFood(food, 'u1');
    await updateFood(id, { ...food, name: 'Better Soup', price: 6 });
    expect(await getFood(id)).toMatchObject({ name: 'Better Soup', price: 6, createdBy: 'u1' });
  });

  test('DELETE removes the dish', async () => {
    const id = await createFood(food, 'u1');
    await deleteFood(id);
    expect(await getFood(id)).toBeNull();
    expect(await listFoods()).toHaveLength(0);
  });

  test('seedSampleFoods inserts the 6 original dishes owned by the seeder', async () => {
    await seedSampleFoods('u9');
    const list = await listFoods();
    expect(list).toHaveLength(6);
    expect(list.every((f) => f.createdBy === 'u9')).toBe(true);
    expect(list.map((f) => f.name)).toContain('Pizza Pepperoni');
    expect(list.every((f) => f.imageUrl.startsWith('asset:food-'))).toBe(true);
  });

  test('errors from the backend propagate', async () => {
    backend.failNext = 'unavailable';
    await expect(listFoods()).rejects.toMatchObject({ code: 'unavailable' });
  });
});

describe('orderService', () => {
  const base: OrderInput = {
    userId: 'u1', name: 'John', address: '12 Test Street', location: null, deliveryTime: Date.now() + 3600_000,
    contactless: false, paymentMethod: 'CASH', items: [{ foodId: 'f1', name: 'Soup', unitPrice: 4.5, quantity: 2 }], totalPrice: 9, status: 'NEW',
  };

  test('create, list only my orders, get by id', async () => {
    const mine = await createOrder(base);
    await createOrder({ ...base, userId: 'someone-else' });
    const orders = await listMyOrders('u1');
    expect(orders).toHaveLength(1);
    expect(orders[0].id).toBe(mine);
    expect(await getOrder(mine)).toMatchObject({ totalPrice: 9, status: 'NEW' });
  });

  test('setOrderStatus patches only the status', async () => {
    const id = await createOrder(base);
    await setOrderStatus(id, 'CANCELLED');
    expect(await getOrder(id)).toMatchObject({ status: 'CANCELLED', totalPrice: 9, name: 'John' });
  });
});
