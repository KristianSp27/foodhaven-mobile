import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { pickImage } from '../src/utils/pickImage';

describe('pickImage (camera / gallery)', () => {
  test('returns a compressed JPEG data URI', async () => {
    expect(await pickImage('library')).toBe('data:image/jpeg;base64,QUJD');
    expect(await pickImage('camera')).toBe('data:image/jpeg;base64,QUJD');
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledTimes(1);
  });

  test('camera permission denied → explains why, never opens the camera', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    expect(await pickImage('camera')).toBeNull();
    expect(alert).toHaveBeenCalledWith('Permission needed', expect.stringMatching(/camera/i), expect.any(Array));
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  test('user cancels the picker → null', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({ canceled: true, assets: null });
    expect(await pickImage('library')).toBeNull();
  });
});
