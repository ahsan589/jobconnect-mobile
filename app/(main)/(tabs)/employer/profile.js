// app/(main)/employer/profile.js
import { FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import ProfileAvatar from '../../../../src/components/ProfileAvatar';
import RoleGuard from '../../../../src/components/RoleGuard';
import { useAuth } from '../../../../src/contexts/AuthContext';
import { useFocusReload } from '../../../../src/hooks/useFocusReload';
import { ProfileService } from '../../../../src/services/profileService';
import { openExternalLink } from '../../../../src/utils/openExternalLink';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  navySoft: '#1E3A5F',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#E2E8F0',
  onNavyMuted: '#9FB3C8',
};

const Card = ({ title, icon, children }) => (
  <View style={s.card}>
    <View style={s.cardHead}>
      <View style={s.cardIcon}>
        <MaterialIcons name={icon} size={18} color={C.blueText} />
      </View>
      <Text style={s.cardTitle}>{title}</Text>
    </View>
    {children}
  </View>
);

const InfoRow = ({ icon, label, value, onPress }) => (
  <TouchableOpacity disabled={!onPress} onPress={onPress} style={s.infoRow} accessibilityRole={onPress ? 'link' : 'text'}>
    <MaterialIcons name={icon} size={20} color={C.muted} />
    <View style={{ flex: 1 }}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, onPress && { color: C.blueText }]}>{value}</Text>
    </View>
  </TouchableOpacity>
);

const EmployerProfileScreen = () => {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const result = await ProfileService.getProfile(user.uid);
      if (result.success) setProfile(result.data);
      else Alert.alert('Error', result.error || 'Could not load company profile');
    } catch {
      Alert.alert('Error', 'Could not load company profile');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusReload(loadProfile, [loadProfile]);

  const open = (url, name) => openExternalLink(url).catch(() => Alert.alert('Error', `Could not open ${name}`));

  if (loading) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading profile...</Text>
        </View>
      </RoleGuard>
    );
  }

  const social = [
    { key: 'linkedIn', name: 'LinkedIn', icon: 'linkedin', color: '#0077B5' },
    { key: 'twitter', name: 'Twitter', icon: 'twitter', color: '#1DA1F2' },
    { key: 'facebook', name: 'Facebook', icon: 'facebook', color: '#1877F2' },
  ].filter((x) => profile?.[x.key]);

  const hasDetails = profile?.companySize || profile?.foundedYear || profile?.website;
  const hasContact = profile?.contactPerson || profile?.phone || profile?.address;

  const about = (
    <View style={s.col}>
      <Card title="About" icon="business">
        <Text style={s.body}>{profile?.companyDescription || 'No company description yet.'}</Text>
      </Card>
      {profile?.companyCulture?.length > 0 && (
        <Card title="Culture" icon="favorite-border">
          <View style={s.tags}>
            {profile.companyCulture.map((c, i) => (
              <View key={i} style={s.tag}>
                <Text style={s.tagText}>{c}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}
    </View>
  );

  const details = (
    <View style={s.col}>
      {hasDetails && (
        <Card title="Company details" icon="info-outline">
          {!!profile.companySize && <InfoRow icon="people" label="Size" value={profile.companySize} />}
          {!!profile.foundedYear && <InfoRow icon="calendar-today" label="Founded" value={String(profile.foundedYear)} />}
          {!!profile.website && (
            <InfoRow icon="language" label="Website" value="Visit website" onPress={() => open(profile.website, 'website')} />
          )}
        </Card>
      )}
      {hasContact && (
        <Card title="Contact" icon="contact-mail">
          {!!profile.contactPerson && <InfoRow icon="person-outline" label="Contact person" value={profile.contactPerson} />}
          {!!profile.phone && <InfoRow icon="phone" label="Phone" value={profile.phone} />}
          {!!profile.address && <InfoRow icon="location-on" label="Address" value={profile.address} />}
        </Card>
      )}
      {social.length > 0 && (
        <Card title="Social media" icon="share">
          <View style={s.tags}>
            {social.map((x) => (
              <TouchableOpacity key={x.key} style={s.socialBtn} onPress={() => open(profile[x.key], x.name)}>
                <FontAwesome5 name={x.icon} size={18} color={x.color} />
                <Text style={s.socialText}>{x.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      )}
    </View>
  );

  return (
    <RoleGuard requiredRole="employer">
      <ScrollView style={s.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={[s.content, { paddingHorizontal: isWide ? 28 : 20 }]}>
          <View style={s.hero}>
            <View style={s.heroTop}>
              <ProfileAvatar uri={profile?.companyLogo} kind="company" size={72} style={s.logo} />
              <View style={{ flex: 1 }}>
                <Text style={s.company} numberOfLines={2}>{profile?.companyName || 'Your Company Name'}</Text>
                <Text style={s.email} numberOfLines={1}>{user?.email}</Text>
                {!!profile?.industry && (
                  <View style={s.industry}>
                    <Text style={s.industryText}>{profile.industry}</Text>
                  </View>
                )}
              </View>
            </View>
            <TouchableOpacity
              style={[s.editBtn, isWide && { alignSelf: 'flex-start', paddingHorizontal: 28 }]}
              onPress={() => router.push('/(main)/employer/edit-profile')}
            >
              <MaterialIcons name="edit" size={18} color={C.navy} />
              <Text style={s.editText}>Edit profile</Text>
            </TouchableOpacity>
          </View>

          <View style={[s.body2, { flexDirection: isWide ? 'row' : 'column' }]}>
            {isWide ? (
              <>
                <View style={{ flex: 3 }}>{about}</View>
                <View style={{ flex: 2 }}>{details}</View>
              </>
            ) : (
              <>
                {about}
                {details}
              </>
            )}
          </View>
        </View>
      </ScrollView>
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
  content: { width: '100%', maxWidth: 1000, alignSelf: 'center', paddingTop: 52 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  centerText: { marginTop: 14, fontSize: 15, color: C.muted },

  hero: { backgroundColor: C.navy, borderRadius: 28, padding: 20 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  logo: { width: 72, height: 72, borderRadius: 22, borderWidth: 3, borderColor: C.navySoft },
  company: { fontSize: 22, fontWeight: '800', color: '#fff' },
  email: { fontSize: 13, color: C.onNavyMuted, marginTop: 2 },
  industry: { alignSelf: 'flex-start', backgroundColor: C.navySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, marginTop: 8 },
  industryText: { fontSize: 12, fontWeight: '700', color: '#BFDBFE' },
  editBtn: {
    marginTop: 18, minHeight: 48, borderRadius: 16, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  editText: { fontSize: 14, fontWeight: '800', color: C.navy },

  body2: { gap: 16, marginTop: 16, alignItems: 'stretch' },
  col: { gap: 16 },
  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, ...shadow },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  cardIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: C.blueTint, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  body: { fontSize: 14, lineHeight: 22, color: C.ink },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 6 },
  infoLabel: { fontSize: 12, color: C.muted },
  infoValue: { fontSize: 14, fontWeight: '600', color: C.ink, marginTop: 1 },

  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: C.blueTint, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 },
  tagText: { fontSize: 12, fontWeight: '700', color: C.blueText },
  socialBtn: {
    minHeight: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line,
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff',
  },
  socialText: { fontSize: 13, fontWeight: '700', color: C.ink },
});

export default EmployerProfileScreen;