import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { alertSpy, givenFood, givenUser, pressAlertButton, renderApp } from '../test-utils/app';
import { backend, seedDoc } from '../test-utils/fakeBackend';

const t0 = Date.now();
function threeFoods() {
  givenFood('f1', { name: 'Pizza Pepperoni', tags: ['FastFood', 'Pizza'], createdAt: t0 + 3 });
  givenFood('f2', { name: 'Chicken Soup', tags: ['SlowFood', 'Soup'], createdAt: t0 + 2, price: 11 });
  givenFood('f3', { name: 'Cheeseburger', tags: ['FastFood', 'Hamburger'], createdAt: t0 + 1, price: 5 });
}

describe('Menu (list screen)', () => {
  test('lists dishes from the backend with price', async () => {
    givenUser({ loggedIn: true });
    threeFoods();
    await renderApp();
    expect(await screen.findByText('Pizza Pepperoni')).toBeTruthy();
    expect(screen.getByText('Chicken Soup')).toBeTruthy();
    expect(screen.getByText('Cheeseburger')).toBeTruthy();
    expect(screen.getByText('$11.00')).toBeTruthy();
  });

  test('search filters by name', async () => {
    givenUser({ loggedIn: true });
    threeFoods();
    await renderApp();
    await screen.findByText('Pizza Pepperoni');
    await fireEvent.changeText(screen.getByPlaceholderText('Search food...'), 'soup');
    expect(screen.getByText('Chicken Soup')).toBeTruthy();
    expect(screen.queryByText('Pizza Pepperoni')).toBeNull();
    await fireEvent.changeText(screen.getByPlaceholderText('Search food...'), 'zzz');
    expect(await screen.findByText('Nothing found')).toBeTruthy();
  });

  test('tag chips filter the list', async () => {
    givenUser({ loggedIn: true });
    threeFoods();
    await renderApp();
    await screen.findByText('Pizza Pepperoni');
    await fireEvent.press(screen.getByText('Soup'));
    expect(screen.getByText('Chicken Soup')).toBeTruthy();
    expect(screen.queryByText('Cheeseburger')).toBeNull();
    await fireEvent.press(screen.getByText('All'));
    expect(screen.getByText('Cheeseburger')).toBeTruthy();
  });

  test('pull-to-refresh reloads fresh items from the server', async () => {
    givenUser({ loggedIn: true });
    givenFood('f1');
    await renderApp();
    await screen.findByText('Pizza Pepperoni');
    expect(screen.queryByText('Late Arrival')).toBeNull();

    seedDoc('foods', 'f9', { name: 'Late Arrival', price: 3, cookTime: '5', tags: ['Fry'], origins: ['x'], imageUrl: '', stars: 3, favorite: false, createdBy: 'u2', createdAt: Date.now() + 10 });
    const list = screen.getByTestId('menu-list');
    await act(async () => {
      list.props.refreshControl.props.onRefresh();
    });
    expect(await screen.findByText('Late Arrival')).toBeTruthy();
  });

  test('loading error shows an error screen and Try again recovers', async () => {
    givenUser({ loggedIn: true });
    givenFood('f1');
    backend.failCollection = { col: 'foods', code: 'unavailable' };
    await renderApp();
    expect(await screen.findByText('Oops!')).toBeTruthy();
    expect(screen.getByText(/no connection/i)).toBeTruthy();
    await fireEvent.press(screen.getByText('Try again'));
    expect(await screen.findByText('Pizza Pepperoni')).toBeTruthy();
    expect(screen.queryByText('Oops!')).toBeNull();
  });

  test('a failed refresh keeps the list and shows an error banner', async () => {
    givenUser({ loggedIn: true });
    givenFood('f1');
    await renderApp();
    await screen.findByText('Pizza Pepperoni');
    backend.failCollection = { col: 'foods', code: 'unavailable' };
    await act(async () => {
      screen.getByTestId('menu-list').props.refreshControl.props.onRefresh();
    });
    expect(await screen.findByText(/no connection/i)).toBeTruthy();
    expect(screen.getByText('Pizza Pepperoni')).toBeTruthy();
  });

  test('empty menu offers to load the sample dishes', async () => {
    givenUser({ loggedIn: true });
    await renderApp();
    await fireEvent.press(await screen.findByText('Load sample dishes'));
    expect(await screen.findByText('Pizza Pepperoni')).toBeTruthy();
    expect(screen.getByText('Meatball')).toBeTruthy();
    expect(backend.collections.foods.size).toBe(6);
  });
});

describe('Dish details (master → detail with route params)', () => {
  test('opening a dish passes its id and shows its data', async () => {
    givenUser({ loggedIn: true });
    givenFood('f2', { name: 'Chicken Soup', price: 11, cookTime: '40-50', origins: ['india', 'asia'], stars: 3.5 });
    await renderApp();
    await fireEvent.press(await screen.findByText('Chicken Soup'));
    expect(await screen.findByText(/40-50 min/)).toBeTruthy();
    expect(screen.getByText('india, asia')).toBeTruthy();
    expect(screen.getByText('Add to cart · $11.00')).toBeTruthy();
  });

  test('quantity changes the Add to cart total', async () => {
    givenUser({ loggedIn: true });
    givenFood('f1', { price: 10 });
    await renderApp();
    await fireEvent.press(await screen.findByText('Pizza Pepperoni'));
    await screen.findByText('Add to cart · $10.00');
    await fireEvent.press(screen.getByText('+'));
    await fireEvent.press(screen.getByText('+'));
    expect(screen.getByText('Add to cart · $30.00')).toBeTruthy();
    await fireEvent.press(screen.getByText('−'));
    expect(screen.getByText('Add to cart · $20.00')).toBeTruthy();
  });

  test('owner sees Edit/Delete; another user does not', async () => {
    givenUser({ loggedIn: true, uid: 'u1' });
    givenFood('mine', { name: 'My Dish', createdBy: 'u1', createdAt: t0 + 2 });
    givenFood('theirs', { name: 'Their Dish', createdBy: 'other', createdAt: t0 + 1 });
    await renderApp();
    await fireEvent.press(await screen.findByText('My Dish'));
    expect(await screen.findByText('Delete')).toBeTruthy();
    expect(screen.getByText('Edit')).toBeTruthy();
  });

  test('non-owner does not get management buttons', async () => {
    givenUser({ loggedIn: true, uid: 'u1' });
    givenFood('theirs', { name: 'Their Dish', createdBy: 'other' });
    await renderApp();
    await fireEvent.press(await screen.findByText('Their Dish'));
    await screen.findByText(/Add to cart/);
    expect(screen.queryByText('Delete')).toBeNull();
    expect(screen.queryByText('Edit')).toBeNull();
  });

  test('admin can manage anyone’s dish', async () => {
    givenUser({ loggedIn: true, uid: 'u1', isAdmin: true });
    givenFood('theirs', { name: 'Their Dish', createdBy: 'other' });
    await renderApp();
    await fireEvent.press(await screen.findByText('Their Dish'));
    expect(await screen.findByText('Delete')).toBeTruthy();
  });

  test('DELETE asks for confirmation, removes the dish and returns to the list', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true, uid: 'u1' });
    givenFood('mine', { name: 'My Dish', createdBy: 'u1' });
    await renderApp();
    await fireEvent.press(await screen.findByText('My Dish'));
    await fireEvent.press(await screen.findByText('Delete'));
    await act(async () => pressAlertButton(alert, 'Delete'));
    await waitFor(() => expect(backend.collections.foods.size).toBe(0));
    expect(await screen.findByText('The menu is empty')).toBeTruthy();
  });
});

describe('Add / edit dish form', () => {
  const openForm = async () => {
    await fireEvent.press(await screen.findByLabelText('Add dish'));
    await screen.findByText('Tap to add a photo');
  };

  test('empty form shows validation errors and does not save', async () => {
    givenUser({ loggedIn: true });
    givenFood('f1');
    await renderApp();
    await openForm();
    await fireEvent.press(screen.getByText('Add dish', { exact: true }));
    expect(await screen.findByText('Name is required')).toBeTruthy();
    expect(screen.getByText('Price is required')).toBeTruthy();
    expect(screen.getByText('Cook time is required')).toBeTruthy();
    expect(screen.getByText('Add at least one origin')).toBeTruthy();
    expect(screen.getByText('Pick at least one tag')).toBeTruthy();
    expect(backend.collections.foods.size).toBe(1);
  });

  test('field rules: price must be > 0 and numeric, cook time format, name length', async () => {
    givenUser({ loggedIn: true });
    await renderApp();
    await screen.findByText('Load sample dishes');
    await fireEvent.press(screen.getByLabelText('Add dish'));
    await screen.findByText('Tap to add a photo');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. Pizza Margherita'), 'ab');
    await fireEvent.changeText(screen.getByPlaceholderText('9.99'), '-3');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. 10-20'), 'soon');
    await fireEvent.press(screen.getByText('Add dish', { exact: true }));
    expect(await screen.findByText('Name must be at least 3 characters')).toBeTruthy();
    expect(screen.getByText('Price must be greater than 0')).toBeTruthy();
    expect(screen.getByText('Use a number or a range like 10-20')).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText('9.99'), 'abc');
    await fireEvent.press(screen.getByText('Add dish', { exact: true }));
    expect(await screen.findByText('Price must be a number')).toBeTruthy();
  });

  test('POST: a valid dish is created and appears in the list', async () => {
    givenUser({ loggedIn: true, uid: 'u1' });
    await renderApp();
    await screen.findByText('Load sample dishes');
    await fireEvent.press(screen.getByLabelText('Add dish'));
    await screen.findByText('Tap to add a photo');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. Pizza Margherita'), 'Banitsa');
    await fireEvent.changeText(screen.getByPlaceholderText('9.99'), '3.5');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. 10-20'), '30-40');
    await fireEvent.changeText(screen.getByPlaceholderText('italy, france'), 'bulgaria, balkans');
    await fireEvent.press(screen.getByText('Breakfast'));
    await fireEvent.press(screen.getByText('Add dish', { exact: true }));
    expect(await screen.findByText('Banitsa')).toBeTruthy();
    const saved = [...backend.collections.foods.values()][0];
    expect(saved).toMatchObject({ name: 'Banitsa', price: 3.5, cookTime: '30-40', origins: ['bulgaria', 'balkans'], tags: ['Breakfast'], createdBy: 'u1' });
  });

  test('native feature: picking a photo stores a compressed data URI', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true, uid: 'u1' });
    await renderApp();
    await screen.findByText('Load sample dishes');
    await fireEvent.press(screen.getByLabelText('Add dish'));
    // the press handler stays pending until the user answers the "Add a photo" sheet
    const pressing = fireEvent.press(await screen.findByText('Tap to add a photo'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Add a photo', undefined, expect.any(Array), expect.anything()));
    await act(async () => pressAlertButton(alert, 'Choose from gallery'));
    await pressing;
    expect(await screen.findByText('Tap to change photo')).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. Pizza Margherita'), 'Photo Dish');
    await fireEvent.changeText(screen.getByPlaceholderText('9.99'), '4');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. 10-20'), '10');
    await fireEvent.changeText(screen.getByPlaceholderText('italy, france'), 'bg');
    await fireEvent.press(screen.getByText('Lunch'));
    await fireEvent.press(screen.getByText('Add dish', { exact: true }));
    await waitFor(() => expect(backend.collections.foods.size).toBe(1));
    expect([...backend.collections.foods.values()][0].imageUrl).toBe('data:image/jpeg;base64,QUJD');
  });

  test('PUT/PATCH: editing prefills the form and saves changes', async () => {
    givenUser({ loggedIn: true, uid: 'u1' });
    givenFood('f1', { name: 'Pizza Pepperoni', price: 10, createdBy: 'u1' });
    await renderApp();
    await fireEvent.press(await screen.findByText('Pizza Pepperoni'));
    await fireEvent.press(await screen.findByText('Edit'));
    const name = await screen.findByDisplayValue('Pizza Pepperoni');
    expect(screen.getByDisplayValue('10')).toBeTruthy();
    await fireEvent.changeText(name, 'Pizza Deluxe');
    await fireEvent.changeText(screen.getByDisplayValue('10'), '12');
    await fireEvent.press(screen.getByText('Save changes'));
    await waitFor(() => expect(backend.collections.foods.get('f1')).toMatchObject({ name: 'Pizza Deluxe', price: 12, createdBy: 'u1' }));
    expect(await screen.findByText('Pizza Deluxe')).toBeTruthy();
  });

  test('save failure shows an alert and keeps the form', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true });
    await renderApp();
    await screen.findByText('Load sample dishes');
    await fireEvent.press(screen.getByLabelText('Add dish'));
    await screen.findByText('Tap to add a photo');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. Pizza Margherita'), 'Banitsa');
    await fireEvent.changeText(screen.getByPlaceholderText('9.99'), '3');
    await fireEvent.changeText(screen.getByPlaceholderText('e.g. 10-20'), '20');
    await fireEvent.changeText(screen.getByPlaceholderText('italy, france'), 'bg');
    await fireEvent.press(screen.getByText('Soup'));
    backend.failNext = 'permission-denied';
    await fireEvent.press(screen.getByText('Add dish', { exact: true }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Could not save', expect.stringMatching(/permission/i)));
    expect(screen.getByDisplayValue('Banitsa')).toBeTruthy();
  });
});
