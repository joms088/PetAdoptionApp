// File: app/index.tsx
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebase/config';

const { width } = Dimensions.get('window');

export default function Home() {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const toggleSidebar = () => setSidebarVisible(!sidebarVisible);

  // Placeholder username from Firebase (you can replace with actual user info)
  const username = auth.currentUser?.email?.split('@')[0] || 'User';

  return (
    <View style={{ flex: 1 }}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Image
            source={require('../assets/Logo_FurEverHome.png')}
            style={{ width: 40, height: 40, marginRight: 10 }}
            resizeMode="contain"
          />
          <Text style={styles.headerTitle}>FurEver Home</Text>
        </View>
        <TouchableOpacity onPress={toggleSidebar}>
          <Ionicons name="menu" size={30} color="#4c372d" />
        </TouchableOpacity>
      </View>

      {/* Sidebar */}
      {sidebarVisible && (
        <View style={styles.sidebar}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20 }}>Menu</Text>
          <Text style={{ marginBottom: 15 }}>Home</Text>
          <Text style={{ marginBottom: 15 }}>Profile</Text>
          <Text style={{ marginBottom: 15 }}>Settings</Text>
          <Text style={{ marginBottom: 15 }}>Logout</Text>
        </View>
      )}

      {/* Main Content */}
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Welcome */}
        <Text style={styles.welcomeText}>Welcome, {username}</Text>

        {/* Carousel Placeholder */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 20 }}>
          <View style={styles.carouselItem}><Text>Carousel 1</Text></View>
          <View style={styles.carouselItem}><Text>Carousel 2</Text></View>
          <View style={styles.carouselItem}><Text>Carousel 3</Text></View>
        </ScrollView>

        {/* Category */}
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Category</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
          {['All', 'Dog', 'Cat'].map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.categoryButton,
                selectedCategory === cat && { backgroundColor: '#4c372d' }
              ]}
            >
              <Text style={[styles.categoryText, selectedCategory === cat && { color: '#fff' }]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Placeholder for more content */}
        <View style={{ height: 300, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f2f2f2', borderRadius: 10 }}>
          <Text>Content Goes Here</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 60,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 5, // shadow for android
    shadowColor: '#000', // shadow for iOS
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4c372d',
  },
  sidebar: {
    position: 'absolute',
    top: 60,
    right: 0,
    width: width * 0.5,
    height: '100%',
    backgroundColor: '#fff',
    padding: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: -2, height: 0 },
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  carouselItem: {
    width: width * 0.7,
    height: 150,
    backgroundColor: '#f2f2f2',
    marginRight: 15,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryButton: {
    paddingVertical: 10,
    paddingHorizontal: 25,
    backgroundColor: '#e0c2a0',
    borderRadius: 20,
  },
  categoryText: {
    fontWeight: 'bold',
    color: '#4c372d',
  },
});
