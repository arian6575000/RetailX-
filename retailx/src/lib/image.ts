import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Takes a photo or picks one from the gallery and returns a small square JPEG as a data URI.
 * Returns null when cancelled. Throws Error('cameraDenied') when the camera permission is refused.
 */
export async function pickProductImage(source: 'camera' | 'library'): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('cameraDenied');
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets?.length) return null;
  const ref = await ImageManipulator.manipulate(res.assets[0].uri).resize({ width: 320 }).renderAsync();
  const out = await ref.saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
  return out.base64 ? `data:image/jpeg;base64,${out.base64}` : null;
}
