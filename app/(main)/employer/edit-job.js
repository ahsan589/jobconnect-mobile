// app/(main)/employer/edit-job.js
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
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
import RoleGuard from '../../../src/components/RoleGuard';
import { useAuth } from '../../../src/contexts/AuthContext';
import { JobService } from '../../../src/services/jobService';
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

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship'];
const LEVELS = ['Entry Level', 'Mid Level', 'Senior Level', 'Executive'];
const REQUIRED = {
  title: 'Job title',
  company: 'Company',
  location: 'Location',
  jobType: 'Job type',
  experienceLevel: 'Experience level',
  description: 'Job description',
};

/* ---------- Pieces (defined outside so inputs keep focus) ---------- */

const Field = ({ label, required, hint, style, multiline, ...props }) => (
  <View style={[s.field, style]}>
    <Text style={s.label}>
      {label}
      {required ? <Text style={{ color: C.blueText }}> *</Text> : <Text style={s.optional}>  Optional</Text>}
    </Text>
    <TextInput
      style={[s.input, multiline && s.textArea]}
      placeholderTextColor="#94A3B8"
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      {...props}
    />
    {!!hint && <Text style={s.hint}>{hint}</Text>}
  </View>
);

const Choice = ({ label, required, options, value, onChange }) => (
  <View style={s.field}>
    <Text style={s.label}>
      {label}
      {required && <Text style={{ color: C.blueText }}> *</Text>}
    </Text>
    <View style={s.chips}>
      {options.map((o) => {
        const active = value === o;
        return (
          <TouchableOpacity
            key={o}
            style={[s.chip, active && s.chipActive]}
            onPress={() => onChange(o)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[s.chipText, active && s.chipTextActive]}>{o}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

const Card = ({ title, children }) => (
  <View style={s.card}>
    <Text style={s.cardTitle}>{title}</Text>
    {children}
  </View>
);

/* ---------- Screen ---------- */

const EmployerEditJob = () => {
  const { user, userData } = useAuth();
  const { jobId: rawJobId } = useLocalSearchParams();
  const jobId = Array.isArray(rawJobId) ? rawJobId[0] : rawJobId;
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    industry: '',
    location: '',
    jobType: '',
    experienceLevel: '',
    salary: '',
    description: '',
    requirements: '',
  });

  const set = (field) => (value) => setFormData((prev) => ({ ...prev, [field]: value }));

  useEffect(() => {
    if (jobId) loadJobData();
  }, [jobId]);

  useEffect(() => {
    if (userData?.companyName && !formData.company) {
      setFormData((prev) => ({ ...prev, company: userData.companyName }));
    }
  }, [userData]);

  const loadJobData = async () => {
    if (!jobId) return;
    try {
      const result = await JobService.getJobById(jobId);
      if (result.success) {
        const job = result.data;
        if (job.employerId && job.employerId !== user?.uid) {
          Alert.alert('Access denied', 'You can only edit jobs posted by your company.');
          goBackOrReplace('/(main)/employer/jobs');
          return;
        }
        setFormData({
          title: job.title || '',
          company: job.company || '',
          industry: job.industry || '',
          location: job.location || '',
          jobType: job.jobType || '',
          experienceLevel: job.experienceLevel || '',
          salary: job.salary || '',
          description: job.description || '',
          requirements: Array.isArray(job.requirements)
            ? job.requirements.join('\n')
            : String(job.requirements || ''),
        });
      } else {
        Alert.alert('Error', 'Failed to load job data');
        goBackOrReplace('/(main)/employer/jobs');
      }
    } catch (error) {
      console.error('Error loading job:', error);
      Alert.alert('Error', 'Failed to load job data');
      goBackOrReplace('/(main)/employer/jobs');
    } finally {
      setInitialLoading(false);
    }
  };

  const validateForm = () => {
    const missing = Object.keys(REQUIRED).filter((k) => !formData[k]?.trim());
    if (missing.length) {
      Alert.alert('Missing information', `Please fill in: ${missing.map((k) => REQUIRED[k]).join(', ')}`);
      return false;
    }
    return true;
  };

  const handleUpdateJob = async () => {
    if (!validateForm() || !user || !jobId) return;
    setLoading(true);
    try {
      const jobData = {
        ...formData,
        requirements: formData.requirements.split('\n').filter((r) => r.trim()),
      };
      const result = await JobService.updateJob(jobId, jobData, user.uid);
      if (result.success) {
        Alert.alert('Success!', 'Job updated successfully!', [
          { text: 'View my jobs', onPress: () => router.push('/(main)/employer/jobs') },
          { text: 'Stay here', style: 'cancel' },
        ]);
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading job data...</Text>
        </View>
      </RoleGuard>
    );
  }

  const row = isWide ? { flexDirection: 'row', gap: 16 } : null;

  return (
    <RoleGuard requiredRole="employer">
      <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={[s.content, { paddingHorizontal: isWide ? 28 : 20 }]}>
            <View style={s.topBar}>
              <TouchableOpacity
                style={s.iconBtn}
                onPress={() => goBackOrReplace('/(main)/employer/jobs')}
                accessibilityLabel="Go back"
              >
                <Ionicons name="arrow-back" size={22} color={C.navy} />
              </TouchableOpacity>
              <Text style={s.topTitle}>Edit job</Text>
              <View style={{ width: 44 }} />
            </View>

            <Card title="Basics">
              <Field label="Job title" required placeholder="e.g. Senior React Developer" value={formData.title} onChangeText={set('title')} />
              <View style={row}>
                <Field style={isWide && { flex: 1 }} label="Company" required placeholder="Your company name" value={formData.company} onChangeText={set('company')} />
                <Field style={isWide && { flex: 1 }} label="Industry" placeholder="e.g. Technology, Healthcare" value={formData.industry} onChangeText={set('industry')} />
              </View>
              <View style={row}>
                <Field style={isWide && { flex: 1 }} label="Location" required placeholder="e.g. Islamabad or Remote" value={formData.location} onChangeText={set('location')} />
                <Field style={isWide && { flex: 1 }} label="Salary" placeholder="e.g. 150,000 - 200,000 per month" value={formData.salary} onChangeText={set('salary')} />
              </View>
            </Card>

            <Card title="Role details">
              <Choice label="Job type" required options={JOB_TYPES} value={formData.jobType} onChange={set('jobType')} />
              <Choice label="Experience level" required options={LEVELS} value={formData.experienceLevel} onChange={set('experienceLevel')} />
            </Card>

            <Card title="Description">
              <Field
                label="Job description"
                required
                multiline
                placeholder="Describe the role, responsibilities, and what you're looking for..."
                value={formData.description}
                onChangeText={set('description')}
              />
              <Field
                label="Requirements"
                multiline
                hint="One requirement per line"
                placeholder="List key skills or qualifications..."
                value={formData.requirements}
                onChangeText={set('requirements')}
                style={{ marginBottom: 0 }}
              />
            </Card>
          </View>
        </ScrollView>

        <View style={s.footer}>
          <View style={[s.footerInner, { paddingHorizontal: isWide ? 28 : 20 }]}>
            <TouchableOpacity
              style={[s.secondary]}
              onPress={() => goBackOrReplace('/(main)/employer/jobs')}
              disabled={loading}
            >
              <Text style={s.secondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.primary, loading && { opacity: 0.6 }]}
              onPress={handleUpdateJob}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Save changes</Text>}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  centerText: { marginTop: 14, fontSize: 15, color: C.muted },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  topTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...shadow },

  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, marginBottom: 16, ...shadow },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink, marginBottom: 14 },

  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 8 },
  optional: { fontSize: 12, fontWeight: '500', color: '#64748B' },
  input: {
    minHeight: 50, borderWidth: 1, borderColor: C.line, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.ink, backgroundColor: '#F8FAFC',
  },
  textArea: { minHeight: 130 },
  hint: { fontSize: 12, color: '#64748B', marginTop: 6 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1,
    borderColor: C.line, backgroundColor: '#fff', justifyContent: 'center',
  },
  chipActive: { backgroundColor: C.navy, borderColor: C.navy },
  chipText: { fontSize: 13, fontWeight: '700', color: C.muted },
  chipTextActive: { color: '#fff' },

  footer: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingVertical: 12 },
  footerInner: { width: '100%', maxWidth: 820, alignSelf: 'center', flexDirection: 'row', gap: 12 },
  secondary: { minHeight: 52, paddingHorizontal: 22, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '700', color: C.ink },
  primary: { flex: 1, minHeight: 52, borderRadius: 18, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 15, fontWeight: '800', color: '#fff' },
});

export default EmployerEditJob;