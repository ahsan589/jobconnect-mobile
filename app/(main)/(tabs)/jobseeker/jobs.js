// app/(main)/jobseeker/jobs.js
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import AdvancedJobFilter from '../../../../src/components/AdvancedJobFilter';
import ProfileAvatar from '../../../../src/components/ProfileAvatar';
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
  hint: '#64748B',
  line: '#E2E8F0',
  green: '#047857',
};

const DEFAULT_COVER_LETTER =
  'I am excited to apply for this position and believe my skills are a great match for your requirements.';

const INITIAL_FILTERS = {
  jobType: [],
  experienceLevel: [],
  location: [],
  salary: { min: '', max: '' },
  datePosted: '',
  industry: [],
  remote: false,
  hybrid: false,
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

/* ---------- Pieces ---------- */

const QuickFilter = ({ icon, label, active, onPress }) => (
  <TouchableOpacity
    style={[s.chip, active && s.chipActive]}
    onPress={onPress}
    accessibilityState={{ selected: active }}
  >
    <MaterialIcons name={icon} size={16} color={active ? '#fff' : C.navy} />
    <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
  </TouchableOpacity>
);

const JobCard = ({ job, saved, onToggleSave, onApply }) => {
  const sub = [job.company, job.location, job.jobType, timeAgo(job.postedAt)].filter(Boolean).join(' · ');
  const applicants = job.applicationsCount || 0;
  const skills = job.skills || [];
  return (
    <TouchableOpacity
      style={s.card}
      activeOpacity={0.85}
      onPress={() =>
        router.push({ pathname: '/(main)/jobseeker/job-details', params: { jobId: job.id } })
      }
    >
      <View style={s.cardTop}>
        <View style={s.avatar}><Text style={s.avatarText}>{initials(job.company)}</Text></View>
        <View style={{ flex: 1 }}>
          <View style={s.titleRow}>
            <Text style={s.jobTitle} numberOfLines={1}>{job.title}</Text>
            {!!job.featured && (
              <View style={s.featured}><Text style={s.featuredText}>Featured</Text></View>
            )}
          </View>
          <Text style={s.jobSub} numberOfLines={1}>{sub}</Text>
        </View>
        <TouchableOpacity
          style={[s.saveBtn, saved && { backgroundColor: C.blue }]}
          onPress={() => onToggleSave(job.id)}
          accessibilityLabel={saved ? 'Remove saved job' : 'Save job'}
        >
          <MaterialIcons name={saved ? 'bookmark' : 'bookmark-border'} size={18} color={saved ? '#fff' : C.blueText} />
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {!!job.description && (
          <Text style={s.desc} numberOfLines={2}>{job.description}</Text>
        )}
        {skills.length > 0 && (
          <View style={s.skills}>
            {skills.slice(0, 3).map((skill, i) => (
              <View key={`${skill}-${i}`} style={s.skillTag}><Text style={s.skillText}>{skill}</Text></View>
            ))}
            {skills.length > 3 && (
              <View style={s.skillMore}><Text style={s.skillMoreText}>+{skills.length - 3}</Text></View>
            )}
          </View>
        )}
      </View>

      <View style={s.footer}>
        <View style={{ flex: 1 }}>
          <Text style={s.salary} numberOfLines={1}>{job.salary || 'Competitive'}</Text>
          <Text style={s.applicants}>{applicants} {applicants === 1 ? 'applicant' : 'applicants'}</Text>
        </View>
        <TouchableOpacity
          style={s.applyBtn}
          onPress={() => onApply(job.id)}
          accessibilityLabel={`Apply to ${job.title}`}
        >
          <MaterialIcons name="send" size={16} color="#fff" />
          <Text style={s.applyText}>Apply</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

/* ---------- Screen ---------- */

const JobSeekerJobs = () => {
  const { user, userData } = useAuth();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isTablet = width >= 600;
  const cols = isDesktop ? 2 : 1;
  const pad = isDesktop ? 28 : isTablet ? 24 : 20;

  const [jobs, setJobs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [savedJobIds, setSavedJobIds] = useState([]);

  const queryRef = useRef({ filters, searchQuery });
  const firstQueryEffectRef = useRef(true);
  const loadRequestRef = useRef(0);
  queryRef.current = { filters, searchQuery };

  useFocusReload(() => {
    loadJobs(queryRef.current.filters, queryRef.current.searchQuery);
    loadSaved();
  }, [user]);

  useEffect(() => {
    if (firstQueryEffectRef.current) {
      firstQueryEffectRef.current = false;
      return undefined;
    }
    const timeoutId = setTimeout(() => loadJobs(filters, searchQuery), 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, filters]);

  const loadSaved = async () => {
    if (!user) return;
    try {
      const result = await JobService.getSavedJobs(user.uid);
      if (result.success) setSavedJobIds((result.data || []).map((item) => item.jobId));
    } catch (error) {
      console.error('Error loading saved jobs:', error);
    }
  };

  const loadJobs = async (
    activeFilters = queryRef.current.filters,
    activeSearch = queryRef.current.searchQuery
  ) => {
    const requestId = ++loadRequestRef.current;
    setUpdating(true);
    try {
      const result = await JobService.getJobs(activeFilters, activeSearch);
      if (requestId !== loadRequestRef.current) return;
      if (result.success) {
        setJobs(result.data || []);
      } else {
        Alert.alert('Error', result.error || 'Failed to load jobs');
      }
    } catch {
      if (requestId === loadRequestRef.current) {
        Alert.alert('Error', 'An unexpected error occurred while loading jobs');
      }
    } finally {
      if (requestId === loadRequestRef.current) {
        setUpdating(false);
        setLoaded(true);
      }
    }
  };

  const handleApply = (jobId) => {
    if (!user) return;
    Alert.alert('Apply for job', 'Apply for this job with your profile?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Apply',
        onPress: async () => {
          const result = await JobService.applyForJob(user.uid, jobId, { coverLetter: DEFAULT_COVER_LETTER });
          if (result.success) {
            Alert.alert('Success', 'Application submitted successfully!');
          } else {
            Alert.alert('Error', result.error || 'Failed to submit application');
          }
        },
      },
    ]);
  };

  const handleToggleSaved = async (jobId) => {
    if (!user) return;
    const result = await JobService.toggleSavedJob(user.uid, jobId);
    if (!result.success) {
      Alert.alert('Error', result.error || 'Could not update saved jobs');
      return;
    }
    setSavedJobIds((prev) =>
      result.saved ? [...new Set([...prev, jobId])] : prev.filter((id) => id !== jobId)
    );
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearchQuery('');
    setShowAdvancedFilters(false);
  };

  const toggleInList = (key, value) =>
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value],
    }));

  const quickFilters = [
    { key: 'full', icon: 'work-outline', label: 'Full-time', active: filters.jobType.includes('Full-time'), onPress: () => toggleInList('jobType', 'Full-time') },
    { key: 'part', icon: 'schedule', label: 'Part-time', active: filters.jobType.includes('Part-time'), onPress: () => toggleInList('jobType', 'Part-time') },
    { key: 'remote', icon: 'home-work', label: 'Remote', active: filters.remote, onPress: () => setFilters((prev) => ({ ...prev, remote: !prev.remote })) },
    { key: 'entry', icon: 'trending-up', label: 'Entry level', active: filters.experienceLevel.includes('Entry Level'), onPress: () => toggleInList('experienceLevel', 'Entry Level') },
  ];

  if (!loaded) {
    return (
      <RoleGuard requiredRole="jobseeker">
        <View style={s.loading}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.loadingText}>Finding great jobs for you...</Text>
        </View>
      </RoleGuard>
    );
  }

  // In two-column mode, pad an odd list so the last card keeps half width.
  const data = cols === 2 && jobs.length % 2 === 1 ? [...jobs, { id: '__spacer', spacer: true }] : jobs;

  return (
    <RoleGuard requiredRole="jobseeker">
      <View style={s.container}>
        <View style={s.page}>
          {/* Header */}
          <View style={[s.header, { paddingHorizontal: pad }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>Find jobs</Text>
              <Text style={s.subtitle}>{jobs.length} {jobs.length === 1 ? 'opportunity' : 'opportunities'} waiting</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(main)/jobseeker/profile')} accessibilityLabel="My profile">
              <ProfileAvatar
                uri={userData?.profileImage || user?.photoURL}
                size={44}
                style={s.avatarImg}
              />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={[s.searchBox, { marginHorizontal: pad }]}>
            <MaterialIcons name="search" size={22} color={C.hint} />
            <TextInput
              style={s.searchInput}
              placeholder="Job title, company, keywords"
              placeholderTextColor={C.hint}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} accessibilityLabel="Clear search" style={s.clearBtn}>
                <MaterialIcons name="close" size={18} color={C.hint} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={s.filterBtn}
              onPress={() => setShowAdvancedFilters(true)}
              accessibilityLabel="Advanced filters"
            >
              <MaterialIcons name="tune" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Quick filters */}
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={quickFilters}
            keyExtractor={(item) => item.key}
            style={s.chipsList}
            contentContainerStyle={{ gap: 8, paddingHorizontal: pad }}
            renderItem={({ item }) => (
              <QuickFilter icon={item.icon} label={item.label} active={item.active} onPress={item.onPress} />
            )}
          />

          {/* Results */}
          <View style={[s.resultsRow, { paddingHorizontal: pad }]}>
            <Text style={s.resultsText}>
              {jobs.length} job{jobs.length !== 1 ? 's' : ''} found
            </Text>
            {updating && <ActivityIndicator size="small" color={C.blue} />}
          </View>

          {/* List */}
          <FlatList
            key={`cols-${cols}`}
            data={data}
            numColumns={cols}
            columnWrapperStyle={cols > 1 ? { gap: 16 } : undefined}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) =>
              item.spacer ? (
                <View style={{ flex: 1 }} />
              ) : (
                <View style={{ flex: 1 }}>
                  <JobCard
                    job={item}
                    saved={savedJobIds.includes(item.id)}
                    onToggleSave={handleToggleSaved}
                    onApply={handleApply}
                  />
                </View>
              )
            }
            style={{ opacity: updating ? 0.6 : 1 }}
            contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 40, gap: 12 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              updating ? null : (
                <View style={s.empty}>
                  <MaterialIcons name="work-outline" size={44} color="#CBD5E1" />
                  <Text style={s.emptyTitle}>No jobs found</Text>
                  <Text style={s.emptySub}>Try adjusting your search or filters, or check back later.</Text>
                  <TouchableOpacity style={s.emptyBtn} onPress={handleClearFilters}>
                    <Text style={s.emptyBtnText}>Clear all filters</Text>
                  </TouchableOpacity>
                </View>
              )
            }
          />
        </View>

        <AdvancedJobFilter
          visible={showAdvancedFilters}
          onClose={() => setShowAdvancedFilters(false)}
          filters={filters}
          onFiltersChange={setFilters}
          onApplyFilters={() => setShowAdvancedFilters(false)}
          onClearFilters={handleClearFilters}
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
  container: { flex: 1, backgroundColor: C.bg },
  page: { flex: 1, width: '100%', maxWidth: 1100, alignSelf: 'center' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
  loadingText: { marginTop: 16, fontSize: 16, color: C.muted },

  header: { paddingTop: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: C.ink },
  subtitle: { fontSize: 13, color: C.muted, marginTop: 2 },
  avatarImg: { width: 44, height: 44, borderRadius: 22 },

  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16,
    backgroundColor: C.card, borderRadius: 20, paddingVertical: 8, paddingLeft: 16, paddingRight: 8, ...shadow,
  },
  searchInput: { flex: 1, minHeight: 44, fontSize: 15, color: C.ink },
  clearBtn: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  filterBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },

  chipsList: { flexGrow: 0, marginTop: 12 },
  chip: {
    minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.card,
    flexDirection: 'row', alignItems: 'center', gap: 6, ...shadow,
  },
  chipActive: { backgroundColor: C.navy },
  chipText: { fontSize: 13, fontWeight: '700', color: C.ink },
  chipTextActive: { color: '#fff' },

  resultsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 10, minHeight: 20 },
  resultsText: { fontSize: 14, fontWeight: '700', color: C.ink },

  card: { flex: 1, backgroundColor: C.card, borderRadius: 24, padding: 16, ...shadow },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: C.blueText },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  jobTitle: { fontSize: 15, fontWeight: '700', color: C.ink, flexShrink: 1 },
  featured: { backgroundColor: '#FFF0CC', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  featuredText: { fontSize: 10, fontWeight: '700', color: '#92400E' },
  jobSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  saveBtn: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: C.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },

  desc: { fontSize: 13, color: C.muted, lineHeight: 19, marginTop: 12 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  skillTag: { backgroundColor: C.blueTint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  skillText: { fontSize: 11, fontWeight: '700', color: C.blueText },
  skillMore: { backgroundColor: C.line, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99 },
  skillMoreText: { fontSize: 11, fontWeight: '700', color: C.muted },

  footer: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: C.bg,
  },
  salary: { fontSize: 13, fontWeight: '700', color: C.green },
  applicants: { fontSize: 12, color: C.muted, marginTop: 2 },
  applyBtn: {
    minHeight: 44, paddingHorizontal: 20, borderRadius: 14, backgroundColor: C.navy,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  applyText: { fontSize: 14, fontWeight: '700', color: '#fff' },

  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.muted, marginTop: 14 },
  emptySub: { fontSize: 13, color: C.hint, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  emptyBtn: { marginTop: 20, minHeight: 48, paddingHorizontal: 22, borderRadius: 16, backgroundColor: C.navy, justifyContent: 'center' },
  emptyBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
});

export default JobSeekerJobs;