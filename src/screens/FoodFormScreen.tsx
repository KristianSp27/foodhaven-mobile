import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Controller, useForm } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { createFood, getFood, updateFood } from '../services/foodService';
import { useAuth } from '../context/AuthContext';
import { FormScreen } from '../components/FormScreen';
import { FormInput } from '../components/FormInput';
import { FoodImage } from '../components/FoodImage';
import { Chips } from '../components/Chips';
import { Button } from '../components/Button';
import { ErrorView, Loading } from '../components/States';
import { choosePhoto } from '../utils/pickImage';
import { friendlyError } from '../utils/errors';
import { colors } from '../theme';

type Props = NativeStackScreenProps<MainStackParamList, 'FoodForm'>;

type Form = {
  name: string;
  price: string;
  cookTime: string;
  origins: string;
  tags: string[];
  stars: number;
  favorite: boolean;
  imageUrl: string;
};

const TAG_OPTIONS = ['FastFood', 'SlowFood', 'Pizza', 'Hamburger', 'Lunch', 'Dinner', 'Breakfast', 'Soup', 'Fry', 'Dessert', 'Vegetarian'];

export function FoodFormScreen({ route, navigation }: Props) {
  const foodId = route.params?.foodId;
  const isEdit = !!foodId;
  const { user } = useAuth();
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { control, handleSubmit, reset, setValue, watch } = useForm<Form>({
    defaultValues: { name: '', price: '', cookTime: '', origins: '', tags: [], stars: 3, favorite: false, imageUrl: '' },
  });

  const loadFood = async () => {
    if (!foodId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const f = await getFood(foodId);
      if (!f) throw new Error('This dish no longer exists.');
      reset({
        name: f.name,
        price: String(f.price),
        cookTime: f.cookTime,
        origins: f.origins.join(', '),
        tags: f.tags,
        stars: f.stars,
        favorite: f.favorite,
        imageUrl: f.imageUrl,
      });
    } catch (e) {
      setLoadError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFood();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foodId]);

  const onSubmit = async (data: Form) => {
    if (!user) return;
    setSaving(true);
    const input = {
      name: data.name.trim(),
      price: Number(data.price),
      cookTime: data.cookTime.trim(),
      origins: data.origins.split(',').map((s) => s.trim()).filter(Boolean),
      tags: data.tags,
      stars: data.stars,
      favorite: data.favorite,
      imageUrl: data.imageUrl,
    };
    try {
      if (foodId) await updateFood(foodId, input); // PUT/PATCH
      else await createFood(input, user.uid); // POST
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', friendlyError(e));
      setSaving(false);
    }
  };

  const imageUrl = watch('imageUrl');
  const stars = watch('stars');

  if (loading) return <Loading />;
  if (loadError) return <ErrorView message={loadError} onRetry={loadFood} />;

  return (
    <FormScreen keyboardOffset={90}>
      {/* Native feature: camera / gallery */}
      <Pressable
        style={styles.photoWrap}
        onPress={async () => {
          try {
            const uri = await choosePhoto(800);
            if (uri) setValue('imageUrl', uri, { shouldDirty: true });
          } catch (e) {
            Alert.alert('Photo failed', friendlyError(e));
          }
        }}
      >
        <FoodImage url={imageUrl} style={styles.photo} />
        <Text style={styles.photoHint}>{imageUrl ? 'Tap to change photo' : 'Tap to add a photo'}</Text>
      </Pressable>

      <FormInput
        control={control}
        name="name"
        label="Name"
        placeholder="e.g. Pizza Margherita"
        rules={{
          required: 'Name is required',
          minLength: { value: 3, message: 'Name must be at least 3 characters' },
          maxLength: { value: 40, message: 'Name must be at most 40 characters' },
        }}
      />
      <FormInput
        control={control}
        name="price"
        label="Price ($)"
        placeholder="9.99"
        keyboardType="decimal-pad"
        rules={{
          required: 'Price is required',
          validate: (v) => {
            const n = Number(String(v).replace(',', '.'));
            if (Number.isNaN(n)) return 'Price must be a number';
            if (n <= 0) return 'Price must be greater than 0';
            if (n > 1000) return 'Price must be at most 1000';
            return true;
          },
        }}
      />
      <FormInput
        control={control}
        name="cookTime"
        label="Cook time (minutes)"
        placeholder="e.g. 10-20"
        rules={{
          required: 'Cook time is required',
          pattern: { value: /^\d{1,3}(-\d{1,3})?$/, message: 'Use a number or a range like 10-20' },
        }}
      />
      <FormInput
        control={control}
        name="origins"
        label="Origins (comma separated)"
        placeholder="italy, france"
        autoCapitalize="none"
        rules={{ required: 'Add at least one origin' }}
      />

      <Text style={styles.label}>Tags</Text>
      <Controller
        control={control}
        name="tags"
        rules={{ validate: (v) => v.length > 0 || 'Pick at least one tag' }}
        render={({ field: { value, onChange }, fieldState: { error } }) => (
          <View style={{ marginBottom: 14 }}>
            <Chips options={TAG_OPTIONS} selected={value} onToggle={(t) => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t])} />
            {!!error && <Text style={styles.error}>{error.message}</Text>}
          </View>
        )}
      />

      {/* Slider input */}
      <Text style={styles.label}>Rating: {stars.toFixed(1)} ★</Text>
      <Controller
        control={control}
        name="stars"
        render={({ field: { value, onChange } }) => (
          <Slider
            value={value}
            onValueChange={onChange}
            minimumValue={1}
            maximumValue={5}
            step={0.5}
            minimumTrackTintColor={colors.primary}
            thumbTintColor={colors.primary}
            style={{ height: 44, marginBottom: 8 }}
          />
        )}
      />

      {/* Switch input */}
      <Controller
        control={control}
        name="favorite"
        render={({ field: { value, onChange } }) => (
          <View style={styles.switchRow}>
            <Text style={styles.label}>Mark as favourite</Text>
            <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary }} />
          </View>
        )}
      />

      <Button title={isEdit ? 'Save changes' : 'Add dish'} onPress={handleSubmit(onSubmit)} loading={saving} style={{ marginTop: 16 }} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  photoWrap: { alignItems: 'center', marginBottom: 18 },
  photo: { width: '100%', height: 190, borderRadius: 14, overflow: 'hidden' },
  photoHint: { marginTop: 8, color: colors.primary, fontWeight: '600' },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6 },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
