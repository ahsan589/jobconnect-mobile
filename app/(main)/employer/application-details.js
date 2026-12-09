// app/(main)/employer/application-details.js
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import RoleGuard from '../../../src/components/RoleGuard';
import { useAuth } from '../../../src/contexts/AuthContext';
import { JobService } from '../../../src/services/jobService';
import { messageService } from '../../../src/services/messageService';
import { goBackOrReplace } from '../../../src/utils/navigation';

const C = {
  bg: '#F1F5F9',
  card: '#FFFFFF',
  navy: '#0B1F3A',
  navySoft: '#1E3A5F',
  blue: '#2563EB',
  blueText: '#1D4ED8',
  blueTint: '#DBEAFE',
  ink: '#0B1F3A',
  muted: '#64748B',
  line: '#E2E8F0',
  onNavyMuted: '#9FB3C8',
};

const STATUS = {
  pending: { label: 'New', bg: '#E3EEFF', fg: '#1D4ED8' },
  reviewed: { label: 'Reviewed', bg: '#D8F5E7', fg: '#047857' },
  interview: { label: 'Interview', bg: '#FFF0CC', fg: '#92400E' },
  accepted: { label: 'Accepted', bg: '#D1FAE5', fg: '#065F46' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', fg: '#991B1B' },
};

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';

/* ---------- Small pieces ---------- */

const Section = ({ title, icon, children }) => (
  <View style={s.card}>
    <View style={s.sectionHead}>
      <View style={s.sectionIcon}>
        <MaterialIcons name={icon} size={18} color={C.blueText} />
      </View>
      <Text style={s.sectionTitle}>{title}</Text>
    </View>
    {children}
  </View>
);

const InfoRow = ({ label, value, onPress, icon }) => (
  <TouchableOpacity
    disabled={!onPress}
    onPress={onPress}
    style={s.infoRow}
    activeOpacity={onPress ? 0.7 : 1}
  >
    <MaterialIcons name={icon} size={18} color={C.muted} />
    <View style={{ flex: 1 }}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, onPress && { color: C.blueText }]}>
        {value || 'N/A'}
      </Text>
    </View>
    {onPress && (
      <MaterialIcons name="open-in-new" size={16} color={C.blueText} />
    )}
  </TouchableOpacity>
);

const Timeline = ({ items }) =>
  items.map((it, i) => (
    <View key={i} style={s.tlRow}>
      <View style={s.tlRail}>
        <View style={s.tlDot} />
        {i < items.length - 1 && <View style={s.tlLine} />}
      </View>
      <View style={{ flex: 1, paddingBottom: i < items.length - 1 ? 18 : 0 }}>
        <Text style={s.tlTitle}>{it.title}</Text>
        <Text style={s.tlSub}>{it.sub}</Text>
        <Text style={s.tlMeta}>{it.period}</Text>
        {!!it.extra && <Text style={s.tlExtra}>{it.extra}</Text>}
      </View>
    </View>
  ));

/* ---------- Screen ---------- */

const ApplicationDetails = () => {
  const { applicationId } = useLocalSearchParams();
  const { user } = useAuth();
  const { width } = useWindowDimensions();

  const isTablet = width >= 600;
  const isDesktop = width >= 900;

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messaging, setMessaging] = useState(false);
  const [showResume, setShowResume] = useState(false);

  useEffect(() => {
    if (applicationId) loadApplicationDetails(applicationId);
  }, [applicationId]);

  const loadApplicationDetails = async (id) => {
    setLoading(true);
    try {
      const result = await JobService.getApplicationById(id);
      if (result.success) {
        setApplication(result.data);
      } else {
        Alert.alert('Error', result.error || 'Application not found');
      }
    } catch (error) {
      console.error('Error loading application:', error);
      Alert.alert('Error', 'Failed to load application details.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadResume = async () => {
    if (!application?.resumeUrl) return;
    try {
      if (application.resumeUrl.startsWith('data:')) {
        await Share.share({
          url: application.resumeUrl,
          message: 'Resume',
          title: application.resumeFileName || 'resume.pdf',
        });
      } else {
        const supported = await Linking.canOpenURL(application.resumeUrl);
        if (supported) await Linking.openURL(application.resumeUrl);
        else Alert.alert('Error', 'Cannot download resume');
      }
    } catch (error) {
      console.error('Error downloading resume:', error);
      Alert.alert('Error', 'Failed to download resume');
    }
  };

  const handleMessageCandidate = async () => {
    if (!application || !user) return;
    setMessaging(true);
    try {
      const applicantId = application.applicantId || application.userId;
      if (!applicantId) {
        Alert.alert('Error', 'Cannot find applicant information');
        return;
      }
      const result = await messageService.createConversation(
        user.uid,
        applicantId,
        application.jobId
      );
      if (result.success) {
        router.push({
          pathname: '/(main)/employer/message',
          params: { conversationId: result.id },
        });
      } else {
        Alert.alert('Error', result.error || 'Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      Alert.alert('Error', 'Failed to start conversation');
    } finally {
      setMessaging(false);
    }
  };

  const back = () => goBackOrReplace('/(main)/employer/candidates');

  if (loading) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.blue} />
          <Text style={s.centerText}>Loading application details...</Text>
        </View>
      </RoleGuard>
    );
  }

  if (!application) {
    return (
      <RoleGuard requiredRole="employer">
        <View style={s.center}>
          <MaterialIcons name="error-outline" size={48} color="#94A3B8" />
          <Text style={s.centerTitle}>Application not found</Text>
          <Text style={s.centerText}>
            This application may have been removed or is unavailable.
          </Text>
          <TouchableOpacity onPress={back} style={s.primaryBtn}>
            <Text style={s.primaryBtnText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </RoleGuard>
    );
  }

  const name =
    application.applicantName ||
    application.name ||
    application.fullName ||
    application.userName ||
    'N/A';
  const st = STATUS[application.status] || STATUS.pending;
  const applied = application.appliedAt?.toDate
    ? application.appliedAt.toDate()
    : null;

  const experience = Array.isArray(application.applicantExperience)
    ? application.applicantExperience.map((e) => ({
        title: e.position,
        sub: e.company,
        period: `${e.startDate} - ${
          e.currentlyWorking ? 'Present' : e.endDate || 'Present'
        }`,
        extra: e.description,
      }))
    : [];

  const education = Array.isArray(application.applicantEducation)
    ? application.applicantEducation.map((e) => ({
        title: e.degree,
        sub: e.school,
        period: `${e.startYear} - ${
          e.currentlyStudying ? 'Present' : e.endYear || 'Present'
        }`,
        extra: [
          e.cgpa && `CGPA: ${e.cgpa}`,
          e.percentage && `Percentage: ${e.percentage}`,
        ]
          .filter(Boolean)
          .join(' | '),
      }))
    : [];

  const skills = application.applicantSkills || [];

  const mainCol = (
    <View style={s.col}>
      <Section title="Cover letter" icon="description">
        <Text style={s.body}>
          {application.coverLetter || 'No cover letter provided.'}
        </Text>
      </Section>

      <Section title="Experience" icon="work-outline">
        {experience.length ? (
          <Timeline items={experience} />
        ) : (
          <Text style={s.bodyMuted}>No experience listed.</Text>
        )}
      </Section>

      <Section title="Education" icon="school">
        {education.length ? (
          <Timeline items={education} />
        ) : (
          <Text style={s.bodyMuted}>No education listed.</Text>
        )}
      </Section>
    </View>
  );

  const sideCol = (
    <View style={s.col}>
      <Section title="Contact" icon="contact-mail">
        <InfoRow
          icon="mail-outline"
          label="Email"
          value={application.applicantEmail}
          onPress={
            application.applicantEmail
              ? () => Linking.openURL(`mailto:${application.applicantEmail}`)
              : null
          }
        />
        <InfoRow
          icon="phone"
          label="Phone"
          value={application.applicantPhone}
          onPress={
            application.applicantPhone
              ? () => Linking.openURL(`tel:${application.applicantPhone}`)
              : null
          }
        />
      </Section>

      {skills.length > 0 && (
        <Section title="Skills" icon="bolt">
          <View style={s.chips}>
            {skills.map((sk, i) => (
              <View key={i} style={s.chip}>
                <Text style={s.chipText}>{sk}</Text>
              </View>
            ))}
          </View>
        </Section>
      )}

      <Section title="Job details" icon="business-center">
        <InfoRow
          icon="work-outline"
          label="Job title"
          value={application.jobTitle}
        />
        <InfoRow
          icon="apartment"
          label="Company"
          value={application.companyName}
        />
        <InfoRow
          icon="event"
          label="Applied"
          value={applied ? applied.toLocaleString() : 'N/A'}
        />
      </Section>
    </View>
  );

  return (
    <RoleGuard requiredRole="employer">
      <View style={s.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 48 }}
        >
          <View
            style={[
              s.content,
              {
                paddingHorizontal: isDesktop ? 32 : isTablet ? 24 : 16,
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
                <MaterialIcons name="arrow-back" size={22} color={C.navy} />
              </TouchableOpacity>
              <Text style={s.topTitle}>Application details</Text>
              <View style={{ width: 44 }} />
            </View>

            {/* Candidate hero */}
            <View style={s.hero}>
              <View style={s.heroTop}>
                <View style={s.heroAvatar}>
                  <Text style={s.heroAvatarText}>{initials(name)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.heroName} numberOfLines={2}>
                    {name}
                  </Text>
                  <Text style={s.heroSub} numberOfLines={1}>
                    Applied for {application.jobTitle || 'this job'}
                  </Text>
                </View>
                <View style={[s.pill, { backgroundColor: st.bg }]}>
                  <Text style={[s.pillText, { color: st.fg }]}>{st.label}</Text>
                </View>
              </View>

              <View
                style={[
                  s.heroActions,
                  isDesktop && { maxWidth: 480 },
                ]}
              >
                <TouchableOpacity
                  onPress={handleMessageCandidate}
                  disabled={messaging}
                  style={[s.heroBtn, messaging && { opacity: 0.6 }]}
                  activeOpacity={0.85}
                >
                  <MaterialIcons
                    name="chat-bubble-outline"
                    size={18}
                    color={C.navy}
                  />
                  <Text style={s.heroBtnText}>
                    {messaging ? 'Starting...' : 'Message'}
                  </Text>
                </TouchableOpacity>

                {!!application.resumeUrl && (
                  <>
                    <TouchableOpacity
                      onPress={() => setShowResume(true)}
                      style={s.heroBtnGhost}
                      activeOpacity={0.85}
                    >
                      <MaterialIcons name="visibility" size={18} color="#fff" />
                      <Text style={s.heroBtnGhostText}>Resume</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleDownloadResume}
                      style={s.heroIconGhost}
                      accessibilityLabel="Download resume"
                    >
                      <MaterialIcons
                        name="file-download"
                        size={20}
                        color="#fff"
                      />
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>

            {/* Body */}
            <View
              style={[
                s.bodyWrap,
                isDesktop && { flexDirection: 'row' },
              ]}
            >
              {isDesktop ? (
                <>
                  <View style={{ flex: 1.5 }}>{mainCol}</View>
                  <View style={{ flex: 1 }}>{sideCol}</View>
                </>
              ) : (
                <>
                  {sideCol}
                  {mainCol}
                </>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Resume viewer */}
        <Modal
          visible={showResume}
          animationType="slide"
          onRequestClose={() => setShowResume(false)}
        >
          <View style={s.modal}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Resume</Text>
              <TouchableOpacity
                style={s.iconBtn}
                onPress={() => setShowResume(false)}
              >
                <MaterialIcons name="close" size={22} color={C.navy} />
              </TouchableOpacity>
            </View>
            <WebView
              source={{ uri: application.resumeUrl }}
              style={{ flex: 1 }}
              startInLoadingState
              scalesPageToFit
            />
          </View>
        </Modal>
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
  content: {
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    paddingTop: 52,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg,
    padding: 24,
  },
  centerTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '800',
    color: C.ink,
  },
  centerText: {
    marginTop: 8,
    fontSize: 14,
    color: C.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: C.navy,
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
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

  hero: {
    backgroundColor: C.navy,
    borderRadius: 28,
    padding: 20,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: C.blueText,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  heroSub: {
    fontSize: 13,
    color: C.onNavyMuted,
    marginTop: 3,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  heroBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: C.navy,
  },
  heroBtnGhost: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: C.navySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroBtnGhostText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
  },
  heroIconGhost: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: C.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  bodyWrap: {
    gap: 16,
    marginTop: 16,
  },
  col: {
    gap: 16,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 24,
    padding: 18,
    ...shadow,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: C.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.ink,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: C.ink,
  },
  bodyMuted: {
    fontSize: 14,
    color: C.muted,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 12,
    color: C.muted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: C.ink,
    marginTop: 1,
  },

  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: C.blueTint,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.blueText,
  },

  tlRow: {
    flexDirection: 'row',
    gap: 12,
  },
  tlRail: {
    alignItems: 'center',
    width: 12,
  },
  tlDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.blue,
    marginTop: 5,
  },
  tlLine: {
    flex: 1,
    width: 2,
    backgroundColor: C.line,
    marginTop: 4,
  },
  tlTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: C.ink,
  },
  tlSub: {
    fontSize: 13,
    color: C.muted,
    marginTop: 2,
  },
  tlMeta: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  tlExtra: {
    fontSize: 13,
    color: C.ink,
    lineHeight: 19,
    marginTop: 6,
  },

  modal: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.ink,
  },
});

export default ApplicationDetails;
