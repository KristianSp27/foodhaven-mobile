import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          size={size}
          color="#f5a623"
          name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'}
        />
      ))}
      <Text style={[styles.num, { fontSize: size - 2 }]}>{value.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  num: { marginLeft: 4, color: '#6b6b6b' },
});
