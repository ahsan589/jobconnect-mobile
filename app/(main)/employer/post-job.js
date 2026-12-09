// app/(main)/employer/post-job.js
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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
  muted: '#64748B',
  line: '#CBD5E1',
};

const JOB_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Freelance',
  'Internship',
];
const LEVELS = ['Entry Level', 'Mid Level', 'Senior Level', 'Executive'];

const REQUIRED = {
  title: 'Job title',
  company: 'Company',
  location: 'Location',
  jobType: 'Job type',
  experienceLevel: 'Experience level',
  description: 'Job description',
};

const emptyForm = (userData) => ({
  title: '',
  company: userData?.companyName || '',
  industry: userData?.industry || '',
  location: '',
  jobType: '',
  experienceLevel: '',
  salary: '',
  description: '',
  requirements: '',
});

/* ---------- Pieces ---------- */

const Field = ({ label, required, hint, style, multiline, ...props }) => (
  <View style={[s.field, style]}>
    <Text style={s.label}>
      {label}
      {required ? (
        <Text style={{ color: C.blueText }}> *</Text>
      ) : (
        <Text style={s.optional}>  Optional</Text>
      )}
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
            activeOpacity={0.8}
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

const EmployerPostJob = () => {
  const { user, userData } = useAuth();
  const { width } = useWindowDimensions();

  const isTablet = width >= 600;
  const isDesktop = width >= 900;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(emptyForm(userData));

  const set = (field) => (value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  useEffect(() => {
    if (userData?.companyName || userData?.industry) {
      setFormData((prev) => ({
        ...prev,
        company: prev.company || userData.companyName || '',
        industry: prev.industry || userData.industry || '',
      }));
    }
  }, [userData]);

  const validateForm = () => {
    const missing = Object.keys(REQUIRED).filter(
      (k) => !formData[k]?.trim()
    );
    if (missing.length) {
      Alert.alert(
        'Missing information',
        `Please fill in: ${missing.map((k) => REQUIRED[k]).join(', ')}`
      );
      return false;
    }
    return true;
  };

  const handlePostJob = async () => {
    if (!validateForm() || !user) return;
    setLoading(true);
    try {
      const jobData = {
        ...formData,
        requirements: formData.requirements
          .split('\n')
          .filter((r) => r.trim()),
        employerId: user.uid,
        postedAt: new Date(),
        status: 'active',
        applicationsCount: 0,
      };
      const result = await JobService.postJob(user.uid, jobData);
      if (result.success) {
        Alert.alert('Success!', 'Job posted successfully!', [
          {
            text: 'View my jobs',
            onPress: () => router.push('/(main)/employer/jobs'),
          },
          {
            text: 'Post another',
            onPress: () => setFormData(emptyForm(userData)),
          },
        ]);
      } else {
        Alert.alert('Error', result.error);
      }
    } catch {
      Alert.alert('Error', 'Failed to post job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const pad = isDesktop ? 32 : isTablet ? 24 : 16;
  const row = isTablet ? { flexDirection: 'row', gap: 14 } : null;
  const half = isTablet ? { flex: 1 } : null;
  const back = () => goBackOrReplace('/(main)/employer/jobs');

  return (
    <RoleGuard requiredRole="employer">
      <KeyboardAvoidingView
        style={s.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          <View
            style={[
              s.content,
              {
                paddingHorizontal: pad,
                maxWidth: 820,
                alignSelf: 'center',
                width: '100%',
              },
            ]}
          >
            {/* Top bar */}
            <View style={s.topBar}>
              <TouchableOpacity
                style={s.iconBtn}
                onPress={back}
                accessibilityLabel="Go back"
              >
                <Ionicons name="arrow-back" size={22} color={C.navy} />
              </TouchableOpacity>
              <Text style={s.topTitle}>Post a new job</Text>
              <View style={{ width: 44 }} />
            </View>

            {/* Basics */}
            <Card title="Basics">
              <Field
                label="Job title"
                required
                placeholder="e.g. Senior React Developer"
                value={formData.title}
                onChangeText={set('title')}
              />
              <View style={row}>
                <Field
                  style={half}
                  label="Company"
                  required
                  placeholder="Your company name"
                  value={formData.company}
                  onChangeText={set('company')}
                />
                <Field
                  style={half}
                  label="Industry"
                  placeholder="e.g. Technology, Healthcare"
                  value={formData.industry}
                  onChangeText={set('industry')}
                />
              </View>
              <View style={row}>
                <Field
                  style={half}
                  label="Location"
                  required
                  placeholder="e.g. Islamabad or Remote"
                  value={formData.location}
                  onChangeText={set('location')}
                />
                <Field
                  style={half}
                  label="Salary"
                  placeholder="e.g. 150,000 - 200,000 per month"
                  value={formData.salary}
                  onChangeText={set('salary')}
                />
              </View>
            </Card>

            {/* Role details */}
            <Card title="Role details">
              <Choice
                label="Job type"
                required
                options={JOB_TYPES}
                value={formData.jobType}
                onChange={set('jobType')}
              />
              <Choice
                label="Experience level"
                required
                options={LEVELS}
                value={formData.experienceLevel}
                onChange={set('experienceLevel')}
              />
            </Card>

            {/* Description */}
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

        {/* Footer */}
        <View style={s.footer}>
          <View
            style={[
              s.footerInner,
              {
                paddingHorizontal: pad,
                maxWidth: 820,
                alignSelf: 'center',
                width: '100%',
              },
            ]}
          >
            <TouchableOpacity
              style={s.secondary}
              onPress={back}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={s.secondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.primary, loading && { opacity: 0.6 }]}
              onPress={handlePostJob}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={s.primaryText}>Post job</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  content: {
    paddingTop: 52,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.ink,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    ...shadow,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.ink,
    marginBottom: 14,
  },

  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 7,
  },
  optional: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: C.ink,
    backgroundColor: '#F8FAFC',
  },
  textArea: {
    minHeight: 120,
  },
  hint: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 5,
  },

  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: '#fff',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: C.navy,
    borderColor: C.navy,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.muted,
  },
  chipTextActive: {
    color: '#fff',
  },

  footer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingVertical: 12,
  },
  footerInner: {
    flexDirection: 'row',
    gap: 12,
  },
  secondary: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: C.ink,
  },
  primary: {
    flex: 1,
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: C.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },
});

export default EmployerPostJob;
