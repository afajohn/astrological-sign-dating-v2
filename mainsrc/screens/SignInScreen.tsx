import React, { useCallback, useState } from 'react';
import { Alert, Image, ImageBackground, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View, ViewStyle } from 'react-native';
// import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { Button } from '../components/Button';

type SignInScreenProps = {
  onNavigateToRegistration?: () => void;
};

export const SignInScreen: React.FC<SignInScreenProps> = ({ onNavigateToRegistration }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [sendingReset, setSendingReset] = useState(false);

  // Sign In: For existing users with accounts
  const handleSignIn = useCallback(async () => {
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();
    
    if (!trimmedEmail || !trimmedPassword) {
      Alert.alert('Missing info', 'Please enter email and password');
      return;
    }
    
    setSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ 
        email: trimmedEmail, 
        password: trimmedPassword 
      });
      if (error) {
        Alert.alert('Sign-in failed', error.message);
      }
      // If successful, session will be updated via AuthSessionProvider's onAuthStateChange
      // App.tsx will automatically handle navigation based on profile/onboarding status
    } catch (err: any) {
      Alert.alert('Sign-in failed', err?.message || 'An unexpected error occurred');
    } finally {
      setSigningIn(false);
    }
  }, [email, password]);

  // Create Account: Navigates directly to registration onboarding screen
  const handleSignUp = useCallback(() => {
    if (onNavigateToRegistration) {
      onNavigateToRegistration();
    }
  }, [onNavigateToRegistration]);

  const handleToggleForgotPassword = useCallback(() => {
    if (!isForgotPasswordMode) {
      setResetEmail(email.trim());
      setIsForgotPasswordMode(true);
      return;
    }

    setIsForgotPasswordMode(false);
  }, [email, isForgotPasswordMode]);

  const handleBackToSignIn = useCallback(() => {
    setIsForgotPasswordMode(false);
  }, []);

  const handleSendPasswordReset = useCallback(async () => {
    const trimmedEmail = resetEmail.trim();

    if (!trimmedEmail) {
      Alert.alert('Missing email', 'Please enter the email associated with your account.');
      return;
    }

    setSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
      if (error) {
        Alert.alert('Reset failed', error.message);
        return;
      }

      Alert.alert('Email sent', 'Check your inbox for password reset instructions.');
      setIsForgotPasswordMode(false);
    } catch (err: any) {
      Alert.alert('Reset failed', err?.message || 'An unexpected error occurred');
    } finally {
      setSendingReset(false);
    }
  }, [resetEmail]);

  const backgroundImage = require('../assets/signin-background.png');
  const asdSpelledOutLogo = require('../assets/signin-screen/spelled-out-logo.png');
  const gold_monogram = require('../assets/signin-screen/gold-monogram.png');
  return (
    
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* <LinearGradient colors={['#020617', '#111827']} style={{ flex: 1 }}> */}
      <ImageBackground source={backgroundImage} style={styles.backgroundImage}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={styles.heroSection}>
          <Image source={gold_monogram} style={styles.gold_monogram} resizeMode="contain" />
            <Image source={asdSpelledOutLogo} style={styles.logoImage} resizeMode="contain" />
            {/* <Text style={{ fontSize: 16, color: '#cbd5f5', marginBottom: 20, textAlign: 'center' }}>
            Sign in to continue your cosmic journey
          </Text> */}
          </View>
          <View style={styles.formSection}>
            {/* <Text
                accessibilityRole="header"
                style={{ fontSize: 32, fontWeight: '700', marginBottom: 8, color: '#f9fafb' }}
              >
              Welcome Back
            </Text> */}
            
          
          {isForgotPasswordMode ? (
            <>
              <View style={{ width: '100%', marginBottom: 20 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#fff', marginBottom: 8 }}>Email</Text>
                <TextInput
                  accessibilityLabel="Reset email"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  placeholder="Enter your email"
                  placeholderTextColor="#9ca3af"
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  style={{
                    width: '100%',
                    borderWidth: 2,
                    borderColor: '#d1d5db',
                    borderRadius: 12,
                    padding: 18,
                    fontSize: 16,
                    backgroundColor: '#f9fafb',
                  }}
                />
              </View>
              <Text style={{ fontSize: 14, color: '#f9fafb', marginBottom: 24, textAlign: 'center' }}>
                Enter the email linked to your account and we will send password reset instructions.
              </Text>
              <Button
                title={sendingReset ? 'Sending…' : 'Send Reset Link'}
                onPress={handleSendPasswordReset}
                disabled={sendingReset}
                loading={sendingReset}
                variant="primary"
                size="large"
                fullWidth
                accessibilityLabel="Send password reset link"
                style={{ marginBottom: 12, backgroundColor: '#EBB85C' }}
                textColor="#111827"
              />
              <Button
                title="Back to Sign In"
                onPress={handleBackToSignIn}
                disabled={sendingReset}
                variant="outlineWhite"
                size="large"
                fullWidth
                accessibilityLabel="Back to sign in form"
              />
            </>
          ) : (
            <>
              <View style={{ width: '100%', marginBottom: 20 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#fff', marginBottom: 8 }}>Email</Text>
                <TextInput
                  accessibilityLabel="Email"
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  placeholder="Enter your email"
                  placeholderTextColor="#9ca3af"
                  value={email}
                  onChangeText={setEmail}
                  style={{
                    width: '100%',
                    borderWidth: 2,
                    borderColor: '#d1d5db',
                    borderRadius: 12,
                    padding: 18,
                    fontSize: 16,
                    backgroundColor: '#f9fafb',
                  }}
                />
              </View>

              <View style={{ width: '100%', marginBottom: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#fff', marginBottom: 8 }}>Password</Text>
                <View style={{ position: 'relative' }}>
                  <TextInput
                    accessibilityLabel="Password"
                    placeholder="Enter your password"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                    style={{
                      width: '100%',
                      borderWidth: 2,
                      borderColor: '#d1d5db',
                      borderRadius: 12,
                      padding: 18,
                      paddingRight: 50,
                      fontSize: 16,
                      backgroundColor: '#f9fafb',
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: 16,
                      top: 0,
                      bottom: 0,
                      justifyContent: 'center',
                      alignItems: 'center',
                      width: 40,
                    }}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    accessibilityRole="button"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={{ fontSize: 18, color: '#6b7280' }}>
                      {showPassword ? '🙈' : '👁️'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity
                onPress={handleToggleForgotPassword}
                accessibilityRole="button"
                accessibilityLabel="Forgot password"
                style={{ alignSelf: 'flex-end', marginBottom: 24 }}
              >
                <Text style={{ color: '#facc15', fontWeight: '600' }}>Forgot password?</Text>
              </TouchableOpacity>

              <Button
                title={signingIn ? 'Signing in…' : 'Sign In'}
                onPress={handleSignIn}
                disabled={signingIn}
                loading={signingIn}
                variant="primary"
                size="large"
                fullWidth
                accessibilityLabel="Sign in"
                style={{ marginBottom: 16, backgroundColor: '#EBB85C' }}
                textColor="#111827"
              />
              <Button
                title="Create Account"
                onPress={handleSignUp}
                disabled={signingIn}
                variant="outlineWhite"
                size="large"
                fullWidth
                accessibilityLabel="Create account"
              />
            </>
          )}
          </View>
        </KeyboardAvoidingView>
      </ImageBackground>
      {/* </LinearGradient> */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 100,
    paddingBottom: 28,
    gap: 10,
    marginBottom:60,
  },
  logoImage: {
    width: '100%',
  },
  gold_monogram: {
    width: '100%',
    maxWidth: 100,
 
  },
  formSection: {
    marginTop: 0,
    flex: .5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
});

export default SignInScreen;


