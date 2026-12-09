// app/(main)/jobseeker/dashboard.js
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
import { ProfileService } from '../../../../src/services/profileService';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  navySoft: '#1E3A5F',
  navyTile: '#17325A',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  blueInk: '#1E3A8A',
  ink: '#0B1F3A',
  muted: '#475569',
  line: '#E2E8F0',
  onNavyMuted: '#B6C6D8',
  seg: { new: '#60A5FA', reviewed: '#2DD4BF', interview: '#FBBF24' },
};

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

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'fulltime', label: 'Full-time' },
  { key: 'remote', label: 'Remote' },
];

const matchesFilter = (job, key) => {
  if (key === 'all') return true;
  const type = String(job.jobType || '').toLowerCase();
  const location = String(job.location || '').toLowerCase();
  if (key === 'fulltime') return type.includes('full');
  if (key === 'remote') return type.includes('remote') || location.includes('remote');
  return true;
};

const calcProfileStrength = (p) => {
  if (!p) return 0;
  const checks = [
    !!p.firstName,
    !!p.lastName,
    !!p.title,
    !!p.bio,
    p.skills?.length > 0,
    p.experience?.length > 0,
    p.education?.length > 0,
    !!p.profileImage,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};

const openJob = (id) =>
  router.push({ pathname: '/(main)/jobseeker/job-details', params: { jobId: id } });

/* ---------- Presentational pieces ---------- */

const Hero = ({ name, avatarUri, pipeline }) => {
  const { pending, reviewed, interview, total } = pipeline;
  const segs = [
    { n: pending, c: C.seg.new },
    { n: reviewed, c: C.seg.reviewed },
    { n: interview, c: C.seg.interview },
  ].filter((x) => x.n > 0);
  const tiles = [
    ['Applied', pending, C.seg.new],
    ['Reviewed', reviewed, C.seg.reviewed],
    ['Interview', interview, C.seg.interview],
  ];

  return (
    <View style={s.hero}>
      <View style={s.heroInner}>
        <View style={s.header}>
          <TouchableOpacity
            onPress={() => router.push('/(main)/jobseeker/profile')}
            accessibilityLabel="Open profile"
          >
            <ProfileAvatar uri={avatarUri} size={48} style={s.logo} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.welcome}>Welcome back</Text>
            <Text style={s.name} numberOfLines={1}>{name}</Text>
          </View>
          <TouchableOpacity
            style={s.iconBtnDark}
            onPress={() => router.push('/(main)/jobseeker/message')}
            accessibilityLabel="Messages"
          >
            <MaterialIcons name="chat-bubble-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={s.search}
          onPress={() => router.push('/(main)/jobseeker/jobs')}
          accessibilityLabel="Search jobs"
          activeOpacity={0.85}
        >
          <MaterialIcons name="search" size={20} color={C.muted} />
          <Text style={s.searchText}>Search jobs or companies</Text>
        </TouchableOpacity>

        <View style={s.heroRow}>
          <Text style={s.heroLabel}>Your applications</Text>
          <Text style={s.heroTotal}>{total} total</Text>
        </View>
        <View style={s.pipeline} accessibilityLabel="Applications by stage">
          {segs.length > 0 ? (
            segs.map((seg, i) => <View key={i} style={{ flex: seg.n, backgroundColor: seg.c, borderRadius: 4 }} />)
          ) : (
            <View style={{ flex: 1, backgroundColor: C.navySoft, borderRadius: 4 }} />
          )}
        </View>
        <View style={s.statRow}>
          {tiles.map(([l, n, c]) => (
            <View key={l} style={s.statTile}>
              <Text style={[s.statNum, { color: c }]}>{n}</Text>
              <Text style={s.statLabel}>{l}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const QuickActions = ({ compact }) => {
  const actions = [
    { t: 'Applications', i: 'description', p: '/(main)/jobseeker/applications' },
    { t: 'Messages', i: 'chat-bubble-outline', p: '/(main)/jobseeker/message' },
    { t: 'AI helper', i: 'smart-toy', p: '/(main)/jobseeker/chatbot' },
    { t: 'Resources', i: 'menu-book', p: '/(main)/jobseeker/resources' },
  ];
  return (
    <View style={s.qaRow}>
      {actions.map((a) => (
        <TouchableOpacity
          key={a.t}
          style={[s.qa, compact && s.qaCompact]}
          onPress={() => router.push(a.p)}
          accessibilityRole="button"
          accessibilityLabel={a.t}
        >
          <View style={s.qaIcon}>
            <MaterialIcons name={a.i} size={24} color={C.blueText} />
          </View>
          <Text style={s.qaText}>{a.t}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const ProfileCard = ({ strength }) => (
  <View style={[s.card, s.profileCard]}>
    <View style={{ flex: 1 }}>
      <View style={s.profileTop}>
        <Text style={s.profileTitle}>Profile strength</Text>
        <Text style={s.profilePct}>{strength}%</Text>
      </View>
      <View style={s.track} accessibilityLabel={`Profile ${strength}% complete`}>
        <View style={[s.trackFill, { width: `${strength}%` }]} />
      </View>
      {strength < 80 && <Text style={s.rowSub}>Add skills and a photo to stand out</Text>}
    </View>
    {strength < 80 && (
      <TouchableOpacity style={s.pillBtn} onPress={() => router.push('/(main)/jobseeker/edit-profile')}>
        <Text style={s.pillBtnText}>Finish</Text>
      </TouchableOpacity>
    )}
  </View>
);

const FeaturedCard = ({ job, dark, saved, onToggleSave, onApply }) => {
  const tags = [job.jobType, String(job.location || '').toLowerCase().includes('remote') ? 'Remote' : null]
    .filter(Boolean)
    .slice(0, 2);
  const fg = dark ? '#fff' : C.ink;
  const sub = dark ? C.onNavyMuted : C.blueInk;
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[s.feat, { backgroundColor: dark ? C.navy : C.blueTint }]}
      onPress={() => openJob(job.id)}
    >
      <View style={s.featTop}>
        <View style={[s.avatar, { backgroundColor: dark ? C.navySoft : '#fff' }]}>
          <Text style={[s.avatarText, dark && { color: '#fff' }]}>{initials(job.company)}</Text>
        </View>
        <Text style={[s.rowSub, { color: sub }]}>{timeAgo(job.postedAt)}</Text>
      </View>
      <Text style={[s.featTitle, { color: fg }]} numberOfLines={2}>{job.title}</Text>
      <Text style={[s.rowSub, { color: sub }]} numberOfLines={1}>
        {[job.company, job.location].filter(Boolean).join(' · ')}
      </Text>
      <View style={s.tagRow}>
        {tags.map((t) => (
          <View key={t} style={[s.tag, !dark && { backgroundColor: '#fff' }]}>
            <Text style={[s.tagText, !dark && { color: C.blueText }]}>{t}</Text>
          </View>
        ))}
      </View>
      <View style={s.featActions}>
        <TouchableOpacity
          style={[s.featApply, { backgroundColor: dark ? '#fff' : C.blue }]}
          onPress={() => onApply(job.id)}
          accessibilityLabel={`Apply to ${job.title}`}
        >
          <Text style={[s.featApplyText, { color: dark ? C.navy : '#fff' }]}>Apply now</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.iconBtnRound, { backgroundColor: dark ? C.navySoft : '#fff' }]}
          onPress={() => onToggleSave(job.id)}
          accessibilityLabel={saved ? 'Remove saved job' : 'Save job'}
        >
          <MaterialIcons
            name={saved ? 'bookmark' : 'bookmark-border'}
            size={20}
            color={dark ? '#fff' : C.blueText}
          />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const JobRow = ({ job, saved, onToggleSave }) => (
  <TouchableOpacity style={s.row} onPress={() => openJob(job.id)}>
    <View style={s.avatar}><Text style={s.avatarText}>{initials(job.company)}</Text></View>
    <View style={{ flex: 1 }}>
      <Text style={s.rowName} numberOfLines={1}>{job.title}</Text>
      <Text style={s.rowSub} numberOfLines={1}>
        {[job.company, job.location, timeAgo(job.postedAt)].filter(Boolean).join(' · ')}
      </Text>
    </View>
    <TouchableOpacity
      style={[s.iconBtnRound, { backgroundColor: saved ? C.blue : C.blueTint }]}
      onPress={() => onToggleSave(job.id)}
      accessibilityLabel={saved ? 'Remove saved job' : 'Save job'}
    >
      <MaterialIcons name={saved ? 'bookmark' : 'bookmark-border'} size={20} color={saved ? '#fff' : C.blueText} />
    </TouchableOpacity>
  </TouchableOpacity>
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
              <Text style={s.rowName} numberOfLines={1}>{i.company}</Text>
              <Text style={s.rowSub} numberOfLines={1}>{i.position} · {i.type}</Text>
            </View>
            {!!i.employerId && (
              <TouchableOpacity
                style={[s.iconBtnRound, { backgroundColor: C.blueTint }]}
                onPress={() => onMessage(i.employerId)}
                accessibilityLabel={`Message ${i.company}`}
              >
                <MaterialIcons name="chat-bubble-outline" size={20} color={C.blueText} />
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );

/* ---------- Screen ---------- */

const JobSeekerDashboard = () => {
  const { user, userData } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const isCompact = width < 360;

  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [profile, setProfile] = useState(null);
  const [pipeline, setPipeline] = useState({ pending: 0, reviewed: 0, interview: 0, total: 0 });
  const [savedIds, setSavedIds] = useState([]);
  const [profileStrength, setProfileStrength] = useState(0);
  const [jobs, setJobs] = useState([]);
  const [jobsError, setJobsError] = useState('');
  const [interviews, setInterviews] = useState([]);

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
      const [profileRes, appsRes, savedRes, jobsRes] = await Promise.all([
        ProfileService.getProfile(user.uid),
        JobService.getUserApplications(user.uid),
        JobService.getSavedJobs(user.uid),
        JobService.getJobs(),
      ]);

      if (profileRes.success) {
        setProfile(profileRes.data);
        setProfileStrength(calcProfileStrength(profileRes.data));
      }

      const apps = appsRes.success ? appsRes.data || [] : [];
      const count = (st) => apps.filter((a) => a.status === st).length;
      setPipeline({
        pending: apps.filter((a) => !a.status || a.status === 'pending').length,
        reviewed: count('reviewed'),
        interview: count('interview'),
        total: apps.length,
      });
      setInterviews(
        apps
          .filter((a) => a.status === 'interview')
          .slice(0, 3)
          .map((a) => ({
            id: a.id,
            employerId: a.employerId || a.job?.employerId,
            company: a.company || a.companyName || a.job?.company || 'Employer',
            position: a.jobTitle || a.job?.title || 'Interview',
            type: a.interviewType || 'Video call',
            date: a.interviewDate,
          }))
      );

      const saved = savedRes.success ? savedRes.data || [] : [];
      setSavedIds(saved.map((item) => item.jobId));

      if (jobsRes.success) {
        setJobsError('');
        const appliedIds = new Set(apps.map((a) => a.jobId));
        const open = (jobsRes.data || []).filter((j) => !appliedIds.has(j.id));
        setJobs(open.slice(0, 12));
      } else {
        setJobs([]);
        setJobsError(jobsRes.error || 'Could not load jobs. Pull down to try again.');
      }
    } catch (error) {
      console.error('Dashboard loading error:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoaded(true);
    }
  };

  const handleQuickApply = (jobId) => {
    if (!user) return;
    Alert.alert('Quick Apply', 'Apply for this job with your profile?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Apply Now',
        onPress: async () => {
          const result = await JobService.applyForJob(user.uid, jobId, {
            coverLetter:
              'I am excited to apply for this position and believe my skills are a great match for your requirements.',
          });
          if (result.success) {
            Alert.alert('Success', 'Application submitted successfully!');
            loadDashboardData();
          } else {
            Alert.alert('Error', result.error || 'Failed to submit application');
          }
        },
      },
    ]);
  };

  const handleToggleSavedJob = async (jobId) => {
    if (!user) return;
    const result = await JobService.toggleSavedJob(user.uid, jobId);
    if (!result.success) {
      Alert.alert('Error', result.error || 'Could not update saved jobs');
      return;
    }
    setSavedIds((prev) =>
      result.saved ? [...new Set([...prev, jobId])] : prev.filter((id) => id !== jobId)
    );
  };

  const handleMessageEmployer = async (employerId) => {
    if (!user || !employerId) return;
    try {
      const result = await messageService.createConversation(employerId, user.uid);
      if (result.success) {
        router.push({ pathname: '/(main)/jobseeker/message', params: { conversationId: result.id } });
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
      <RoleGuard requiredRole="jobseeker">
        <View style={s.loading}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.loadingText}>Loading your dashboard...</Text>
        </View>
      </RoleGuard>
    );
  }

  const filtered = jobs.filter((j) => matchesFilter(j, filter));
  const featured = filtered.slice(0, 4);
  const more = filtered.slice(4, 9);
  const displayName = userData?.firstName || user?.email?.split('@')[0] || 'Job seeker';
  const pad = isWide ? 28 : 20;

  const moreJobs = (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <Text style={s.cardTitle}>More jobs</Text>
        <TouchableOpacity style={s.linkBtn} onPress={() => router.push('/(main)/jobseeker/jobs')}>
          <Text style={s.linkText}>View all</Text>
        </TouchableOpacity>
      </View>
      <View style={s.chips}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[s.chip, filter === f.key && s.chipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[s.chipText, filter === f.key && s.chipTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {more.length === 0 ? (
        <View style={s.empty}>
          <MaterialIcons name="work-outline" size={40} color="#CBD5E1" />
          <Text style={s.emptyTitle}>No more jobs to show</Text>
          <Text style={s.emptySub}>Try another filter or check back later for new openings.</Text>
        </View>
      ) : (
        more.map((job) => (
          <JobRow key={job.id} job={job} saved={savedIds.includes(job.id)} onToggleSave={handleToggleSavedJob} />
        ))
      )}
    </View>
  );

  return (
    <RoleGuard requiredRole="jobseeker">
      <ScrollView
        style={s.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Animated.View style={{ opacity: fade }}>
          <Hero
            name={displayName}
            avatarUri={profile?.profileImage || userData?.profileImage || user?.photoURL}
            pipeline={pipeline}
          />

          <View style={[s.body, { paddingHorizontal: pad }]}>
            <QuickActions compact={isCompact} />

            {/* Picked for you */}
            <View>
              <View style={s.cardHeader}>
                <Text style={s.sectionTitle}>Picked for you</Text>
                <TouchableOpacity style={s.linkBtn} onPress={() => router.push('/(main)/jobseeker/jobs')}>
                  <Text style={s.linkText}>View all</Text>
                </TouchableOpacity>
              </View>
              {featured.length === 0 ? (
                <View style={[s.card, s.empty]}>
                  <MaterialIcons name="work-outline" size={40} color="#CBD5E1" />
                  <Text style={s.emptyTitle}>{jobsError ? 'Jobs are unavailable' : 'No jobs to show'}</Text>
                  <Text style={s.emptySub}>
                    {jobsError || 'Try another filter or check back later for new openings.'}
                  </Text>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginHorizontal: -pad }}
                  contentContainerStyle={{ paddingHorizontal: pad, gap: 12 }}
                >
                  {featured.map((job, i) => (
                    <FeaturedCard
                      key={job.id}
                      job={job}
                      dark={i % 2 === 0}
                      saved={savedIds.includes(job.id)}
                      onToggleSave={handleToggleSavedJob}
                      onApply={handleQuickApply}
                    />
                  ))}
                </ScrollView>
              )}
            </View>

            <View style={[s.cols, { flexDirection: isWide ? 'row' : 'column' }]}>
              <View style={{ flex: isWide ? 3 : undefined }}>{moreJobs}</View>
              <View style={{ flex: isWide ? 2 : undefined, gap: 16 }}>
                <ProfileCard strength={profileStrength} />
                <Interviews items={interviews} onMessage={handleMessageEmployer} />
              </View>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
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
  loadingText: { marginTop: 16, fontSize: 16, color: C.muted },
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
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 48, height: 48, borderRadius: 24 },
  welcome: { fontSize: 13, color: C.onNavyMuted },
  name: { fontSize: 22, fontWeight: '800', color: '#fff' },
  iconBtnDark: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: C.navySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  search: {
    minHeight: 52, borderRadius: 26, backgroundColor: '#fff', paddingHorizontal: 18,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  searchText: { fontSize: 14, color: C.muted },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: -8 },
  heroLabel: { fontSize: 13, color: C.onNavyMuted },
  heroTotal: { fontSize: 13, fontWeight: '700', color: '#fff' },
  pipeline: { flexDirection: 'row', height: 8, gap: 3, borderRadius: 4, overflow: 'hidden' },
  statRow: { flexDirection: 'row', gap: 8, marginTop: -6 },
  statTile: { flex: 1, backgroundColor: C.navyTile, borderRadius: 16, padding: 12 },
  statNum: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: C.onNavyMuted, marginTop: 2 },

  qaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  qa: { flex: 1, alignItems: 'center', gap: 8, minHeight: 44 },
  qaCompact: { flexBasis: '48%', flexGrow: 0 },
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

  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, width: '100%' },
  profileTop: { flexDirection: 'row', justifyContent: 'space-between' },
  profileTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  profilePct: { fontSize: 14, fontWeight: '800', color: C.blueText },
  track: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden', marginVertical: 8 },
  trackFill: { height: '100%', backgroundColor: C.blue, borderRadius: 4 },
  pillBtn: {
    minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  pillBtnText: { fontSize: 13, fontWeight: '700', color: C.blueText },

  feat: { width: 268, borderRadius: 24, padding: 18 },
  featTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  featTitle: { fontSize: 18, fontWeight: '800', marginTop: 14, marginBottom: 2 },
  tagRow: { flexDirection: 'row', gap: 6, marginTop: 12, minHeight: 26 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: C.navyTile },
  tagText: { fontSize: 11, fontWeight: '700', color: C.blueTint },
  featActions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  featApply: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  featApplyText: { fontSize: 13, fontWeight: '700' },
  iconBtnRound: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },

  chips: { flexDirection: 'row', gap: 8, marginTop: 6, marginBottom: 6 },
  chip: {
    minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: C.line,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: C.navy },
  chipText: { fontSize: 13, fontWeight: '700', color: C.ink },
  chipTextActive: { color: '#fff' },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#EEF2F6',
  },
  avatar: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: C.blueText },
  rowName: { fontSize: 14, fontWeight: '700', color: C.ink },
  rowSub: { fontSize: 12, color: C.muted, marginTop: 2 },

  interviewRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 14 },
  dateBlock: { width: 56, borderRadius: 16, backgroundColor: C.navy, alignItems: 'center', paddingVertical: 8 },
  dateMonth: { fontSize: 11, color: C.onNavyMuted },
  dateDay: { fontSize: 22, fontWeight: '800', color: '#fff' },

  empty: { alignItems: 'center', paddingVertical: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.muted, marginTop: 12 },
  emptySub: { fontSize: 13, color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 19 },
});

export default JobSeekerDashboard;