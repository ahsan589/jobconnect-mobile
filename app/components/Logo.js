import { MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

// variant="light": for dark backgrounds (white text). This is the default, as before.
// variant="dark":  for light backgrounds (navy text).
const Logo = ({ size = 80, showText = true, variant = 'light' }) => {
  const onDark = variant === 'light';
  return (
    <View style={s.container}>
      <View style={[s.tile, { width: size, height: size, borderRadius: size * 0.28 }]}>
        <MaterialIcons name="work-outline" size={size * 0.55} color="#fff" />
        <View
          style={[
            s.badge,
            { width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15, borderColor: onDark ? '#0B1F3A' : '#fff' },
          ]}
        >
          <MaterialIcons name="check" size={size * 0.2} color="#1D4ED8" />
        </View>
      </View>
      {showText && (
        <Text style={[s.text, { fontSize: size * 0.25, color: onDark ? '#fff' : '#0B1F3A' }]}>JobConnect</Text>
      )}
    </View>
  );
};

const s = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  tile: {
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  badge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: '#fff',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontWeight: '800', letterSpacing: -0.3 },
});

export default Logo;