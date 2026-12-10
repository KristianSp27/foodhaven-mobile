import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Location from 'expo-location';
import { Controller, useForm } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { PaymentMethod } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { createOrder } from '../services/orderService';
import { FormScreen } from '../components/FormScreen';
import { FormInput } from '../components/FormInput';
import { Button } from '../components/Button';
import { friendlyError, money } from '../utils/errors';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<MainStackParamList, 'Checkout'>;

type Form = {
  name: string;
  address: string;
  deliveryTime: Date;
  contactless: boolean;
  payment: PaymentMethod;
};

const MIN_LEAD_MS = 15 * 60 * 1000;

export function CheckoutScreen({ navigation }: Props) {
  const { user, profile } = useAuth();
  const { items, totalPrice, clearCart } = useCart();
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [placing, setPlacing] = useState(false);

  const { control, handleSubmit, setValue } = useForm<Form>({
    defaultValues: {
      name: profile?.name ?? '',
      address: profile?.address ?? '',
      deliveryTime: new Date(Date.now() + 45 * 60 * 1000),
      contactless: false,
      payment: 'CASH',
    },
  });

  /** Native feature: GPS position -> coordinates + a readable delivery address. */
  const useMyLocation = async () => {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Allow location access to use your current position, or type the address manually.', [
          { text: 'OK', style: 'cancel' },
          { text: 'Open settings', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      setCoords({ lat: latitude, lng: longitude });
      try {
        const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (place) {
          const street = [place.street ?? place.name, place.streetNumber].filter(Boolean).join(' ');
          const text = [street, place.city ?? place.subregion, place.postalCode].filter(Boolean).join(', ');
          if (text) setValue('address', text, { shouldValidate: true, shouldDirty: true });
        }
      } catch {
        // Coordinates are enough; the user can type the address.
      }
    } catch (e) {
      Alert.alert('Could not get location', friendlyError(e));
    } finally {
      setLocating(false);
    }
  };

  const openInMaps = () => {
    if (!coords) return;
    const { lat, lng } = coords;
    const url = Platform.select({
      ios: `maps:0,0?q=${lat},${lng}`,
      default: `geo:${lat},${lng}?q=${lat},${lng}`,
    });
    Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`));
  };

  const onSubmit = async (data: Form) => {
    if (!user) return;
    if (items.length === 0) {
      Alert.alert('Your cart is empty');
      return;
    }
    setPlacing(true);
    try {
      const id = await createOrder({
        userId: user.uid,
        name: data.name.trim(),
        address: data.address.trim(),
        location: coords,
        deliveryTime: data.deliveryTime.getTime(),
        contactless: data.contactless,
        paymentMethod: data.payment,
        items: items.map((i) => ({ foodId: i.food.id, name: i.food.name, unitPrice: i.food.price, quantity: i.quantity })),
        totalPrice,
        // Card payment is simulated in this demo and marks the order as paid.
        status: data.payment === 'CARD' ? 'PAID' : 'NEW',
      });
      clearCart();
      navigation.replace('OrderDetails', { orderId: id });
    } catch (e) {
      Alert.alert('Could not place order', friendlyError(e));
      setPlacing(false);
    }
  };

  return (
    <FormScreen keyboardOffset={90}>
      <Text style={styles.section}>Delivery details</Text>
      <FormInput
        control={control}
        name="name"
        label="Name"
        rules={{ required: 'Name is required', minLength: { value: 2, message: 'Name must be at least 2 characters' } }}
      />
      <FormInput
        control={control}
        name="address"
        label="Address"
        multiline
        rules={{ required: 'Address is required', minLength: { value: 10, message: 'Address must be at least 10 characters' } }}
      />

      <Button title={locating ? 'Locating...' : '📍 Use my current location'} variant="outline" onPress={useMyLocation} loading={locating} />
      {coords && (
        <Pressable onPress={openInMaps} style={styles.coords}>
          <Text style={styles.coordsText}>Location saved: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</Text>
          <Text style={styles.link}>Open in Maps</Text>
        </Pressable>
      )}

      <Text style={[styles.section, { marginTop: 22 }]}>Delivery time (today)</Text>
      <Controller
        control={control}
        name="deliveryTime"
        rules={{
          validate: (v) => v.getTime() >= Date.now() + MIN_LEAD_MS - 60 * 1000 || 'Pick a time at least 15 minutes from now',
        }}
        render={({ field: { value, onChange }, fieldState: { error } }) => (
          <View style={{ marginBottom: 14 }}>
            <TimeField value={value} onChange={onChange} />
            {!!error && <Text style={styles.error}>{error.message}</Text>}
          </View>
        )}
      />

      <Controller
        control={control}
        name="contactless"
        render={({ field: { value, onChange } }) => (
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Contactless delivery</Text>
            <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary }} />
          </View>
        )}
      />

      <Text style={[styles.section, { marginTop: 22 }]}>Payment</Text>
      <Controller
        control={control}
        name="payment"
        render={({ field: { value, onChange } }) => (
          <View style={styles.segment}>
            {([['CASH', 'Cash on delivery'], ['CARD', 'Card (demo)']] as const).map(([key, label]) => (
              <Pressable key={key} onPress={() => onChange(key)} style={[styles.segBtn, value === key && styles.segActive]}>
                <Text style={[styles.segText, value === key && { color: '#fff' }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      />

      <Text style={[styles.section, { marginTop: 22 }]}>Order summary</Text>
      <View style={styles.summary}>
        {items.map((i) => (
          <View key={i.food.id} style={styles.sumRow}>
            <Text style={styles.sumText}>{i.quantity} × {i.food.name}</Text>
            <Text style={styles.sumText}>{money(i.food.price * i.quantity)}</Text>
          </View>
        ))}
        <View style={[styles.sumRow, styles.totalRow]}>
          <Text style={styles.total}>Total</Text>
          <Text style={styles.total}>{money(totalPrice)}</Text>
        </View>
      </View>

      <Button title={`Place order · ${money(totalPrice)}`} onPress={handleSubmit(onSubmit)} loading={placing} style={{ marginTop: 18 }} />
    </FormScreen>
  );
}

/** DateTimePicker input: dialog on Android, compact inline picker on iOS. */
function TimeField({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const handle = (_e: unknown, date: Date) => onChange(date);

  if (Platform.OS === 'android') {
    return (
      <Pressable
        style={styles.timeBtn}
        onPress={() => DateTimePickerAndroid.open({ value, mode: 'time', is24Hour: true, onValueChange: handle })}
      >
        <Text style={styles.timeText}>🕒 {value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        <Text style={styles.link}>Change</Text>
      </Pressable>
    );
  }
  return (
    <View style={[styles.timeBtn, { justifyContent: 'flex-start' }]}>
      <DateTimePicker value={value} mode="time" display="compact" onValueChange={handle} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 10 },
  coords: { marginTop: 10, backgroundColor: '#e8f5e9', padding: 10, borderRadius: 10, gap: 2 },
  coordsText: { color: colors.success, fontWeight: '600' },
  link: { color: colors.primary, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  timeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius - 4, padding: 12 },
  timeText: { fontSize: 16, color: colors.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  segment: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: radius, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  segActive: { backgroundColor: colors.primary },
  segText: { fontWeight: '700', color: colors.text },
  summary: { backgroundColor: '#fff', borderRadius: radius, padding: 14, gap: 8 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumText: { color: colors.text, fontSize: 15 },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 4 },
  total: { fontSize: 18, fontWeight: '800', color: colors.text },
});
