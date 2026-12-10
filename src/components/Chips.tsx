import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type Props = {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  /** Horizontal scrolling row (filters) instead of wrapping (form picker) */
  scroll?: boolean;
  renderLabel?: (value: string) => string;
};

export function Chips({ options, selected, onToggle, scroll, renderLabel }: Props) {
  const chips = options.map((o) => {
    const active = selected.includes(o);
    return (
      <Pressable key={o} onPress={() => onToggle(o)} style={[styles.chip, active && styles.chipActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
        <Text style={[styles.text, active && styles.textActive]}>{renderLabel ? renderLabel(o) : o}</Text>
      </Pressable>
    );
  });
  if (scroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {chips}
      </ScrollView>
    );
  }
  return <View style={[styles.row, { flexWrap: 'wrap' }]}>{chips}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { color: colors.text, fontSize: 14, fontWeight: '500' },
  textActive: { color: '#fff' },
});
