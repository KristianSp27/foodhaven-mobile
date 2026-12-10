import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { alertSpy, givenFood, givenUser, pressAlertButton, renderApp } from '../test-utils/app';
import { backend } from '../test-utils/fakeBackend';

describe('Authentication & protected routes', () => {
  test('logged-out user sees only the login screen, no app tabs', async () => {
    await renderApp();
    expect(await screen.findByText('Log in')).toBeTruthy();
    expect(screen.queryByText(/Foodhaven/)).not.toBeNull(); // logo on the login screen
    expect(screen.queryByText('My orders')).toBeNull();
    expect(screen.queryByText('Orders')).toBeNull();
  });

  test('login form shows required / min-length / email errors', async () => {
    await renderApp();
    await screen.findByText('Log in');
    await fireEvent.press(screen.getByText('Log in'));
    expect(await screen.findByText('Email is required')).toBeTruthy();
    expect(screen.getByText('Password is required')).toBeTruthy();

    await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), 'not-an-email');
    await fireEvent.changeText(screen.getByPlaceholderText('Your password'), '123');
    await fireEvent.press(screen.getByText('Log in'));
    expect(await screen.findByText('Enter a valid email address')).toBeTruthy();
    expect(screen.getByText('Password must be at least 6 characters')).toBeTruthy();
  });

  test('wrong password shows an error alert and stays on login', async () => {
    const alert = alertSpy();
    const u = givenUser();
    await renderApp();
    await screen.findByText('Log in');
    await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), u.email);
    await fireEvent.changeText(screen.getByPlaceholderText('Your password'), 'wrong-pass');
    await fireEvent.press(screen.getByText('Log in'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Login failed', 'Invalid email or password.'));
    expect(screen.getByText('Create an account')).toBeTruthy();
  });

  test('successful login opens the app (menu)', async () => {
    const u = givenUser();
    givenFood('f1');
    await renderApp();
    await screen.findByText('Log in');
    await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), u.email);
    await fireEvent.changeText(screen.getByPlaceholderText('Your password'), u.password);
    await fireEvent.press(screen.getByText('Log in'));
    expect(await screen.findByText('Pizza Pepperoni')).toBeTruthy();
    expect(screen.queryByText('Create an account')).toBeNull();
  });

  test('session persistence: restarting with a saved session goes straight into the app', async () => {
    givenUser({ loggedIn: true });
    givenFood('f1');
    await renderApp();
    expect(await screen.findByText('Pizza Pepperoni')).toBeTruthy();
    expect(screen.queryByText('Log in')).toBeNull();
  });

  test('logout returns to the login screen', async () => {
    const alert = alertSpy();
    givenUser({ loggedIn: true });
    await renderApp();
    await fireEvent.press((await screen.findAllByText('Profile'))[0]);
    await fireEvent.press(await screen.findByText('Log out'));
    await act(async () => pressAlertButton(alert, 'Log out'));
    expect(await screen.findByText('Create an account')).toBeTruthy();
    expect(backend.currentUser).toBeNull();
  });

  describe('registration', () => {
    const fill = async (over: Partial<Record<string, string>> = {}) => {
      const v = { name: 'Jane Doe', email: 'jane@test.com', password: 'secret1', confirm: 'secret1', address: '5 Long Street, Sofia', ...over };
      await fireEvent.changeText(screen.getByPlaceholderText('John Doe'), v.name);
      await fireEvent.changeText(screen.getByPlaceholderText('you@example.com'), v.email);
      await fireEvent.changeText(screen.getByPlaceholderText('At least 6 characters, with a number'), v.password);
      await fireEvent.changeText(screen.getByPlaceholderText('Repeat your password'), v.confirm);
      await fireEvent.changeText(screen.getByPlaceholderText('Street, number, city'), v.address);
    };
    const open = async () => {
      await renderApp();
      await fireEvent.press(await screen.findByText('Create an account'));
      await screen.findByText('Create account');
    };

    test('empty form shows all required errors', async () => {
      await open();
      await fireEvent.press(screen.getByText('Register'));
      expect(await screen.findByText('Name is required')).toBeTruthy();
      expect(screen.getByText('Email is required')).toBeTruthy();
      expect(screen.getByText('Password is required')).toBeTruthy();
      expect(screen.getByText('Please confirm your password')).toBeTruthy();
      expect(screen.getByText('Address is required')).toBeTruthy();
    });

    test('password rules: min length, must contain a number, must match', async () => {
      await open();
      await fill({ password: 'abc', confirm: 'abc' });
      await fireEvent.press(screen.getByText('Register'));
      expect(await screen.findByText('Password must be at least 6 characters')).toBeTruthy();

      await fill({ password: 'abcdefg', confirm: 'abcdefg' });
      await fireEvent.press(screen.getByText('Register'));
      expect(await screen.findByText('Password must contain at least one number')).toBeTruthy();

      await fill({ password: 'abcdef1', confirm: 'different1' });
      await fireEvent.press(screen.getByText('Register'));
      expect(await screen.findByText('Passwords do not match')).toBeTruthy();
      expect(backend.accounts.size).toBe(0);
    });

    test('valid registration creates the account + profile and logs in', async () => {
      givenFood('f1');
      await open();
      await fill();
      await fireEvent.press(screen.getByText('Register'));
      expect(await screen.findByText('Pizza Pepperoni')).toBeTruthy();
      const uid = backend.accounts.get('jane@test.com')!.uid;
      expect(backend.collections.users.get(uid)).toMatchObject({ name: 'Jane Doe', email: 'jane@test.com', isAdmin: false });
    });

    test('existing email shows a friendly error', async () => {
      const alert = alertSpy();
      givenUser({ email: 'jane@test.com' });
      await open();
      await fill();
      await fireEvent.press(screen.getByText('Register'));
      await waitFor(() => expect(alert).toHaveBeenCalledWith('Registration failed', expect.stringMatching(/already registered/i)));
    });
  });
});
