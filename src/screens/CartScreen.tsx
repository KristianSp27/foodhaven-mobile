import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { useCart } from '../context/CartContext';
import { FoodImage } from '../components/FoodImage';
import { Button } from '../components/Button';
import { EmptyView } from '../components/States';
import { money } from '../utils/errors';
import { colors, radius } from '../theme';

export function CartScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { items, totalPrice, totalCount, changeQuantity, removeFromCart, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <EmptyView title="Your cart is empty" message="Add something tasty from the menu.">
        <Button title="Browse menu" onPress={() => navigation.navigate('Tabs', { screen: 'Menu' })} style={{ marginTop: 12 }} />
      </EmptyView>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.food.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <FoodImage url={item.food.imageUrl} style={styles.img} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.name} numberOfLines={1}>{item.food.name}</Text>
              <Text style={styles.price}>{money(item.food.price * item.quantity)}</Text>
              <View style={styles.qtyRow}>
                <Button title="−" variant="outline" style={styles.qtyBtn} onPress={() => (item.quantity > 1 ? changeQuantity(item.food.id, item.quantity - 1) : removeFromCart(item.food.id))} />
                <Text style={styles.qty}>{item.quantity}</Text>
                <Button title="+" variant="outline" style={styles.qtyBtn} onPress={() => changeQuantity(item.food.id, item.quantity + 1)} />
                <Button title="Remove" variant="outline" style={[styles.qtyBtn, { width: 90, marginLeft: 'auto' }]} onPress={() => removeFromCart(item.food.id)} />
              </View>
            </View>
          </View>
        )}
        ListFooterComponent={<Button title="Clear cart" variant="outline" onPress={clearCart} style={{ marginTop: 4 }} />}
      />
      <View style={styles.footer}>
        <View>
          <Text style={styles.muted}>{totalCount} item{totalCount === 1 ? '' : 's'}</Text>
          <Text style={styles.total}>{money(totalPrice)}</Text>
        </View>
        <Button title="Checkout" onPress={() => navigation.navigate('Checkout')} style={{ flex: 1, marginLeft: 20 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius, padding: 10, gap: 12, alignItems: 'center' },
  img: { width: 84, height: 84, borderRadius: 10, overflow: 'hidden' },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  price: { fontSize: 16, fontWeight: '700', color: colors.primary },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { minHeight: 36, width: 40, paddingHorizontal: 0, borderRadius: 10 },
  qty: { minWidth: 24, textAlign: 'center', fontWeight: '700', fontSize: 16 },
  footer: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  muted: { color: colors.muted },
  total: { fontSize: 24, fontWeight: '800', color: colors.text },
});
