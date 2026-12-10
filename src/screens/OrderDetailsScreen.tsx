import React, { useCallback, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { Order } from '../types';
import { getOrder, setOrderStatus } from '../services/orderService';
import { Button } from '../components/Button';
import { ErrorView, Loading } from '../components/States';
import { StatusBadge } from '../components/StatusBadge';
import { friendlyError, money } from '../utils/errors';
import { colors, radius } from '../theme';

type Props = NativeStackScreenProps<MainStackParamList, 'OrderDetails'>;

export function OrderDetailsScreen({ route }: Props) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const o = await getOrder(orderId);
      if (!o) setError('Order not found.');
      setOrder(o);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading && !order) return <Loading />;
  if (error || !order) return <ErrorView message={error ?? 'Not found'} onRetry={load} />;

  const cancel = () =>
    Alert.alert('Cancel order', 'Do you really want to cancel this order?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, cancel',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await setOrderStatus(order.id, 'CANCELLED'); // PATCH
            setOrder({ ...order, status: 'CANCELLED' });
          } catch (e) {
            Alert.alert('Could not cancel', friendlyError(e));
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);

  const openMap = () => {
    if (!order.location) return;
    const { lat, lng } = order.location;
    Linking.openURL(Platform.select({ ios: `maps:0,0?q=${lat},${lng}`, default: `geo:${lat},${lng}?q=${lat},${lng}` })).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`)
    );
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.h}>Status</Text>
          <StatusBadge status={order.status} />
        </View>
        <Text style={styles.muted}>Placed {new Date(order.createdAt).toLocaleString()}</Text>
        <Text style={styles.muted}>Order #{order.id.slice(0, 8).toUpperCase()}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.h}>Delivery</Text>
        <Text style={styles.text}>{order.name}</Text>
        <Text style={styles.text}>{order.address}</Text>
        <Text style={styles.muted}>
          Time: {new Date(order.deliveryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {order.contactless ? ' · contactless' : ''}
        </Text>
        <Text style={styles.muted}>Payment: {order.paymentMethod === 'CARD' ? 'Card (demo)' : 'Cash on delivery'}</Text>
        {order.location && <Button title="Show location in Maps" variant="outline" onPress={openMap} style={{ marginTop: 8 }} />}
      </View>

      <View style={styles.card}>
        <Text style={styles.h}>Items</Text>
        {order.items.map((i) => (
          <View key={i.foodId} style={styles.rowBetween}>
            <Text style={styles.text}>{i.quantity} × {i.name}</Text>
            <Text style={styles.text}>{money(i.unitPrice * i.quantity)}</Text>
          </View>
        ))}
        <View style={[styles.rowBetween, styles.totalRow]}>
          <Text style={styles.h}>Total</Text>
          <Text style={[styles.h, { color: colors.primary }]}>{money(order.totalPrice)}</Text>
        </View>
      </View>

      {order.status !== 'CANCELLED' && <Button title="Cancel order" variant="danger" onPress={cancel} loading={cancelling} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius, padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  h: { fontSize: 17, fontWeight: '800', color: colors.text },
  text: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 4 },
});
