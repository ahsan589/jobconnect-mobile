// app/(auth)/verify-email.js
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import {
  AuthLayout, Button, C, Card, Chip, Float, Header, Hero, HeroText, HeroTitle, Note,
} from '../../components/AuthKit';
import { AuthService } from '../../src/services/authService';
import { goBackOrReplace } from '../../src/utils/navigation';

const VerifyEmailScreen = () => {
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [email] = useState(Array.isArray(params.email) ? params.email[0] : (params.email || ''));
  const [password] = useState(Array.isArray(params.password) ? params.password[0] : (params.password || ''));
  const [alreadyVerified, setAlreadyVerified] = useState(false);

  useEffect(() => {
    if (!email) {
      Alert.alert('Error', 'Email not provided');
      goBackOrReplace('/(auth)/login');
    }

    // Check if user is already logged in and verified
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && user.emailVerified) {
        setAlreadyVerified(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleResendEmail = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Cannot resend verification without email and password');
      return;
    }

    setResendLoading(true);
    try {
      const result = await AuthService.resendVerificationEmail(email, password);
      if (result.success) Alert.alert('Success', result.message);
      else Alert.alert('Error', result.error || 'Could not resend verification email');
    } catch {
      Alert.alert('Error', 'Could not resend verification email. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleOpenEmailApp = () => {
    Linking.openURL('mailto:').catch(() => Alert.alert('Error', 'No email app is available on this device.'));
  };

  const handleTryLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter your credentials to check verification');
      router.push('/(auth)/login');
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.loginWithEmail(email.trim().toLowerCase(), password);
      if (result.success) {
        if (result.user?.emailVerified) {
          Alert.alert('Verified', 'Your email is verified. Please log in.');
          router.replace('/(auth)/login');
        } else {
          Alert.alert('Not Verified', 'Please verify your email before logging in.');
        }
      } else {
        Alert.alert('Error', result.error || 'Could not check email verification');
      }
    } catch {
      Alert.alert('Error', 'Could not check email verification. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      header={<Header title="Email verification" onBack={() => goBackOrReplace('/(auth)/login')} />}
      hero={
        <Hero center>
          <Float distance={10} duration={1800}>
            <View style={{ width: 88, height: 88, borderRadius: 28, backgroundColor: C.navySoft, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="mark-email-unread" size={40} color="#fff" />
              <View style={{ position: 'absolute', top: -10, right: -10, width: 36, height: 36, borderRadius: 18, backgroundColor: C.seg.reviewed, borderWidth: 4, borderColor: C.navy, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="check" size={16} color={C.navy} />
              </View>
            </View>
          </Float>
          <HeroTitle size={28} center style={{ marginTop: 22 }}>Check your inbox</HeroTitle>
          {alreadyVerified ? (
            <HeroText center>Your email is already verified! Please go back and log in.</HeroText>
          ) : (
            <HeroText center>
              We sent a verification link to{'\n'}
              <Text style={{ color: '#fff', fontWeight: '700' }}>{email}</Text>
            </HeroText>
          )}
        </Hero>
      }
      footer={
        <>
          {!alreadyVerified && (
            <Chip icon="refresh" title={resendLoading ? 'Sending...' : 'Resend email'} onPress={handleResendEmail} loading={resendLoading} />
          )}
          <Chip icon="arrow-back" title="Back to sign in" onPress={() => router.push('/(auth)/login')} />
        </>
      }
    >
      <Card>
        {!alreadyVerified && (
          <>
            <Note>Can't find the email? Check your spam folder.</Note>
            <Button icon="email" title="Open Email App" onPress={handleOpenEmailApp} style={{ marginBottom: 10 }} />
          </>
        )}
        <Button
          variant="outline"
          icon="check-circle"
          title="I've Verified My Email"
          loadingText="Checking..."
          loading={loading}
          onPress={handleTryLogin}
        />
      </Card>
    </AuthLayout>
  );
};

export default VerifyEmailScreen;