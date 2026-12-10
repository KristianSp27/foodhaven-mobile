import React, { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useForm } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { FormScreen } from '../components/FormScreen';
import { FormInput } from '../components/FormInput';
import { Button } from '../components/Button';
import { EMAIL_PATTERN, friendlyError } from '../utils/errors';
import { colors } from '../theme';

type Form = { name: string; email: string; password: string; confirm: string; address: string };

export function RegisterScreen({ navigation }: NativeStackScreenProps<AuthStackParamList, 'Register'>) {
  const { register } = useAuth();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, getValues } = useForm<Form>({
    defaultValues: { name: '', email: '', password: '', confirm: '', address: '' },
  });

  const onSubmit = async (data: Form) => {
    setBusy(true);
    try {
      await register(data);
    } catch (e) {
      Alert.alert('Registration failed', friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <FormScreen edges={['top', 'bottom', 'left', 'right']} contentStyle={{ padding: 24 }}>
      <Text style={styles.title}>Create account</Text>
      <FormInput
        control={control}
        name="name"
        label="Name"
        placeholder="John Doe"
        autoCapitalize="words"
        rules={{
          required: 'Name is required',
          minLength: { value: 2, message: 'Name must be at least 2 characters' },
          maxLength: { value: 40, message: 'Name must be at most 40 characters' },
        }}
      />
      <FormInput
        control={control}
        name="email"
        label="Email"
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        rules={{ required: 'Email is required', pattern: { value: EMAIL_PATTERN, message: 'Enter a valid email address' } }}
      />
      <FormInput
        control={control}
        name="password"
        label="Password"
        placeholder="At least 6 characters, with a number"
        secureTextEntry
        autoCapitalize="none"
        rules={{
          required: 'Password is required',
          minLength: { value: 6, message: 'Password must be at least 6 characters' },
          validate: (v) => /\d/.test(v) || 'Password must contain at least one number',
        }}
      />
      <FormInput
        control={control}
        name="confirm"
        label="Confirm password"
        placeholder="Repeat your password"
        secureTextEntry
        autoCapitalize="none"
        rules={{
          required: 'Please confirm your password',
          validate: (v) => v === getValues('password') || 'Passwords do not match',
        }}
      />
      <FormInput
        control={control}
        name="address"
        label="Delivery address"
        placeholder="Street, number, city"
        rules={{ required: 'Address is required', minLength: { value: 10, message: 'Address must be at least 10 characters' } }}
      />
      <Button title="Register" onPress={handleSubmit(onSubmit)} loading={busy} style={{ marginTop: 8 }} />
      <Button title="I already have an account" variant="outline" onPress={() => navigation.goBack()} style={{ marginTop: 12 }} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 20 },
});
