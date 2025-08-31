import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, orderBy, getDocs, deleteDoc, writeBatch } from 'firebase/firestore';
import { app } from './firebaseConfig';
import { getFirestore } from 'firebase/firestore';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';

export default function AlertPage() {
  const router = useRouter();
  const { selectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const db = getFirestore(app);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredAlerts, setFilteredAlerts] = useState([]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setError('Please log in to view alerts');
      return;
    }

    const loadAlerts = async () => {
      setLoading(true);
      setError('');
      try {
        const alertsRef = collection(db, 'alerts');
        let q;
        
        try {
          // Try to query with full index
          q = query(
            alertsRef,
            where('userId', '==', user.uid),
            orderBy('timestamp', 'desc')
          );
          const querySnapshot = await getDocs(q);
          
          const alertsList = [];
          querySnapshot.forEach((doc) => {
            alertsList.push({
              id: doc.id,
              ...doc.data(),
              timestamp: doc.data().timestamp?.toDate?.() || new Date()
            });
          });
          
          setAlerts(alertsList);
        } catch (indexError) {
          // If index is building, use simpler query
          q = query(
            alertsRef,
            where('userId', '==', user.uid)
          );
          const fallbackSnapshot = await getDocs(q);
          
          const fallbackAlerts = [];
          fallbackSnapshot.forEach((doc) => {
            fallbackAlerts.push({
              id: doc.id,
              ...doc.data(),
              timestamp: doc.data().timestamp?.toDate?.() || new Date()
            });
          });
          
          // Sort locally while index builds
          fallbackAlerts.sort((a, b) => b.timestamp - a.timestamp);
          setAlerts(fallbackAlerts);
        }
      } catch (error) {
        console.error('Error loading alerts:', error);
        setError('Failed to load alerts. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadAlerts();
    
    // Refresh alerts every 30 seconds
    const refreshInterval = setInterval(loadAlerts, 30000);

    return () => {
      clearInterval(refreshInterval);
    };
  }, [user]);

  useEffect(() => {
    // Filter alerts based on search query
    const filtered = alerts.filter(alert => 
      alert.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.location.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredAlerts(filtered);
  }, [searchQuery, alerts]);

  const getAlertIcon = (type) => {
    switch (type) {
      case 'employee':
        return <Ionicons name="people" size={24} color={COLORS.primary} />;
      case 'cashflow':
        return <Ionicons name="cash" size={24} color={COLORS.primary} />;
      case 'task':
        return <Ionicons name="list" size={24} color={COLORS.primary} />;
      case 'document':
        return <Ionicons name="document-text" size={24} color={COLORS.primary} />;
      default:
        return <Ionicons name="alert-circle" size={24} color={COLORS.primary} />;
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handlehome1Press = () => {
    const currentPath = router.pathname;
    if (currentPath !== '/home') {
      router.push('/home');
    }
  };

  const deleteAllAlerts = async () => {
    Alert.alert(
      "Delete All Alerts",
      "Are you sure you want to delete all alerts? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete All",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);
              const batch = writeBatch(db);
              const alertsRef = collection(db, 'alerts');
              const q = query(alertsRef, where('userId', '==', user.uid));
              const querySnapshot = await getDocs(q);
              
              querySnapshot.forEach((doc) => {
                batch.delete(doc.ref);
              });
              
              await batch.commit();
              setAlerts([]);
              setFilteredAlerts([]);
            } catch (error) {
              console.error('Error deleting alerts:', error);
              setError('Failed to delete alerts');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Alerts</Text>
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={COLORS.textLight} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search alerts..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.textLight}
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearch}>
              <Ionicons name="close-circle" size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          )}
        </View>

        {alerts.length > 0 && (
          <TouchableOpacity 
            style={styles.deleteAllButton}
            onPress={deleteAllAlerts}
          >
            <Ionicons name="trash-bin" size={20} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.alertList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : filteredAlerts.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'No matching alerts found' : 'No alerts to display'}
            </Text>
          </View>
        ) : (
          filteredAlerts.map((alert) => (
            <View key={alert.id} style={styles.alertItem}>
              <View style={styles.alertHeader}>
                <Ionicons 
                  name={
                    alert.type === 'task' ? 'list' :
                    alert.type === 'cashflow' ? 'cash' :
                    'people'
                  } 
                  size={24} 
                  color={COLORS.primary} 
                />
                <Text style={styles.alertTitle}>{alert.title}</Text>
              </View>
              <Text style={styles.alertDescription}>{alert.description}</Text>
              <View style={styles.alertFooter}>
                <Text style={styles.alertLocation}>{alert.location}</Text>
                <Text style={styles.alertTimestamp}>
                  {alert.timestamp.toLocaleString()}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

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
            onPress={() => router.push('/locations')}
          >
            <Ionicons name="location-outline" size={24} color={COLORS.white} />
            <Text style={styles.navText}>Location</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.navItem}
            onPress={() => {}}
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
  alertList: {
    flex: 1,
    padding: 20,
    paddingBottom: 100,
  },
  alertItem: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
    flex: 1,
  },
  alertDescription: {
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 10,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertLocation: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  alertTimestamp: {
    fontSize: 14,
    color: COLORS.textLight,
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 10,
    ...SHADOWS.small,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
    padding: 0,
  },
  clearSearch: {
    padding: 4,
  },
  deleteAllButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    padding: 12,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
  },
}); 