import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { FormScreen } from '../components/FormScreen';
import { FormInput } from '../components/FormInput';
import { Button } from '../components/Button';
import { EMAIL_PATTERN, friendlyError } from '../utils/errors';
import { colors } from '../theme';
import { isFirebaseConfigured } from '../firebaseConfig';

type Form = { email: string; password: string };

export function LoginScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit } = useForm<Form>({ defaultValues: { email: '', password: '' } });

  const onSubmit = async (data: Form) => {
    setBusy(true);
    try {
      await login(data.email, data.password);
      // No navigate() needed: the auth state swaps AuthStack for MainStack.
    } catch (e) {
      Alert.alert('Login failed', friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <FormScreen edges={['top', 'bottom', 'left', 'right']} contentStyle={styles.content}>
      <Text style={styles.logo}>🍔 Foodhaven</Text>
      <Text style={styles.subtitle}>Log in to order your favourite food</Text>

      {!isFirebaseConfigured && (
        <Text style={styles.warn}>Firebase is not configured yet. Fill in src/firebaseConfig.ts (see README).</Text>
      )}

      <View style={{ marginTop: 24 }}>
        <FormInput
          control={control}
          name="email"
          label="Email"
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          returnKeyType="next"
          rules={{ required: 'Email is required', pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' } }}
        />
        <FormInput
          control={control}
          name="password"
          label="Password"
          placeholder="Your password"
          secureTextEntry
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={() => handleSubmit(onSubmit)()}
          rules={{ required: 'Password is required', minLength: { value: 6, message: 'Password must be at least 6 characters' } }}
        />
        <Button title="Log in" onPress={handleSubmit(onSubmit)} loading={busy} style={{ marginTop: 8 }} />
        <Button title="Create an account" variant="outline" onPress={() => navigation.navigate('Register')} style={{ marginTop: 12 }} />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { fontSize: 36, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  subtitle: { color: colors.muted, textAlign: 'center', marginTop: 6, fontSize: 15 },
  warn: { marginTop: 16, backgroundColor: '#fff3e0', color: colors.warning, padding: 10, borderRadius: 8, textAlign: 'center' },
});
