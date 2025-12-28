import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Dimensions, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { supabase } from '../lib/supabase';
import { upsertMyProfile } from '../lib/profiles/api';
import { uploadProfileImage } from '../lib/storage/uploadImage';
import { validatePickedImage } from '../lib/image/validateImage';
import { calculateWesternSign, calculateChineseSign } from '../lib/utils/signCalculator';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { Button } from '../components/Button';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type RegistrationOnboardingScreenProps = {
  onComplete: () => void;
  onCancel?: () => void; // Handler to cancel/exit registration flow
};

type RegistrationData = {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  birthDate: string; // YYYY-MM-DD
  gender: 'male' | 'female' | '';
  seeking: 'male' | 'female' | '';
  country: 'Philippines' | 'Thailand' | '';
  bio: string;
  photoUri: string | null;
};

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9; // Added step 9 for email verification
const TOTAL_STEPS = 8; // Total profile steps (excluding email verification)
const EMAIL_VERIFICATION_STEP = 9 as const; // Special step for email verification

export const RegistrationOnboardingScreen: React.FC<RegistrationOnboardingScreenProps> = ({ onComplete, onCancel }) => {
  const { session } = useSupabaseAuth();
  const sessionUserId = session?.user.id;
  // Store the created user ID from step 1, in case email confirmation is required and there's no session yet
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);
  // Use session userId if available, otherwise use createdUserId
  const userId = sessionUserId || createdUserId;
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [saving, setSaving] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [data, setData] = useState<RegistrationData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    birthDate: '',
    gender: '',
    seeking: '',
    country: '',
    bio: '',
    photoUri: null,
  });

  const westernSign = useMemo(() => (data.birthDate ? calculateWesternSign(data.birthDate) : null), [data.birthDate]);
  const chineseSign = useMemo(() => (data.birthDate ? calculateChineseSign(data.birthDate) : null), [data.birthDate]);

  const handleNext = useCallback(async () => {
    // Step 1: Create account with email/password
    if (currentStep === 1) {
      const trimmedEmail = data.email.trim();
      const trimmedPassword = data.password.trim();
      const trimmedConfirmPassword = data.confirmPassword.trim();
      
      if (!trimmedEmail || !trimmedPassword || !trimmedConfirmPassword) {
        Alert.alert('Missing info', 'Please enter email and password');
        return;
      }
      
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        Alert.alert('Invalid email', 'Please enter a valid email address');
        return;
      }
      
      // Validate password length
      if (trimmedPassword.length < 6) {
        Alert.alert('Invalid password', 'Password must be at least 6 characters long');
        return;
      }

      // Validate password confirmation
      if (trimmedPassword !== trimmedConfirmPassword) {
        Alert.alert('Password mismatch', 'Passwords do not match');
        return;
      }

      setCreatingAccount(true);
      try {
        console.log('Creating account for email:', trimmedEmail);
        
        // Get Supabase URL from config for redirect URL
        // For React Native, we need a valid redirect URL even if we handle it differently
        // Using the Supabase project URL with a confirmation path
        // The redirect URL must be whitelisted in Supabase Dashboard → Authentication → URL Configuration
        const configExtra = Constants?.expoConfig?.extra ?? {};
        const manifestExtra = Constants?.manifest2?.extra?.expoClient?.extra ?? Constants?.manifest?.extra ?? {};
        const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL 
          || (configExtra.publicSupabaseUrl as string | undefined)
          || (manifestExtra.publicSupabaseUrl as string | undefined)
          || '';
        const redirectUrl = supabaseUrl 
          ? `${supabaseUrl}/auth/v1/callback`
          : undefined;
        
        console.log('Using redirect URL:', redirectUrl);
        
        const { data: signUpData, error } = await supabase.auth.signUp({ 
          email: trimmedEmail, 
          password: trimmedPassword,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              // Additional user metadata if needed
            }
          }
        });
        
        console.log('Sign-up response:', {
          hasUser: !!signUpData?.user,
          hasSession: !!signUpData?.session,
          userId: signUpData?.user?.id,
          emailConfirmed: signUpData?.user?.email_confirmed_at,
          error: error?.message,
          email: signUpData?.user?.email
        });
        
        // Log additional info for debugging
        if (signUpData?.user) {
          console.log('User created:', {
            id: signUpData.user.id,
            email: signUpData.user.email,
            emailConfirmed: signUpData.user.email_confirmed_at,
            createdAt: signUpData.user.created_at
          });
        }
        
        if (error) {
          console.error('Sign-up error:', error);
          let errorMessage = error.message || 'Failed to create account. Please try again.';
          
          // Provide helpful error messages
          if (error.message?.toLowerCase().includes('rate limit') || error.message?.toLowerCase().includes('too many')) {
            errorMessage = 'Rate limit exceeded. Please wait a few minutes before trying again.\n\nNote: Free Supabase tier allows only 3 emails per hour. Consider configuring custom SMTP for higher limits.';
          } else if (error.message?.toLowerCase().includes('email') && error.message?.toLowerCase().includes('already')) {
            errorMessage = 'An account with this email already exists. Please sign in instead.';
          }
          
          Alert.alert('Sign-up failed', errorMessage);
          setCreatingAccount(false);
          return;
        }
        
        if (!signUpData?.session && !signUpData?.user?.email_confirmed_at) {
          console.log('⚠️ Email verification required - check Supabase Dashboard settings if no email received');
          console.log('1. Go to Supabase Dashboard → Authentication → Settings → Email Auth');
          console.log('2. Ensure "Enable email confirmations" is ON');
          console.log('3. Check if SMTP is configured or if using built-in (limited to 3 emails/hour)');
          console.log('4. Check spam folder');
          console.log('5. Verify redirect URL is configured in Supabase Dashboard → Authentication → URL Configuration');
        }

        if (!signUpData?.user) {
          Alert.alert(
            'Account creation failed',
            'No user data returned. Please try again or check your Supabase configuration.'
          );
          setCreatingAccount(false);
          return;
        }

        // Store the user ID for later use (even if there's no session yet)
        if (signUpData.user.id) {
          setCreatedUserId(signUpData.user.id);
        }

        // Check if email confirmation is required
        const requiresEmailConfirmation = !signUpData.user.email_confirmed_at && !signUpData.session;

        if (signUpData?.session) {
          // Account created and user signed in immediately (email confirmation disabled or auto-confirmed)
          console.log('Account created and session established immediately');
          // Wait a moment for session to propagate, then continue to next step
          setTimeout(() => {
            setCurrentStep(2);
          }, 100);
        } else if (requiresEmailConfirmation) {
          // Account created but email confirmation required
          // Move to email verification step instead of allowing to continue
          console.log('Account created, email confirmation required - showing verification step');
          Alert.alert(
            'Verification Email Sent',
            'We\'ve sent a verification email to ' + trimmedEmail + '. Please check your inbox (including spam folder) and click the verification link.\n\nAfter verifying, click "I\'ve Verified My Email" to continue.',
            [{ text: 'OK' }]
          );
          setCurrentStep(EMAIL_VERIFICATION_STEP);
        } else {
          // Unexpected state
          console.warn('Unexpected sign-up state:', signUpData);
          Alert.alert(
            'Account creation initiated',
            'Please check your email for further instructions.'
          );
        }
      } catch (err: any) {
        console.error('Registration error:', err);
        Alert.alert('Registration failed', err?.message || 'An unexpected error occurred. Please try again.');
      } finally {
        setCreatingAccount(false);
      }
      return; // Don't proceed until account is created
    }
    
    // Validate current step (shifted by 1 since step 1 is now email/password)
    if (currentStep === 2) {
      if (!data.firstName.trim()) {
        Alert.alert('Required', 'Please enter your first name.');
        return;
      }
    } else if (currentStep === 3) {
      if (!data.birthDate) {
        Alert.alert('Required', 'Please select your birth date.');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data.birthDate)) {
        Alert.alert('Invalid date', 'Please select a valid birth date.');
        return;
      }
    } else if (currentStep === 4) {
      if (!data.gender) {
        Alert.alert('Required', 'Please select your gender.');
        return;
      }
    } else if (currentStep === 5) {
      if (!data.seeking) {
        Alert.alert('Required', 'Please select who you are seeking.');
        return;
      }
    } else if (currentStep === 6) {
      if (!data.country) {
        Alert.alert('Required', 'Please select your country.');
        return;
      }
    } else if (currentStep === 8) {
      // Final step - save profile
      if (!userId) {
        Alert.alert('Error', 'User ID not found. Please sign in again.');
        return;
      }

      if (data.bio.length > 500) {
        Alert.alert('Validation', 'Bio must be 500 characters or fewer.');
        return;
      }

      setSaving(true);
      try {
        let profilePhotoPath: string | null = null;

        // Upload photo if selected (photoUri is already validated from step 6)
        if (data.photoUri) {
          try {
            // Upload the photo that was already picked in step 6
            const uploadResult = await uploadProfileImage(
              userId, 
              data.photoUri, 
              'profile-photos', 
              'image/jpeg'
            );
            profilePhotoPath = uploadResult.path;
          } catch (photoError: any) {
            console.error('Photo upload error:', photoError);
            // Continue without photo if upload fails - user can add later
          }
        }

        // Save profile
        // Use email from session if available, otherwise use email from registration data
        const userEmail = session?.user.email ?? (data.email.trim() || undefined);
        await upsertMyProfile(
          userId,
          {
            email: userEmail,
            first_name: data.firstName.trim() || null,
            last_name: data.lastName.trim() || null,
            birth_date: data.birthDate || null,
            gender: data.gender || null,
            seeking: data.seeking || null,
            country: data.country || null,
            bio: data.bio.trim() || null,
            profile_photo: profilePhotoPath,
          },
          {
            western_sign: westernSign,
            chinese_sign: chineseSign,
          }
        );

        onComplete();
      } catch (error: any) {
        Alert.alert('Save failed', String(error?.message ?? error));
      } finally {
        setSaving(false);
      }
      return;
    }

    // Move to next step (skip email verification step in normal flow)
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep((currentStep + 1) as Step);
    }
  }, [currentStep, data, userId, session, westernSign, chineseSign, onComplete, creatingAccount]);

  const handleBack = useCallback(() => {
    // On step 1, cancel/exit registration flow
    if (currentStep === 1) {
      if (onCancel) {
        Alert.alert(
          'Cancel Registration?',
          'Are you sure you want to cancel? Your progress will not be saved.',
          [
            {
              text: 'Continue Registration',
              style: 'cancel',
            },
            {
              text: 'Cancel',
              style: 'destructive',
              onPress: () => {
                onCancel();
              },
            },
          ]
        );
      }
      return;
    }
    
    // Allow going back from email verification step to step 1
    if (currentStep === EMAIL_VERIFICATION_STEP) {
      setCurrentStep(1);
    } else if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as Step);
    }
  }, [currentStep, onCancel]);

  // Resend email verification
  const handleResendEmail = useCallback(async () => {
    const trimmedEmail = data.email.trim();
    if (!trimmedEmail) {
      Alert.alert('Error', 'Email address is required');
      return;
    }

    setResendingEmail(true);
    try {
      console.log('Resending verification email to:', trimmedEmail);
      
      // Get Supabase URL from config for redirect URL (same as sign-up)
      const configExtra = Constants?.expoConfig?.extra ?? {};
      const manifestExtra = Constants?.manifest2?.extra?.expoClient?.extra ?? Constants?.manifest?.extra ?? {};
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL 
        || (configExtra.publicSupabaseUrl as string | undefined)
        || (manifestExtra.publicSupabaseUrl as string | undefined)
        || '';
      const redirectUrl = supabaseUrl 
        ? `${supabaseUrl}/auth/v1/callback`
        : undefined;
      
      console.log('Using redirect URL for resend:', redirectUrl);
      
      // Resend verification email
      const { data: resendData, error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmedEmail,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        console.error('Resend email error:', error);
        let errorMessage = error.message || 'Failed to resend verification email. Please try again.';
        
        // Provide helpful error messages
        if (error.message?.toLowerCase().includes('rate limit') || error.message?.toLowerCase().includes('too many')) {
          errorMessage = 'Rate limit exceeded. Please wait a few minutes before trying again.\n\nNote: Free Supabase tier allows only 3 emails per hour. Consider configuring custom SMTP for higher limits.';
        } else if (error.message?.toLowerCase().includes('already confirmed') || error.message?.toLowerCase().includes('already verified')) {
          errorMessage = 'This email is already verified. You can proceed with your registration.';
          // Note: User should manually check verification using the "I've Verified My Email" button
        }
        
        Alert.alert('Resend failed', errorMessage);
      } else {
        console.log('Resend email success:', resendData);
        Alert.alert(
          'Email sent!',
          'Verification email has been sent. Please check your inbox (including spam folder).\n\nIf you still don\'t receive it, check:\n1. Spam/Junk folder\n2. Supabase Dashboard → Auth → Settings → Email configuration\n3. Email rate limits (3/hour on free tier)'
        );
      }
    } catch (err: any) {
      console.error('Resend email error:', err);
      Alert.alert('Resend failed', err?.message || 'Failed to resend verification email. Please try again.');
    } finally {
      setResendingEmail(false);
    }
  }, [data.email]);

  // Check if email is verified
  const handleCheckVerification = useCallback(async () => {
    if (!createdUserId && !session) {
      Alert.alert('Error', 'Unable to check verification status. Please try signing in again.');
      return;
    }

    setCheckingVerification(true);
    try {
      console.log('Checking email verification status...');
      
      // If we have no session, try to get user directly (works even without session)
      if (!session) {
        console.log('No session found, checking user directly...');
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError) {
          console.error('Get user error:', userError);
          // If getUser fails, user might need to sign in with password to create session
          // Try to sign in with stored credentials to get session after verification
          const trimmedEmail = data.email.trim();
          const trimmedPassword = data.password.trim();
          
          if (trimmedEmail && trimmedPassword) {
            console.log('Attempting to sign in to check verification status...');
            const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
              email: trimmedEmail,
              password: trimmedPassword,
            });
            
            if (signInError) {
              console.error('Sign in error:', signInError);
              Alert.alert(
                'Verification pending',
                'Your email has not been verified yet. Please check your inbox (including spam folder) and click the verification link.'
              );
              setCheckingVerification(false);
              return;
            }
            
            // Check if email is confirmed in the sign-in response
            if (signInData?.user?.email_confirmed_at) {
              Alert.alert('Email verified!', 'Your email has been verified. You can now continue with your profile setup.');
              setTimeout(() => {
                setCurrentStep(2);
              }, 100);
              setCheckingVerification(false);
              return;
            } else {
              Alert.alert(
                'Verification pending',
                'Your email has not been verified yet. Please check your inbox (including spam folder) and click the verification link.'
              );
              setCheckingVerification(false);
              return;
            }
          }
        }
        
        // Check if email is confirmed
        if (user?.email_confirmed_at) {
          console.log('Email is verified! User confirmed at:', user.email_confirmed_at);
          // Try to sign in to get session
          const trimmedEmail = data.email.trim();
          const trimmedPassword = data.password.trim();
          
          if (trimmedEmail && trimmedPassword) {
            console.log('Email verified, signing in to establish session...');
            const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
              email: trimmedEmail,
              password: trimmedPassword,
            });
            
            if (!signInError && signInData?.session) {
              Alert.alert('Email verified!', 'Your email has been verified. You can now continue with your profile setup.');
              setTimeout(() => {
                setCurrentStep(2);
              }, 100);
              setCheckingVerification(false);
              return;
            }
          }
          
          Alert.alert('Email verified!', 'Your email has been verified. You can now continue with your profile setup.');
          setTimeout(() => {
            setCurrentStep(2);
          }, 100);
        } else {
          Alert.alert(
            'Verification pending',
            'Your email has not been verified yet. Please check your inbox (including spam folder) and click the verification link.'
          );
        }
        setCheckingVerification(false);
        return;
      }

      // If we have a session, try to refresh it
      const { data: { session: refreshedSession }, error } = await supabase.auth.refreshSession();

      if (error) {
        console.error('Refresh session error:', error);
        // If refresh fails, try to get user directly
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError || !user) {
          Alert.alert(
            'Verification pending',
            'Your email has not been verified yet. Please check your inbox and click the verification link.'
          );
          setCheckingVerification(false);
          return;
        }

        // Check if email is confirmed
        if (user.email_confirmed_at) {
          Alert.alert('Email verified!', 'Your email has been verified. You can now continue with your profile setup.');
          // Session should be available now, proceed to step 2
          setTimeout(() => {
            setCurrentStep(2);
          }, 100);
        } else {
          Alert.alert(
            'Verification pending',
            'Your email has not been verified yet. Please check your inbox (including spam folder) and click the verification link.'
          );
        }
      } else if (refreshedSession?.user?.email_confirmed_at) {
        // Email is verified, proceed to next step
        Alert.alert('Email verified!', 'Your email has been verified. You can now continue with your profile setup.');
        setTimeout(() => {
          setCurrentStep(2);
        }, 100);
      } else {
        Alert.alert(
          'Verification pending',
          'Your email has not been verified yet. Please check your inbox (including spam folder) and click the verification link.'
        );
      }
    } catch (err: any) {
      console.error('Check verification error:', err);
      Alert.alert('Error', err?.message || 'Failed to check verification status. Please try again.');
    } finally {
      setCheckingVerification(false);
    }
  }, [createdUserId, session, data.email, data.password]);

  const handlePickPhoto = useCallback(async () => {
    try {
      const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) {
        Alert.alert('Permission required', 'We need media library permission to pick a photo.');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsMultipleSelection: false,
        allowsEditing: true,
        aspect: [1, 1],
        exif: false,
      });

      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const assetFileSize =
          typeof asset.fileSize === 'number'
            ? asset.fileSize
            : (asset as any).fileSize ?? null;

        const validation = validatePickedImage({
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          fileSize: assetFileSize,
          mimeType: asset.mimeType ?? null,
        });

        if (!validation.ok) {
          Alert.alert('Invalid image', validation.reason ?? 'Please choose another image');
          return;
        }

        setData((prev) => ({ ...prev, photoUri: asset.uri }));
      }
    } catch (error: any) {
      Alert.alert('Error', `Failed to pick image: ${error?.message ?? 'Unknown error'}`);
    }
  }, []);

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Create Your Account</Text>
      <Text style={styles.stepSubtitle}>Start your cosmic journey with AstroDating</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Email *</Text>
        <TextInput
          style={styles.input}
          placeholder="your@email.com"
          value={data.email}
          onChangeText={(text) => setData((prev) => ({ ...prev, email: text }))}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          accessibilityLabel="Email"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Password *</Text>
        <View style={{ position: 'relative' }}>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            secureTextEntry={!showPassword}
            value={data.password}
            onChangeText={(text) => setData((prev) => ({ ...prev, password: text }))}
            accessibilityLabel="Password"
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
          >
            <Text style={{ fontSize: 18, color: '#6b7280' }}>
              {showPassword ? '🙈' : '👁️'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Confirm Password *</Text>
        <View style={{ position: 'relative' }}>
          <TextInput
            style={styles.input}
            placeholder="Confirm your password"
            secureTextEntry={!showConfirmPassword}
            value={data.confirmPassword}
            onChangeText={(text) => setData((prev) => ({ ...prev, confirmPassword: text }))}
            accessibilityLabel="Confirm password"
          />
          <TouchableOpacity
            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            style={{
              position: 'absolute',
              right: 16,
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              alignItems: 'center',
              width: 40,
            }}
            accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}
          >
            <Text style={{ fontSize: 18, color: '#6b7280' }}>
              {showConfirmPassword ? '🙈' : '👁️'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>What's your name?</Text>
      <Text style={styles.stepSubtitle}>This is how others will see you on AstroDating</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>First Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="John"
          value={data.firstName}
          onChangeText={(text) => setData((prev) => ({ ...prev, firstName: text }))}
          autoCapitalize="words"
          accessibilityLabel="First name"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Last Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Doe"
          value={data.lastName}
          onChangeText={(text) => setData((prev) => ({ ...prev, lastName: text }))}
          autoCapitalize="words"
          accessibilityLabel="Last name"
        />
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>When's your birthday?</Text>
      <Text style={styles.stepSubtitle}>We'll calculate your astrological signs</Text>
      
      <TouchableOpacity
        style={[styles.dateButton, data.birthDate && styles.dateButtonSelected]}
        onPress={() => setShowDatePicker(true)}
        accessibilityLabel="Pick birth date"
      >
        {data.birthDate ? (
          <View>
            <Text style={styles.dateText}>
              {new Date(data.birthDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
            <Text style={styles.dateSubtext}>{data.birthDate}</Text>
          </View>
        ) : (
          <Text style={styles.datePlaceholder}>Tap to select your birth date</Text>
        )}
        <Text style={styles.dateIcon}>📅</Text>
      </TouchableOpacity>

      {showDatePicker && (
        <View style={styles.datePickerContainer}>
          <DateTimePicker
            value={data.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(data.birthDate) ? new Date(data.birthDate) : new Date('1990-01-01')}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={new Date()}
            onChange={(_, date) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (date) {
                const yyyy = String(date.getFullYear());
                const mm = String(date.getMonth() + 1).padStart(2, '0');
                const dd = String(date.getDate()).padStart(2, '0');
                setData((prev) => ({ ...prev, birthDate: `${yyyy}-${mm}-${dd}` }));
              }
            }}
          />
          {Platform.OS === 'ios' && (
            <Button title="Done" onPress={() => setShowDatePicker(false)} variant="primary" fullWidth style={{ marginTop: 12 }} />
          )}
        </View>
      )}

      {(westernSign || chineseSign) && (
        <View style={styles.signsContainer}>
          <Text style={styles.signsTitle}>Your Signs</Text>
          {westernSign && (
            <View style={styles.signRow}>
              <Text style={styles.signLabel}>Western:</Text>
              {(() => {
                const spec = getWesternZodiacIcon(westernSign);
                return (
                  <View style={styles.signValue}>
                    {spec?.family === 'mci' && <MaterialCommunityIcons name={spec.name as any} size={20} color="#EBB85C" />}
                    {spec?.family === 'fa5' && <FontAwesome5 name={spec.name as any} size={18} color="#EBB85C" />}
                    <Text style={styles.signText}>{westernSign}</Text>
                  </View>
                );
              })()}
            </View>
          )}
          {chineseSign && (
            <View style={styles.signRow}>
              <Text style={styles.signLabel}>Chinese:</Text>
              <View style={styles.signValue}>
                {(() => {
                  const emoji = getChineseZodiacEmoji(chineseSign);
                  return emoji ? <Text style={styles.signEmoji}>{emoji}</Text> : null;
                })()}
                <Text style={styles.signText}>{chineseSign}</Text>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>I am a...</Text>
      <Text style={styles.stepSubtitle}>Select your gender</Text>
      
      <View style={styles.optionsContainer}>
        {(['male', 'female'] as const).map((g) => (
          <TouchableOpacity
            key={g}
            style={[styles.optionButton, data.gender === g && styles.optionButtonSelected]}
            onPress={() => setData((prev) => ({ ...prev, gender: g }))}
            accessibilityLabel={`Select ${g}`}
          >
            <Text style={[styles.optionText, data.gender === g && styles.optionTextSelected]}>
              {g.charAt(0).toUpperCase() + g.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep5 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>I'm interested in...</Text>
      <Text style={styles.stepSubtitle}>Who are you looking to connect with?</Text>
      
      <View style={styles.optionsContainer}>
        {(['male', 'female'] as const).map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.optionButton, data.seeking === s && styles.optionButtonSelected]}
            onPress={() => setData((prev) => ({ ...prev, seeking: s }))}
            accessibilityLabel={`Seek ${s}`}
          >
            <Text style={[styles.optionText, data.seeking === s && styles.optionTextSelected]}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep6 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Where are you from?</Text>
      <Text style={styles.stepSubtitle}>Select your country</Text>
      
      <View style={styles.optionsContainer}>
        {(['Philippines', 'Thailand'] as const).map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.optionButton, styles.optionButtonLarge, data.country === c && styles.optionButtonSelected]}
            onPress={() => setData((prev) => ({ ...prev, country: c }))}
            accessibilityLabel={`Select ${c}`}
          >
            <Text style={[styles.optionText, data.country === c && styles.optionTextSelected]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep7 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Add a photo</Text>
      <Text style={styles.stepSubtitle}>Show your best self! You can skip and add one later.</Text>
      
      <View style={styles.photoContainer}>
        {data.photoUri ? (
          <View style={styles.photoPreviewContainer}>
            <Image source={{ uri: data.photoUri }} style={styles.photoPreview} />
            <TouchableOpacity
              style={styles.removePhotoButton}
              onPress={() => setData((prev) => ({ ...prev, photoUri: null }))}
              accessibilityLabel="Remove photo"
            >
              <Text style={styles.removePhotoText}>✕</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.photoPlaceholder} onPress={handlePickPhoto} accessibilityLabel="Pick photo">
            <Text style={styles.photoPlaceholderIcon}>📷</Text>
            <Text style={styles.photoPlaceholderText}>Tap to add a photo</Text>
          </TouchableOpacity>
        )}
      </View>

      <Button
        title="Skip for now"
        onPress={handleNext}
        variant="outline"
        fullWidth
        style={{ marginTop: 24 }}
        accessibilityLabel="Skip photo"
      />
    </View>
  );

  const renderStep8 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Tell us about yourself</Text>
      <Text style={styles.stepSubtitle}>Write a short bio. This is optional but helps others get to know you.</Text>
      
      <View style={styles.inputGroup}>
        <TextInput
          style={[styles.input, styles.bioInput]}
          placeholder="I love stargazing, reading, and finding meaningful connections..."
          value={data.bio}
          onChangeText={(text) => setData((prev) => ({ ...prev, bio: text }))}
          multiline
          numberOfLines={6}
          maxLength={500}
          textAlignVertical="top"
          accessibilityLabel="Bio"
        />
        <Text style={styles.charCount}>{data.bio.length}/500</Text>
      </View>

      <Button
        title="Skip"
        onPress={handleNext}
        variant="outline"
        fullWidth
        style={{ marginTop: 24 }}
        accessibilityLabel="Skip bio"
      />
    </View>
  );

  const renderStep9 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Verify Your Email</Text>
      <Text style={styles.stepSubtitle}>
        We've sent a verification email to:{'\n'}
        <Text style={{ fontWeight: '600', color: '#111827' }}>{data.email.trim()}</Text>
      </Text>

      <View style={styles.verificationContainer}>
        <Text style={styles.verificationText}>
          Please check your inbox (including spam folder) and click the verification link to confirm your email address.
        </Text>

        <Text style={styles.verificationNote}>
          After verifying your email, you'll be able to complete your profile setup and start connecting with others.
        </Text>

        <Button
          title={checkingVerification ? 'Checking...' : 'I\'ve Verified My Email'}
          onPress={handleCheckVerification}
          disabled={checkingVerification}
          loading={checkingVerification}
          variant="primary"
          size="large"
          fullWidth
          style={{ marginTop: 32, marginBottom: 16 }}
          accessibilityLabel="Check verification status"
        />

        <Button
          title={resendingEmail ? 'Sending...' : 'Resend Verification Email'}
          onPress={handleResendEmail}
          disabled={resendingEmail}
          loading={resendingEmail}
          variant="outline"
          fullWidth
          accessibilityLabel="Resend verification email"
        />

        <Text style={styles.helpText}>
          Didn't receive the email? Check your spam folder or click "Resend Verification Email" above.
        </Text>
      </View>
    </View>
  );

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1(); // Email/Password
      case 2:
        return renderStep2(); // Name
      case 3:
        return renderStep3(); // Birthday
      case 4:
        return renderStep4(); // Gender
      case 5:
        return renderStep5(); // Seeking
      case 6:
        return renderStep6(); // Country
      case 7:
        return renderStep7(); // Photo
      case 8:
        return renderStep8(); // Bio (final step)
      case EMAIL_VERIFICATION_STEP:
        return renderStep9(); // Email Verification
      default:
        return null;
    }
  };

  // Calculate progress - email verification step doesn't count toward progress
  const progress = currentStep === EMAIL_VERIFICATION_STEP 
    ? (1 / TOTAL_STEPS) * 100 // Show progress as if we're still on step 1
    : (currentStep / TOTAL_STEPS) * 100;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        {/* Always show back button - allows cancel on step 1, navigate back on other steps */}
        <TouchableOpacity 
          onPress={handleBack} 
          style={styles.backButton} 
          accessibilityLabel={currentStep === 1 ? 'Cancel registration' : 'Go back'}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.content}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {renderStep()}
        </ScrollView>

        {currentStep !== EMAIL_VERIFICATION_STEP && (
          <View style={styles.footer}>
            <Button
              title={
                currentStep === 1
                  ? creatingAccount
                    ? 'Creating account...'
                    : 'Create Account'
                  : currentStep === TOTAL_STEPS
                  ? saving
                    ? 'Creating profile...'
                    : 'Create Profile'
                  : 'Continue'
              }
              onPress={handleNext}
              disabled={saving || creatingAccount}
              loading={saving || creatingAccount}
              variant="primary"
              size="large"
              fullWidth
              accessibilityLabel={
                currentStep === 1
                  ? 'Create account'
                  : currentStep === TOTAL_STEPS
                  ? 'Create profile'
                  : 'Continue'
              }
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  backButtonText: {
    fontSize: 24,
    color: '#111827',
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#EBB85C',
    borderRadius: 2,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  stepContainer: {
    paddingTop: 32,
  },
  stepTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 32,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#f9fafb',
    color: '#111827',
  },
  bioInput: {
    minHeight: 120,
    paddingTop: 16,
  },
  charCount: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'right',
    marginTop: 4,
  },
  dateButton: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    marginBottom: 24,
  },
  dateButtonSelected: {
    borderColor: '#EBB85C',
    backgroundColor: '#fef9e7',
  },
  dateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  dateSubtext: {
    fontSize: 14,
    color: '#6b7280',
  },
  datePlaceholder: {
    fontSize: 16,
    color: '#9ca3af',
  },
  dateIcon: {
    fontSize: 24,
  },
  datePickerContainer: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
  },
  signsContainer: {
    backgroundColor: '#fef9e7',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBB85C',
  },
  signsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  signRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  signLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  signValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  signEmoji: {
    fontSize: 20,
  },
  signText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  optionsContainer: {
    gap: 16,
  },
  optionButton: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  optionButtonLarge: {
    paddingVertical: 24,
  },
  optionButtonSelected: {
    borderColor: '#EBB85C',
    backgroundColor: '#fef9e7',
  },
  optionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  optionTextSelected: {
    color: '#111827',
  },
  photoContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  photoPreviewContainer: {
    position: 'relative',
  },
  photoPreview: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 4,
    borderColor: '#EBB85C',
  },
  removePhotoButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  removePhotoText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  photoPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
  },
  photoPlaceholderIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  photoPlaceholderText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  verificationContainer: {
    marginTop: 24,
    padding: 24,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  verificationText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#374151',
    marginBottom: 16,
    textAlign: 'center',
  },
  verificationNote: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6b7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  helpText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#9ca3af',
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default RegistrationOnboardingScreen;

