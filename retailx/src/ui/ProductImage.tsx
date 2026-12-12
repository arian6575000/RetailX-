import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../lib/theme';

/** Product photo, or a neutral placeholder when the product has none. Size it through `style`. */
export function ProductImage({ uri, style, iconSize = 22, fit = 'cover' }: { uri?: string; style?: StyleProp<ViewStyle>; iconSize?: number; fit?: 'cover' | 'contain' }) {
  return (
    <View style={[{ borderRadius: 10, overflow: 'hidden', backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' }, style]}>
      {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode={fit} /> : <Ionicons name="image-outline" size={iconSize} color={C.faint} />}
    </View>
  );
}
