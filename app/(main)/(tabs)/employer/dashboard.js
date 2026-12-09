// app/(main)/employer/dashboard.js
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  RefreshControl,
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
import { JobService } from '../../../../src/services/jobService';
import { messageService } from '../../../../src/services/messageService';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  navySoft: '#1E3A5F',
  navyTile: '#17325A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#E2E8F0',
  onNavyMuted: '#B6C6D8',
  seg: { new: '#60A5FA', reviewed: '#2DD4BF', interview: '#FBBF24' },
};

const COLUMNS = [
  { key: 'pending', label: 'New', color: C.seg.new },
  { key: 'reviewed', label: 'Reviewed', color: C.seg.reviewed },
  { key: 'interview', label: 'Interview', color: C.seg.interview },
];

const toDate = (v) => {
  if (!v) return null;
  const d = v?.toDate ? v.toDate() : new Date(v);
  return isNaN(d.getTime()) ? null : d;
};
const timeAgo = (v) => {
  const d = toDate(v);
  if (!d) return 'Recently';
  const h = Math.floor((Date.now() - d.getTime()) / 36e5);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};
const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

/* ---------- Presentational pieces ---------- */

const Hero = ({ companyName, logo, stats }) => {
  const { pending, reviewed, interview } = stats.pipeline;
  const segs = [
    { n: pending, c: C.seg.new },
    { n: reviewed, c: C.seg.reviewed },
    { n: interview, c: C.seg.interview },
  ].filter((x) => x.n > 0);
  const tiles = [
    ['Applications', stats.applications, '#fff'],
    ['Active jobs', stats.jobs, '#fff'],
    ['Interviews', stats.interviews, C.seg.interview],
  ];

  return (
    <View style={s.hero}>
      <View style={s.heroInner}>
        <View style={s.header}>
          <TouchableOpacity
            onPress={() => router.push('/(main)/employer/profile')}
            accessibilityLabel="Open company profile"
          >
            <ProfileAvatar uri={logo} kind="company" size={48} style={s.logo} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.welcome}>Welcome back</Text>
            <Text style={s.company} numberOfLines={1}>{companyName}</Text>
          </View>
          <TouchableOpacity
            style={s.iconBtnDark}
            onPress={() => router.push('/(main)/employer/message')}
            accessibilityLabel="Messages"
          >
            <MaterialIcons name="chat-bubble-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={s.statRow}>
          {tiles.map(([l, n, c]) => (
            <View key={l} style={s.statTile}>
              <Text style={[s.statNum, { color: c }]}>{n}</Text>
              <Text style={s.statLabel}>{l}</Text>
            </View>
          ))}
        </View>

        <View style={s.pipeline} accessibilityLabel="Applications by stage">
          {segs.length > 0 ? (
            segs.map((seg, i) => <View key={i} style={{ flex: seg.n, backgroundColor: seg.c, borderRadius: 4 }} />)
          ) : (
            <View style={{ flex: 1, backgroundColor: C.navySoft, borderRadius: 4 }} />
          )}
        </View>
      </View>
    </View>
  );
};

const QuickActions = () => {
  const actions = [
    { t: 'Manage jobs', i: 'work-outline', p: '/(main)/employer/jobs' },
    { t: 'Candidates', i: 'people-outline', p: '/(main)/employer/candidates' },
    { t: 'Messages', i: 'chat-bubble-outline', p: '/(main)/employer/message' },
    { t: 'Company', i: 'business', p: '/(main)/employer/profile' },
  ];
  return (
    <View style={s.qaRow}>
      {actions.map((a) => (
        <TouchableOpacity key={a.t} style={s.qa} onPress={() => router.push(a.p)} accessibilityLabel={a.t}>
          <View style={s.qaIcon}>
            <MaterialIcons name={a.i} size={24} color={C.blueText} />
          </View>
          <Text style={s.qaText}>{a.t}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const CandidateCard = ({ a, onMessage }) => (
  <TouchableOpacity
    style={s.candidate}
    activeOpacity={0.85}
    onPress={() =>
      router.push({ pathname: '/(main)/employer/application-details', params: { applicationId: a.id } })
    }
  >
    <View style={s.candidateTop}>
      <View style={s.avatarRound}><Text style={s.avatarText}>{initials(a.name)}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowName} numberOfLines={1}>{a.name}</Text>
        <Text style={s.rowSub} numberOfLines={1}>{a.position}</Text>
      </View>
    </View>
    <View style={s.candidateBottom}>
      <Text style={s.rowSub}>{a.ago}</Text>
      <TouchableOpacity
        style={s.iconBtnSm}
        onPress={() => onMessage(a.applicantId)}
        accessibilityLabel={`Message ${a.name}`}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        <MaterialIcons name="chat-bubble-outline" size={18} color={C.blueText} />
      </TouchableOpacity>
    </View>
  </TouchableOpacity>
);

const Pipeline = ({ applications, pipeline, isWide, pad, onMessage }) => (
  <View>
    <View style={s.cardHeader}>
      <Text style={s.sectionTitle}>Candidate pipeline</Text>
      <TouchableOpacity style={s.linkBtn} onPress={() => router.push('/(main)/employer/candidates')}>
        <Text style={s.linkText}>View all</Text>
      </TouchableOpacity>
    </View>
    {applications.length === 0 ? (
      <View style={[s.card, s.empty]}>
        <MaterialIcons name="description" size={40} color="#CBD5E1" />
        <Text style={s.emptyTitle}>No applications yet</Text>
        <Text style={s.emptySub}>Applications will appear here when candidates apply to your jobs.</Text>
      </View>
    ) : (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -pad }}
        contentContainerStyle={{ paddingHorizontal: pad, gap: 12 }}
      >
        {COLUMNS.map((col) => {
          const items = applications.filter((a) => a.status === col.key).slice(0, 3);
          return (
            <View key={col.key} style={[s.column, isWide && { width: 300 }]}>
              <View style={s.columnHead}>
                <Text style={s.columnTitle}>{col.label}</Text>
                <View style={[s.countPill, { backgroundColor: col.color }]}>
                  <Text style={s.countText}>{pipeline[col.key]}</Text>
                </View>
              </View>
              {items.length === 0 ? (
                <Text style={[s.rowSub, { padding: 8 }]}>Nobody here yet</Text>
              ) : (
                items.map((a) => <CandidateCard key={a.id} a={a} onMessage={onMessage} />)
              )}
            </View>
          );
        })}
      </ScrollView>
    )}
  </View>
);

const JobsCard = ({ items }) => (
  <View style={s.card}>
    <View style={s.cardHeader}>
      <Text style={s.cardTitle}>Your jobs</Text>
      <TouchableOpacity style={s.linkBtn} onPress={() => router.push('/(main)/employer/jobs')}>
        <Text style={s.linkText}>Manage</Text>
      </TouchableOpacity>
    </View>
    {items.length === 0 ? (
      <View style={s.empty}>
        <MaterialIcons name="work-outline" size={40} color="#CBD5E1" />
        <Text style={s.emptyTitle}>No jobs posted</Text>
        <Text style={s.emptySub}>Post your first job to start receiving applications.</Text>
      </View>
    ) : (
      items.map((j, idx) => (
        <TouchableOpacity
          key={j.id}
          style={[s.row, idx === 0 && { borderTopWidth: 0 }]}
          onPress={() => router.push('/(main)/employer/jobs')}
        >
          <View style={s.avatar}>
            <MaterialIcons name="work-outline" size={20} color={C.blueText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.rowName} numberOfLines={1}>{j.title}</Text>
            <Text style={s.rowSub} numberOfLines={1}>
              {j.count} {j.count === 1 ? 'applicant' : 'applicants'} · Posted {j.ago}
            </Text>
          </View>
          <View style={s.openPill}><Text style={s.openPillText}>Open</Text></View>
        </TouchableOpacity>
      ))
    )}
  </View>
);

const Interviews = ({ items, onMessage }) =>
  items.length === 0 ? null : (
    <View style={s.card}>
      <Text style={s.cardTitle}>Upcoming interviews</Text>
      {items.map((i) => {
        const d = toDate(i.date);
        return (
          <View key={i.id} style={s.interviewRow}>
            <View style={s.dateBlock}>
              <Text style={s.dateMonth}>
                {d ? d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase() : '—'}
              </Text>
              <Text style={s.dateDay}>{d ? d.getDate() : '—'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.rowName} numberOfLines={1}>{i.candidate}</Text>
              <Text style={s.rowSub} numberOfLines={1}>{i.position} · {i.type}</Text>
            </View>
            <TouchableOpacity
              style={s.iconBtnSm}
              onPress={() => onMessage(i.applicantId)}
              accessibilityLabel={`Message ${i.candidate}`}
            >
              <MaterialIcons name="chat-bubble-outline" size={20} color={C.blueText} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );

/* ---------- Screen ---------- */

const EmployerDashboard = () => {
  const { user, userData } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const pad = isWide ? 32 : 20;

  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    jobs: 0,
    applications: 0,
    interviews: 0,
    pipeline: { pending: 0, reviewed: 0, interview: 0, total: 0 },
  });
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [jobList, setJobList] = useState([]);

  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (loaded) {
      Animated.timing(fade, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }
  }, [loaded]);

  useFocusReload(() => {
    if (user) loadDashboardData();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDashboardData();
    } finally {
      setRefreshing(false);
    }
  };

  const loadDashboardData = async () => {
    if (!user) {
      setLoaded(true);
      return;
    }
    try {
      const jobsResult = await JobService.getEmployerJobs(user.uid);
      if (jobsResult.success) {
        const jobs = jobsResult.data || [];
        const results = await Promise.all(jobs.map((j) => JobService.getJobApplications(j.id)));
        const all = results
          .flatMap((r, idx) =>
            r.success
              ? (r.data || []).map((app) => ({ ...app, jobTitle: jobs[idx].title, jobId: jobs[idx].id }))
              : []
          )
          .sort((a, b) => (toDate(b.appliedAt) || 0) - (toDate(a.appliedAt) || 0));

        const count = (st) => all.filter((a) => a.status === st).length;
        const pending = all.filter((a) => !a.status || a.status === 'pending').length;
        const reviewed = count('reviewed');
        const interview = count('interview');

        setStats({
          jobs: jobs.length,
          applications: all.length,
          interviews: interview,
          pipeline: { pending, reviewed, interview, total: all.length },
        });

        setJobList(
          jobs.slice(0, 3).map((j, idx) => ({
            id: j.id,
            title: j.title,
            count: (results[idx]?.success ? results[idx].data || [] : []).length,
            ago: timeAgo(j.postedAt || j.createdAt),
          }))
        );

        setApplications(
          all.slice(0, 60).map((a) => ({
            id: a.id,
            applicantId: a.applicantId || a.userId,
            name: a.applicantName || 'Anonymous',
            position: a.jobTitle,
            status: a.status || 'pending',
            ago: timeAgo(a.appliedAt),
          }))
        );

        setInterviews(
          all
            .filter((a) => a.status === 'interview')
            .slice(0, 3)
            .map((a) => ({
              id: a.id,
              applicantId: a.applicantId || a.userId,
              candidate: a.applicantName || 'Anonymous',
              position: a.jobTitle,
              type: a.interviewType || 'Video call',
              date: a.interviewDate,
            }))
        );
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoaded(true);
    }
  };

  const handleMessageCandidate = async (applicantId) => {
    if (!user || !applicantId) return;
    try {
      const result = await messageService.createConversation(user.uid, applicantId);
      if (result.success) {
        router.push({ pathname: '/(main)/employer/message', params: { conversationId: result.id } });
      } else {
        Alert.alert('Error', result.error || 'Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      Alert.alert('Error', 'Failed to start conversation');
    }
  };

  if (!loaded) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.loading}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.loadingText}>Loading your dashboard...</Text>
        </View>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard requiredRole="employer">
      <View style={s.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          <Animated.View style={{ opacity: fade }}>
            <Hero
              companyName={userData?.companyName || 'Your Company'}
              logo={userData?.companyLogo}
              stats={stats}
            />

            <View style={[s.body, { paddingHorizontal: pad }]}>
              <QuickActions />
              <Pipeline
                applications={applications}
                pipeline={stats.pipeline}
                isWide={isWide}
                pad={pad}
                onMessage={handleMessageCandidate}
              />
              <View style={[s.cols, { flexDirection: isWide ? 'row' : 'column' }]}>
                <View style={{ flex: isWide ? 3 : undefined, width: isWide ? undefined : '100%' }}>
                  <JobsCard items={jobList} />
                </View>
                <View style={{ flex: isWide ? 2 : undefined, width: isWide ? undefined : '100%' }}>
                  <Interviews items={interviews} onMessage={handleMessageCandidate} />
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        <TouchableOpacity
          style={s.fab}
          onPress={() => router.push('/(main)/employer/post-job')}
          activeOpacity={0.9}
          accessibilityLabel="Post a job"
        >
          <MaterialIcons name="add" size={20} color="#fff" />
          <Text style={s.fabText}>Post a job</Text>
        </TouchableOpacity>
      </View>
    </RoleGuard>
  );
};

const shadow = {
  shadowColor: '#0B1F3A',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.07,
  shadowRadius: 14,
  elevation: 2,
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
  loadingText: { marginTop: 16, fontSize: 15, color: C.muted },
  body: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingTop: 20, gap: 20 },
  cols: { gap: 16, alignItems: 'flex-start' },

  hero: {
    backgroundColor: C.navy,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingTop: 56,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  heroInner: { width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 48, height: 48, borderRadius: 14 },
  welcome: { fontSize: 13, color: C.onNavyMuted },
  company: { fontSize: 22, fontWeight: '800', color: '#fff' },
  iconBtnDark: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: C.navySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  statRow: { flexDirection: 'row', gap: 8 },
  statTile: { flex: 1, backgroundColor: C.navyTile, borderRadius: 16, padding: 12 },
  statNum: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: C.onNavyMuted, marginTop: 2 },
  pipeline: { flexDirection: 'row', height: 8, gap: 3, borderRadius: 4, overflow: 'hidden' },

  qaRow: { flexDirection: 'row', gap: 8 },
  qa: { flex: 1, alignItems: 'center', gap: 8, minHeight: 44 },
  qaIcon: {
    width: 56, height: 56, borderRadius: 20, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center', ...shadow,
  },
  qaText: { fontSize: 12, fontWeight: '700', color: C.ink, textAlign: 'center' },

  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.ink },
  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, ...shadow },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  linkBtn: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 13, fontWeight: '700', color: C.blueText },

  column: { width: 230, backgroundColor: C.line, borderRadius: 22, padding: 12, gap: 8, alignSelf: 'flex-start' },
  columnHead: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 4, paddingBottom: 2,
  },
  columnTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  countPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  countText: { fontSize: 11, fontWeight: '800', color: C.navy },
  candidate: { backgroundColor: C.card, borderRadius: 16, padding: 12, gap: 8 },
  candidateTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  candidateBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatarRound: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#EEF2F6',
  },
  avatar: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700', color: C.blueText },
  rowName: { fontSize: 14, fontWeight: '700', color: C.ink },
  rowSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  openPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: '#D8F5E7' },
  openPillText: { fontSize: 11, fontWeight: '700', color: '#047857' },
  iconBtnSm: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },

  interviewRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 14 },
  dateBlock: { width: 56, borderRadius: 16, backgroundColor: C.navy, alignItems: 'center', paddingVertical: 8 },
  dateMonth: { fontSize: 11, color: C.onNavyMuted },
  dateDay: { fontSize: 22, fontWeight: '800', color: '#fff' },

  empty: { alignItems: 'center', paddingVertical: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.muted, marginTop: 12 },
  emptySub: { fontSize: 13, color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 19, paddingHorizontal: 20 },

  fab: {
    position: 'absolute', right: 20, bottom: 24, minHeight: 52, paddingHorizontal: 22,
    borderRadius: 26, backgroundColor: C.blue, flexDirection: 'row', alignItems: 'center', gap: 8,
    shadowColor: C.blue, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 20, elevation: 6,
  },
  fabText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});

export default EmployerDashboard;