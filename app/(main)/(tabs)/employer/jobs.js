// app/(main)/employer/jobs.js
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
  muted: '#64748B',
  line: '#E2E8F0',
};

const STATUS = {
  active: { label: 'Active', bg: '#D1FAE5', fg: '#065F46' },
  paused: { label: 'Paused', bg: '#FEF3C7', fg: '#92400E' },
  closed: { label: 'Closed', bg: '#FEE2E2', fg: '#991B1B' },
  draft: { label: 'Draft', bg: '#E2E8F0', fg: '#475569' },
};

const Stat = ({ icon, value, label }) => (
  <View style={s.stat}>
    <MaterialIcons name={icon} size={16} color={C.blueText} />
    <Text style={s.statValue}>{value}</Text>
    <Text style={s.statLabel}>{label}</Text>
  </View>
);

const JobCard = ({ item, onApps, onEdit, onDelete }) => {
  const st = STATUS[item.status] || STATUS.active;
  const daysAgo = item.postedAt?.toDate
    ? Math.floor((Date.now() - item.postedAt.toDate().getTime()) / 864e5)
    : 0;

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.jobTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={s.locRow}>
            <MaterialIcons name="location-on" size={14} color={C.muted} />
            <Text style={s.loc} numberOfLines={1}>
              {item.location}
            </Text>
          </View>
        </View>
        <View style={[s.pill, { backgroundColor: st.bg }]}>
          <Text style={[s.pillText, { color: st.fg }]}>{st.label}</Text>
        </View>
      </View>

      <View style={s.stats}>
        <Stat
          icon="people-outline"
          value={item.applicationsCount || 0}
          label="Apps"
        />
        <View style={s.divider} />
        <Stat icon="visibility" value={item.views || 0} label="Views" />
        <View style={s.divider} />
        <Stat icon="schedule" value={daysAgo} label="Days" />
      </View>

      {!!item.description && (
        <Text style={s.desc} numberOfLines={2}>
          {item.description}
        </Text>
      )}

      <View style={s.actions}>
        <TouchableOpacity
          style={[s.btn, s.btnPrimary]}
          onPress={() => onApps(item.id)}
          activeOpacity={0.85}
        >
          <MaterialIcons name="people-alt" size={17} color="#fff" />
          <Text style={s.btnPrimaryText}>Applicants</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.btn}
          onPress={() => onEdit(item.id)}
          activeOpacity={0.85}
        >
          <MaterialIcons name="edit" size={17} color={C.ink} />
          <Text style={s.btnText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.btn, s.btnDanger]}
          onPress={() => onDelete(item.id, item.title)}
          activeOpacity={0.85}
        >
          <MaterialIcons name="delete-outline" size={18} color="#B91C1C" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const EmployerJobs = () => {
  const { user } = useAuth();
  const { width } = useWindowDimensions();

  const isTablet = width >= 600;
  const isDesktop = width >= 900;
  const cols = width >= 1100 ? 3 : width >= 768 ? 2 : 1;

  const [jobs, setJobs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  useFocusReload(() => {
    if (user) loadJobs();
  }, [user]);

  const loadJobs = async () => {
    if (!user) return;
    try {
      const result = await JobService.getEmployerJobs(user.uid);
      if (result.success) {
        setJobs(result.data || []);
      } else {
        Alert.alert('Error', result.error || 'Failed to load your jobs');
      }
    } catch (error) {
      console.error('Exception loading employer jobs:', error);
      Alert.alert('Error', 'An unexpected error occurred while loading jobs');
    } finally {
      setLoaded(true);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadJobs();
    } finally {
      setRefreshing(false);
    }
  };

  const handleDeleteJob = (jobId, jobTitle) => {
    Alert.alert(
      'Delete job post',
      `Are you sure you want to delete "${jobTitle}"? This cannot be undone and all applications will be lost.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await JobService.deleteJob(jobId);
              if (result.success) {
                setJobs((prev) => prev.filter((j) => j.id !== jobId));
              } else {
                Alert.alert('Error', `Failed to delete job: ${result.error}`);
              }
            } catch (error) {
              Alert.alert(
                'Error',
                `An unexpected error occurred: ${error.message}`
              );
            }
          },
        },
      ]
    );
  };

  const handleEdit = (jobId) =>
    router.push({
      pathname: '/(main)/employer/edit-job',
      params: { jobId },
    });

  const handleApps = (jobId) =>
    router.push({
      pathname: '/(main)/employer/candidates',
      params: { jobId },
    });

  const count = (st) => jobs.filter((j) => j.status === st).length;

  const tabs = [
    { key: 'all', label: `All ${jobs.length}` },
    { key: 'active', label: `Active ${count('active')}` },
    { key: 'closed', label: `Closed ${count('closed')}` },
  ];

  const visible = jobs.filter((j) => filter === 'all' || j.status === filter);

  const pad = isDesktop ? 32 : isTablet ? 24 : 16;

  const Header = (
    <View style={{ marginBottom: 12 }}>
      <View style={s.headRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.title}>My jobs</Text>
          <Text style={s.subtitle}>Manage your listings and applicants</Text>
        </View>
        <TouchableOpacity
          style={s.postBtn}
          onPress={() => router.push('/(main)/employer/post-job')}
          activeOpacity={0.85}
        >
          <MaterialIcons name="add" size={20} color={C.navy} />
          <Text style={s.postBtnText}>Post job</Text>
        </TouchableOpacity>
      </View>

      {jobs.length > 0 && (
        <View style={s.segmented}>
          {tabs.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[s.segBtn, filter === t.key && s.segActive]}
              onPress={() => setFilter(t.key)}
              activeOpacity={0.85}
            >
              <Text
                style={[s.segText, filter === t.key && s.segTextActive]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  if (!loaded) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading your job postings...</Text>
        </View>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard requiredRole="employer">
      <View style={s.container}>
        <FlatList
          key={cols}
          numColumns={cols}
          data={visible}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={{
                flex: 1 / cols,
                padding: cols > 1 ? 6 : 0,
              }}
            >
              <JobCard
                item={item}
                onApps={handleApps}
                onEdit={handleEdit}
                onDelete={handleDeleteJob}
              />
            </View>
          )}
          ListHeaderComponent={Header}
          contentContainerStyle={[
            s.list,
            {
              paddingHorizontal: pad,
              maxWidth: 1200,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={C.blue}
              colors={[C.blue]}
            />
          }
          ListEmptyComponent={
            <View style={s.empty}>
              <MaterialIcons name="work-outline" size={56} color="#CBD5E1" />
              <Text style={s.emptyTitle}>
                {jobs.length ? 'No jobs in this filter' : 'No job postings yet'}
              </Text>
              <Text style={s.emptySub}>
                {jobs.length
                  ? 'Select another tab to see your other listings.'
                  : 'Create your first job post to start attracting candidates.'}
              </Text>
              <TouchableOpacity
                style={s.emptyBtn}
                onPress={() =>
                  jobs.length
                    ? setFilter('all')
                    : router.push('/(main)/employer/post-job')
                }
                activeOpacity={0.85}
              >
                <Text style={s.emptyBtnText}>
                  {jobs.length ? 'Show all jobs' : 'Create first job post'}
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      </View>
    </RoleGuard>
  );
};

/* ---------- Styles ---------- */

const shadow = {
  shadowColor: '#0B1F3A',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 10,
  elevation: 2,
};

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  list: {
    paddingTop: 52,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg,
  },
  centerText: {
    marginTop: 14,
    fontSize: 15,
    color: C.muted,
  },

  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: C.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    color: C.muted,
    marginTop: 3,
  },
  postBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: C.blueTint,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  postBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: C.navy,
  },

  segmented: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: '#E2E8F0',
    borderRadius: 22,
    padding: 4,
    gap: 4,
    marginTop: 16,
  },
  segBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center',
  },
  segActive: {
    backgroundColor: C.navy,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.muted,
  },
  segTextActive: {
    color: '#fff',
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    ...shadow,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.ink,
    lineHeight: 22,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 5,
  },
  loc: {
    fontSize: 13,
    color: C.muted,
    flexShrink: 1,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },

  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg,
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 12,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: C.ink,
  },
  statLabel: {
    fontSize: 11,
    color: C.muted,
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: C.line,
  },

  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: C.muted,
    marginTop: 12,
  },

  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  btn: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.ink,
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: C.navy,
    borderColor: C.navy,
  },
  btnPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#fff',
  },
  btnDanger: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 12,
  },

  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.ink,
    marginTop: 14,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14,
    color: C.muted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  emptyBtn: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: 14,
    backgroundColor: C.navy,
    justifyContent: 'center',
  },
  emptyBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
});

export default EmployerJobs;
