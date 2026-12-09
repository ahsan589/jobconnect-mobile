// app/(main)/employer/candidates.js
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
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
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#E2E8F0',
};

const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'C';

/* ---------- Pieces ---------- */

const StatTile = ({ label, value, tint }) => (
  <View style={[s.tile, tint && { backgroundColor: C.blueTint }]}>
    <Text style={[s.tileLabel, tint && { color: '#1E3A8A' }]}>{label}</Text>
    <Text style={s.tileValue}>{value}</Text>
  </View>
);

const CandidateCard = ({ item, onToggleReview, onToggleShortlist }) => {
  const reviewed = item.status === 'reviewed';
  const applied = item.appliedAt?.toDate
    ? item.appliedAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Recently';

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{initials(item.applicantName)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>{item.applicantName || 'Candidate'}</Text>
          <Text style={s.sub} numberOfLines={1}>{item.applicantEmail || 'No email provided'}</Text>
        </View>
        <View style={[s.pill, { backgroundColor: reviewed ? '#D8F5E7' : '#FFF0CC' }]}>
          <Text style={[s.pillText, { color: reviewed ? '#047857' : '#92400E' }]}>
            {reviewed ? 'Reviewed' : 'Not reviewed'}
          </Text>
        </View>
      </View>

      <View style={s.jobBox}>
        <Text style={s.jobTitle} numberOfLines={1}>{item.jobTitle}</Text>
        <View style={s.metaRow}>
          <View style={s.meta}>
            <MaterialIcons name="location-on" size={14} color={C.muted} />
            <Text style={s.metaText}>{item.jobLocation || 'Remote'}</Text>
          </View>
          {!!item.salary && (
            <View style={s.meta}>
              <MaterialIcons name="payments" size={14} color={C.muted} />
              <Text style={s.metaText}>{item.salary}</Text>
            </View>
          )}
          <View style={s.meta}>
            <MaterialIcons name="access-time" size={14} color={C.muted} />
            <Text style={s.metaText}>Applied {applied}</Text>
          </View>
        </View>
      </View>

      <View style={s.actions}>
        <TouchableOpacity
          style={[s.btn, s.btnPrimary]}
          onPress={() =>
            router.push({ pathname: '/(main)/employer/application-details', params: { applicationId: item.id } })
          }
        >
          <Text style={s.btnPrimaryText}>View details</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.btn} onPress={() => onToggleReview(item)}>
          <MaterialIcons name={reviewed ? 'undo' : 'check-circle-outline'} size={16} color={C.ink} />
          <Text style={s.btnText}>{reviewed ? 'Unmark' : 'Reviewed'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.btn, item.shortlisted && { backgroundColor: C.blueTint, borderColor: C.blueTint }]}
          onPress={() => onToggleShortlist(item)}
          accessibilityLabel={item.shortlisted ? 'Remove from shortlist' : 'Shortlist'}
        >
          <MaterialIcons
            name={item.shortlisted ? 'star' : 'star-outline'}
            size={18}
            color={item.shortlisted ? C.blueText : C.ink}
          />
        </TouchableOpacity>
        {!!item.resumeUrl && (
          <TouchableOpacity
            style={s.btn}
            onPress={() => Linking.openURL(item.resumeUrl).catch(() => Alert.alert('Error', 'Could not open this resume'))}
            accessibilityLabel="Open resume"
          >
            <MaterialIcons name="description" size={18} color={C.ink} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

/* ---------- Screen ---------- */

const EmployerCandidates = () => {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const jobId = Array.isArray(params.jobId) ? params.jobId[0] : params.jobId;
  const { width } = useWindowDimensions();
  const cols = width >= 1100 ? 3 : width >= 768 ? 2 : 1;

  const [applications, setApplications] = useState([]);
  const [selectedJobTitle, setSelectedJobTitle] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  useFocusReload(() => {
    if (user) loadCandidates();
  }, [user, jobId]);

  const loadCandidates = async () => {
    if (!user) return;
    try {
      const jobsResult = await JobService.getEmployerJobs(user.uid);
      if (!jobsResult.success) {
        Alert.alert('Error', jobsResult.error || 'Failed to load your jobs');
        return;
      }
      const jobs = (jobsResult.data || []).filter((j) => !jobId || j.id === jobId);
      setSelectedJobTitle(jobId ? jobs[0]?.title || '' : '');

      const results = await Promise.all(jobs.map((j) => JobService.getJobApplications(j.id)));
      const all = results.flatMap((r, i) =>
        r.success
          ? (r.data || []).map((app) => ({
              ...app,
              jobTitle: jobs[i].title,
              companyName: jobs[i].company || 'Your Company',
              jobLocation: jobs[i].location,
              salary: jobs[i].salary,
            }))
          : []
      );
      setApplications(all);
    } catch (error) {
      console.error('Exception loading candidates:', error);
      Alert.alert('Error', 'An unexpected error occurred while loading candidates');
    } finally {
      setLoaded(true);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCandidates();
    setRefreshing(false);
  };

  const updateStatus = async (id, status) => {
    try {
      const result = await JobService.updateApplicationStatus(id, status);
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to update application status');
        return;
      }
      await loadCandidates();
    } catch (error) {
      Alert.alert('Error', 'Failed to update application status');
    }
  };

  const handleToggleReview = (item) => {
    const toReviewed = item.status !== 'reviewed';
    const name = item.applicantName || 'this candidate';
    Alert.alert(
      toReviewed ? 'Mark as reviewed' : 'Mark as not reviewed',
      `Mark ${name}'s application as ${toReviewed ? 'reviewed' : 'not reviewed'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => updateStatus(item.id, toReviewed ? 'reviewed' : 'pending') },
      ]
    );
  };

  const handleToggleShortlist = async (item) => {
    const shortlisted = !item.shortlisted;
    const result = await JobService.updateApplicationShortlist(item.id, shortlisted);
    if (!result.success) {
      Alert.alert('Error', result.error || 'Could not update shortlist');
      return;
    }
    setApplications((prev) => prev.map((a) => (a.id === item.id ? { ...a, shortlisted } : a)));
  };

  const reviewed = applications.filter((a) => a.status === 'reviewed').length;
  const notReviewed = applications.length - reviewed;
  const shortlistedCount = applications.filter((a) => a.shortlisted).length;

  const visible = applications.filter((a) => {
    if (filter === 'shortlisted') return Boolean(a.shortlisted);
    if (filter === 'new') return a.status !== 'reviewed';
    return true;
  });

  const tabs = [
    { key: 'all', label: `All ${applications.length}` },
    { key: 'new', label: `New ${notReviewed}` },
    { key: 'shortlisted', label: `Shortlisted ${shortlistedCount}` },
  ];

  const Header = (
    <View style={[s.content, { paddingHorizontal: cols > 1 ? 12 : 4 }]}>
      <Text style={s.title}>{selectedJobTitle ? 'Applicants' : 'Candidates'}</Text>
      <Text style={s.subtitle}>{selectedJobTitle || 'Review and manage candidate applications'}</Text>
      {applications.length > 0 && (
        <>
          <View style={s.tiles}>
            <StatTile label="Total" value={applications.length} />
            <StatTile label="Reviewed" value={reviewed} tint />
            <StatTile label="Not reviewed" value={notReviewed} />
          </View>
          <View style={s.segmented}>
            {tabs.map((t) => (
              <TouchableOpacity
                key={t.key}
                style={[s.segBtn, filter === t.key && s.segActive]}
                onPress={() => setFilter(t.key)}
              >
                <Text style={[s.segText, filter === t.key && s.segTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </View>
  );

  if (!loaded) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading applications...</Text>
        </View>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard requiredRole="employer">
      <View style={s.container} collapsable={false}>
        <FlatList
          key={cols}
          numColumns={cols}
          data={visible}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={{ flex: 1 / cols, padding: cols > 1 ? 6 : 0 }}>
              <CandidateCard item={item} onToggleReview={handleToggleReview} onToggleShortlist={handleToggleShortlist} />
            </View>
          )}
          ListHeaderComponent={Header}
          contentContainerStyle={[s.list, { paddingHorizontal: cols > 1 ? 22 : 20 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.blue} colors={[C.blue]} />}
          ListEmptyComponent={
            <View style={s.empty}>
              <MaterialIcons name="people-outline" size={56} color="#CBD5E1" />
              <Text style={s.emptyTitle}>
                {applications.length ? 'No applications in this filter' : 'No applications yet'}
              </Text>
              <Text style={s.emptySub}>
                {applications.length
                  ? 'Try another filter to see more candidates.'
                  : 'Applications appear here once candidates apply to your jobs.'}
              </Text>
              <TouchableOpacity
                style={s.emptyBtn}
                onPress={() => (applications.length ? setFilter('all') : router.push('/(main)/employer/jobs'))}
              >
                <Text style={s.emptyBtnText}>{applications.length ? 'Show all candidates' : 'View job postings'}</Text>
              </TouchableOpacity>
            </View>
          }
        />
      </View>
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
  list: { paddingTop: 56, paddingBottom: 40, width: '100%', maxWidth: 1200, alignSelf: 'center' },
  content: { marginBottom: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  centerText: { marginTop: 14, fontSize: 15, color: C.muted },

  title: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: C.muted, marginTop: 4 },
  tiles: { flexDirection: 'row', gap: 12, marginTop: 16 },
  tile: { flex: 1, backgroundColor: C.card, borderRadius: 20, padding: 14, ...shadow },
  tileLabel: { fontSize: 12, color: C.muted },
  tileValue: { fontSize: 28, fontWeight: '800', color: C.ink, marginTop: 2 },

  segmented: {
    flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: '#E2E8F0',
    borderRadius: 24, padding: 4, gap: 4, marginTop: 16,
  },
  segBtn: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center' },
  segActive: { backgroundColor: C.navy },
  segText: { fontSize: 13, fontWeight: '700', color: C.muted },
  segTextActive: { color: '#fff' },

  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, marginBottom: 12, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.blueTint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '800', color: C.blueText },
  name: { fontSize: 16, fontWeight: '800', color: C.ink },
  sub: { fontSize: 12, color: C.muted, marginTop: 2 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  pillText: { fontSize: 11, fontWeight: '700' },

  jobBox: { backgroundColor: C.bg, borderRadius: 16, padding: 12, marginTop: 14 },
  jobTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: C.muted },

  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  btn: {
    minHeight: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line,
    backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  btnText: { fontSize: 13, fontWeight: '700', color: C.ink },
  btnPrimary: { flexGrow: 1, backgroundColor: C.navy, borderColor: C.navy },
  btnPrimaryText: { fontSize: 13, fontWeight: '800', color: '#fff' },

  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 14, textAlign: 'center' },
  emptySub: { fontSize: 14, color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  emptyBtn: { marginTop: 20, minHeight: 48, paddingHorizontal: 22, borderRadius: 16, backgroundColor: C.navy, justifyContent: 'center' },
  emptyBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});

export default EmployerCandidates;