// app/(auth)/register.js
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import {
  AuthLayout, Button, C, Card, Field, Header, Hero, HeroLabel, HeroText, HeroTitle, PasswordField,
  Pipeline, Segmented, Strength, TextLink,
} from '../../components/AuthKit';
import { useAuth } from '../../src/contexts/AuthContext';
import { AuthService } from '../../src/services/authService';
import { goBackOrReplace } from '../../src/utils/navigation';
import { validateEmail, validatePassword } from '../../src/utils/validation';

const ROLES = [
  { key: 'jobseeker', label: 'Job Seeker', icon: 'person' },
  { key: 'employer', label: 'Employer', icon: 'business' },
];

const RegisterScreen = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    userRole: 'jobseeker',
  });
  const [passwordStrength, setPasswordStrength] = useState({});
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Redirect if already logged in and verified
  useEffect(() => {
    if (user) {
      router.replace('/(main)');
    }
  }, [user]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (field === 'password') {
      setPasswordStrength(validatePassword(value));
    }
  };

  const handleRegister = async () => {
    if (!formData.email || !formData.password || !formData.confirmPassword) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    if (!validateEmail(formData.email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      Alert.alert('Weak Password', passwordValidation.message);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.registerWithEmail(formData.email, formData.password, formData.userRole);

      if (result.success) {
        // Send them to verify-email screen
        router.push({
          pathname: '/(auth)/verify-email',
          params: { email: formData.email, password: formData.password },
        });
      } else {
        Alert.alert('Registration Failed', result.error || 'An unknown error occurred');
      }
    } catch (error) {
      Alert.alert('Error', 'Registration failed. Please try again.');
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Don't render anything if user exists (will redirect)
  if (user) {
    return null;
  }

  return (
    <AuthLayout
      header={<Header onBack={() => goBackOrReplace('/(auth)/login')} />}
      hero={
        <Hero>
          <HeroLabel>Join JobConnect</HeroLabel>
          <HeroTitle size={30}>Create your account</HeroTitle>
          <Pipeline height={6} style={{ marginTop: 16 }} segments={[{ n: 1, c: C.seg.new }, { n: 1, c: C.navySoft }]} />
          <HeroText small>Step 1 of 2 · Account details</HeroText>
        </Hero>
      }
      footer={
        <>
          <Text style={{ fontSize: 14, color: C.muted }}>Already have an account?</Text>
          <TextLink title="Sign in" onPress={() => router.push('/(auth)/login')} />
        </>
      }
    >
      <Card>
        <Segmented
          label="I am a…"
          options={ROLES}
          value={formData.userRole}
          onChange={(v) => handleInputChange('userRole', v)}
        />
        <Field
          label="Email"
          icon="email"
          placeholder="you@example.com"
          value={formData.email}
          onChangeText={(t) => handleInputChange('email', t)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <PasswordField
          label="Password"
          placeholder="Create a password"
          value={formData.password}
          onChangeText={(t) => handleInputChange('password', t)}
          autoComplete="password-new"
          style={formData.password.length > 0 ? { marginBottom: 8 } : null}
        />
        {formData.password.length > 0 && (
          <Strength length={formData.password.length} valid={!!passwordStrength.isValid} message={passwordStrength.message} />
        )}
        <PasswordField
          label="Confirm password"
          placeholder="Repeat your password"
          value={formData.confirmPassword}
          onChangeText={(t) => handleInputChange('confirmPassword', t)}
          autoComplete="password-new"
        />
        <Button title="Create Account" loadingText="Creating Account..." loading={loading} onPress={handleRegister} style={{ marginTop: 4 }} />
      </Card>
    </AuthLayout>
  );
};

export default RegisterScreen;