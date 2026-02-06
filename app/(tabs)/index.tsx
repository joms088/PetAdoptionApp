import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../firebase/config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.65;

type MenuItem = {
  label: string;
  icon: string;
  route?: string;           // ← optional string
  danger?: boolean;
};

export default function HomeScreen() {
  const router = useRouter();
  const [username, setUsername] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const sidebarAnim = useState(new Animated.Value(-SIDEBAR_WIDTH))[0];

  useEffect(() => {
    const fetchUserData = async () => {
      const user = auth.currentUser;

      if (!user) {
        setUsername('Guest');
        setLoading(false);
        return;
      }

      try {
        const q = query(collection(db, 'users'), where('email', '==', user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const doc = querySnapshot.docs[0];
          setUsername(doc.data().username as string || 'User');
        } else {
          setUsername('User');
        }
      } catch (err) {
        console.error('Error fetching username:', err);
        setUsername('User');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const toggleSidebar = () => {
    if (sidebarVisible) {
      Animated.timing(sidebarAnim, {
        toValue: -SIDEBAR_WIDTH,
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

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#c78f4b" />
      </View>
    );
  }

  const menuItems: MenuItem[] = [
    { label: 'Home', icon: 'home-outline', route: '/(tabs)' },
    { label: 'Explore', icon: 'search-outline', route: '/(tabs)/explore' },
    { label: 'My Favorites', icon: 'heart-outline' },
    { label: 'Messages', icon: 'chatbubble-outline' },
    { label: 'Profile', icon: 'person-outline' },
    { label: 'Settings', icon: 'settings-outline' },
    { label: 'Logout', icon: 'log-out-outline', danger: true },
  ];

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
        }}
      >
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

        <TouchableOpacity onPress={toggleSidebar}>
          <Ionicons name="menu" size={32} color="#4c372d" />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#4c372d', marginBottom: 24 }}>
          Welcome, {username}!
        </Text>

        <View
          style={{
            height: 200,
            backgroundColor: '#f0e8e0',
            borderRadius: 16,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 28,
          }}
        >
          <Text style={{ fontSize: 18, color: '#5C4033' }}>Featured Pets Carousel</Text>
          <Text style={{ fontSize: 14, color: '#888', marginTop: 8 }}>
            (Add react-native-snap-carousel here later)
          </Text>
        </View>

        <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d', marginBottom: 16 }}>
          Category
        </Text>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {['All', 'Dog', 'Cat', 'Rabbit', 'Bird'].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={{
                backgroundColor: cat === 'All' ? '#c78f4b' : '#f5e9d2',
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 30,
                borderWidth: 1,
                borderColor: '#c78f4b',
              }}
              onPress={() => console.log(`Filter: ${cat}`)}
            >
              <Text
                style={{
                  color: cat === 'All' ? 'white' : '#4c372d',
                  fontWeight: '600',
                  fontSize: 16,
                }}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {sidebarVisible && (
        <TouchableOpacity
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.4)',
            zIndex: 10,
          }}
          activeOpacity={1}
          onPress={toggleSidebar}
        />
      )}

      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: SIDEBAR_WIDTH,
          backgroundColor: '#fff',
          zIndex: 20,
          transform: [{ translateX: sidebarAnim }],
          shadowColor: '#000',
          shadowOffset: { width: 4, height: 0 },
          shadowOpacity: 0.25,
          shadowRadius: 12,
          elevation: 10,
        }}
      >
        <View style={{ padding: 24, paddingTop: 70 }}>
          <TouchableOpacity
            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 28 }}
            onPress={toggleSidebar}
          >
            <Ionicons name="close" size={28} color="#4c372d" />
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#4c372d', marginLeft: 16 }}>
              Menu
            </Text>
          </TouchableOpacity>

          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#f0f0f0',
              }}
              onPress={() => {
                if (item.route) {
                  router.push(item.route);
                }
                if (item.label === 'Logout') {
                  // auth.signOut().then(() => router.replace('/login'));
                }
                toggleSidebar();
              }}
            >
              <Ionicons
                name={item.icon as any}
                size={24}
                color={item.danger ? '#f44336' : '#4c372d'}
                style={{ marginRight: 16 }}
              />
              <Text
                style={{
                  fontSize: 17,
                  color: item.danger ? '#f44336' : '#4c372d',
                  fontWeight: '500',
                }}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}