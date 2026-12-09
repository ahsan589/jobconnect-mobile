// app/(auth)/forgot-password.js
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import {
  AuthLayout, Button, Card, Field, Header, Hero, HeroText, HeroTitle, PulseIcon, TextLink,
} from '../../components/AuthKit';
import { useAuth } from '../../src/contexts/AuthContext';
import { AuthService } from '../../src/services/authService';
import { goBackOrReplace } from '../../src/utils/navigation';

const ForgotPasswordScreen = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Redirect if already logged in
  if (user) {
    router.replace('/(main)');
    return null;
  }

  const handleResetPassword = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.resetPassword(normalizedEmail);
      if (result.success) {
        Alert.alert(
          'Email Sent',
          'Password reset instructions have been sent to your email',
          [{ text: 'OK', onPress: () => router.push('/(auth)/login') }]
        );
      } else {
        Alert.alert('Error', result.error || 'Could not send reset instructions');
      }
    } catch {
      Alert.alert('Error', 'Could not send reset instructions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      header={<Header title="Account recovery" onBack={() => goBackOrReplace('/(auth)/login')} />}
      hero={
        <Hero center>
          <PulseIcon size={72}><MaterialIcons name="lock-reset" size={32} color="#fff" /></PulseIcon>
          <HeroTitle size={28} center style={{ marginTop: 20 }}>Reset password</HeroTitle>
          <HeroText center>Enter the email linked to your account and we will send you a link.</HeroText>
        </Hero>
      }
      footer={<TextLink title="Back to sign in" onPress={() => router.push('/(auth)/login')} />}
    >
      <Card>
        <Field
          icon="email"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <Button title="Send Reset Instructions" loadingText="Sending..." loading={loading} onPress={handleResetPassword} style={{ marginTop: 4 }} />
      </Card>
    </AuthLayout>
  );
};

export default ForgotPasswordScreen;