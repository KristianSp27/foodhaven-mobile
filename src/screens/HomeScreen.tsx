import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { Food } from '../types';
import { listFoods, seedSampleFoods } from '../services/foodService';
import { useAuth } from '../context/AuthContext';
import { FoodImage } from '../components/FoodImage';
import { Chips } from '../components/Chips';
import { Stars } from '../components/Stars';
import { Button } from '../components/Button';
import { EmptyView, ErrorView, Loading } from '../components/States';
import { friendlyError, money } from '../utils/errors';
import { colors, radius } from '../theme';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { user } = useAuth();
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('All');

  const load = useCallback(async () => {
    try {
      setError(null);
      setFoods(await listFoods());
    } catch (e) {
      setError(friendlyError(e));
    }
  }, []);

  // Reload whenever the screen gets focus, so edits made on other screens show up.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    (foods ?? []).forEach((f) => f.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return ['All', ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t)];
  }, [foods]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (foods ?? []).filter((f) => (tag === 'All' || f.tags.includes(tag)) && (!q || f.name.toLowerCase().includes(q)));
  }, [foods, search, tag]);

  const seed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleFoods(user.uid);
      await load();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSeeding(false);
    }
  };

  if (foods === null && !error) return <Loading label="Loading menu..." />;
  if (foods === null && error) return <ErrorView message={error} onRetry={load} />;

  return (
    <View style={styles.container}>
      <FlatList
        testID="menu-list"
        data={visible}
        keyExtractor={(f) => f.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            {!!error && <Text style={styles.errorBanner}>{error}</Text>}
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search food..."
                placeholderTextColor="#9a9a9a"
                style={styles.searchInput}
                returnKeyType="search"
                clearButtonMode="while-editing"
              />
            </View>
            <Chips options={tags} selected={[tag]} onToggle={setTag} scroll />
          </View>
        }
        ListEmptyComponent={
          foods && foods.length === 0 ? (
            <EmptyView title="The menu is empty" message="Load the 6 sample dishes from the original Foodhaven app, or add your own with the + button.">
              <Button title="Load sample dishes" onPress={seed} loading={seeding} style={{ marginTop: 12 }} />
            </EmptyView>
          ) : (
            <EmptyView title="Nothing found" message="Try another search or tag." />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            onPress={() => navigation.navigate('FoodDetails', { foodId: item.id })}
          >
            <FoodImage url={item.imageUrl} style={styles.img} />
            <View style={styles.cardBody}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <Stars value={item.stars} size={14} />
              <View style={styles.meta}>
                <Ionicons name="time-outline" size={14} color={colors.muted} />
                <Text style={styles.metaText}>{item.cookTime} min</Text>
                {item.favorite && <Ionicons name="heart" size={14} color={colors.primary} style={{ marginLeft: 8 }} />}
              </View>
              <Text style={styles.price}>{money(item.price)}</Text>
            </View>
          </Pressable>
        )}
      />
      <Pressable style={styles.fab} onPress={() => navigation.navigate('FoodForm')} accessibilityLabel="Add dish">
        <Ionicons name="add" size={30} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 16, paddingBottom: 96, gap: 14, flexGrow: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  searchInput: { flex: 1, paddingVertical: 11, paddingHorizontal: 8, fontSize: 16, color: colors.text },
  errorBanner: { backgroundColor: '#fdecea', color: colors.danger, padding: 10, borderRadius: 8, marginBottom: 10, textAlign: 'center' },
  card: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  img: { width: 120, height: 120 },
  cardBody: { flex: 1, padding: 12, justifyContent: 'space-between' },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: colors.muted, fontSize: 13 },
  price: { fontSize: 18, fontWeight: '800', color: colors.primary },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
});
