import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

type Props = {
  children: React.ReactNode;
  /** Use ['top','bottom'] on screens without a navigation header. */
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  /** Extra offset when a navigation header sits above the screen (iOS). */
  keyboardOffset?: number;
};

/**
 * Safe-area aware screen whose content scrolls and lifts above the keyboard,
 * so the active input is never covered.
 */
export function FormScreen({ children, edges = ['bottom', 'left', 'right'], contentStyle, keyboardOffset = 0 }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardOffset}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
});
