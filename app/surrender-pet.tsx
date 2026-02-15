import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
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
import { auth, db } from '../firebase/config';

type FormData = {
  petName: string;
  species: string;
  breed: string;
  age: string;
  gender: string;
  reason: string;
  contactPhone: string;
};

type AlertType = 'success' | 'error';

type AlertState = {
  visible: boolean;
  type: AlertType;
  message: string;
};

export default function SurrenderPetScreen() {
  const router = useRouter();
  const { control, handleSubmit, reset, formState: { errors } } = useForm<FormData>();
  const [loading, setLoading] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);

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

  const convertImageToBase64 = async (uri: string): Promise<string> => {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result as string;
          resolve(base64data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      throw new Error('Failed to convert image');
    }
  };

  const pickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        showAlert('error', 'Sorry, we need camera roll permissions to upload photos!');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.2, // Very low quality to keep file size small
      });

      if (!result.canceled && result.assets[0]) {
        const uri = result.assets[0].uri;
        setImageUri(uri);
        
        // Convert to base64
        try {
          const base64 = await convertImageToBase64(uri);
          setImageBase64(base64);
        } catch (error) {
          console.error('Error converting to base64:', error);
          showAlert('error', 'Failed to process image. Please select a smaller image.');
          setImageUri(null);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      showAlert('error', 'Failed to pick image. Please try again.');
    }
  };

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const user = auth.currentUser;

      if (!user) {
        showAlert('error', 'You must be logged in to surrender a pet.');
        setLoading(false);
        return;
      }

      // Check image size (Firestore has 1MB limit per document)
      if (imageBase64 && imageBase64.length > 900000) { // ~900KB limit to be safe
        showAlert('error', 'Image is too large. Please select a smaller image or compress it further.');
        setLoading(false);
        return;
      }

      // Save to Firestore (with base64 image)
      await addDoc(collection(db, 'surrenderRequests'), {
        userId: user.uid,
        userEmail: user.email,
        petName: data.petName,
        species: data.species,
        breed: data.breed,
        age: data.age,
        gender: data.gender,
        imageBase64: imageBase64 || '', // Store base64 image
        reason: data.reason,
        contactPhone: data.contactPhone,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      showAlert(
        'success',
        'Surrender request submitted successfully.\nOur team will contact you soon.'
      );

      reset();
      setImageUri(null);
      setImageBase64(null);

      setTimeout(() => {
        router.back();
      }, 2500);
    } catch (error: any) {
      console.error('Error submitting surrender request:', error);
      
      // Check if error is due to file size
      if (error.message && (error.message.includes('maximum size') || error.message.includes('too large'))) {
        showAlert('error', 'Image is too large. Please select a smaller image.');
      } else {
        showAlert('error', error.message || 'Failed to submit request. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Surrender a Pet',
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
          {/* Info Banner */}
          <View
            style={{
              backgroundColor: '#e7f3ff',
              padding: 16,
              borderRadius: 12,
              marginBottom: 24,
            }}
          >
            <Text style={{ fontSize: 16, color: '#004085', lineHeight: 22 }}>
              We understand that sometimes circumstances change. Please provide details about your pet, and our team will help find them a loving home.
            </Text>
          </View>

          {/* Image Upload Section */}
          <View style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
              Pet Photo (Optional)
            </Text>
            
            {imageUri ? (
              <View style={{ position: 'relative' }}>
                <Image
                  source={{ uri: imageUri }}
                  style={{
                    width: '100%',
                    height: 200,
                    borderRadius: 12,
                    backgroundColor: '#f0e8e0',
                  }}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={() => {
                    setImageUri(null);
                    setImageBase64(null);
                  }}
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    backgroundColor: 'rgba(244, 67, 54, 0.9)',
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="close" size={20} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={pickImage}
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    right: 10,
                    backgroundColor: 'rgba(199, 143, 75, 0.9)',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="camera" size={18} color="#fff" style={{ marginRight: 6 }} />
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
                    Change Photo
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={pickImage}
                style={{
                  width: '100%',
                  height: 200,
                  borderRadius: 12,
                  borderWidth: 2,
                  borderStyle: 'dashed',
                  borderColor: '#c78f4b',
                  backgroundColor: '#fff3e0',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="camera-outline" size={48} color="#c78f4b" />
                <Text style={{ marginTop: 12, fontSize: 16, color: '#c78f4b', fontWeight: '600' }}>
                  Upload Pet Photo
                </Text>
                <Text style={{ marginTop: 4, fontSize: 13, color: '#888' }}>
                  Tap to select from gallery
                </Text>
              </TouchableOpacity>
            )}
            
            {imageBase64 && (
              <Text style={{ fontSize: 11, color: '#4CAF50', marginTop: 6 }}>
                ✓ Image ready to upload
              </Text>
            )}
          </View>

          {/* Pet Name */}
          <Controller
            control={control}
            name="petName"
            rules={{ required: 'Pet name is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Pet Name <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: errors.petName ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name="paw-outline" size={20} color="#888" style={{ marginRight: 10 }} />
                  <TextInput
                    placeholder="Enter pet's name"
                    style={{ flex: 1, fontSize: 16, paddingVertical: 10 }}
                    value={value}
                    onChangeText={onChange}
                  />
                </View>
                {errors.petName && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.petName.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Species */}
          <Controller
            control={control}
            name="species"
            rules={{ required: 'Species is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Species <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {['Dog', 'Cat'].map((option) => (
                    <TouchableOpacity
                      key={option}
                      onPress={() => onChange(option)}
                      style={{
                        flex: 1,
                        paddingVertical: 12,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: value === option ? '#c78f4b' : '#ddd',
                        backgroundColor: value === option ? '#fff3e0' : '#fff',
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontWeight: '600',
                          color: value === option ? '#c78f4b' : '#888',
                        }}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {errors.species && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.species.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Breed */}
          <Controller
            control={control}
            name="breed"
            rules={{ required: 'Breed is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Breed <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <TextInput
                  placeholder="Enter breed"
                  style={{
                    borderWidth: 1,
                    borderColor: errors.breed ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 16,
                  }}
                  value={value}
                  onChangeText={onChange}
                />
                {errors.breed && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.breed.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Age */}
          <Controller
            control={control}
            name="age"
            rules={{ required: 'Age is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Age <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <TextInput
                  placeholder="e.g., 2 years, 6 months"
                  style={{
                    borderWidth: 1,
                    borderColor: errors.age ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 16,
                  }}
                  value={value}
                  onChangeText={onChange}
                />
                {errors.age && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.age.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Gender */}
          <Controller
            control={control}
            name="gender"
            rules={{ required: 'Gender is required' }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Gender <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {['Male', 'Female'].map((option) => (
                    <TouchableOpacity
                      key={option}
                      onPress={() => onChange(option)}
                      style={{
                        flex: 1,
                        paddingVertical: 12,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: value === option ? '#c78f4b' : '#ddd',
                        backgroundColor: value === option ? '#fff3e0' : '#fff',
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontWeight: '600',
                          color: value === option ? '#c78f4b' : '#888',
                        }}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {errors.gender && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.gender.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Contact Phone */}
          <Controller
            control={control}
            name="contactPhone"
            rules={{
              required: 'Phone number is required',
              pattern: { value: /^[0-9]{10,}$/, message: 'Invalid phone number' },
            }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Contact Phone <Text style={{ color: 'red' }}>*</Text>
                </Text>
                <TextInput
                  placeholder="Enter your phone number"
                  keyboardType="phone-pad"
                  style={{
                    borderWidth: 1,
                    borderColor: errors.contactPhone ? 'red' : '#ddd',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 16,
                  }}
                  value={value}
                  onChangeText={onChange}
                />
                {errors.contactPhone && (
                  <Text style={{ color: 'red', fontSize: 12, marginTop: 4 }}>
                    {errors.contactPhone.message}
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
              required: 'Please provide a reason',
              minLength: { value: 20, message: 'Please provide at least 20 characters' },
            }}
            render={({ field: { onChange, value } }) => (
              <View style={{ marginBottom: 24 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#4c372d', marginBottom: 8 }}>
                  Reason for Surrender <Text style={{ color: 'red' }}>*</Text>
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
                    placeholder="Please explain why you need to surrender your pet..."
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
                Submit Request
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