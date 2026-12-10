import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { OrderStatus } from '../types';
import { colors } from '../theme';

const MAP: Record<OrderStatus, { label: string; color: string }> = {
  NEW: { label: 'New', color: colors.warning },
  PAID: { label: 'Paid', color: colors.success },
  CANCELLED: { label: 'Cancelled', color: colors.danger },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, color } = MAP[status] ?? MAP.NEW;
  return (
    <View style={[styles.badge, { backgroundColor: color + '22' }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  text: { fontWeight: '700', fontSize: 12 },
});
