import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import RoleGuard from '../../../src/components/RoleGuard';
import { goBackOrReplace } from '../../../src/utils/navigation';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  blue: '#2563EB',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#64748B',
  line: '#E2E8F0',
};

const RESOURCES = [
  {
    icon: 'description',
    title: 'Build a stronger resume',
    description: 'Make it easy for employers to see how your experience fits the role.',
    tips: [
      'Tailor your skills and experience to each job description.',
      'Use clear bullet points and include measurable results where possible.',
      'Proofread your resume and keep your contact details current.',
    ],
    action: 'Update profile',
    route: '/(main)/jobseeker/edit-profile',
  },
  {
    icon: 'search',
    title: 'Search with a plan',
    description: 'Focus your time on roles that match your goals and qualifications.',
    tips: [
      'Use job type and location filters to narrow your search.',
      'Review requirements before applying and save roles to revisit.',
      'Keep track of applications and follow up professionally.',
    ],
    action: 'Explore jobs',
    route: '/(main)/jobseeker/jobs',
  },
  {
    icon: 'record-voice-over',
    title: 'Prepare for interviews',
    description: 'Practice concise answers and arrive ready to ask thoughtful questions.',
    tips: [
      'Research the employer and understand the role.',
      'Use Situation, Task, Action, Result to structure examples.',
      'Test your connection and choose a quiet place for online interviews.',
    ],
    action: 'Practice with AI',
    route: '/(main)/jobseeker/chatbot',
  },
  {
    icon: 'verified-user',
    title: 'Stay safe while job hunting',
    description: 'Protect your personal information throughout the hiring process.',
    tips: [
      'Verify the employer and job listing before sharing sensitive details.',
      'Be cautious if someone asks you to pay to apply or secure a position.',
      'Use the app’s messaging tools to keep job-related conversations organized.',
    ],
    action: 'View applications',
    route: '/(main)/jobseeker/applications',
  },
];

const ResourceCard = ({ item }) => (
  <View style={s.card}>
    <View style={s.cardHeading}>
      <View style={s.iconWrap}>
        <MaterialIcons name={item.icon} size={22} color={C.blue} />
      </View>
      <View style={s.headingText}>
        <Text style={s.cardTitle}>{item.title}</Text>
        <Text style={s.description}>{item.description}</Text>
      </View>
    </View>
    <View style={s.tips}>
      {item.tips.map((tip) => (
        <View key={tip} style={s.tipRow}>
          <View style={s.bullet} />
          <Text style={s.tipText}>{tip}</Text>
        </View>
      ))}
    </View>
    <TouchableOpacity
      style={s.action}
      onPress={() => router.push(item.route)}
      accessibilityRole="button"
    >
      <Text style={s.actionText}>{item.action}</Text>
      <MaterialIcons name="arrow-forward" size={18} color={C.blue} />
    </TouchableOpacity>
  </View>
);

const ResourcesScreen = () => (
  <RoleGuard requiredRole="jobseeker">
    <SafeAreaView style={s.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={s.header}>
        <TouchableOpacity
          style={s.backButton}
          onPress={() => goBackOrReplace('/(main)/jobseeker/dashboard')}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={22} color={C.navy} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Career resources</Text>
        <View style={s.headerSpacer} />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
      >
        <Text style={s.intro}>
          Practical guidance to help you prepare, apply, and move forward in your job search.
        </Text>
        {RESOURCES.map((item) => (
          <ResourceCard key={item.title} item={item} />
        ))}
      </ScrollView>
    </SafeAreaView>
  </RoleGuard>
);

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: C.ink },
  headerSpacer: { width: 44 },
  content: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  intro: {
    fontSize: 15,
    lineHeight: 22,
    color: C.muted,
    marginTop: 8,
    marginBottom: 14,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.line,
  },
  cardHeading: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingText: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  description: { marginTop: 4, fontSize: 13, lineHeight: 19, color: C.muted },
  tips: { gap: 10, marginTop: 16 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.blue,
    marginTop: 7,
  },
  tipText: { flex: 1, fontSize: 14, lineHeight: 20, color: C.ink },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: C.line,
    marginTop: 16,
    paddingTop: 10,
  },
  actionText: { fontSize: 14, fontWeight: '700', color: C.blue },
});

export default ResourcesScreen;
