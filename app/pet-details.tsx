import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { db } from '../firebase/config';

type PetDetails = {
  id: string;
  name: string;
  species: string;
  breed: string;
  age: string;
  gender?: string;
  size?: string;
  imageUrl?: string;
  about?: string;
  personality?: string;
  healthInfo?: string;
};

export default function PetDetailsScreen() {
  const { petId } = useLocalSearchParams();
  const router = useRouter();
  const [pet, setPet] = useState<PetDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPetDetails();
  }, [petId]);

  const fetchPetDetails = async () => {
    try {
      if (!petId) return;

      const petDoc = await getDoc(doc(db, 'pets', petId as string));
      
      if (petDoc.exists()) {
        setPet({
          id: petDoc.id,
          ...petDoc.data(),
        } as PetDetails);
      }
    } catch (error) {
      console.error('Error fetching pet details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdopt = () => {
    if (!pet) return;
    router.push({
      pathname: '/adopt-form',
      params: { petId: pet.id, petName: pet.name },
    });
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#c78f4b" />
      </View>
    );
  }

  if (!pet) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <Ionicons name="sad-outline" size={64} color="#ccc" />
        <Text style={{ marginTop: 16, fontSize: 18, color: '#888' }}>Pet not found</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: 20, backgroundColor: '#c78f4b', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 10 }}
        >
          <Text style={{ color: '#fff', fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen 
        options={{ 
          headerShown: false,
        }} 
      />

      <ScrollView style={{ flex: 1, backgroundColor: '#fff' }}>
        {/* Custom Back Button Overlay */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            position: 'absolute',
            top: 50,
            left: 20,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10,
          }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Pet Image */}
        <View style={{ width: '100%', height: 400, backgroundColor: '#f0e8e0' }}>
          {pet.imageUrl ? (
            <Image
              source={{ uri: pet.imageUrl }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Ionicons name="paw" size={80} color="#c78f4b" />
            </View>
          )}
        </View>

        {/* Content */}
        <View style={{ padding: 20 }}>
          {/* Name and Basic Info */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 32, fontWeight: 'bold', color: '#4c372d', marginBottom: 8 }}>
              {pet.name}
            </Text>
            <Text style={{ fontSize: 18, color: '#888', marginBottom: 16 }}>
              {pet.breed} • {pet.species}
            </Text>

            {/* Info Cards */}
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
              {/* Age */}
              <View
                style={{
                  flex: 1,
                  minWidth: '45%',
                  backgroundColor: '#f9f5f0',
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#e8d7c3',
                }}
              >
                <Ionicons name="calendar-outline" size={24} color="#c78f4b" style={{ marginBottom: 8 }} />
                <Text style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Age</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#4c372d' }}>
                  {pet.age || 'Unknown'}
                </Text>
              </View>

              {/* Gender */}
              <View
                style={{
                  flex: 1,
                  minWidth: '45%',
                  backgroundColor: '#f9f5f0',
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#e8d7c3',
                }}
              >
                <Ionicons 
                  name={pet.gender?.toLowerCase() === 'male' ? 'male' : 'female'} 
                  size={24} 
                  color="#c78f4b" 
                  style={{ marginBottom: 8 }} 
                />
                <Text style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Gender</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#4c372d' }}>
                  {pet.gender || 'Unknown'}
                </Text>
              </View>

              {/* Size */}
              <View
                style={{
                  flex: 1,
                  minWidth: '45%',
                  backgroundColor: '#f9f5f0',
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#e8d7c3',
                }}
              >
                <Ionicons name="resize-outline" size={24} color="#c78f4b" style={{ marginBottom: 8 }} />
                <Text style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Size</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#4c372d' }}>
                  {pet.size || 'Medium'}
                </Text>
              </View>

              {/* Breed */}
              <View
                style={{
                  flex: 1,
                  minWidth: '45%',
                  backgroundColor: '#f9f5f0',
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#e8d7c3',
                }}
              >
                <Ionicons name="paw-outline" size={24} color="#c78f4b" style={{ marginBottom: 8 }} />
                <Text style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Breed</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#4c372d' }}>
                  {pet.breed}
                </Text>
              </View>
            </View>
          </View>

          {/* About Section */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d', marginBottom: 12 }}>
              About {pet.name}
            </Text>
            <Text style={{ fontSize: 16, color: '#666', lineHeight: 24 }}>
              {pet.about || `${pet.name} is a wonderful ${pet.species.toLowerCase()} looking for a loving home. This adorable pet is ready to bring joy and companionship to the right family.`}
            </Text>
          </View>

          {/* Personality & Traits */}
          <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="heart-outline" size={24} color="#c78f4b" style={{ marginRight: 8 }} />
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d' }}>
                Personality & Traits
              </Text>
            </View>
            <Text style={{ fontSize: 16, color: '#666', lineHeight: 24 }}>
              {pet.personality || 'Friendly, playful, and loving. Great with families and enjoys outdoor activities.'}
            </Text>
          </View>

          {/* Health & Care Info */}
          <View style={{ marginBottom: 100 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="medical-outline" size={24} color="#c78f4b" style={{ marginRight: 8 }} />
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d' }}>
                Health & Care Info
              </Text>
            </View>
            <Text style={{ fontSize: 16, color: '#666', lineHeight: 24 }}>
              {pet.healthInfo || 'Vaccinated, neutered/spayed, and in good health. Regular vet checkups recommended.'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Adopt Button at Bottom */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          padding: 20,
          paddingBottom: 30,
          borderTopWidth: 1,
          borderTopColor: '#eee',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 10,
        }}
      >
        <TouchableOpacity
          onPress={handleAdopt}
          style={{
            backgroundColor: '#c78f4b',
            paddingVertical: 16,
            borderRadius: 12,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="heart" size={24} color="#fff" style={{ marginRight: 8 }} />
          <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 18 }}>
            Adopt {pet.name}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
}