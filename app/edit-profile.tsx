import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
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
  username: string;
  email: string;
  phoneNumber?: string;
  address?: string;
};

type AlertType = 'success' | 'error';

type AlertState = {
  visible: boolean;
  type: AlertType;
  message: string;
};

export default function EditProfileScreen() {
  const router = useRouter();
  const { control, handleSubmit, setValue, formState: { errors } } = useForm<FormData>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const userDoc = await getDoc(doc(db, 'users', user.uid));

      if (userDoc.exists()) {
        const data = userDoc.data();
        setValue('username', data.username || '');
        setValue('email', user.email || '');
        setValue('phoneNumber', data.phoneNumber || '');
        setValue('address', data.address || '');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) return;

      await updateDoc(doc(db, 'users', user.uid), {
        username: data.username,
        phoneNumber: data.phoneNumber || '',
        address: data.address || '',
      });

      showAlert('success', 'Profile updated successfully!');

      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      showAlert('error', error.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#c78f4b" />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Edit Profile',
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
          {/* Username */}
          <Controller
            control={control}
            name="username"
            rules={{ required: 'Username is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Username <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: errors.username ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name="person-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Enter your username"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10 }}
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

          {/* Email (Read-only) */}
          <Controller
            control={control}
            name="email"
            render={({ field: { value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Email
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    backgroundColor: '#f9f9f9',
                  }}
                >
                  <Ionicons name="mail-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Email"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10, color: '#888' }}
                    value={value}
                    editable={false}
                  />
                </View>
                <Text style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
                  Email cannot be changed
                </Text>
              </View>
            )}
          />

          {/* Phone Number */}
          <Controller
            control={control}
            name="phoneNumber"
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Phone Number
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#ddd',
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
              </View>
            )}
          />

          {/* Address */}
          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 24 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Address
                </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    minHeight: 80,
                  }}
                >
                  <TextInput
                    placeholder="Enter your address"
                    style={{ fontSize: 16, textAlignVertical: 'top' }}
                    value={value}
                    onChangeText={onChange}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>
            )}
          />

          {/* Save Button */}
          <TouchableOpacity
            onPress={handleSubmit(onSubmit)}
            style={{
              backgroundColor: '#c78f4b',
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
              marginTop: 10,
            }}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 18 }}>
                Save Changes
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success/Error Modal */}
      <Modal visible={alert.visible} transparent animationType="fade" onRequestClose={hideAlert}>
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
              <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}