// app/(main)/jobseeker/job-details.js
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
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
import ResumePicker from '../../../src/components/ResumePicker';
import RoleGuard from '../../../src/components/RoleGuard';
import { useAuth } from '../../../src/contexts/AuthContext';
import { JobService } from '../../../src/services/jobService';
import { messageService } from '../../../src/services/messageService';
import { goBackOrReplace } from '../../../src/utils/navigation';
import { UploadService } from '../../../src/utils/uploadService';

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
  success: '#047857',
};

const DEFAULT_COVER_LETTER =
  'I am excited to apply for this position and believe my skills are a great match for your requirements.';

const TYPE_DOT = {
  'Full-time': '#2DD4BF',
  'Part-time': '#FBBF24',
  Contract: '#A78BFA',
  Internship: '#60A5FA',
  Remote: '#F472B6',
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
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
};
const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

/* ---------- Pieces ---------- */

const Hero = ({ job }) => {
  const applicants = job.applicationsCount || 0;
  return (
    <View style={s.hero}>
      <View style={s.typePill}>
        <View style={[s.typeDot, { backgroundColor: TYPE_DOT[job.jobType] || C.onNavyMuted }]} />
        <Text style={s.typeText}>{job.jobType || 'Job'}</Text>
      </View>
      <Text style={s.heroTitle}>{job.title}</Text>
      <View style={s.companyRow}>
        <View style={s.companyAvatar}><Text style={s.companyAvatarText}>{initials(job.company)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.companyName} numberOfLines={1}>{job.company}</Text>
          {!!job.location && <Text style={s.companyLoc} numberOfLines={1}>{job.location}</Text>}
        </View>
      </View>
      <View style={s.heroStats}>
        <View style={s.heroStat}>
          <MaterialIcons name="schedule" size={16} color="#fff" />
          <Text style={s.heroStatText}>{timeAgo(job.postedAt)}</Text>
        </View>
        <View style={s.heroStatDivider} />
        <View style={s.heroStat}>
          <MaterialIcons name="people-outline" size={16} color="#fff" />
          <Text style={s.heroStatText}>{applicants} {applicants === 1 ? 'applicant' : 'applicants'}</Text>
        </View>
      </View>
    </View>
  );
};

const Section = ({ title, children }) => (
  <View style={s.card}>
    <Text style={s.cardTitle}>{title}</Text>
    <View style={{ marginTop: 10 }}>{children}</View>
  </View>
);

/* ---------- Screen ---------- */

const JobSeekerJobDetails = () => {
  const { user } = useAuth();
  const { jobId: rawJobId } = useLocalSearchParams();
  const jobId = Array.isArray(rawJobId) ? rawJobId[0] : rawJobId;
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [selectedResume, setSelectedResume] = useState(null);
  const [applying, setApplying] = useState(false);
  const [messaging, setMessaging] = useState(false);

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(24)).current;
  const viewedJobIdRef = useRef(null);

  useEffect(() => {
    if (jobId) loadJobDetails();
  }, [jobId]);

  useEffect(() => {
    if (!loading && job) {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]).start();
    }
  }, [loading, !!job]);

  const loadJobDetails = async ({ silent = false } = {}) => {
    if (!jobId) {
      Alert.alert('Error', 'Job ID not found');
      goBackOrReplace('/(main)/jobseeker/jobs');
      return;
    }

    if (!silent) setLoading(true);
    try {
      const result = await JobService.getJobById(jobId);
      if (result.success) {
        setJob(result.data);
        if (viewedJobIdRef.current !== jobId) {
          viewedJobIdRef.current = jobId;
          JobService.incrementJobViews(jobId);
        }
        if (user) {
          const [appsRes, savedRes] = await Promise.all([
            JobService.getUserApplications(user.uid),
            JobService.getSavedJobs(user.uid),
          ]);
          if (appsRes.success) {
            setHasApplied((appsRes.data || []).some((app) => app.jobId === jobId));
          }
          if (savedRes.success) {
            setSaved((savedRes.data || []).some((item) => item.jobId === jobId));
          }
        }
      } else {
        Alert.alert('Error', result.error || 'Job not found');
        goBackOrReplace('/(main)/jobseeker/jobs');
      }
    } catch {
      Alert.alert('Error', 'Failed to load job details');
      goBackOrReplace('/(main)/jobseeker/jobs');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadJobDetails({ silent: true });
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleSaved = async () => {
    if (!user) return;
    const result = await JobService.toggleSavedJob(user.uid, jobId);
    if (!result.success) {
      Alert.alert('Error', result.error || 'Could not update saved jobs');
      return;
    }
    setSaved(!!result.saved);
  };

  const handleApply = async () => {
    if (!user || !job || applying) return;
    if (!selectedResume) {
      Alert.alert('Resume required', 'Please select a resume to apply for this job.');
      return;
    }

    setApplying(true);
    try {
      let resumeUrl = selectedResume.url || selectedResume.uri;
      if ((!resumeUrl || !resumeUrl.startsWith('http')) && selectedResume.uri) {
        const uploadResult = await UploadService.uploadFile(selectedResume.uri, 'resumes');
        if (!uploadResult.success) {
          Alert.alert('Upload failed', 'Failed to upload resume. Please try again.');
          return;
        }
        resumeUrl = uploadResult.url;
      }

      const result = await JobService.applyForJob(user.uid, jobId, {
        resumeUrl,
        coverLetter: DEFAULT_COVER_LETTER,
      });

      if (result.success) {
        Alert.alert('Success', 'Application submitted successfully!');
        setHasApplied(true);
      } else {
        Alert.alert('Error', result.error || 'Failed to submit application');
      }
    } catch {
      Alert.alert('Error', 'An unexpected error occurred while applying');
    } finally {
      setApplying(false);
    }
  };

  const handleMessage = async () => {
    if (!user || !job || messaging) return;
    setMessaging(true);
    try {
      const result = await messageService.createConversation(job.employerId, user.uid, jobId);
      if (result.success) {
        router.push({ pathname: '/(main)/jobseeker/message', params: { conversationId: result.id } });
      } else {
        Alert.alert('Error', result.error || 'Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      Alert.alert('Error', 'An unexpected error occurred while starting conversation');
    } finally {
      setMessaging(false);
    }
  };

  const goBack = () => goBackOrReplace('/(main)/jobseeker/jobs');

  if (loading) {
    return (
      <RoleGuard requiredRole="jobseeker">
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading job details...</Text>
        </View>
      </RoleGuard>
    );
  }

  if (!job) {
    return (
      <RoleGuard requiredRole="jobseeker">
        <View style={s.center}>
          <MaterialIcons name="error-outline" size={48} color="#94A3B8" />
          <Text style={s.centerTitle}>Job not found</Text>
          <Text style={s.centerSub}>This job may have been removed or is no longer available.</Text>
          <TouchableOpacity style={s.emptyBtn} onPress={goBack}>
            <Text style={s.emptyBtnText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </RoleGuard>
    );
  }

  const showBar = !hasApplied && !isWide;

  /* ----- Cards ----- */

  const applyCard = (
    <View style={s.card}>
      {!hasApplied ? (
        <>
          <View style={s.applyHead}>
            <View style={s.applyIcon}><MaterialIcons name="send" size={20} color={C.blueText} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>Ready to apply?</Text>
              <Text style={s.applySub} numberOfLines={2}>Submit your application to {job.company}</Text>
            </View>
          </View>

          <Text style={s.resumeLabel}>Resume</Text>
          <ResumePicker currentResume={selectedResume} onResumeSelected={setSelectedResume} />

          <View style={s.actionRow}>
            <TouchableOpacity
              style={[s.btnPrimary, applying && s.btnDim]}
              onPress={handleApply}
              disabled={applying}
              accessibilityLabel="Apply now"
            >
              {applying ? <ActivityIndicator size="small" color="#fff" /> : <MaterialIcons name="send" size={18} color="#fff" />}
              <Text style={s.btnPrimaryText}>{applying ? 'Applying...' : 'Apply now'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btnTint, messaging && s.btnDim]}
              onPress={handleMessage}
              disabled={messaging}
              accessibilityLabel="Message employer"
            >
              <MaterialIcons name="chat-bubble-outline" size={18} color={C.blueText} />
              <Text style={s.btnTintText}>{messaging ? 'Starting...' : 'Message'}</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={s.appliedBox}>
          <MaterialIcons name="check-circle" size={40} color={C.success} />
          <Text style={s.appliedTitle}>Application submitted</Text>
          <Text style={s.appliedSub}>
            Your application has been sent to {job.company}. They will review your profile soon.
          </Text>
          <TouchableOpacity
            style={[s.btnPrimary, { flex: 0, alignSelf: 'stretch', marginTop: 16 }, messaging && s.btnDim]}
            onPress={handleMessage}
            disabled={messaging}
          >
            <MaterialIcons name="chat-bubble-outline" size={18} color="#fff" />
            <Text style={s.btnPrimaryText}>{messaging ? 'Starting...' : 'Message employer'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const detailItems = [
    { icon: 'place', label: 'Location', value: job.location || 'Not specified' },
    { icon: 'work-outline', label: 'Job type', value: job.jobType || 'Not specified' },
    { icon: 'school', label: 'Experience', value: job.experienceLevel || 'Not specified' },
    job.salary && { icon: 'attach-money', label: 'Salary', value: job.salary },
  ].filter(Boolean);

  const detailsCard = (
    <View style={s.card}>
      <Text style={s.cardTitle}>Job details</Text>
      <View style={s.tileGrid}>
        {detailItems.map((d) => (
          <View key={d.label} style={s.detailTile}>
            <View style={s.detailIcon}><MaterialIcons name={d.icon} size={17} color={C.blueText} /></View>
            <Text style={s.detailLabel}>{d.label}</Text>
            <Text style={s.detailValue}>{d.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const descCard = (
    <Section title="Job description">
      <Text style={s.bodyText}>{job.description || 'No description provided.'}</Text>
    </Section>
  );

  const reqCard =
    job.requirements?.length > 0 ? (
      <Section title="Requirements">
        <View style={{ gap: 10 }}>
          {job.requirements.map((req, i) => (
            <View key={i} style={s.reqItem}>
              <View style={s.reqBullet}><MaterialIcons name="check" size={12} color="#fff" /></View>
              <Text style={s.reqText}>{req}</Text>
            </View>
          ))}
        </View>
      </Section>
    ) : null;

  const aboutCard = (
    <Section title={`About ${job.company}`}>
      <Text style={s.bodyText}>{job.companyDescription || 'Company information has not been added yet.'}</Text>
    </Section>
  );

  return (
    <RoleGuard requiredRole="jobseeker">
      <View style={s.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[C.blue]} tintColor={C.blue} />
          }
          contentContainerStyle={{ paddingBottom: showBar ? 110 : 40 }}
        >
          <Animated.View
            style={[
              s.content,
              { paddingHorizontal: isWide ? 28 : 20, opacity: fade, transform: [{ translateY: slide }] },
            ]}
          >
            {/* Top row */}
            <View style={s.topRow}>
              <TouchableOpacity style={s.iconBtn} onPress={goBack} accessibilityLabel="Back">
                <MaterialIcons name="arrow-back" size={22} color={C.navy} />
              </TouchableOpacity>
              <TouchableOpacity
                style={s.iconBtn}
                onPress={handleToggleSaved}
                accessibilityLabel={saved ? 'Remove saved job' : 'Save job'}
              >
                <MaterialIcons
                  name={saved ? 'bookmark' : 'bookmark-border'}
                  size={22}
                  color={saved ? C.blue : C.navy}
                />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 14 }}><Hero job={job} /></View>

            {isWide ? (
              <View style={[s.stack, { flexDirection: 'row', alignItems: 'flex-start' }]}>
                <View style={{ flex: 3, gap: 16 }}>
                  {descCard}
                  {reqCard}
                  {aboutCard}
                </View>
                <View style={{ flex: 2, gap: 16 }}>
                  {applyCard}
                  {detailsCard}
                </View>
              </View>
            ) : (
              <View style={s.stack}>
                {applyCard}
                {detailsCard}
                {descCard}
                {reqCard}
                {aboutCard}
              </View>
            )}
          </Animated.View>
        </ScrollView>

        {showBar && (
          <View style={s.bar}>
            <View style={{ flex: 1 }}>
              <Text style={s.barTitle} numberOfLines={1}>{job.title}</Text>
              <Text style={s.barSub} numberOfLines={1}>{[job.company, job.location].filter(Boolean).join(' · ')}</Text>
            </View>
            <TouchableOpacity
              style={[s.barBtn, applying && s.btnDim]}
              onPress={handleApply}
              disabled={applying}
              accessibilityLabel="Apply"
            >
              {applying ? <ActivityIndicator size="small" color="#fff" /> : <MaterialIcons name="send" size={16} color="#fff" />}
              <Text style={s.barBtnText}>{applying ? 'Applying...' : 'Apply'}</Text>
            </TouchableOpacity>
          </View>
        )}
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
  container: { flex: 1, backgroundColor: C.bg },
  content: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingTop: 56 },
  stack: { marginTop: 16, gap: 16 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, padding: 24 },
  centerText: { marginTop: 16, fontSize: 16, color: C.muted },
  centerTitle: { marginTop: 16, fontSize: 18, fontWeight: '800', color: C.ink },
  centerSub: { marginTop: 8, fontSize: 14, color: C.muted, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { marginTop: 20, minHeight: 48, paddingHorizontal: 24, borderRadius: 16, backgroundColor: C.navy, justifyContent: 'center' },
  emptyBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },

  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBtn: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center', ...shadow,
  },

  hero: { backgroundColor: C.navy, borderRadius: 28, padding: 22 },
  typePill: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6,
    backgroundColor: C.navySoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99,
  },
  typeDot: { width: 8, height: 8, borderRadius: 4 },
  typeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  heroTitle: { fontSize: 26, fontWeight: '800', color: '#fff', lineHeight: 32, marginTop: 14 },
  companyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  companyAvatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: C.navySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  companyAvatarText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  companyName: { fontSize: 16, fontWeight: '700', color: '#fff' },
  companyLoc: { fontSize: 13, color: C.onNavyMuted, marginTop: 2 },
  heroStats: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.navySoft,
    borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, marginTop: 18,
  },
  heroStat: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  heroStatText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  heroStatDivider: { width: 1, height: 18, backgroundColor: C.onNavyMuted, opacity: 0.5 },

  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, ...shadow },
  cardTitle: { fontSize: 17, fontWeight: '800', color: C.ink },

  applyHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  applyIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.blueTint, alignItems: 'center', justifyContent: 'center' },
  applySub: { fontSize: 13, color: C.muted, marginTop: 2 },
  resumeLabel: { fontSize: 13, fontWeight: '700', color: C.ink, marginTop: 16, marginBottom: 8 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  btnPrimary: {
    flex: 2, minHeight: 48, borderRadius: 14, backgroundColor: C.navy,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  btnPrimaryText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  btnTint: {
    flex: 1, minHeight: 48, borderRadius: 14, backgroundColor: C.blueTint,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  btnTintText: { color: C.blueText, fontSize: 14, fontWeight: '700' },
  btnDim: { opacity: 0.6 },

  appliedBox: { alignItems: 'center', paddingVertical: 4 },
  appliedTitle: { fontSize: 18, fontWeight: '800', color: C.success, marginTop: 10 },
  appliedSub: { fontSize: 14, color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },

  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  detailTile: { flexGrow: 1, flexBasis: '45%', backgroundColor: C.bg, borderRadius: 18, padding: 12 },
  detailIcon: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  detailLabel: { fontSize: 12, color: C.muted, marginTop: 8 },
  detailValue: { fontSize: 14, fontWeight: '700', color: C.ink, marginTop: 1 },

  bodyText: { fontSize: 14, color: C.ink, lineHeight: 22 },
  reqItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  reqBullet: {
    width: 20, height: 20, borderRadius: 10, backgroundColor: C.blue,
    alignItems: 'center', justifyContent: 'center', marginTop: 1,
  },
  reqText: { flex: 1, fontSize: 14, color: C.ink, lineHeight: 21 },

  bar: {
    position: 'absolute', left: 16, right: 16, bottom: 16,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.card, borderRadius: 24, paddingVertical: 12, paddingLeft: 16, paddingRight: 12,
    ...shadow, shadowOpacity: 0.12, elevation: 6,
  },
  barTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  barSub: { fontSize: 12, color: C.muted, marginTop: 1 },
  barBtn: {
    minHeight: 44, paddingHorizontal: 22, borderRadius: 14, backgroundColor: C.navy,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  barBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});

export default JobSeekerJobDetails;