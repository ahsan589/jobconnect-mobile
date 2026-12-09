// app/(main)/employer/edit-profile.js
import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import ImagePickerComponent from '../../../src/components/ImagePicker';
import RoleGuard from '../../../src/components/RoleGuard';
import { useAuth } from '../../../src/contexts/AuthContext';
import { ProfileService } from '../../../src/services/profileService';
import { goBackOrReplace } from '../../../src/utils/navigation';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#CBD5E1',
};

const REQUIRED = {
  companyName: 'Company name',
  industry: 'Industry',
  contactPerson: 'Contact person',
  phone: 'Phone',
};

/* ---------- Pieces (outside the screen so inputs keep focus) ---------- */

const Field = ({ label, required, multiline, style, ...props }) => (
  <View style={[s.field, style]}>
    <Text style={s.label}>
      {label}
      {required && <Text style={{ color: C.blueText }}> *</Text>}
    </Text>
    <TextInput
      style={[s.input, multiline && s.textArea]}
      placeholderTextColor="#94A3B8"
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      autoCapitalize={props.keyboardType === 'url' ? 'none' : undefined}
      {...props}
    />
  </View>
);

const Card = ({ title, children }) => (
  <View style={s.card}>
    <Text style={s.cardTitle}>{title}</Text>
    {children}
  </View>
);

/* ---------- Screen ---------- */

const EmployerEditProfileScreen = () => {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState({
    companyName: '',
    companyDescription: '',
    industry: '',
    companySize: '',
    foundedYear: '',
    website: '',
    contactPerson: '',
    phone: '',
    address: '',
    linkedIn: '',
    twitter: '',
    facebook: '',
    companyCulture: [],
  });
  const [newCulture, setNewCulture] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    if (!user) return;
    const result = await ProfileService.getProfile(user.uid);
    if (result.success) {
      setProfile({ ...result.data, companyCulture: result.data.companyCulture || [] });
    }
  };

  const set = (field) => (value) => setProfile((prev) => ({ ...prev, [field]: value }));

  const handleImageSelected = async (imageUri) => {
    if (!user?.uid) return;
    setUploading(true);
    try {
      const result = await ProfileService.uploadProfileImage(user.uid, imageUri);
      if (result.success) {
        setProfile((prev) => ({ ...prev, companyLogo: result.url }));
        Alert.alert('Success', 'Company logo updated successfully');
      } else {
        Alert.alert('Error', result.error || 'Could not upload company logo');
      }
    } catch {
      Alert.alert('Error', 'Could not upload company logo');
    } finally {
      setUploading(false);
    }
  };

  const handleAddCulture = () => {
    const value = newCulture.trim();
    if (value && !profile.companyCulture.includes(value)) {
      setProfile((prev) => ({ ...prev, companyCulture: [...prev.companyCulture, value] }));
      setNewCulture('');
    }
  };

  const handleRemoveCulture = (item) =>
    setProfile((prev) => ({ ...prev, companyCulture: prev.companyCulture.filter((c) => c !== item) }));

  const handleSaveProfile = async () => {
    if (!user?.uid) return;
    const missing = Object.keys(REQUIRED).filter((f) => !String(profile[f] || '').trim());
    if (missing.length) {
      Alert.alert('Missing information', `Please fill in: ${missing.map((f) => REQUIRED[f]).join(', ')}`);
      return;
    }
    setLoading(true);
    try {
      const result = await ProfileService.updateEmployerProfile(user.uid, {
        ...profile,
        companyCulture: profile.companyCulture || [],
      });
      if (result.success) {
        Alert.alert('Success', result.message);
        goBackOrReplace('/(main)/employer/profile');
      } else {
        Alert.alert('Error', result.error || 'Could not save company profile');
      }
    } catch {
      Alert.alert('Error', 'Could not save company profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const row = isWide ? { flexDirection: 'row', gap: 16 } : null;
  const half = isWide ? { flex: 1 } : null;
  const pad = isWide ? 28 : 20;

  return (
    <RoleGuard requiredRole="employer">
      <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={[s.content, { paddingHorizontal: pad }]}>
            <View style={s.topBar}>
              <TouchableOpacity
                style={s.iconBtn}
                onPress={() => goBackOrReplace('/(main)/employer/profile')}
                accessibilityLabel="Go back"
              >
                <MaterialIcons name="arrow-back" size={22} color={C.navy} />
              </TouchableOpacity>
              <Text style={s.topTitle}>Edit company profile</Text>
              <View style={{ width: 44 }} />
            </View>

            <Card title="Company logo">
              <ImagePickerComponent
                onImageSelected={handleImageSelected}
                currentImage={profile.companyLogo}
                label="Company Logo"
              />
              {uploading && (
                <View style={s.uploading}>
                  <ActivityIndicator size="small" color={C.blue} />
                  <Text style={s.uploadingText}>Uploading logo...</Text>
                </View>
              )}
            </Card>

            <Card title="Company information">
              <View style={row}>
                <Field style={half} label="Company name" required placeholder="Enter company name" value={profile.companyName} onChangeText={set('companyName')} />
                <Field style={half} label="Industry" required placeholder="e.g. Technology, Healthcare" value={profile.industry} onChangeText={set('industry')} />
              </View>
              <Field label="Description" multiline placeholder="Describe your company..." value={profile.companyDescription} onChangeText={set('companyDescription')} />
              <View style={row}>
                <Field style={half} label="Company size" placeholder="e.g. 50-100 employees" value={profile.companySize} onChangeText={set('companySize')} />
                <Field style={half} label="Founded year" placeholder="e.g. 2010" keyboardType="numeric" value={String(profile.foundedYear || '')} onChangeText={set('foundedYear')} />
              </View>
              <Field label="Website" placeholder="https://yourcompany.com" keyboardType="url" value={profile.website} onChangeText={set('website')} style={{ marginBottom: 0 }} />
            </Card>

            <Card title="Contact">
              <View style={row}>
                <Field style={half} label="Contact person" required placeholder="Full name" value={profile.contactPerson} onChangeText={set('contactPerson')} />
                <Field style={half} label="Phone" required placeholder="Enter phone number" keyboardType="phone-pad" value={profile.phone} onChangeText={set('phone')} />
              </View>
              <Field label="Address" placeholder="Company address" value={profile.address} onChangeText={set('address')} style={{ marginBottom: 0 }} />
            </Card>

            <Card title="Social media">
              <Field label="LinkedIn" placeholder="LinkedIn company page URL" keyboardType="url" value={profile.linkedIn} onChangeText={set('linkedIn')} />
              <View style={row}>
                <Field style={half} label="Twitter" placeholder="Twitter profile URL" keyboardType="url" value={profile.twitter} onChangeText={set('twitter')} />
                <Field style={half} label="Facebook" placeholder="Facebook page URL" keyboardType="url" value={profile.facebook} onChangeText={set('facebook')} />
              </View>
            </Card>

            <Card title="Company culture">
              <View style={s.addRow}>
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={newCulture}
                  onChangeText={setNewCulture}
                  placeholder="Add a culture value"
                  placeholderTextColor="#94A3B8"
                  onSubmitEditing={handleAddCulture}
                  returnKeyType="done"
                />
                <TouchableOpacity style={s.addBtn} onPress={handleAddCulture} accessibilityLabel="Add culture value">
                  <MaterialIcons name="add" size={24} color="#fff" />
                </TouchableOpacity>
              </View>
              <View style={s.tags}>
                {(profile.companyCulture || []).map((c) => (
                  <View key={c} style={s.tag}>
                    <Text style={s.tagText}>{c}</Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveCulture(c)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel={`Remove ${c}`}
                    >
                      <MaterialIcons name="close" size={16} color={C.blueText} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </Card>
          </View>
        </ScrollView>

        <View style={s.footer}>
          <View style={[s.footerInner, { paddingHorizontal: pad }]}>
            <TouchableOpacity style={s.secondary} onPress={() => goBackOrReplace('/(main)/employer/profile')} disabled={loading}>
              <Text style={s.secondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.primary, loading && { opacity: 0.6 }]} onPress={handleSaveProfile} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Save profile</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </RoleGuard>
  );
};

const shadow = {
  shadowColor: '#0B1F3A',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 10,
  elevation: 2,
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingTop: 52 },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  topTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...shadow },

  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, marginBottom: 16, ...shadow },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink, marginBottom: 14 },
  uploading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  uploadingText: { fontSize: 13, color: C.muted },

  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 8 },
  input: {
    minHeight: 50, borderWidth: 1, borderColor: C.line, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.ink, backgroundColor: '#F8FAFC',
  },
  textArea: { minHeight: 110 },

  addRow: { flexDirection: 'row', gap: 10 },
  addBtn: { width: 50, height: 50, borderRadius: 14, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.blueTint, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 },
  tagText: { fontSize: 13, fontWeight: '700', color: C.blueText },

  footer: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 12 },
  footerInner: { width: '100%', maxWidth: 820, alignSelf: 'center', flexDirection: 'row', gap: 12 },
  secondary: { minHeight: 52, paddingHorizontal: 22, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '700', color: C.ink },
  primary: { flex: 1, minHeight: 52, borderRadius: 18, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 15, fontWeight: '800', color: '#fff' },
});

export default EmployerEditProfileScreen;