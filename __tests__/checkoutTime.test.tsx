import React from 'react';
import { Platform, Pressable, Text } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { alertSpy, givenFood, givenUser, pressAlertButton, renderApp } from '../test-utils/app';
import { backend } from '../test-utils/fakeBackend';

// Stand-in for the native time picker: two buttons that report a chosen time.
const mockPick = { androidOpen: jest.fn() };
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { Pressable, Text, View } = require('react-native');
  const Picker = ({ onValueChange }: { onValueChange: (e: unknown, d: Date) => void }) => (
    <View>
      <Pressable onPress={() => onValueChange({}, new Date(Date.now() + 5 * 60 * 1000))}><Text>pick-in-5-min</Text></Pressable>
      <Pressable onPress={() => onValueChange({}, new Date(Date.now() + 120 * 60 * 1000))}><Text>pick-in-2-hours</Text></Pressable>
    </View>
  );
  return { __esModule: true, default: Picker, DateTimePickerAndroid: { open: (o: unknown) => mockPick.androidOpen(o) } };
});

async function openCheckout() {
  const alert = alertSpy();
  givenUser({ loggedIn: true, uid: 'u1' });
  givenFood('f1', { price: 10 });
  await renderApp();
  await fireEvent.press(await screen.findByText('Pizza Pepperoni'));
  await fireEvent.press(await screen.findByText(/Add to cart/));
  await act(async () => pressAlertButton(alert, 'View cart'));
  await fireEvent.press(await screen.findByText('Checkout'));
  await screen.findByText('Delivery details');
}

describe('Delivery time input (DateTimePicker)', () => {
  test('a time less than 15 minutes ahead is rejected, a later one is accepted and saved', async () => {
    await openCheckout();
    await fireEvent.press(screen.getByText('pick-in-5-min'));
    await fireEvent.press(screen.getByText(/Place order/));
    expect(await screen.findByText('Pick a time at least 15 minutes from now')).toBeTruthy();
    expect(backend.collections.orders).toBeUndefined();

    await fireEvent.press(screen.getByText('pick-in-2-hours'));
    await fireEvent.press(screen.getByText(/Place order/));
    await waitFor(() => expect(backend.collections.orders?.size).toBe(1));
    const order = [...backend.collections.orders.values()][0];
    expect(order.deliveryTime).toBeGreaterThan(Date.now() + 100 * 60 * 1000);
  });

  describe('on Android', () => {
    const original = Platform.OS;
    beforeEach(() => { Platform.OS = 'android'; });
    afterEach(() => { Platform.OS = original; });

    test('the Change button opens the native time dialog and applies the chosen time', async () => {
      await openCheckout();
      await fireEvent.press(screen.getByText('Change'));
      expect(mockPick.androidOpen).toHaveBeenCalledWith(expect.objectContaining({ mode: 'time', is24Hour: true, onValueChange: expect.any(Function) }));
      const chosen = new Date(Date.now() + 3 * 60 * 60 * 1000);
      await act(async () => mockPick.androidOpen.mock.calls[0][0].onValueChange({}, chosen));
      await fireEvent.press(screen.getByText(/Place order/));
      await waitFor(() => expect(backend.collections.orders?.size).toBe(1));
      expect([...backend.collections.orders.values()][0].deliveryTime).toBe(chosen.getTime());
    });
  });
});
