import React from 'react';
import { Alert } from 'react-native';
import { render } from '@testing-library/react-native';
import App from '../App';
import { backend, seedDoc, seedUser } from './fakeBackend';

export async function renderApp() {
  return render(<App />);
}

/** A registered user (optionally already restored from disk = auto-login). */
export function givenUser(opts: { loggedIn?: boolean; uid?: string; email?: string; password?: string; isAdmin?: boolean } = {}) {
  const { uid = 'u1', email = 'john@test.com', password = 'secret1', isAdmin = false, loggedIn = false } = opts;
  seedUser(uid, email, password, { name: 'John Doe', isAdmin });
  if (loggedIn) backend.persistedUser = { uid, email, displayName: 'John Doe' };
  return { uid, email, password };
}

export function givenFood(id: string, over: Record<string, any> = {}) {
  seedDoc('foods', id, {
    name: 'Pizza Pepperoni', price: 10, cookTime: '10-20', tags: ['FastFood', 'Pizza'], origins: ['italy'],
    imageUrl: 'asset:food-1', stars: 4.5, favorite: false, createdBy: 'u1', createdAt: Date.now(), ...over,
  });
}

/** Press a button of the last Alert.alert call by its label. */
export function pressAlertButton(spy: jest.SpyInstance, label: string) {
  const buttons = spy.mock.calls[spy.mock.calls.length - 1][2] as Array<{ text: string; onPress?: () => void }>;
  const btn = buttons.find((b) => b.text === label);
  if (!btn?.onPress) throw new Error(`Alert has no "${label}" button`);
  btn.onPress();
}

export const alertSpy = () => jest.spyOn(Alert, 'alert').mockImplementation(() => {});
