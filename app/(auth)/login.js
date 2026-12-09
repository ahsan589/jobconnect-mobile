// app/(auth)/login.js
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import {
  AuthLayout, Button, C, Card, CardTitle, Divider, Field, Header, Hero, HeroText, HeroTitle,
  Legend, PasswordField, Pipeline, TextLink,
} from '../../components/AuthKit';
import { useAuth } from '../../src/contexts/AuthContext';
import { AuthService } from '../../src/services/authService';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, isVerified, userData } = useAuth();

  // Redirect if already logged in and verified
  if (user && isVerified && userData) {
    if (userData.role === 'jobseeker') {
      router.replace('/(main)/jobseeker/dashboard');
    } else if (userData.role === 'employer') {
      router.replace('/(main)/employer/dashboard');
    } else {
      router.replace('/(main)');
    }
    return null;
  }

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    let result;
    try {
      result = await AuthService.loginWithEmail(email.trim().toLowerCase(), password);
    } catch {
      Alert.alert('Login Failed', 'Could not sign in. Please try again.');
      setLoading(false);
      return;
    }
    setLoading(false);

    if (result.success) {
      // Redirect based on user role
      if (result.userData?.role === 'jobseeker') {
        router.replace('/(main)/jobseeker/dashboard');
      } else if (result.userData?.role === 'employer') {
        router.replace('/(main)/employer/dashboard');
      } else {
        // Fallback to main index which uses DashboardRedirect
        router.replace('/(main)');
      }
    } else {
      if (result.error.includes('verified')) {
        // Offer to resend verification email
        Alert.alert('Email Not Verified', result.error, [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Resend Verification',
            onPress: () => router.push({ pathname: '/(auth)/verify-email', params: { email, password } }),
          },
        ]);
      } else {
        Alert.alert('Login Failed', result.error);
      }
    }
  };

  return (
    <AuthLayout
      header={<Header />}
      hero={
        <Hero>
          <HeroTitle>{'Find work.\nHire talent.'}</HeroTitle>
          <HeroText>Apply, review and interview in one place.</HeroText>
          <Pipeline segments={[{ n: 5, c: C.seg.new }, { n: 3, c: C.seg.reviewed }, { n: 2, c: C.seg.interview }]} />
          <Legend
            items={[
              { label: 'Apply', c: C.seg.new },
              { label: 'Review', c: C.seg.reviewed },
              { label: 'Interview', c: C.seg.interview },
            ]}
          />
        </Hero>
      }
    >
      <Card>
        <CardTitle title="Sign in" subtitle="Continue to your account." />
        <Field
          label="Email"
          icon="email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <PasswordField
          label="Password"
          placeholder="Your password"
          value={password}
          onChangeText={setPassword}
          autoComplete="password"
        />
        <View style={{ alignItems: 'flex-end' }}>
          <TextLink title="Forgot password?" onPress={() => router.push('/(auth)/forgot-password')} />
        </View>
        <Button title="Sign in" loadingText="Logging in..." loading={loading} onPress={handleLogin} style={{ marginTop: 4 }} />
        <Divider label="New to JobConnect?" />
        <Button variant="outline" title="Create an account" onPress={() => router.push('/(auth)/register')} />
      </Card>
    </AuthLayout>
  );
};

export default LoginScreen;