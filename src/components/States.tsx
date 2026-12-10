import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { Button } from './Button';

export function Loading({ label }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      {!!label && <Text style={styles.muted}>{label}</Text>}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.errorTitle}>Oops!</Text>
      <Text style={styles.muted}>{message}</Text>
      {onRetry && <Button title="Try again" onPress={onRetry} style={{ marginTop: 16, minWidth: 160 }} />}
    </View>
  );
}

export function EmptyView({ title, message, children }: { title: string; message?: string; children?: React.ReactNode }) {
  return (
    <View style={styles.center}>
      <Text style={styles.errorTitle}>{title}</Text>
      {!!message && <Text style={styles.muted}>{message}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  muted: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  errorTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
});
