import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { Order } from '../types';
import { listMyOrders } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { EmptyView, ErrorView, Loading } from '../components/States';
import { StatusBadge } from '../components/StatusBadge';
import { friendlyError, money } from '../utils/errors';
import { colors, radius } from '../theme';

export function OrdersScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      setOrders(await listMyOrders(user.uid));
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (orders === null && !error) return <Loading label="Loading orders..." />;
  if (orders === null && error) return <ErrorView message={error} onRetry={load} />;

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      data={orders ?? []}
      keyExtractor={(o) => o.id}
      contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      ListEmptyComponent={<EmptyView title="No orders yet" message="Your orders will show up here." />}
      renderItem={({ item }) => (
        <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} onPress={() => navigation.navigate('OrderDetails', { orderId: item.id })}>
          <View style={styles.top}>
            <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
            <StatusBadge status={item.status} />
          </View>
          <Text style={styles.items} numberOfLines={2}>{item.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</Text>
          <Text style={styles.total}>{money(item.totalPrice)}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius, padding: 14, gap: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { color: colors.muted, fontSize: 13 },
  items: { color: colors.text, fontSize: 15 },
  total: { fontSize: 18, fontWeight: '800', color: colors.primary },
});
