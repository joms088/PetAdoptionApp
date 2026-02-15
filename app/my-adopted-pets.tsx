import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { auth, db } from '../firebase/config';


type AdoptedPet = {
  id: string;
  petId: string;
  petName: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  status: string;
  createdAt: any;
};

export default function MyAdoptedPetsScreen() {
  const router = useRouter();
  const [adoptedPets, setAdoptedPets] = useState<AdoptedPet[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAdoptedPets();
  }, []);

  const fetchAdoptedPets = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      // Fetch approved adoption applications
      const q = query(
        collection(db, 'adoptionApplications'),
        where('applicantUserId', '==', user.uid),
        where('status', '==', 'approved')
      );

      const querySnapshot = await getDocs(q);
      const petsData: AdoptedPet[] = [];

      querySnapshot.forEach((doc) => {
        petsData.push({
          id: doc.id,
          ...doc.data(),
        } as AdoptedPet);
      });

      // Sort by adoption date (newest first)
      petsData.sort((a, b) => {
        if (!a.createdAt || !b.createdAt) return 0;
        return b.createdAt.toMillis() - a.createdAt.toMillis();
      });

      setAdoptedPets(petsData);
    } catch (error) {
      console.error('Error fetching adopted pets:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAdoptedPets();
    setRefreshing(false);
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
          title: 'My Adopted Pets',
          headerStyle: { 
            backgroundColor: '#fff',
          },
          headerTintColor: '#4c372d',
          headerTitleStyle: { fontWeight: 'bold' },
          headerShadowVisible: true,
        }}
      />

      <View style={{ flex: 1, backgroundColor: '#f9f9f9', paddingTop: 8 }}>
        <ScrollView
          contentContainerStyle={{ padding: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#c78f4b']} tintColor="#c78f4b" />
          }
        >
          {adoptedPets.length > 0 ? (
            adoptedPets.map((pet) => (
              <View
                key={pet.id}
                style={{
                  backgroundColor: '#fff',
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: '#e0e0e0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 3,
                }}
              >
                {/* Pet Name with Heart */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Ionicons name="heart" size={24} color="#4CAF50" style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d' }}>
                    {pet.petName}
                  </Text>
                </View>

                {/* Status Badge */}
                <View
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: '#d4edda',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 12,
                    marginBottom: 12,
                  }}
                >
                  <Text style={{ color: '#155724', fontWeight: '600', fontSize: 12 }}>
                    ✅ Adopted
                  </Text>
                </View>

                {/* Adoption Date */}
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Adoption Date</Text>
                  <Text style={{ fontSize: 16, color: '#4c372d' }}>
                    {pet.createdAt
                      ? new Date(pet.createdAt.toMillis()).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'N/A'}
                  </Text>
                </View>

                {/* Congratulations Message */}
                <View
                  style={{
                    backgroundColor: '#fff3cd',
                    padding: 12,
                    borderRadius: 8,
                    marginTop: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, color: '#856404', lineHeight: 20 }}>
                    🎉 Congratulations on your new family member!
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 60 }}>
              <Ionicons name="paw-outline" size={64} color="#ccc" />
              <Text style={{ marginTop: 16, fontSize: 18, color: '#888', fontWeight: '600' }}>
                No Adopted Pets Yet
              </Text>
              <Text style={{ marginTop: 8, fontSize: 14, color: '#aaa', textAlign: 'center' }}>
                You haven't adopted any pets yet.{'\n'}Start your adoption journey today!
              </Text>
              <TouchableOpacity
                onPress={() => router.back()}
                style={{
                  marginTop: 24,
                  backgroundColor: '#c78f4b',
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Find Your Pet</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}