// components/AuthKit.js
// Redesigned auth UI kit. Same exports and props as before, plus: Divider, HeroText.
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const C = {
  navy: '#0F1E3D',
  navySoft: '#2E4170',
  blue: '#2F5FD0',
  bg: '#F3F6FC',
  card: '#FFFFFF',
  ink: '#0F1E3D',
  label: '#34425F',
  muted: '#5A6785',
  icon: '#7A86A3',
  placeholder: '#6B7794',
  border: '#D5DBE8',
  field: '#F8FAFD',
  line: '#E1E6F0',
  track: '#EEF2FA',
  heroText: '#B8C4DD',
  accentText: '#7FB0FF',
  weak: '#B3261E',
  fair: '#8A5A00',
  good: '#1E7A4F',
  seg: { new: '#5B9BFF', reviewed: '#F5B84B', interview: '#3DDC97' },
};

const OVERLAP = 64;

const cardShadow = Platform.select({
  ios: { shadowColor: '#0F1E3D', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
  android: { elevation: 6 },
  default: {},
});

/* ---------- Layout ---------- */

export const AuthLayout = ({ header, hero, footer, children }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          bounces={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }}
        >
          <View
            style={{
              backgroundColor: C.navy,
              paddingTop: insets.top + 16,
              paddingHorizontal: 24,
              paddingBottom: OVERLAP + 32,
            }}
          >
            {header}
            {hero}
          </View>
          <View style={{ marginTop: -OVERLAP, paddingHorizontal: 16 }}>{children}</View>
          {footer ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, paddingTop: 12 }}>
              {footer}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export const Header = ({ title = 'JobConnect', onBack }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    {onBack ? (
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.12)',
        })}
      >
        <MaterialIcons name="arrow-back" size={22} color="#fff" />
      </Pressable>
    ) : (
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: C.seg.new, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialIcons name="work" size={20} color={C.navy} />
      </View>
    )}
    <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>{title}</Text>
  </View>
);

/* ---------- Hero ---------- */

export const Hero = ({ children }) => <View style={{ marginTop: 32 }}>{children}</View>;

export const HeroLabel = ({ children }) => (
  <Text style={{ color: C.heroText, fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>
    {children}
  </Text>
);

// A "\n" in the text starts a second line, shown in the accent colour.
export const HeroTitle = ({ children, size = 38 }) => {
  const [first, ...rest] = String(children).split('\n');
  return (
    <Text
      accessibilityRole="header"
      style={{ color: '#fff', fontSize: size, lineHeight: Math.round(size * 1.1), fontWeight: '800', letterSpacing: -0.5 }}
    >
      {first}
      {rest.map((line, i) => (
        <Text key={i} style={{ color: C.accentText }}>
          {'\n' + line}
        </Text>
      ))}
    </Text>
  );
};

export const HeroText = ({ children, small }) => (
  <Text style={{ color: C.heroText, fontSize: small ? 12 : 15, lineHeight: small ? 16 : 22, marginTop: small ? 10 : 12 }}>
    {children}
  </Text>
);

export const Pipeline = ({ segments, height = 10, style }) => (
  <View style={[{ flexDirection: 'row', gap: 4, marginTop: 24 }, style]} accessibilityElementsHidden importantForAccessibility="no">
    {segments.map((s, i) => (
      <View key={i} style={{ flex: s.n, height, borderRadius: height / 2, backgroundColor: s.c }} />
    ))}
  </View>
);

export const Legend = ({ items }) => (
  <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
    {items.map((it) => (
      <View key={it.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: it.c }} />
        <Text style={{ color: C.heroText, fontSize: 12 }}>{it.label}</Text>
      </View>
    ))}
  </View>
);

/* ---------- Card ---------- */

export const Card = ({ children }) => (
  <View style={[{ backgroundColor: C.card, borderRadius: 24, padding: 22 }, cardShadow]}>{children}</View>
);

export const CardTitle = ({ title, subtitle }) => (
  <View style={{ marginBottom: 20 }}>
    <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 24, lineHeight: 30, fontWeight: '800' }}>{title}</Text>
    {subtitle ? <Text style={{ color: C.muted, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{subtitle}</Text> : null}
  </View>
);

export const Divider = ({ label }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18 }}>
    <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
    {label ? <Text style={{ color: C.muted, fontSize: 12 }}>{label}</Text> : null}
    <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
  </View>
);

/* ---------- Inputs ---------- */

export const Field = ({ icon, label, right, style, onFocus, onBlur, ...inputProps }) => {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={{ color: C.label, fontSize: 12, fontWeight: '600', marginBottom: 6 }}>{label}</Text> : null}
      <View style={{ justifyContent: 'center' }}>
        {icon ? <MaterialIcons name={icon} size={20} color={C.icon} style={{ position: 'absolute', left: 14, zIndex: 1 }} /> : null}
        <TextInput
          accessibilityLabel={label || inputProps.placeholder}
          placeholderTextColor={C.placeholder}
          {...inputProps}
          onFocus={(e) => {
            setFocused(true);
            onFocus && onFocus(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur && onBlur(e);
          }}
          style={{
            height: 52,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: focused ? C.blue : C.border,
            backgroundColor: focused ? '#fff' : C.field,
            paddingLeft: icon ? 44 : 14,
            paddingRight: right ? 52 : 14,
            fontSize: 15,
            color: C.ink,
          }}
        />
        {right ? <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 52 }}>{right}</View> : null}
      </View>
    </View>
  );
};

export const PasswordField = ({ icon = 'lock-outline', ...props }) => {
  const [show, setShow] = useState(false);
  return (
    <Field
      icon={icon}
      secureTextEntry={!show}
      autoCapitalize="none"
      autoCorrect={false}
      right={
        <Pressable
          onPress={() => setShow((s) => !s)}
          accessibilityRole="button"
          accessibilityLabel={show ? 'Hide password' : 'Show password'}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name={show ? 'visibility-off' : 'visibility'} size={20} color={C.icon} />
        </Pressable>
      }
      {...props}
    />
  );
};

export const Segmented = ({ options, value, onChange, label }) => (
  <View style={{ marginBottom: 16 }}>
    {label ? <Text style={{ color: C.label, fontSize: 12, fontWeight: '600', marginBottom: 6 }}>{label}</Text> : null}
    <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: C.track }}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              height: 48,
              borderRadius: 11,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: active ? '#fff' : 'transparent',
              ...(active ? Platform.select({ ios: { shadowColor: '#0F1E3D', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }, android: { elevation: 2 }, default: {} }) : null),
            }}
          >
            {o.icon ? <MaterialIcons name={o.icon} size={18} color={active ? C.blue : C.muted} /> : null}
            <Text style={{ color: active ? C.ink : C.muted, fontSize: 14, fontWeight: '600' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

const LEVELS = [
  { name: 'Weak', color: '#D64545', text: C.weak },
  { name: 'Fair', color: '#E0932B', text: C.fair },
  { name: 'Good', color: '#1E8E5A', text: C.good },
  { name: 'Strong', color: '#1E8E5A', text: C.good },
];

export const Strength = ({ length, valid, message }) => {
  const level = valid ? (length >= 12 ? 4 : 3) : length >= 6 ? 2 : 1;
  const L = LEVELS[level - 1];
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= level ? L.color : C.line }} />
        ))}
      </View>
      <Text style={{ color: L.text, fontSize: 12, lineHeight: 16, marginTop: 4 }}>
        {L.name}
        {!valid && message ? ` · ${message}` : ''}
      </Text>
    </View>
  );
};

/* ---------- Actions ---------- */

const VARIANTS = {
  primary: { bg: C.blue, fg: '#fff', border: C.blue, h: 54 },
  outline: { bg: '#fff', fg: C.blue, border: C.blue, h: 52 },
  light: { bg: '#fff', fg: C.navy, border: '#fff', h: 52 },
};

export const Button = ({ title, loadingText, loading, onPress, variant = 'primary', icon, style }) => {
  const v = VARIANTS[variant] || VARIANTS.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!loading, busy: !!loading }}
      style={({ pressed }) => [
        {
          height: v.h,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: v.border,
          backgroundColor: v.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: loading ? 0.8 : pressed ? 0.9 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : icon ? <MaterialIcons name={icon} size={20} color={v.fg} /> : null}
      <Text style={{ color: v.fg, fontSize: 16, fontWeight: '600' }}>{loading && loadingText ? loadingText : title}</Text>
    </Pressable>
  );
};

export const TextLink = ({ title, onPress }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="link"
    style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
  >
    <Text style={{ color: C.blue, fontSize: 14, fontWeight: '600' }}>{title}</Text>
  </Pressable>
);