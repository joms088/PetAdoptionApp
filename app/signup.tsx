import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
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
import { auth, db } from '../firebase/config';

type FormData = {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
};

type AlertType = 'success' | 'error';

type AlertState = {
  visible: boolean;
  type: AlertType;
  message: string;
};

export default function SignupScreen() {
  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormData>();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
    if (data.password !== data.confirmPassword) {
      showAlert('error', 'Passwords do not match!');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        email: data.email,
        username: data.username,
        createdAt: new Date(),
      });

      await sendEmailVerification(user);

      showAlert(
        'success',
        'Account created!\nA verification email has been sent.\nPlease check your inbox (and spam folder) before logging in.'
      );

      setTimeout(() => {
        router.replace('/login');
      }, 1800);
    } catch (error: any) {
      showAlert('error', error.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const password = watch('password');

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 20, justifyContent: 'flex-start' }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo and Title */}
        <View style={{ alignItems: 'center', marginBottom: 30, marginTop: 20 }}>
          <Image
            source={require('../assets/Logo_FurEverHome.png')}
            style={{ width: 120, height: 120, marginBottom: 15, marginTop: 50 }}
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
            Join our community of pet lovers and help find forever homes for adorable companions waiting for love.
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
            <View style={{ marginBottom: 12 }}>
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

        {/* Username */}
        <Controller
          control={control}
          name="username"
          rules={{ required: 'Username is required' }}
          render={({ field: { onChange, value } }) => (
            <View style={{ marginBottom: 12 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderBottomWidth: 1,
                  borderBottomColor: errors.username ? 'red' : '#ccc',
                  paddingBottom: 4,
                }}
              >
                <Ionicons name="person-outline" size={22} color="#4c372d" style={{ marginRight: 10 }} />
                <TextInput
                  placeholder="Username"
                  autoCapitalize="none"
                  style={{ flex: 1, fontSize: 16, paddingVertical: 6 }}
                  value={value}
                  onChangeText={onChange}
                />
              </View>
              {errors.username && (
                <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                  {errors.username.message}
                </Text>
              )}
            </View>
          )}
        />

        {/* Password */}
        <Controller
          control={control}
          name="password"
          rules={{ required: 'Password is required', minLength: { value: 6, message: 'Minimum 6 characters' } }}
          render={({ field: { onChange, value } }) => (
            <View style={{ marginBottom: 12 }}>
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
                  <Ionicons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={22}
                    color="#4c372d"
                  />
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

        {/* Confirm Password */}
        <Controller
          control={control}
          name="confirmPassword"
          rules={{
            required: 'Confirm Password is required',
            validate: (val: string) => val === password || 'Passwords do not match',
          }}
          render={({ field: { onChange, value } }) => (
            <View style={{ marginBottom: 24 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderBottomWidth: 1,
                  borderBottomColor: errors.confirmPassword ? 'red' : '#ccc',
                  paddingBottom: 4,
                }}
              >
                <Ionicons name="lock-closed-outline" size={22} color="#4c372d" style={{ marginRight: 10 }} />
                <TextInput
                  placeholder="Confirm Password"
                  secureTextEntry={!showConfirmPassword}
                  style={{ flex: 1, fontSize: 16, paddingVertical: 6 }}
                  value={value}
                  onChangeText={onChange}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{ padding: 6 }}
                >
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={22}
                    color="#4c372d"
                  />
                </TouchableOpacity>
              </View>
              {errors.confirmPassword && (
                <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                  {errors.confirmPassword.message}
                </Text>
              )}
            </View>
          )}
        />

        {/* Signup Button */}
        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          style={{
            backgroundColor: '#c78f4b',
            padding: 15,
            borderRadius: 15,
            alignItems: 'center',
            marginBottom: 5,
            marginTop: 10,
          }}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 18 }}>Signup</Text>
          )}
        </TouchableOpacity>

        {/* Link to Login */}
        <TouchableOpacity
          onPress={() => router.push('/login')}
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
            marginTop: 16,
          }}
        >
          <Text style={{ color: '#5C4033' }}>Already have an account? </Text>
          <Text style={{ color: '#4C372D', fontWeight: 'bold' }}>Login</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Custom Modal */}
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
            <Ionicons
              name={alert.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
              size={64}
              color={alert.type === 'success' ? '#4CAF50' : '#f44336'}
              style={{ marginBottom: 16 }}
            />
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