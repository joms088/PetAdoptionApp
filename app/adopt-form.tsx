import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebase/config';

type FormData = {
  fullName: string;
  email: string;
  address: string;
  phoneNumber: string;
  reason: string;
};

type AlertType = 'success' | 'error';

type AlertState = {
  visible: boolean;
  type: AlertType;
  message: string;
};

export default function AdoptFormScreen() {
  const { petId, petName } = useLocalSearchParams();
  const router = useRouter();
  const { control, handleSubmit, formState: { errors } } = useForm<FormData>();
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
      const user = auth.currentUser;

      if (!user) {
        showAlert('error', 'You must be logged in to submit an application.');
        setLoading(false);
        return;
      }

      // Save to Firestore
      await addDoc(collection(db, 'adoptionApplications'), {
        petId: petId,
        petName: petName,
        applicantUserId: user.uid,
        applicantEmail: user.email,
        fullName: data.fullName,
        email: data.email,
        address: data.address,
        phoneNumber: data.phoneNumber,
        reason: data.reason,
        status: 'pending', // Can be: pending, approved, rejected
        createdAt: serverTimestamp(),
      });

      showAlert('success', 'Application submitted successfully!\nWe will review your application and contact you soon.');

      setTimeout(() => {
        router.back();
      }, 2000);
    } catch (error: any) {
      console.error('Error submitting application:', error);
      showAlert('error', error.message || 'Failed to submit application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen 
        options={{ 
          headerShown: true,
          title: 'Adoption Application',
          headerStyle: { backgroundColor: '#fff' },
          headerTintColor: '#4c372d',
          headerTitleStyle: { fontWeight: 'bold' },
        }} 
      />

      <KeyboardAvoidingView 
        style={{ flex: 1, backgroundColor: '#fff' }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Pet Info Banner */}
          <View
            style={{
              backgroundColor: '#f0e8e0',
              padding: 16,
              borderRadius: 12,
              marginBottom: 24,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#4c372d', marginBottom: 4 }}>
              Adopting: {petName}
            </Text>
            <Text style={{ fontSize: 14, color: '#888' }}>
              Please fill out the form below to apply for adoption
            </Text>
          </View>

          {/* Full Name */}
          <Controller
            control={control}
            name="fullName"
            rules={{ required: 'Full name is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Full Name <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: errors.fullName ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name="person-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Enter your full name"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10 }}
                    value={value}
                    onChangeText={onChange}
                  />
                </View>
                {errors.fullName && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.fullName.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Email */}
          <Controller
            control={control}
            name="email"
            rules={{
              required: 'Email is required',
              pattern: { value: /^\S+@\S+$/i, message: 'Invalid email format' },
            }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Email <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: errors.email ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name="mail-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Enter your email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10 }}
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

          {/* Address */}
          <Controller
            control={control}
            name="address"
            rules={{ required: 'Address is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Address <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: errors.address ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name="home-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Enter your address"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10 }}
                    value={value}
                    onChangeText={onChange}
                    multiline
                  />
                </View>
                {errors.address && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.address.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Phone Number */}
          <Controller
            control={control}
            name="phoneNumber"
            rules={{
              required: 'Phone number is required',
              pattern: { value: /^[0-9]{10,}$/, message: 'Invalid phone number (minimum 10 digits)' },
            }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Phone Number <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: errors.phoneNumber ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name="call-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Enter your phone number"
                    keyboardType="phone-pad"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10 }}
                    value={value}
                    onChangeText={onChange}
                  />
                </View>
                {errors.phoneNumber && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.phoneNumber.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Reason */}
          <Controller
            control={control}
            name="reason"
            rules={{
              required: 'Please tell us why you want to adopt this pet',
              minLength: { value: 20, message: 'Please provide at least 20 characters' },
            }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 24 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Why do you want to adopt this pet? <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: errors.reason ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    minHeight: 120,
                  }}
                >
                  <TextInput
                    placeholder="Tell us about yourself and why you'd be a great pet parent..."
                    style={{ fontSize: 16, textAlignVertical: 'top' }}
                    value={value}
                    onChangeText={onChange}
                    multiline
                    numberOfLines={5}
                  />
                </View>
                {errors.reason && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.reason.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Submit Button */}
          <TouchableOpacity
            onPress={handleSubmit(onSubmit)}
            style={{
              backgroundColor: '#c78f4b',
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
              marginTop: 10,
            }}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 18 }}>
                Submit Application
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success/Error Modal */}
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
                fontSize: 18,
                fontWeight: '600',
                color: '#333',
                textAlign: 'center',
                marginBottom: 20,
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
                OK
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}