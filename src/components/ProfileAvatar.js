import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

const ProfileAvatar = ({ uri, size = 56, kind = 'person', style }) => {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [uri]);

  const avatarStyle = [
    styles.avatar,
    {
      width: size,
      height: size,
      borderRadius: kind === 'company' ? size * 0.28 : size / 2,
    },
    style,
  ];

  if (uri && !imageFailed) {
    return (
      <Image
        source={{ uri }}
        style={avatarStyle}
        resizeMode="cover"
        onError={() => setImageFailed(true)}
        accessibilityLabel={kind === 'company' ? 'Company logo' : 'Profile photo'}
      />
    );
  }

  return (
    <View style={avatarStyle} accessibilityLabel={kind === 'company' ? 'Company avatar' : 'Profile avatar'}>
      <MaterialIcons
        name={kind === 'company' ? 'business' : 'person'}
        size={size * 0.56}
        color="#0f766e"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: '#e6f4f1',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

export default ProfileAvatar;
