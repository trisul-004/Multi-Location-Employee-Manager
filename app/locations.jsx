import { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, TouchableWithoutFeedback, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import firebase from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';

export default function LocationsPage() {
  const router = useRouter();
  const { selectedLocation, setSelectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [locations, setLocations] = useState([]);
  const [newLocation, setNewLocation] = useState('');
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const db = firebase.db;

  useEffect(() => {
    if (user) {
      loadLocations();
    } else {
      setLoading(false);
      setError('Please log in to manage locations');
    }
  }, [user]);

  const loadLocations = async () => {
    setLoading(true);
    setError('');
    try {
      const locationsRef = collection(db, 'locations');
      const q = query(locationsRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      const locationsList = [];
      querySnapshot.forEach((doc) => {
        locationsList.push({
          id: doc.id,
          name: doc.data().name
        });
      });
      
      setLocations(locationsList);
    } catch (error) {
      console.error("Error loading locations:", error);
      setError('Failed to load locations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addLocation = async () => {
    if (!user) {
      setError('Please log in to add locations');
      return;
    }

    if (newLocation.trim() !== '') {
      setLoading(true);
      try {
        const locationsRef = collection(db, 'locations');
        await addDoc(locationsRef, {
          name: newLocation.trim(),
          userId: user.uid,
          createdAt: new Date().toISOString()
        });
        
        await loadLocations();
        setNewLocation('');
        setAdding(false);
      } catch (error) {
        console.error("Error adding location:", error);
        setError('Failed to add location. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  const removeLocation = async (locationId) => {
    if (!user) {
      setError('Please log in to remove locations');
      return;
    }

    setLoading(true);
    try {
      await deleteDoc(doc(db, 'locations', locationId));
      await loadLocations();
    } catch (error) {
      console.error("Error removing location:", error);
      setError('Failed to remove location. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectLocation = (location) => {
    setSelectedLocation(location.name);
    router.push('/home');
  };

  const dismissInput = () => {
    if (!newLocation.trim()) {
      setAdding(false);
      setNewLocation('');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={dismissInput}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Locations</Text>
          <Text style={styles.subtitle}>
            {selectedLocation ? `Current: ${selectedLocation}` : 'Select a location'}
          </Text>
          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : locations.length === 0 ? (
            <View style={styles.centerContent}>
              <Text style={styles.emptyText}>No locations added yet</Text>
            </View>
          ) : (
            locations.map((location) => (
              <TouchableOpacity 
                key={location.id} 
                style={[
                  styles.locationItem,
                  selectedLocation === location.name && styles.selectedLocation
                ]} 
                onPress={() => selectLocation(location)}
              >
                <View style={styles.locationContent}>
                  <Ionicons 
                    name="location" 
                    size={24} 
                    color={selectedLocation === location.name ? COLORS.white : COLORS.primary} 
                  />
                  <Text style={[
                    styles.locationText,
                    selectedLocation === location.name && styles.selectedLocationText
                  ]}>
                    {location.name}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => removeLocation(location.id)}
                  disabled={loading}
                >
                  <Ionicons 
                    name="trash-outline" 
                    size={20} 
                    color={selectedLocation === location.name ? COLORS.white : COLORS.accent} 
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        {adding ? (
          <TouchableWithoutFeedback>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter location name"
                placeholderTextColor={COLORS.textLight}
                value={newLocation}
                onChangeText={setNewLocation}
                autoFocus
                onSubmitEditing={addLocation}
                onBlur={dismissInput}
                editable={!loading}
              />
              <TouchableOpacity 
                onPress={addLocation} 
                style={[styles.addButton, loading && styles.disabledButton]}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Ionicons name="checkmark" size={24} color={COLORS.white} />
                )}
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        ) : (
          <TouchableOpacity 
            onPress={() => setAdding(true)} 
            style={styles.floatingButton}
            disabled={loading}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        )}

        <View style={styles.floatingNavContainer}>
          <View style={styles.floatingNav}>
            <TouchableOpacity 
              style={styles.navItem}
              onPress={() => router.push('/home')}
            >
              <Ionicons name="home" size={24} color={COLORS.white} />
              <Text style={styles.navText}>Home</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.navItem}
              onPress={() => {}}
            >
              <Ionicons name="location-outline" size={24} color={COLORS.white} />
              <Text style={styles.navText}>Location</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.navItem}
              onPress={() => router.push('/alert')}
            >
              <Ionicons name="notifications" size={24} color={COLORS.white} />
              <Text style={styles.navText}>Alerts</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.navItem}
              onPress={() => router.push('/settings')}
            >
              <Ionicons name="settings-outline" size={24} color={COLORS.white} />
              <Text style={styles.navText}>Settings</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textLight,
  },
  scrollView: {
    flex: 1,
    padding: 20,
    paddingBottom: 120,
  },
  locationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 15,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  selectedLocation: {
    backgroundColor: COLORS.primary,
    borderLeftColor: COLORS.white,
  },
  locationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationText: {
    fontSize: 18,
    color: COLORS.text,
    fontWeight: '500',
  },
  selectedLocationText: {
    color: COLORS.white,
  },
  floatingButton: {
    position: 'absolute',
    bottom: 120,
    right: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  inputContainer: {
    position: 'absolute',
    bottom: 120,
    right: 20,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 10,
    ...SHADOWS.medium,
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginRight: 10,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  floatingNavContainer: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  floatingNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    borderRadius: 30,
    paddingVertical: 12,
    paddingHorizontal: 20,
    width: '90%',
    justifyContent: 'space-evenly',
    ...SHADOWS.medium,
    elevation: 8,
  },
  navItem: {
    alignItems: 'center',
    padding: 8,
  },
  navText: {
    color: COLORS.white,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  errorText: {
    color: COLORS.accent,
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.7,
  },
});
