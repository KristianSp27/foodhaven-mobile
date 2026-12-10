import React, { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { FormScreen } from '../components/FormScreen';
import { FormInput } from '../components/FormInput';
import { Button } from '../components/Button';
import { choosePhoto } from '../utils/pickImage';
import { friendlyError } from '../utils/errors';
import { colors } from '../theme';

type Form = { name: string; address: string };

export function ProfileScreen() {
  const { profile, saveProfile, logout } = useAuth();
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const { control, handleSubmit } = useForm<Form>({
    defaultValues: { name: profile?.name ?? '', address: profile?.address ?? '' },
  });

  const onSave = async (data: Form) => {
    setSaving(true);
    try {
      await saveProfile(data);
      Alert.alert('Saved', 'Your profile was updated.');
    } catch (e) {
      Alert.alert('Could not save', friendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const changePhoto = async () => {
    try {
      const uri = await choosePhoto(320);
      if (!uri) return;
      setPhotoBusy(true);
      await saveProfile({ name: profile?.name ?? '', address: profile?.address ?? '', photo: uri });
    } catch (e) {
      Alert.alert('Photo failed', friendlyError(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const confirmLogout = () =>
    Alert.alert('Log out', 'Do you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logout() },
    ]);

  return (
    <FormScreen keyboardOffset={90}>
      <View style={styles.header}>
        <Pressable onPress={changePhoto} accessibilityLabel="Change profile photo">
          {profile?.photo ? (
            <Image source={{ uri: profile.photo }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarEmpty]}>
              <Ionicons name="person" size={48} color="#b9b2ab" />
            </View>
          )}
          <View style={styles.camera}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
        </Pressable>
        <Text style={styles.name}>{profile?.name}</Text>
        <Text style={styles.email}>{profile?.email}{profile?.isAdmin ? ' · admin' : ''}</Text>
        {photoBusy && <Text style={styles.email}>Uploading photo...</Text>}
      </View>

      <FormInput
        control={control}
        name="name"
        label="Name"
        autoCapitalize="words"
        rules={{
          required: 'Name is required',
          minLength: { value: 2, message: 'Name must be at least 2 characters' },
          maxLength: { value: 40, message: 'Name must be at most 40 characters' },
        }}
      />
      <FormInput
        control={control}
        name="address"
        label="Default delivery address"
        rules={{ required: 'Address is required', minLength: { value: 10, message: 'Address must be at least 10 characters' } }}
      />
      <Button title="Save profile" onPress={handleSubmit(onSave)} loading={saving} />
      <Button title="Log out" variant="outline" onPress={confirmLogout} style={{ marginTop: 12 }} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginBottom: 24, gap: 4 },
  avatar: { width: 110, height: 110, borderRadius: 55 },
  avatarEmpty: { backgroundColor: '#ece8e4', alignItems: 'center', justifyContent: 'center' },
  camera: { position: 'absolute', right: 0, bottom: 2, backgroundColor: colors.primary, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  name: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 8 },
  email: { color: colors.muted },
});
