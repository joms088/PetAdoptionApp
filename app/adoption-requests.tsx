import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { collection, deleteDoc, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebase/config';

type AdoptionRequest = {
  id: string;
  petId: string;
  petName: string;
  fullName: string;
  email: string;
  address: string;
  phoneNumber: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
  // Pet details
  petImageUrl?: string;
  petBreed?: string;
  petAge?: string;
  petSpecies?: string;
};

type AlertState = {
  visible: boolean;
  message: string;
  requestId: string;
};

export default function AdoptionRequestsScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<AdoptionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelModal, setCancelModal] = useState<AlertState>({
    visible: false,
    message: '',
    requestId: '',
  });

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      // Fetch only pending requests for current user
      const q = query(
        collection(db, 'adoptionApplications'),
        where('applicantUserId', '==', user.uid),
        where('status', '==', 'pending')
      );

      const querySnapshot = await getDocs(q);
      const requestsData: AdoptionRequest[] = [];

      // Fetch pet details for each request
      for (const docSnapshot of querySnapshot.docs) {
        const requestData = docSnapshot.data() as AdoptionRequest;
        
        // Fetch pet details
        try {
          const petDoc = await getDoc(doc(db, 'pets', requestData.petId));
          if (petDoc.exists()) {
            const petData = petDoc.data();
            requestData.petImageUrl = petData.imageUrl;
            requestData.petBreed = petData.breed;
            requestData.petAge = petData.age;
            requestData.petSpecies = petData.species;
          }
        } catch (error) {
          console.error('Error fetching pet details:', error);
        }

        requestsData.push({
          id: docSnapshot.id,
          ...requestData,
        });
      }

      // Sort by creation date (newest first)
      requestsData.sort((a, b) => {
        if (!a.createdAt || !b.createdAt) return 0;
        return b.createdAt.toMillis() - a.createdAt.toMillis();
      });

      setRequests(requestsData);
    } catch (error) {
      console.error('Error fetching adoption requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRequests();
    setRefreshing(false);
  };

  const handleCancelRequest = (requestId: string, petName: string) => {
    setCancelModal({
      visible: true,
      message: `Are you sure you want to cancel your adoption request for ${petName}?`,
      requestId,
    });
  };

  const confirmCancel = async () => {
    try {
      const requestId = cancelModal.requestId;
      
      // Delete the adoption request from Firestore
      await deleteDoc(doc(db, 'adoptionApplications', requestId));

      // Remove from local state
      setRequests((prev) => prev.filter((req) => req.id !== requestId));

      setCancelModal({ visible: false, message: '', requestId: '' });
    } catch (error) {
      console.error('Error canceling request:', error);
      alert('Failed to cancel request. Please try again.');
    }
  };

  const closeCancelModal = () => {
    setCancelModal({ visible: false, message: '', requestId: '' });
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
          title: 'Adoption Requests',
          headerStyle: { backgroundColor: '#fff' },
          headerTintColor: '#4c372d',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      />

      <ScrollView
        style={{ flex: 1, backgroundColor: '#f9f9f9' }}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#c78f4b']} tintColor="#c78f4b" />
        }
      >
        {requests.length > 0 ? (
          requests.map((request) => (
            <View
              key={request.id}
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
              {/* Pet Image */}
              <View
                style={{
                  width: '100%',
                  height: 180,
                  backgroundColor: '#f0e8e0',
                  borderRadius: 12,
                  marginBottom: 12,
                  overflow: 'hidden',
                }}
              >
                {request.petImageUrl ? (
                  <Image
                    source={{ uri: request.petImageUrl }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Ionicons name="paw" size={50} color="#c78f4b" />
                  </View>
                )}
              </View>

              {/* Pet Name */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Ionicons name="heart" size={22} color="#c78f4b" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#4c372d' }}>
                  {request.petName}
                </Text>
              </View>

              {/* Pet Details */}
              <Text style={{ fontSize: 15, color: '#666', marginBottom: 12 }}>
                {request.petBreed || request.petSpecies} {request.petAge ? `• ${request.petAge}` : ''}
              </Text>

              {/* Status Badge */}
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#fff3cd',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  marginBottom: 12,
                }}
              >
                <Text style={{ color: '#856404', fontWeight: '600', fontSize: 12 }}>
                  ⏳ Pending Review
                </Text>
              </View>

              {/* Submitted Date */}
              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Application Submitted</Text>
                <Text style={{ fontSize: 14, color: '#4c372d' }}>
                  {request.createdAt
                    ? new Date(request.createdAt.toMillis()).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'N/A'}
                </Text>
              </View>

              {/* Info Note */}
              <View
                style={{
                  backgroundColor: '#e7f3ff',
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 14, color: '#004085', lineHeight: 20 }}>
                  💡 Your application is being reviewed. You'll be notified once it's approved!
                </Text>
              </View>

              {/* Cancel Button */}
              <TouchableOpacity
                onPress={() => handleCancelRequest(request.id, request.petName)}
                style={{
                  backgroundColor: '#ffebee',
                  paddingVertical: 12,
                  borderRadius: 10,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#f44336',
                }}
              >
                <Text style={{ color: '#f44336', fontWeight: '600', fontSize: 15 }}>
                  Cancel Request
                </Text>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <Ionicons name="document-text-outline" size={64} color="#ccc" />
            <Text style={{ marginTop: 16, fontSize: 18, color: '#888', fontWeight: '600' }}>
              No Pending Requests
            </Text>
            <Text style={{ marginTop: 8, fontSize: 14, color: '#aaa', textAlign: 'center' }}>
              You haven't submitted any adoption applications yet.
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
              <Text style={{ color: '#fff', fontWeight: '600' }}>Browse Pets</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Cancel Confirmation Modal */}
      <Modal
        visible={cancelModal.visible}
        transparent
        animationType="fade"
        onRequestClose={closeCancelModal}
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
              name="warning-outline"
              size={64}
              color="#f44336"
              style={{ marginBottom: 16 }}
            />
            <Text
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                color: '#333',
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              Cancel Request?
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: '#666',
                textAlign: 'center',
                marginBottom: 24,
                lineHeight: 24,
              }}
            >
              {cancelModal.message}
            </Text>

            {/* Buttons */}
            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <TouchableOpacity
                onPress={closeCancelModal}
                style={{
                  flex: 1,
                  backgroundColor: '#f5f5f5',
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#ddd',
                }}
              >
                <Text style={{ color: '#4c372d', fontSize: 16, fontWeight: '600' }}>
                  Keep Request
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={confirmCancel}
                style={{
                  flex: 1,
                  backgroundColor: '#f44336',
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>
                  Yes, Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}