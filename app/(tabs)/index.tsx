import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../firebase/config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.65;
const PETS_PER_PAGE = 10;
const CAROUSEL_WIDTH = SCREEN_WIDTH - 40; // Account for padding

type Pet = {
  id: string;
  name: string;
  species: string; // 'Dog' or 'Cat'
  breed?: string;
  age?: string;
  imageUrl?: string;
  description?: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [allPets, setAllPets] = useState<Pet[]>([]); // Store all pets
  const [displayedPets, setDisplayedPets] = useState<Pet[]>([]); // Pets to display
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingPets, setLoadingPets] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Carousel state
  const [featuredPets, setFeaturedPets] = useState<Pet[]>([]);
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const carouselScrollRef = useRef<ScrollView>(null);
  const carouselIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const sidebarAnim = useState(new Animated.Value(SIDEBAR_WIDTH))[0];

  const fetchUserData = async () => {
    const user = auth.currentUser;

    if (!user) {
      setUsername('Guest');
      setEmail('');
      setLoading(false);
      return;
    }

    setEmail(user.email || '');

    try {
      const q = query(collection(db, 'users'), where('email', '==', user.email));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        const data = doc.data();
        
        const fetchedUsername = data.username || data.name || data.displayName || 'User';
        
        console.log('Firestore data:', data);
        console.log('Username found:', fetchedUsername);
        
        setUsername(fetchedUsername);
      } else {
        console.log('No user document found');
        setUsername('User');
      }
    } catch (err) {
      console.error('Error fetching username:', err);
      setUsername('User');
    } finally {
      setLoading(false);
    }
  };

  // Fetch user data on mount
  useEffect(() => {
    fetchUserData();
  }, []);

  // Refetch user data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchUserData();
    }, [])
  );

  useEffect(() => {
    fetchPets();
  }, [selectedCategory]);

  // Update displayed pets when currentPage or allPets changes
  useEffect(() => {
    updateDisplayedPets();
  }, [currentPage, allPets]);

  // Prevent back button from going to login screen - ONLY ON HOME SCREEN
  useFocusEffect(
    useCallback(() => {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        // Return true to prevent default back behavior (going to login)
        // This only runs when HOME SCREEN is focused
        return true;
      });

      // Cleanup listener when screen loses focus
      return () => backHandler.remove();
    }, [])
  );

  // Auto-scroll carousel
  useEffect(() => {
    if (featuredPets.length > 1) {
      carouselIntervalRef.current = setInterval(() => {
        setCurrentCarouselIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % featuredPets.length;
          carouselScrollRef.current?.scrollTo({
            x: nextIndex * CAROUSEL_WIDTH,
            animated: true,
          });
          return nextIndex;
        });
      }, 4000); // Change slide every 4 seconds

      return () => {
        if (carouselIntervalRef.current) {
          clearInterval(carouselIntervalRef.current);
        }
      };
    }
  }, [featuredPets.length]);

  const fetchPets = async () => {
    setLoadingPets(true);
    setCurrentPage(1); // Reset to first page
    try {
      let petsQuery;
      
      if (selectedCategory === 'All') {
        // Fetch all pets
        petsQuery = collection(db, 'pets');
      } else {
        // Fetch pets by category (Dog or Cat)
        petsQuery = query(collection(db, 'pets'), where('species', '==', selectedCategory));
      }

      const querySnapshot = await getDocs(petsQuery);
      const petsData: Pet[] = [];

      // Fetch all approved adoptions
      const approvedAdoptionsQuery = query(
        collection(db, 'adoptionApplications'),
        where('status', '==', 'approved')
      );
      const approvedAdoptionsSnapshot = await getDocs(approvedAdoptionsQuery);
      
      // Create a Set of adopted pet IDs for fast lookup
      const adoptedPetIds = new Set<string>();
      approvedAdoptionsSnapshot.forEach((doc) => {
        const data = doc.data();
        adoptedPetIds.add(data.petId);
      });

      // Only include pets that haven't been adopted
      querySnapshot.forEach((doc) => {
        const petId = doc.id;
        
        // Skip if this pet has been adopted
        if (adoptedPetIds.has(petId)) {
          return;
        }

        petsData.push({
          id: petId,
          ...doc.data(),
        } as Pet);
      });

      setAllPets(petsData);
      
      // Set featured pets (first 5 pets with images)
      const petsWithImages = petsData.filter(pet => pet.imageUrl);
      setFeaturedPets(petsWithImages.slice(0, 5));
      
      console.log(`Total ${selectedCategory} pets:`, petsData.length);
      console.log('Featured pets:', petsWithImages.slice(0, 5).length);
      console.log('Adopted pet IDs (hidden):', Array.from(adoptedPetIds));
    } catch (error) {
      console.error('Error fetching pets:', error);
    } finally {
      setLoadingPets(false);
    }
  };

  const updateDisplayedPets = () => {
    // If category is Dog or Cat, show all pets (no pagination)
    if (selectedCategory !== 'All') {
      setDisplayedPets(allPets);
      console.log(`Displaying all ${selectedCategory} pets:`, allPets.length);
      return;
    }

    // If category is All, apply pagination
    const startIndex = (currentPage - 1) * PETS_PER_PAGE;
    const endIndex = startIndex + PETS_PER_PAGE;
    const slicedPets = allPets.slice(startIndex, endIndex);
    setDisplayedPets(slicedPets);
    console.log(`Displaying ${slicedPets.length} of ${allPets.length} pets (Page ${currentPage})`);
  };

  const totalPages = Math.ceil(allPets.length / PETS_PER_PAGE);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Refetch both user data and pets
      await fetchUserData();
      await fetchPets();
      console.log('Data refreshed!');
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const toggleSidebar = () => {
    if (sidebarVisible) {
      Animated.timing(sidebarAnim, {
        toValue: SIDEBAR_WIDTH,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setSidebarVisible(false));
    } else {
      setSidebarVisible(true);
      Animated.timing(sidebarAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleLogoutPress = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      setShowLogoutModal(false);
      toggleSidebar();
      setTimeout(async () => {
        await auth.signOut();
        router.replace('/login');
      }, 300);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const handleAdoptPet = (petId: string, petName: string) => {
    router.push({
      pathname: '/adopt-form',
      params: { petId, petName },
    });
  };

  const handleCarouselScroll = (event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / CAROUSEL_WIDTH);
    setCurrentCarouselIndex(index);
  };

  const scrollToCarouselIndex = (index: number) => {
    carouselScrollRef.current?.scrollTo({
      x: index * CAROUSEL_WIDTH,
      animated: true,
    });
    setCurrentCarouselIndex(index);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#c78f4b" />
      </View>
    );
  }

  const menuItems = [
    { label: 'My Adopted Pets', icon: 'paw-outline', route: '/my-adopted-pets' },
    { label: 'Adoption Requests', icon: 'document-text-outline', route: '/adoption-requests' },
    { label: 'Edit Profile', icon: 'person-outline', route: '/edit-profile' },
    { label: 'Surrender a Pet', icon: 'heart-dislike-outline', route: '/surrender-pet' },
  ];

  // Generate page numbers to display (show max 5 pages at a time)
  const getPageNumbers = () => {
    const pages = [];
    const maxPagesToShow = 5;
    
    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= maxPagesToShow; i++) {
          pages.push(i);
        }
      } else if (currentPage >= totalPages - 2) {
        for (let i = totalPages - maxPagesToShow + 1; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        for (let i = currentPage - 2; i <= currentPage + 2; i++) {
          pages.push(i);
        }
      }
    }
    
    return pages;
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* HEADER */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 50,
          paddingBottom: 12,
          backgroundColor: '#fff',
          borderBottomWidth: 1,
          borderBottomColor: '#eee',
          zIndex: 5,
        }}
      >
        {/* Logo and Title */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Image
            source={require('../../assets/Logo_FurEverHome.png')}
            style={{ width: 50, height: 50, marginRight: 12 }}
            resizeMode="contain"
          />
          <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#4c372d' }}>
            FurEver Home
          </Text>
        </View>

        {/* Menu Toggle Button */}
        <TouchableOpacity onPress={toggleSidebar}>
          <Ionicons name="menu" size={32} color="#4c372d" />
        </TouchableOpacity>
      </View>

      {/* MAIN CONTENT */}
      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#c78f4b']} // Android
            tintColor="#c78f4b" // iOS
          />
        }
      >
        {/* Welcome Message */}
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#4c372d', marginBottom: 24 }}>
          Welcome, {username}
        </Text>

        {/* Carousel - Featured Pets */}
        <View style={{ marginBottom: 28 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#4c372d', marginBottom: 12 }}>
            Featured Pets
          </Text>
          
          {featuredPets.length > 0 ? (
            <View>
              <ScrollView
                ref={carouselScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={handleCarouselScroll}
                scrollEventThrottle={16}
                style={{ borderRadius: 16 }}
              >
                {featuredPets.map((pet) => (
                  <TouchableOpacity
                    key={pet.id}
                    style={{
                      width: CAROUSEL_WIDTH,
                      height: 200,
                      borderRadius: 16,
                      overflow: 'hidden',
                      backgroundColor: '#f0e8e0',
                    }}
                    onPress={() => router.push({
                      pathname: '/pet-details',
                      params: { petId: pet.id },
                    })}
                    activeOpacity={0.9}
                  >
                    {/* Pet Image */}
                    {pet.imageUrl ? (
                      <Image
                        source={{ uri: pet.imageUrl }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                        <Ionicons name="paw" size={60} color="#c78f4b" />
                      </View>
                    )}
                    
                    {/* Pet Info Overlay */}
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        backgroundColor: 'rgba(76, 55, 45, 0.85)',
                        padding: 16,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: 'bold',
                          color: '#fff',
                          marginBottom: 4,
                        }}
                        numberOfLines={1}
                      >
                        {pet.name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          color: '#f0e8e0',
                        }}
                        numberOfLines={1}
                      >
                        {pet.breed || pet.species} {pet.age ? `• ${pet.age}` : ''}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Carousel Dots Indicator */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginTop: 12,
                  gap: 8,
                }}
              >
                {featuredPets.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => scrollToCarouselIndex(index)}
                    style={{
                      width: currentCarouselIndex === index ? 24 : 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor:
                        currentCarouselIndex === index ? '#c78f4b' : '#d4d4d4',
                      transition: 'all 0.3s',
                    }}
                  />
                ))}
              </View>
            </View>
          ) : (
            <View
              style={{
                height: 200,
                backgroundColor: '#f0e8e0',
                borderRadius: 16,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Ionicons name="images-outline" size={48} color="#c78f4b" />
              <Text style={{ fontSize: 16, color: '#888', marginTop: 12 }}>
                No featured pets yet
              </Text>
            </View>
          )}
        </View>

        {/* Category Section */}
        <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d', marginBottom: 16 }}>
          Category
        </Text>

        {/* Category Buttons */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
          {['All', 'Dog', 'Cat'].map((category) => (
            <TouchableOpacity
              key={category}
              style={{
                backgroundColor: selectedCategory === category ? '#c78f4b' : '#f5e9d2',
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 30,
                borderWidth: 1,
                borderColor: '#c78f4b',
              }}
              onPress={() => {
                setSelectedCategory(category);
              }}
            >
              <Text
                style={{
                  color: selectedCategory === category ? 'white' : '#4c372d',
                  fontWeight: '600',
                  fontSize: 16,
                }}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Pets Grid */}
        {loadingPets ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#c78f4b" />
            <Text style={{ marginTop: 12, color: '#888' }}>Loading pets...</Text>
          </View>
        ) : displayedPets.length > 0 ? (
          <>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 20,
              }}
            >
              {displayedPets.map((pet) => (
                <TouchableOpacity
                  key={pet.id}
                  style={{
                    width: '48%',
                    backgroundColor: '#fff',
                    borderRadius: 16,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: '#e0e0e0',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                    elevation: 3,
                  }}
                  onPress={() => router.push({
                    pathname: '/pet-details',
                    params: { petId: pet.id },
                  })}
                >
                  {/* Pet Image */}
                  <View
                    style={{
                      width: '100%',
                      height: 120,
                      backgroundColor: '#f0e8e0',
                      borderRadius: 12,
                      marginBottom: 10,
                      justifyContent: 'center',
                      alignItems: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {pet.imageUrl ? (
                      <Image
                        source={{ 
                          uri: pet.imageUrl,
                          cache: 'reload',
                        }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons name="paw" size={40} color="#c78f4b" />
                    )}
                  </View>

                  {/* Pet Name */}
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: '#4c372d',
                      marginBottom: 4,
                    }}
                    numberOfLines={1}
                  >
                    {pet.name}
                  </Text>

                  {/* Pet Breed/Age */}
                  <Text
                    style={{
                      fontSize: 13,
                      color: '#888',
                      marginBottom: 10,
                    }}
                    numberOfLines={1}
                  >
                    {pet.breed || pet.species} {pet.age ? `• ${pet.age}` : ''}
                  </Text>

                  {/* Adopt Me Button */}
                  <TouchableOpacity
                    style={{
                      backgroundColor: '#c78f4b',
                      paddingVertical: 10,
                      borderRadius: 10,
                      alignItems: 'center',
                    }}
                    onPress={(e) => {
                      e.stopPropagation(); // Prevent card click
                      handleAdoptPet(pet.id, pet.name);
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
                      Adopt Me
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>

            {/* Pagination Controls - ONLY FOR "All" CATEGORY */}
            {selectedCategory === 'All' && totalPages > 1 && (
              <View style={{ alignItems: 'center', marginTop: 10, marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {/* Previous Button */}
                  <TouchableOpacity
                    onPress={goToPrevPage}
                    disabled={currentPage === 1}
                    style={{
                      backgroundColor: currentPage === 1 ? '#ddd' : '#c78f4b',
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Ionicons 
                      name="chevron-back" 
                      size={20} 
                      color={currentPage === 1 ? '#888' : '#fff'} 
                    />
                  </TouchableOpacity>

                  {/* Page Numbers */}
                  {getPageNumbers().map((pageNum) => (
                    <TouchableOpacity
                      key={pageNum}
                      onPress={() => goToPage(pageNum)}
                      style={{
                        backgroundColor: currentPage === pageNum ? '#c78f4b' : '#f5e9d2',
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderWidth: currentPage === pageNum ? 0 : 1,
                        borderColor: '#c78f4b',
                      }}
                    >
                      <Text
                        style={{
                          color: currentPage === pageNum ? '#fff' : '#4c372d',
                          fontWeight: currentPage === pageNum ? 'bold' : '600',
                          fontSize: 16,
                        }}
                      >
                        {pageNum}
                      </Text>
                    </TouchableOpacity>
                  ))}

                  {/* Next Button */}
                  <TouchableOpacity
                    onPress={goToNextPage}
                    disabled={currentPage === totalPages}
                    style={{
                      backgroundColor: currentPage === totalPages ? '#ddd' : '#c78f4b',
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Ionicons 
                      name="chevron-forward" 
                      size={20} 
                      color={currentPage === totalPages ? '#888' : '#fff'} 
                    />
                  </TouchableOpacity>
                </View>

                {/* Page Info */}
                <Text style={{ fontSize: 13, color: '#888', marginTop: 12 }}>
                  Page {currentPage} of {totalPages} • Showing {displayedPets.length} of {allPets.length} pets
                </Text>
              </View>
            )}
          </>
        ) : (
          <View
            style={{
              paddingVertical: 40,
              alignItems: 'center',
              backgroundColor: '#f9f9f9',
              borderRadius: 12,
            }}
          >
            <Ionicons name="paw-outline" size={50} color="#ccc" />
            <Text style={{ marginTop: 12, color: '#888', fontSize: 16 }}>
              No pets available
            </Text>
            <Text style={{ marginTop: 4, color: '#aaa', fontSize: 14 }}>
              Check back later!
            </Text>
          </View>
        )}
      </ScrollView>

      {/* SIDEBAR OVERLAY */}
      {sidebarVisible && (
        <TouchableOpacity
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 99,
          }}
          activeOpacity={1}
          onPress={toggleSidebar}
        />
      )}

      {/* SIDEBAR */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: SIDEBAR_WIDTH,
          backgroundColor: '#fff',
          zIndex: 100,
          transform: [{ translateX: sidebarAnim }],
          shadowColor: '#000',
          shadowOffset: { width: -4, height: 0 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
          elevation: 10,
        }}
      >
        <View style={{ flex: 1, paddingTop: 50 }}>
          {/* Close Button */}
          <TouchableOpacity 
            onPress={toggleSidebar}
            style={{ paddingHorizontal: 24, paddingVertical: 15 }}
          >
            <Ionicons name="close" size={30} color="#4c372d" />
          </TouchableOpacity>

          {/* User Info Section */}
          <View style={{ paddingHorizontal: 24, paddingTop: 15, paddingBottom: 20 }}>
            <Text 
              style={{ 
                fontSize: 22, 
                fontWeight: 'bold', 
                color: '#4c372d', 
                marginBottom: 6 
              }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {username}
            </Text>
            <Text 
              style={{ 
                fontSize: 14, 
                color: '#888',
                marginTop: 2
              }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {email}
            </Text>
          </View>

          {/* Divider Line */}
          <View style={{ height: 1, backgroundColor: '#e0e0e0', marginBottom: 5 }} />

          {/* Menu Items */}
          <ScrollView style={{ flex: 1, paddingTop: 8 }}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 18,
                  paddingHorizontal: 24,
                  borderBottomWidth: index < menuItems.length - 1 ? 1 : 0,
                  borderBottomColor: '#f5f5f5',
                }}
                onPress={() => {
                  router.push(item.route as any);
                  toggleSidebar();
                }}
              >
                <Ionicons
                  name={item.icon as any}
                  size={24}
                  color="#4c372d"
                  style={{ marginRight: 18, width: 28 }}
                />
                <Text 
                  style={{ 
                    fontSize: 16, 
                    color: '#4c372d', 
                    fontWeight: '500',
                    flex: 1
                  }}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Logout Button at Bottom */}
          <View style={{ padding: 24, borderTopWidth: 1, borderTopColor: '#e0e0e0' }}>
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 16,
                paddingHorizontal: 20,
                backgroundColor: '#ffebee',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#f44336',
              }}
              onPress={handleLogoutPress}
            >
              <Ionicons name="log-out-outline" size={24} color="#f44336" style={{ marginRight: 10 }} />
              <Text style={{ fontSize: 17, color: '#f44336', fontWeight: '600' }}>
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={cancelLogout}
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
              name="log-out-outline"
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
              Logout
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
              Are you sure you want to logout?
            </Text>

            {/* Buttons */}
            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <TouchableOpacity
                onPress={cancelLogout}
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
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={confirmLogout}
                style={{
                  flex: 1,
                  backgroundColor: '#f44336',
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>
                  Logout
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}