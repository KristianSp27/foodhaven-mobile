import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { alertSpy, givenFood, givenUser, pressAlertButton, renderApp } from '../test-utils/app';
import { backend, seedDoc } from '../test-utils/fakeBackend';

/** log in, open a dish, add `qty` of it to the cart and land on the cart tab */
async function addToCartAndOpenCart(name: string, qty = 1) {
  await fireEvent.press(await screen.findByText(name));
  await screen.findByText(/Add to cart/);
  for (let i = 1; i < qty; i++) await fireEvent.press(screen.getByText('+'));
  await fireEvent.press(screen.getByText(/Add to cart/));
}

describe('Cart', () => {
  test('empty cart state', async () => {
    givenUser({ loggedIn: true });
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Cart'))[0]);
    expect(await screen.findByText('Your cart is empty')).toBeTruthy();
  });

  test('add to cart → view cart shows item and total; quantity and remove work', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true });
    givenFood('f1', { name: 'Pizza Pepperoni', price: 10 });
    await renderApp();
    await addToCartAndOpenCart('Pizza Pepperoni', 2);
    await act(async () => pressAlertButton(alert, 'View cart'));
    expect(await screen.findByText('Checkout')).toBeTruthy();
    expect(screen.getAllByText('$20.00').length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByText('+'));
    expect(screen.getAllByText('$30.00').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByText('Remove'));
    expect(await screen.findByText('Your cart is empty')).toBeTruthy();
  });

  test('adding the same dish twice merges the quantity', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true });
    givenFood('f1', { price: 10 });
    await renderApp();
    await addToCartAndOpenCart('Pizza Pepperoni', 1);
    await act(async () => pressAlertButton(alert, 'Keep browsing'));
    await addToCartAndOpenCart('Pizza Pepperoni', 2);
    await act(async () => pressAlertButton(alert, 'View cart'));
    expect(await screen.findByText('3 items')).toBeTruthy();
    expect(screen.getAllByText('$30.00').length).toBeGreaterThan(0);
  });

  test('cart is saved per user on the device and restored after restart', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true, uid: 'u1' });
    givenFood('f1', { price: 10 });
    const first = await renderApp();
    await addToCartAndOpenCart('Pizza Pepperoni', 2);
    await act(async () => pressAlertButton(alert, 'Keep browsing'));
    await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem('cart:u1')) ?? '[]')[0]?.quantity).toBe(2));
    await first.unmount();

    await renderApp(); // "restart"
    await fireEvent.press((await screen.findAllByText('Cart'))[0]);
    expect(await screen.findByText('2 items')).toBeTruthy();
  });
});

describe('Checkout & orders', () => {
  async function goToCheckout() {
    const alert = alertSpy();
    await renderApp();
    await addToCartAndOpenCart('Pizza Pepperoni', 2);
    await act(async () => pressAlertButton(alert, 'View cart'));
    await fireEvent.press(await screen.findByText('Checkout'));
    await screen.findByText('Delivery details');
    return alert;
  }

  beforeEach(() => {
    givenUser({ loggedIn: true, uid: 'u1' });
    givenFood('f1', { name: 'Pizza Pepperoni', price: 10 });
  });

  test('form is prefilled from the profile and validates name/address', async () => {
    await goToCheckout();
    expect(screen.getByDisplayValue('John Doe')).toBeTruthy();
    expect(screen.getByDisplayValue('12 Test Street, Sofia')).toBeTruthy();
    await fireEvent.changeText(screen.getByDisplayValue('John Doe'), '');
    await fireEvent.changeText(screen.getByDisplayValue('12 Test Street, Sofia'), 'short');
    await fireEvent.press(screen.getByText(/Place order/));
    expect(await screen.findByText('Name is required')).toBeTruthy();
    expect(screen.getByText('Address must be at least 10 characters')).toBeTruthy();
    expect(backend.collections.orders).toBeUndefined();
  });

  test('native feature: current location fills the address and saves coordinates', async () => {
    await goToCheckout();
    await fireEvent.press(screen.getByText(/Use my current location/));
    expect(await screen.findByDisplayValue('Vitosha Blvd 12, Sofia, 1000')).toBeTruthy();
    expect(screen.getByText(/42\.69770, 23\.32190/)).toBeTruthy();
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
  });

  test('denied location permission shows an alert and leaves the form usable', async () => {
    const alert = await goToCheckout();
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    await fireEvent.press(screen.getByText(/Use my current location/));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Permission needed', expect.any(String), expect.any(Array)));
    expect(screen.getByDisplayValue('12 Test Street, Sofia')).toBeTruthy();
  });

  test('place order (cash): creates a NEW order, clears the cart, opens order details', async () => {
    await goToCheckout();
    await fireEvent.press(screen.getByText(/Use my current location/));
    await screen.findByText(/42\.69770/);
    await fireEvent.press(screen.getByText(/Place order/));
    await screen.findByText(/^Order #/);
    const orderId = [...backend.collections.orders.keys()][0];
    expect(screen.getByText(`Order #${orderId.slice(0, 8).toUpperCase()}`)).toBeTruthy();
    const order = [...backend.collections.orders.values()][0];
    expect(order).toMatchObject({
      userId: 'u1', name: 'John Doe', status: 'NEW', paymentMethod: 'CASH', totalPrice: 20,
      location: { lat: 42.6977, lng: 23.3219 }, items: [{ foodId: 'f1', name: 'Pizza Pepperoni', unitPrice: 10, quantity: 2 }],
    });
    expect(order.deliveryTime).toBeGreaterThan(Date.now() + 14 * 60 * 1000);
    expect(screen.getByText('New')).toBeTruthy();
    expect(JSON.parse((await AsyncStorage.getItem('cart:u1')) ?? '[]')).toEqual([]);
  });

  test('card payment (demo) creates a PAID order', async () => {
    await goToCheckout();
    await fireEvent.press(screen.getByText('Card (demo)'));
    await fireEvent.press(screen.getByText(/Place order/));
    expect(await screen.findByText('Paid')).toBeTruthy();
    expect([...backend.collections.orders.values()][0]).toMatchObject({ status: 'PAID', paymentMethod: 'CARD' });
  });

  test('order failure shows an alert and keeps the cart', async () => {
    const alert = await goToCheckout();
    backend.failNext = 'unavailable';
    await fireEvent.press(screen.getByText(/Place order/));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Could not place order', expect.stringMatching(/no connection/i)));
    expect(backend.collections.orders).toBeUndefined();
    expect(screen.getByText(/Place order/)).toBeTruthy();
  });

  test('Orders tab lists my orders (newest first) and hides other users’ orders; opening one passes its id', async () => {
    const base = { name: 'John Doe', address: '12 Test Street', location: null, deliveryTime: Date.now() + 3600_000, contactless: false, paymentMethod: 'CASH', status: 'NEW' };
    seedDoc('orders', 'oldOrder', { ...base, userId: 'u1', items: [{ foodId: 'f1', name: 'Old Soup', unitPrice: 4, quantity: 1 }], totalPrice: 4, createdAt: 1000 });
    seedDoc('orders', 'newOrder', { ...base, userId: 'u1', items: [{ foodId: 'f1', name: 'New Burger', unitPrice: 5, quantity: 2 }], totalPrice: 10, createdAt: 2000 });
    seedDoc('orders', 'foreign', { ...base, userId: 'u2', items: [{ foodId: 'f1', name: 'Secret Dish', unitPrice: 1, quantity: 1 }], totalPrice: 1, createdAt: 3000 });
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Orders'))[0]);
    expect(await screen.findByText('2× New Burger')).toBeTruthy();
    expect(screen.getByText('1× Old Soup')).toBeTruthy();
    expect(screen.queryByText('1× Secret Dish')).toBeNull();
    const texts = screen.getAllByText(/× /).map((n) => n.props.children);
    expect(texts.indexOf('2× New Burger')).toBeLessThan(texts.indexOf('1× Old Soup'));

    await fireEvent.press(screen.getByText('2× New Burger'));
    expect(await screen.findByText('Order #NEWORDER')).toBeTruthy();
  });

  test('PATCH: cancelling an order updates only its status', async () => {
    const alert = alertSpy();
    seedDoc('orders', 'o1', { userId: 'u1', name: 'John Doe', address: '12 Test Street', location: null, deliveryTime: Date.now() + 3600_000, contactless: true, paymentMethod: 'CASH', status: 'NEW', items: [{ foodId: 'f1', name: 'Soup', unitPrice: 4, quantity: 1 }], totalPrice: 4, createdAt: 1000 });
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Orders'))[0]);
    await fireEvent.press(await screen.findByText('1× Soup'));
    await fireEvent.press(await screen.findByText('Cancel order'));
    await act(async () => pressAlertButton(alert, 'Yes, cancel'));
    await waitFor(() => expect(backend.collections.orders.get('o1')).toMatchObject({ status: 'CANCELLED', totalPrice: 4, name: 'John Doe' }));
    expect(await screen.findByText('Cancelled')).toBeTruthy();
    expect(screen.queryByText('Cancel order')).toBeNull();
  });

  test('empty orders state', async () => {
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Orders'))[0]);
    expect(await screen.findByText('No orders yet')).toBeTruthy();
  });
});

describe('Profile', () => {
  test('edit profile validates and saves name/address', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true, uid: 'u1' });
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Profile'))[0]);
    const name = await screen.findByDisplayValue('John Doe');
    await fireEvent.changeText(name, 'J');
    await fireEvent.press(screen.getByText('Save profile'));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeTruthy();

    await fireEvent.changeText(name, 'Johnny Doe');
    await fireEvent.changeText(screen.getByDisplayValue('12 Test Street, Sofia'), '99 New Address, Plovdiv');
    await fireEvent.press(screen.getByText('Save profile'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Saved', expect.any(String)));
    expect(backend.collections.users.get('u1')).toMatchObject({ name: 'Johnny Doe', address: '99 New Address, Plovdiv', isAdmin: false });
  });

  test('native feature: profile photo from the camera is saved to the profile', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true, uid: 'u1' });
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Profile'))[0]);
    const pressing = fireEvent.press(await screen.findByLabelText('Change profile photo'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Add a photo', undefined, expect.any(Array), expect.anything()));
    await act(async () => pressAlertButton(alert, 'Take photo'));
    await pressing;
    await waitFor(() => expect(backend.collections.users.get('u1')!.photo).toBe('data:image/jpeg;base64,QUJD'));
  });
});
