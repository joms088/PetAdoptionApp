import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
    ActivityIndicator,
    Image,
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth } from '../firebase/config';

type FormData = {
  email: string;
};

type AlertType = 'success' | 'error';

type AlertState = {
  visible: boolean;
  type: AlertType;
  message: string;
};

export default function ForgotPasswordScreen() {
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [alert, setAlert] = useState<AlertState>({
    visible: false,
    type: 'error',
    message: '',
  });

  const showAlert = (type: AlertType, message: string) => {
    setAlert({ visible: true, type, message });
  };

  const hideAlert = () => {
    setAlert((prev) => ({ ...prev, visible: false }));
  };

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, data.email);
      showAlert(
        'success',
        'Password reset email sent!\nCheck your inbox (and spam/junk folder).'
      );
      // Auto-return to login after user sees the message
      setTimeout(() => {
        router.replace('/login');
      }, 1800);
    } catch (error: any) {
      showAlert('error', error.message || 'Failed to send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 20, justifyContent: 'flex-start' }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo and Title */}
        <View style={{ alignItems: 'center', marginBottom: 30, marginTop: 100 }}>
          <Image
            source={require('../assets/Logo_FurEverHome.png')}
            style={{ width: 120, height: 120, marginBottom: 15 }}
            resizeMode="contain"
          />
          <Text style={{ fontSize: 28, fontWeight: 'bold', marginBottom: 10, color: '#4c372d' }}>
            FurEver Home
          </Text>
          <Text
            style={{ textAlign: 'center', color: '#5C4033', paddingVertical: 10, fontSize: 16 }}
            numberOfLines={3}
            ellipsizeMode="tail"
          >
            Enter your email below and we will send you a password reset link.
          </Text>
        </View>

        {/* Email */}
        <Controller
          control={control}
          name="email"
          rules={{
            required: 'Email is required',
            pattern: { value: /^\S+@\S+$/i, message: 'Invalid email format' },
          }}
          render={({ field: { onChange, value } }) => (
            <>
              <TextInput
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                style={{
                  borderBottomWidth: 1,
                  borderBottomColor: errors.email ? 'red' : '#ccc',
                  paddingVertical: 8,
                  marginBottom: 10,
                  fontSize: 16,
                }}
                value={value}
                onChangeText={onChange}
              />
              {errors.email && <Text style={{ color: 'red', marginBottom: 10 }}>{errors.email.message}</Text>}
            </>
          )}
        />

        {/* Send Reset Email Button */}
        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          style={{
            backgroundColor: '#c78f4b',
            padding: 15,
            borderRadius: 15,          // ← made consistent with login/signup
            alignItems: 'center',
            marginBottom: 10,
            marginTop: 20,
          }}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 18 }}>
              Send Reset Email
            </Text>
          )}
        </TouchableOpacity>

        {/* Back to Login */}
        <TouchableOpacity
          onPress={() => router.replace('/login')}
          style={{ alignItems: 'center', marginTop: 15 }}
        >
          <Text style={{ color: '#4c372d', fontWeight: 'bold', fontSize: 16 }}>
            Back to Login
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Custom Modern Alert Modal ── */}
      <Modal
        visible={alert.visible}
        transparent
        animationType="fade"
        onRequestClose={hideAlert}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.55)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 20,
              padding: 24,
              width: '85%',
              maxWidth: 360,
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.35,
              shadowRadius: 20,
              elevation: 10,
            }}
          >
            {/* Icon */}
            <Ionicons
              name={alert.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
              size={64}
              color={alert.type === 'success' ? '#4CAF50' : '#f44336'}
              style={{ marginBottom: 16 }}
            />

            {/* Message */}
            <Text
              style={{
                fontSize: 17,
                fontWeight: '600',
                color: '#333',
                textAlign: 'center',
                marginBottom: 24,
                lineHeight: 26,
              }}
            >
              {alert.message}
            </Text>

            {/* Button */}
            <TouchableOpacity
              onPress={hideAlert}
              style={{
                backgroundColor: alert.type === 'success' ? '#4CAF50' : '#c78f4b',
                paddingVertical: 14,
                paddingHorizontal: 40,
                borderRadius: 12,
                minWidth: 140,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>
                {alert.type === 'success' ? 'Got it' : 'OK'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}