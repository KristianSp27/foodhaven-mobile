import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export type ImageSource = 'camera' | 'library';

/**
 * Native feature: take a photo with the camera or pick one from the gallery.
 * The photo is shrunk and JPEG-compressed, then returned as a data: URI so it can
 * be stored directly in the Firestore document (1 MB limit per document).
 */
export async function pickImage(source: ImageSource, width = 640): Promise<string | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      'Permission needed',
      source === 'camera' ? 'Allow camera access to take a photo.' : 'Allow photo access to choose a picture.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Open settings', onPress: () => Linking.openSettings() }]
    );
    return null;
  }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.8 };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;

  const ref = await ImageManipulator.manipulate(result.assets[0].uri).resize({ width }).renderAsync();
  const saved = await ref.saveAsync({ compress: 0.5, format: SaveFormat.JPEG, base64: true });
  return saved.base64 ? `data:image/jpeg;base64,${saved.base64}` : null;
}

/** Shows a "Take photo / Choose from gallery" sheet and resolves with the chosen image. */
export function choosePhoto(width = 640): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.alert(
      'Add a photo',
      undefined,
      [
        { text: 'Take photo', onPress: () => pickImage('camera', width).then(resolve, () => resolve(null)) },
        { text: 'Choose from gallery', onPress: () => pickImage('library', width).then(resolve, () => resolve(null)) },
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}
