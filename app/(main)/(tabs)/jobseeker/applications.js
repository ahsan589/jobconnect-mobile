// app/(main)/jobseeker/applications.js
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import RoleGuard from '../../../../src/components/RoleGuard';
import { useAuth } from '../../../../src/contexts/AuthContext';
import { useFocusReload } from '../../../../src/hooks/useFocusReload';
import { JobService } from '../../../../src/services/jobService';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  blueDeep: '#1E3A8A',
  ink: '#0B1F3A',
  muted: '#475569',
  hint: '#64748B',
  line: '#E2E8F0',
  green: '#047857',
  danger: '#B91C1C',
  dangerTint: '#FEE2E2',
};

const STATUS = {
  pending: { label: 'Applied', bg: '#E3EEFF', fg: '#1D4ED8' },
  reviewed: { label: 'Reviewed', bg: '#D8F5E7', fg: '#047857' },
  interview: { label: 'Interview', bg: '#FFF0CC', fg: '#92400E' },
  accepted: { label: 'Offer', bg: '#047857', fg: '#FFFFFF' },
  rejected: { label: 'Not selected', bg: '#E2E8F0', fg: '#475569' },
};
const statusOf = (s) => STATUS[s] || STATUS.pending;

// 0 = applied, 1 = reviewed, 2 = decision stage
const progressOf = (status) => (status === 'reviewed' ? 1 : !status || status === 'pending' ? 0 : 2);

const ACTIVE = ['pending', 'reviewed', 'interview'];
const isActive = (a) => !a.status || ACTIVE.includes(a.status);

const toDate = (v) => {
  if (!v) return null;
  const d = v?.toDate ? v.toDate() : new Date(v);
  return isNaN(d.getTime()) ? null : d;
};
const timeAgo = (v) => {
  const d = toDate(v);
  if (!d) return 'recently';
  const h = Math.floor((Date.now() - d.getTime()) / 36e5);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 35) return `${Math.floor(days / 7)}w ago`;
  return d.toLocaleDateString();
};
const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'interview', label: 'Interview' },
];

/* ---------- Pieces ---------- */

const StepTrack = ({ status }) => {
  const progress = progressOf(status);
  const steps = ['Applied', 'Reviewed', 'Decision'];
  const dot = (i) => {
    const done = i <= progress;
    const isDecision = i === 2;
    let bg = done ? C.blue : C.line;
    let icon = done ? 'check' : null;
    if (isDecision && status === 'rejected') {
      bg = C.hint;
      icon = 'remove';
    } else if (isDecision && status === 'accepted') {
      bg = C.green;
    }
    return (
      <View key={`dot-${i}`} style={[s.stepDot, { backgroundColor: bg }]}>
        {icon && <MaterialIcons name={icon} size={13} color="#fff" />}
      </View>
    );
  };
  return (
    <View
      style={s.track}
      accessible
      accessibilityLabel={`Application progress: step ${progress + 1} of 3`}
    >
      <View style={s.stepRow}>
        {dot(0)}
        <View style={[s.stepLine, progress > 0 && s.stepLineDone]} />
        {dot(1)}
        <View style={[s.stepLine, progress > 1 && s.stepLineDone]} />
        {dot(2)}
      </View>
      <View style={s.stepLabels}>
        {steps.map((label, i) => (
          <Text key={label} style={[s.stepLabel, i <= progress && s.stepLabelDone]}>{label}</Text>
        ))}
      </View>
    </View>
  );
};

const ApplicationCard = ({ item, onWithdraw }) => {
  const st = statusOf(item.status);
  const hasResume = !!item.resumeUrl;

  const openResume = () => {
    if (!hasResume) {
      Alert.alert('No resume', 'No resume is available to download for this application.');
      return;
    }
    Linking.openURL(item.resumeUrl).catch(() => Alert.alert('Error', 'Could not open the resume'));
  };

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={s.avatar}><Text style={s.avatarText}>{initials(item.companyName)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.jobTitle} numberOfLines={1}>{item.jobTitle || 'Untitled position'}</Text>
          <Text style={s.jobSub} numberOfLines={1}>
            {item.companyName || 'Unknown company'} · Applied {timeAgo(item.appliedAt)}
          </Text>
        </View>
        <View style={[s.pill, { backgroundColor: st.bg }]}>
          <Text style={[s.pillText, { color: st.fg }]}>{st.label}</Text>
        </View>
      </View>

      <StepTrack status={item.status} />

      {!!item.coverLetter && (
        <View style={s.coverBox}>
          <Text style={s.coverLabel}>Cover letter</Text>
          <Text style={s.coverText} numberOfLines={2}>{item.coverLetter}</Text>
        </View>
      )}

      <View style={s.actions}>
        <TouchableOpacity
          style={s.viewBtn}
          onPress={() =>
            router.push({ pathname: '/(main)/jobseeker/job-details', params: { jobId: item.jobId } })
          }
        >
          <MaterialIcons name="visibility" size={18} color="#fff" />
          <Text style={s.viewBtnText}>View job</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.iconBtn, { backgroundColor: C.blueTint }, !hasResume && { opacity: 0.5 }]}
          onPress={openResume}
          accessibilityLabel={hasResume ? 'Download resume' : 'No resume available'}
        >
          <MaterialIcons name="file-download" size={20} color={C.blueText} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.iconBtn, { backgroundColor: C.dangerTint }]}
          onPress={() => onWithdraw(item)}
          accessibilityLabel="Withdraw application"
        >
          <MaterialIcons name="delete-outline" size={20} color={C.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

/* ---------- Screen ---------- */

const JobSeekerApplications = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    if (loaded) {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]).start();
    }
  }, [loaded]);

  useFocusReload(() => {
    if (user) loadApplications();
  }, [user]);

  const loadApplications = async () => {
    if (!user) {
      setLoaded(true);
      return;
    }
    try {
      const result = await JobService.getUserApplications(user.uid);
      if (result.success) {
        setApplications(result.data || []);
      } else {
        console.error('Error loading applications:', result.error);
        Alert.alert('Error', result.error || 'Failed to load applications');
      }
    } catch (error) {
      console.error('Exception loading applications:', error);
      Alert.alert('Error', 'An unexpected error occurred while loading applications');
    } finally {
      setLoaded(true);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadApplications();
    } finally {
      setRefreshing(false);
    }
  };

  const counts = useMemo(
    () => ({
      all: applications.length,
      active: applications.filter(isActive).length,
      interview: applications.filter((a) => a.status === 'interview').length,
    }),
    [applications]
  );

  const visible = useMemo(
    () =>
      applications.filter((a) => {
        if (filter === 'active') return isActive(a);
        if (filter === 'interview') return a.status === 'interview';
        return true;
      }),
    [applications, filter]
  );

  const confirmWithdraw = (application) => {
    Alert.alert(
      'Withdraw application',
      `Are you sure you want to withdraw your application for "${application.jobTitle}" at ${application.companyName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await JobService.withdrawApplication(application.id, application.jobId);
              if (result.success) {
                Alert.alert('Success', 'Application withdrawn successfully');
                loadApplications();
              } else {
                Alert.alert('Error', result.error || 'Failed to withdraw application');
              }
            } catch (error) {
              Alert.alert('Error', 'An unexpected error occurred');
            }
          },
        },
      ]
    );
  };

  if (!loaded) {
    return (
      <RoleGuard requiredRole="jobseeker">
        <View style={s.loading}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.loadingText}>Loading your applications...</Text>
        </View>
      </RoleGuard>
    );
  }

  const header = (
    <View>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Applications</Text>
          <Text style={s.subtitle}>Track where each application stands</Text>
        </View>
        <View style={s.countTile}>
          <Text style={s.countValue}>{counts.all}</Text>
          <Text style={s.countLabel}>total</Text>
        </View>
      </View>
      <View style={s.segmented}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[s.segBtn, filter === f.key && s.segBtnActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[s.segText, filter === f.key && s.segTextActive]}>
              {f.label} {counts[f.key]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const hasAny = applications.length > 0;

  return (
    <RoleGuard requiredRole="jobseeker">
      <Animated.View style={[s.container, { opacity: fade, transform: [{ translateY: slide }] }]}>
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ApplicationCard item={item} onWithdraw={confirmWithdraw} />}
          ListHeaderComponent={header}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.blue]} tintColor={C.blue} />
          }
          ListEmptyComponent={
            <View style={s.empty}>
              <MaterialIcons name={hasAny ? 'filter-list' : 'work-outline'} size={44} color="#CBD5E1" />
              <Text style={s.emptyTitle}>{hasAny ? 'No applications in this filter' : 'No applications yet'}</Text>
              <Text style={s.emptySub}>
                {hasAny
                  ? 'Choose another filter to see your applications.'
                  : 'Apply to jobs that match your skills and they will show up here.'}
              </Text>
              <TouchableOpacity
                style={s.emptyBtn}
                onPress={() => (hasAny ? setFilter('all') : router.push('/(main)/jobseeker/jobs'))}
              >
                <MaterialIcons name={hasAny ? 'list' : 'search'} size={20} color="#fff" />
                <Text style={s.emptyBtnText}>{hasAny ? 'Show all applications' : 'Find jobs'}</Text>
              </TouchableOpacity>
            </View>
          }
        />
      </Animated.View>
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
  list: { width: '100%', maxWidth: 800, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 14 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
  loadingText: { marginTop: 16, fontSize: 16, color: C.muted },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: C.ink },
  subtitle: { fontSize: 13, color: C.muted, marginTop: 2 },
  countTile: {
    minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.blueTint,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  countValue: { fontSize: 20, fontWeight: '800', color: C.blueDeep },
  countLabel: { fontSize: 12, color: C.blueDeep },

  segmented: {
    flexDirection: 'row', backgroundColor: C.line, borderRadius: 22, padding: 4,
    marginTop: 16, marginBottom: 2, gap: 4, alignSelf: 'flex-start',
  },
  segBtn: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center' },
  segBtnActive: { backgroundColor: C.navy },
  segText: { fontSize: 13, fontWeight: '700', color: C.muted },
  segTextActive: { color: '#fff' },

  card: { backgroundColor: C.card, borderRadius: 24, padding: 16, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: C.blueText },
  jobTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  jobSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  pillText: { fontSize: 11, fontWeight: '700' },

  track: { marginTop: 16 },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepLine: { flex: 1, height: 3, backgroundColor: C.line },
  stepLineDone: { backgroundColor: C.blue },
  stepLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  stepLabel: { fontSize: 11, color: C.hint },
  stepLabelDone: { color: C.ink, fontWeight: '700' },

  coverBox: { backgroundColor: C.bg, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, marginTop: 14 },
  coverLabel: { fontSize: 12, fontWeight: '700', color: C.muted },
  coverText: { fontSize: 13, color: C.muted, lineHeight: 19, marginTop: 3 },

  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  viewBtn: {
    flex: 1, minHeight: 44, borderRadius: 14, backgroundColor: C.navy,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  viewBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  iconBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },

  empty: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.muted, marginTop: 14, textAlign: 'center' },
  emptySub: { fontSize: 13, color: C.hint, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  emptyBtn: {
    marginTop: 20, minHeight: 48, paddingHorizontal: 22, borderRadius: 16, backgroundColor: C.navy,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  emptyBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
});

export default JobSeekerApplications;