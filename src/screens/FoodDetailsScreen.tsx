import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { Food } from '../types';
import { deleteFood, getFood } from '../services/foodService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { FoodImage } from '../components/FoodImage';
import { Stars } from '../components/Stars';
import { Button } from '../components/Button';
import { ErrorView, Loading } from '../components/States';
import { friendlyError, money } from '../utils/errors';
import { colors, radius } from '../theme';
import { Ionicons } from '@expo/vector-icons';

type Props = NativeStackScreenProps<MainStackParamList, 'FoodDetails'>;

export function FoodDetailsScreen({ route, navigation }: Props) {
  const { foodId } = route.params; // data received through route parameters
  const { user, profile } = useAuth();
  const { addToCart } = useCart();
  const [food, setFood] = useState<Food | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const f = await getFood(foodId);
      if (!f) setError('This dish no longer exists.');
      setFood(f);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [foodId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading && !food) return <Loading />;
  if (error || !food) return <ErrorView message={error ?? 'Not found'} onRetry={load} />;

  const canManage = !!user && (food.createdBy === user.uid || profile?.isAdmin);

  const confirmDelete = () =>
    Alert.alert('Delete dish', `Delete "${food.name}" from the menu?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteFood(food.id);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Could not delete', friendlyError(e));
            setDeleting(false);
          }
        },
      },
    ]);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <FoodImage url={food.imageUrl} style={styles.hero} />
      <View style={styles.body}>
        <Text style={styles.name}>{food.name}</Text>
        <Stars value={food.stars} size={18} />

        <View style={styles.row}>
          <Ionicons name="time-outline" size={18} color={colors.muted} />
          <Text style={styles.info}>{food.cookTime} min</Text>
          {food.favorite && (
            <>
              <Ionicons name="heart" size={18} color={colors.primary} style={{ marginLeft: 12 }} />
              <Text style={styles.info}>Favourite</Text>
            </>
          )}
        </View>

        {food.origins.length > 0 && <Text style={styles.label}>Origins: <Text style={styles.value}>{food.origins.join(', ')}</Text></Text>}
        {food.tags.length > 0 && (
          <View style={styles.tags}>
            {food.tags.map((t) => (
              <Text key={t} style={styles.tag}>{t}</Text>
            ))}
          </View>
        )}

        <Text style={styles.price}>{money(food.price)}</Text>

        <View style={styles.qtyRow}>
          <Button title="−" variant="outline" onPress={() => setQty((q) => Math.max(1, q - 1))} style={styles.qtyBtn} />
          <Text style={styles.qty}>{qty}</Text>
          <Button title="+" variant="outline" onPress={() => setQty((q) => Math.min(99, q + 1))} style={styles.qtyBtn} />
          <Button
            title={`Add to cart · ${money(food.price * qty)}`}
            onPress={() => {
              addToCart(food, qty);
              Alert.alert('Added to cart', `${qty} × ${food.name}`, [
                { text: 'Keep browsing', onPress: () => navigation.goBack() },
                { text: 'View cart', onPress: () => navigation.navigate('Tabs', { screen: 'Cart' }) },
              ]);
              setQty(1);
            }}
            style={{ flex: 1 }}
          />
        </View>

        {canManage && (
          <View style={styles.manage}>
            <Button title="Edit" variant="outline" onPress={() => navigation.navigate('FoodForm', { foodId: food.id })} style={{ flex: 1 }} />
            <Button title="Delete" variant="danger" onPress={confirmDelete} loading={deleting} style={{ flex: 1 }} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', height: 260 },
  body: { padding: 18, gap: 10, borderTopLeftRadius: radius, borderTopRightRadius: radius, backgroundColor: colors.bg, marginTop: -14 },
  name: { fontSize: 26, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  info: { color: colors.muted, fontSize: 15 },
  label: { color: colors.muted, fontSize: 15 },
  value: { color: colors.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, color: colors.text, overflow: 'hidden' },
  price: { fontSize: 30, fontWeight: '800', color: colors.primary, marginTop: 6 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  qtyBtn: { width: 48, paddingHorizontal: 0 },
  qty: { fontSize: 18, fontWeight: '700', minWidth: 28, textAlign: 'center' },
  manage: { flexDirection: 'row', gap: 12, marginTop: 14 },
});
