import React from 'react';
import { Image, ImageStyle, StyleProp, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ASSETS: Record<string, number> = {
  'asset:food-1': require('../../assets/foods/food-1.jpg'),
  'asset:food-2': require('../../assets/foods/food-2.jpg'),
  'asset:food-3': require('../../assets/foods/food-3.jpg'),
  'asset:food-4': require('../../assets/foods/food-4.jpg'),
  'asset:food-5': require('../../assets/foods/food-5.jpg'),
  'asset:food-6': require('../../assets/foods/food-6.jpg'),
};

export function FoodImage({ url, style }: { url: string; style?: StyleProp<ImageStyle> }) {
  const source = ASSETS[url] ?? (url ? { uri: url } : null);
  if (!source) {
    return (
      <View style={[styles.placeholder, style as any]}>
        <Ionicons name="restaurant-outline" size={36} color="#b9b2ab" />
      </View>
    );
  }
  return <Image source={source} style={style} resizeMode="cover" />;
}

const styles = StyleSheet.create({
  placeholder: { backgroundColor: '#ece8e4', alignItems: 'center', justifyContent: 'center' },
});
