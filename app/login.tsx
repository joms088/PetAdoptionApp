import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth } from '../firebase/config';

type FormData = {
  email: string;
  password: string;
};

type AlertType = 'success' | 'error';

type AlertState = {
  visible: boolean;
  type: AlertType;
  message: string;
};

export default function LoginScreen() {
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);

      if (!userCredential.user.emailVerified) {
        showAlert('error', 'Please verify your email before logging in.');
        setLoading(false);
        return;
      }

      showAlert('success', 'Logged in successfully!');
      setTimeout(() => {
        router.replace('/');
      }, 1200);
    } catch (error: any) {
      showAlert('error', error.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    router.push('/forgot-password');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: 80,
            paddingBottom: 100,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo and Title */}
          <View style={{ alignItems: 'center', marginBottom: 40 }}>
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
            >
              Join our community of pet lovers and help find forever homes for adorable companions waiting for love.
            </Text>
          </View>

          {/* Email Field */}
          <Controller
            control={control}
            name="email"
            rules={{
              required: 'Email is required',
              pattern: { value: /^\S+@\S+$/i, message: 'Invalid email format' },
            }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 10 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderBottomWidth: 1,
                    borderBottomColor: errors.email ? 'red' : '#ccc',
                    paddingBottom: 4,
                  }}
                >
                  <Ionicons name="mail-outline" size={22} color="#4c372d" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 6 }}
                    value={value}
                    onChangeText={onChange}
                  />
                </View>
                {errors.email && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.email.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Password Field */}
          <Controller
            control={control}
            name="password"
            rules={{ required: 'Password is required', minLength: { value: 6, message: 'Minimum 6 characters' } }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 20 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderBottomWidth: 1,
                    borderBottomColor: errors.password ? 'red' : '#ccc',
                    paddingBottom: 4,
                  }}
                >
                  <Ionicons name="lock-closed-outline" size={22} color="#4c372d" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Password"
                    secureTextEntry={!showPassword}
                    style={{ flex: 1, fontSize: 16, paddingVertical: 6 }}
                    value={value}
                    onChangeText={onChange}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 6 }}>
                    <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#4c372d" />
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.password.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Login Button */}
          <TouchableOpacity
            onPress={handleSubmit(onSubmit)}
            style={{
              backgroundColor: '#c78f4b',
              padding: 15,
              borderRadius: 15,
              alignItems: 'center',
              marginTop: 10,
            }}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 18 }}>Login</Text>
            )}
          </TouchableOpacity>

          {/* Forgot Password */}
          <TouchableOpacity onPress={handleForgotPassword} style={{ alignItems: 'center', marginTop: 15 }}>
            <Text style={{ color: '#4c372d', fontWeight: 'bold' }}>Forgot Password?</Text>
          </TouchableOpacity>

          {/* Signup Link */}
          <TouchableOpacity
            onPress={() => router.push('/signup')}
            style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}
          >
            <Text style={{ color: '#5C4033' }}>Don't have an account? </Text>
            <Text style={{ color: '#4C372D', fontWeight: 'bold' }}>Signup</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Alert Modal */}
      <Modal visible={alert.visible} transparent animationType="fade" onRequestClose={hideAlert}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center' }}>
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
            <Ionicons
              name={alert.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
              size={64}
              color={alert.type === 'success' ? '#4CAF50' : '#f44336'}
              style={{ marginBottom: 16 }}
            />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#333', textAlign: 'center', marginBottom: 20, lineHeight: 26 }}>
              {alert.message}
            </Text>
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
                {alert.type === 'success' ? 'Continue' : 'OK'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}