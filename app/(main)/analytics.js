// app/(main)/analytics.js
import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import RoleGuard from '../../src/components/RoleGuard';
import { goBackOrReplace } from '../../src/utils/navigation';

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
  line: '#E2E8F0',
  slate: '#94A3B8',
  onNavyMuted: '#9FB3C8',
  seg: { new: '#60A5FA', reviewed: '#2DD4BF', interview: '#FBBF24' },
};

const RANGES = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: '1y', label: '1 year' },
];

// Colors for the experience-level bar, in the same order as the data.
const LEVEL_COLORS = [C.seg.new, C.seg.reviewed, C.seg.interview, C.navy];

/* ---------- Mock data (replace with a real fetch in loadAnalytics) ---------- */

const MOCK_ANALYTICS = {
  overview: {
    totalJobs: 12,
    activeJobs: 8,
    totalApplications: 156,
    totalViews: 2340,
    averageApplicationsPerJob: 13,
    responseRate: 78,
  },
  jobPerformance: [
    { jobId: '1', title: 'Senior React Developer', applications: 25, views: 180, status: 'active', postedDate: new Date(Date.now() - 864e5 * 15) },
    { jobId: '2', title: 'Product Manager', applications: 18, views: 145, status: 'active', postedDate: new Date(Date.now() - 864e5 * 10) },
    { jobId: '3', title: 'UX Designer', applications: 12, views: 98, status: 'active', postedDate: new Date(Date.now() - 864e5 * 8) },
    { jobId: '4', title: 'DevOps Engineer', applications: 8, views: 67, status: 'closed', postedDate: new Date(Date.now() - 864e5 * 30) },
  ],
  applicationTrends: [
    { date: '2024-01-01', applications: 5 },
    { date: '2024-01-02', applications: 8 },
    { date: '2024-01-03', applications: 12 },
    { date: '2024-01-04', applications: 15 },
    { date: '2024-01-05', applications: 10 },
    { date: '2024-01-06', applications: 18 },
    { date: '2024-01-07', applications: 22 },
  ],
  topSkills: [
    { skill: 'JavaScript', count: 45 },
    { skill: 'React', count: 38 },
    { skill: 'Node.js', count: 32 },
    { skill: 'Python', count: 28 },
    { skill: 'AWS', count: 25 },
  ],
  demographics: {
    experienceLevels: [
      { level: 'Entry Level', count: 25, percentage: 16 },
      { level: 'Mid Level', count: 68, percentage: 44 },
      { level: 'Senior Level', count: 45, percentage: 29 },
      { level: 'Executive', count: 18, percentage: 11 },
    ],
    locations: [
      { location: 'Remote', count: 53 },
      { location: 'New York', count: 35 },
      { location: 'San Francisco', count: 28 },
      { location: 'Austin', count: 22 },
      { location: 'Seattle', count: 18 },
    ],
  },
};

/* ---------- Helpers ---------- */

const pct = (value, max) => (max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0);
const rate = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

const shortDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const daysAgo = (date) => {
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 864e5);
  if (d <= 0) return 'Posted today';
  if (d === 1) return 'Posted 1 day ago';
  return `Posted ${d} days ago`;
};

/* ---------- Pieces ---------- */

const Bar = ({ value, max, color = C.blue }) => (
  <View style={s.barTrack}>
    <View style={[s.barFill, { width: `${pct(value, max)}%`, backgroundColor: color }]} />
  </View>
);

const Hero = ({ total, trends }) => {
  const max = Math.max(1, ...trends.map((t) => t.applications));
  const peakIndex = trends.findIndex((t) => t.applications === max);
  return (
    <View style={s.hero}>
      <Text style={s.heroLabel}>Applications</Text>
      <Text style={s.heroNumber}>{total} total</Text>
      <View style={s.chart} accessibilityLabel="Applications per day">
        {trends.map((t, i) => (
          <View
            key={t.date}
            style={[
              s.chartBar,
              { height: `${Math.max(8, pct(t.applications, max))}%`, backgroundColor: i === peakIndex ? C.seg.interview : C.seg.new },
            ]}
          />
        ))}
      </View>
      {trends.length > 0 && (
        <View style={s.chartLabels}>
          <Text style={s.chartLabel}>{shortDate(trends[0].date)}</Text>
          <Text style={s.chartLabel}>Peak {max} a day</Text>
          <Text style={s.chartLabel}>{shortDate(trends[trends.length - 1].date)}</Text>
        </View>
      )}
    </View>
  );
};

const Tile = ({ label, value, sub, tint }) => (
  <View style={[s.tile, tint && { backgroundColor: C.blueTint }]}>
    <Text style={[s.tileLabel, tint && { color: C.blueDeep }]}>{label}</Text>
    <Text style={s.tileValue}>{value}</Text>
    {!!sub && <Text style={[s.tileSub, tint && { color: C.blueDeep }]}>{sub}</Text>}
  </View>
);

const JobPerformance = ({ jobs }) => {
  const maxApps = Math.max(1, ...jobs.map((j) => j.applications));
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>Job performance</Text>
      {jobs.map((job, i) => {
        const active = job.status === 'active';
        return (
          <View key={job.jobId} style={[s.jobRow, i > 0 && s.rowDivider]}>
            <View style={s.jobTop}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowName} numberOfLines={1}>{job.title}</Text>
                <Text style={s.rowSub}>{daysAgo(job.postedDate)}</Text>
              </View>
              <View style={[s.pill, { backgroundColor: active ? '#D8F5E7' : C.line }]}>
                <Text style={[s.pillText, { color: active ? '#047857' : C.muted }]}>{active ? 'Active' : 'Closed'}</Text>
              </View>
            </View>
            <Bar value={job.applications} max={maxApps} color={active ? C.blue : C.slate} />
            <Text style={s.jobMeta}>
              {job.applications} applications · {job.views} views · {rate(job.applications, job.views)}% apply
            </Text>
          </View>
        );
      })}
    </View>
  );
};

const TopSkills = ({ skills }) => {
  const max = Math.max(1, ...skills.map((x) => x.count));
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>Top skills in applications</Text>
      <View style={s.barList}>
        {skills.map((x) => (
          <View key={x.skill} style={s.barRow}>
            <Text style={s.barName} numberOfLines={1}>{x.skill}</Text>
            <Bar value={x.count} max={max} />
            <Text style={s.barCount}>{x.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const Applicants = ({ levels, locations, isWide }) => {
  const maxLoc = Math.max(1, ...locations.map((l) => l.count));
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>Applicants</Text>
      <View style={[s.applicantsBody, isWide && { flexDirection: 'row', gap: 32 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.subHeading}>Experience level</Text>
          <View style={s.stack}>
            {levels.map((l, i) => (
              <View key={l.level} style={{ flex: Math.max(1, l.percentage), backgroundColor: LEVEL_COLORS[i % LEVEL_COLORS.length] }} />
            ))}
          </View>
          <View style={s.legend}>
            {levels.map((l, i) => (
              <View key={l.level} style={s.legendItem}>
                <View style={[s.dot, { backgroundColor: LEVEL_COLORS[i % LEVEL_COLORS.length] }]} />
                <Text style={s.legendText}>{l.level} {l.percentage}%</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[s.subHeading, !isWide && { marginTop: 20 }]}>Top locations</Text>
          <View style={s.barList}>
            {locations.map((l) => (
              <View key={l.location} style={s.barRow}>
                <Text style={[s.barName, { width: 104 }]} numberOfLines={1}>{l.location}</Text>
                <Bar value={l.count} max={maxLoc} />
                <Text style={s.barCount}>{l.count}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

/* ---------- Screen ---------- */

const AnalyticsScreen = () => {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const col = isWide ? 'row' : 'column';

  const [analytics, setAnalytics] = useState(null);
  const [timeRange, setTimeRange] = useState('30d');

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  useEffect(() => {
    if (analytics) {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]).start();
    }
  }, [!!analytics]);

  const loadAnalytics = () => {
    // TODO: fetch real analytics for `timeRange` from your backend.
    setAnalytics(MOCK_ANALYTICS);
  };

  if (!analytics) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.loading}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.loadingText}>Loading analytics...</Text>
        </View>
      </RoleGuard>
    );
  }

  const { overview, jobPerformance, applicationTrends, topSkills, demographics } = analytics;

  return (
    <RoleGuard requiredRole="employer">
      <ScrollView style={s.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <Animated.View
          style={[
            s.content,
            { paddingHorizontal: isWide ? 28 : 20, opacity: fade, transform: [{ translateY: slide }] },
          ]}
        >
          {/* Header */}
          <View style={s.header}>
            <TouchableOpacity
              style={s.iconBtn}
              onPress={() => goBackOrReplace('/(main)/employer/dashboard')}
              accessibilityLabel="Back"
            >
              <MaterialIcons name="arrow-back" size={22} color={C.navy} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>Analytics</Text>
              <Text style={s.subtitle}>How your jobs are performing</Text>
            </View>
          </View>

          {/* Time range */}
          <View style={s.segmented}>
            {RANGES.map((r) => (
              <TouchableOpacity
                key={r.key}
                style={[s.segBtn, timeRange === r.key && s.segBtnActive]}
                onPress={() => setTimeRange(r.key)}
              >
                <Text style={[s.segText, timeRange === r.key && s.segTextActive]}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Hero + tiles */}
          <View style={[s.gap, { flexDirection: col }]}>
            <View style={{ flex: isWide ? 3 : undefined }}>
              <Hero total={overview.totalApplications} trends={applicationTrends} />
            </View>
            <View style={{ flex: isWide ? 2 : undefined, gap: 12 }}>
              <View style={s.tilesRow}>
                <Tile label="Active jobs" value={overview.activeJobs} sub={`of ${overview.totalJobs} posted`} />
                <Tile
                  label="Job views"
                  value={overview.totalViews.toLocaleString('en-US')}
                  sub={`${((overview.totalApplications / Math.max(1, overview.totalViews)) * 100).toFixed(1)}% apply`}
                  tint
                />
              </View>
              <View style={s.tilesRow}>
                <Tile label="Applications per job" value={overview.averageApplicationsPerJob} />
                <Tile label="Response rate" value={`${overview.responseRate}%`} />
              </View>
            </View>
          </View>

          {/* Job performance + skills */}
          <View style={[s.gap, { flexDirection: col, alignItems: isWide ? 'flex-start' : 'stretch' }]}>
            <View style={{ flex: isWide ? 3 : undefined }}>
              <JobPerformance jobs={jobPerformance} />
            </View>
            <View style={{ flex: isWide ? 2 : undefined }}>
              <TopSkills skills={topSkills} />
            </View>
          </View>

          {/* Applicants */}
          <View style={s.gap}>
            <Applicants
              levels={demographics.experienceLevels}
              locations={demographics.locations}
              isWide={isWide}
            />
          </View>
        </Animated.View>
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
  content: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingTop: 56 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
  loadingText: { marginTop: 16, fontSize: 16, color: C.muted },
  gap: { gap: 16, marginTop: 16 },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.card,
    alignItems: 'center', justifyContent: 'center', ...shadow,
  },
  title: { fontSize: 22, fontWeight: '800', color: C.ink },
  subtitle: { fontSize: 12, color: C.muted, marginTop: 1 },

  segmented: {
    flexDirection: 'row', backgroundColor: C.line, borderRadius: 22, padding: 4,
    marginTop: 16, gap: 4, width: '100%', maxWidth: 460,
  },
  segBtn: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  segBtnActive: { backgroundColor: C.navy },
  segText: { fontSize: 12, fontWeight: '700', color: C.muted },
  segTextActive: { color: '#fff' },

  hero: { backgroundColor: C.navy, borderRadius: 28, padding: 22 },
  heroLabel: { fontSize: 13, color: C.onNavyMuted },
  heroNumber: { fontSize: 32, fontWeight: '800', color: '#fff', marginTop: 2 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 72, marginTop: 16 },
  chartBar: { flex: 1, borderRadius: 4 },
  chartLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  chartLabel: { fontSize: 12, color: C.onNavyMuted },

  tilesRow: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, backgroundColor: C.card, borderRadius: 24, padding: 16, ...shadow },
  tileLabel: { fontSize: 12, color: C.muted },
  tileValue: { fontSize: 28, fontWeight: '800', color: C.ink, marginTop: 2 },
  tileSub: { fontSize: 12, color: C.muted, marginTop: 1 },

  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, ...shadow },
  cardTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  subHeading: { fontSize: 13, color: C.muted, marginTop: 12, marginBottom: 8 },

  jobRow: { paddingTop: 12, paddingBottom: 12 },
  rowDivider: { borderTopWidth: 1, borderTopColor: C.bg },
  jobTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  rowName: { fontSize: 14, fontWeight: '700', color: C.ink },
  rowSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  jobMeta: { fontSize: 12, color: C.muted, marginTop: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  pillText: { fontSize: 11, fontWeight: '700' },

  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barList: { marginTop: 12, gap: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barName: { width: 84, fontSize: 13, color: C.ink },
  barCount: { width: 28, textAlign: 'right', fontSize: 13, fontWeight: '700', color: C.ink },

  applicantsBody: { marginTop: 0 },
  stack: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: C.line, gap: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, columnGap: 14, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: C.muted },
});

export default AnalyticsScreen;