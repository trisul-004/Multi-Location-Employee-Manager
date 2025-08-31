import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useContext, useEffect } from 'react';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function home1Page() {
  const router = useRouter();
  const { selectedLocation, setSelectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);

  // Clear location if no user is logged in
  useEffect(() => {
    if (!user) {
      setSelectedLocation(null);
      router.replace('/login');
    }
  }, [user]);

  if (!user) {
    return null;
  }

  // Get user's display name or email
  const userName = user.displayName || user.email?.split('@')[0] || 'User';

  return (
    <SafeAreaView style={styles.container}>
      {/* Main Content */}
      <View style={styles.header}>
        <Text style={styles.title}>Welcome, {userName}</Text>
        <Text style={styles.locationText}>
          {selectedLocation 
            ? `Managing ${selectedLocation} location`
            : "Please select a location to get started"
          }
        </Text>
      </View>

      {/* Feature Boxes */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Check List Box */}
        <TouchableOpacity 
          style={styles.featureBox}
          onPress={() => router.push('/todo')}
        >
          <View style={styles.featureHeader}>
            <Ionicons name="list" size={24} color={COLORS.primary} />
            <Text style={styles.featureTitle}>Check List</Text>
          </View>
          <Text style={styles.featureDescription}>
            Create and manage your daily tasks and checklists. Track activities with photos and location sharing.
          </Text>
        </TouchableOpacity>

        {/* Cashflow Box */}
        <TouchableOpacity 
          style={styles.featureBox}
          onPress={() => router.push('/cashflow')}
        >
          <View style={styles.featureHeader}>
            <MaterialIcons name="attach-money" size={24} color={COLORS.primary} />
            <Text style={styles.featureTitle}>Cash Flow</Text>
          </View>
          <Text style={styles.featureDescription}>
            Track your income and expenses. Monitor your financial transactions and maintain clear records of all monetary activities.
          </Text>
        </TouchableOpacity>

        {/* Employee Box */}
        <TouchableOpacity 
          style={styles.featureBox}
          onPress={() => router.push('/employee')}
        >
          <View style={styles.featureHeader}>
            <FontAwesome5 name="users" size={24} color={COLORS.primary} />
            <Text style={styles.featureTitle}>Employee Management</Text>
          </View>
          <Text style={styles.featureDescription}>
            Manage your team efficiently. Keep track of employee information, schedules, and performance all in one place.
          </Text>
        </TouchableOpacity>

        {/* Documents Box */}
        <TouchableOpacity 
          style={styles.featureBox}
          onPress={() => router.push('/documents')}
        >
          <View style={styles.featureHeader}>
            <Ionicons name="document-text" size={24} color={COLORS.primary} />
            <Text style={styles.featureTitle}>Documents</Text>
          </View>
          <Text style={styles.featureDescription}>
            Store and organize important documents for each location. Keep your files secure and easily accessible.
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Floating Navigation Bar */}
      <View style={styles.floatingNavContainer}>
        <View style={styles.floatingNav}>
          <TouchableOpacity 
            style={styles.navItem}
            onPress={() => {}}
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
  locationText: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  scrollView: {
    flex: 1,
    padding: 20,
    paddingBottom: 100,
  },
  featureBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    ...SHADOWS.medium,
  },
  featureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 12,
    color: COLORS.primary,
  },
  featureDescription: {
    fontSize: 16,
    lineHeight: 24,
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
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
    color: COLORS.white,
  }
});

