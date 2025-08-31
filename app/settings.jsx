import { useState, useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getAuth, signOut } from 'firebase/auth';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';

export default function SettingsPage() {
  const router = useRouter();
  const auth = getAuth();
  const { setSelectedLocation } = useContext(LocationContext);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [contactExpanded, setContactExpanded] = useState(false);
  const aboutAnim = useState(new Animated.Value(0))[0];
  const contactAnim = useState(new Animated.Value(0))[0];

  const toggleAbout = () => {
    setAboutExpanded(!aboutExpanded);
    Animated.timing(aboutAnim, {
      toValue: aboutExpanded ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const toggleContact = () => {
    setContactExpanded(!contactExpanded);
    Animated.timing(contactAnim, {
      toValue: contactExpanded ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const handleLogout = async () => {
    setSelectedLocation(null);
    await signOut(auth);
    router.replace('/login');
  };

  const handleSettingsPress = () => {
    const currentPath = router.pathname;
    if (currentPath !== '/settings') {
      router.push('/settings');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>
      
      <TouchableOpacity style={styles.section} onPress={toggleAbout}>
        <View style={styles.sectionContent}>
          <View style={styles.sectionHeader}>
            <Ionicons name="information-circle" size={24} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>About Us</Text>
          </View>
          <Ionicons 
            name={aboutExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color={COLORS.primary} 
          />
        </View>
        <Animated.View style={[styles.expandable, { height: aboutAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 100] }) }]}> 
          <Text style={styles.sectionText}>Our app provides seamless cross-platform functionality for all users.</Text>
        </Animated.View>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.section} onPress={toggleContact}>
        <View style={styles.sectionContent}>
          <View style={styles.sectionHeader}>
            <Ionicons name="mail" size={24} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Contact Us</Text>
          </View>
          <Ionicons 
            name={contactExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color={COLORS.primary} 
          />
        </View>
        <Animated.View style={[styles.expandable, { height: contactAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 100] }) }]}> 
          <Text style={styles.sectionText}>Email: support@ourapp.com</Text>
          <Text style={styles.sectionText}>Phone: +123 456 7890</Text>
        </Animated.View>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={24} color={COLORS.white} />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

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
            onPress={() => router.push('/alert')}
          >
            <Ionicons name="notifications" size={24} color={COLORS.white} />
            <Text style={styles.navText}>Alerts</Text>
          </TouchableOpacity>

          <View style={styles.navItem}>
            <Ionicons name="settings-outline" size={24} color={COLORS.white} />
            <Text style={styles.navText}>Settings</Text>
          </View>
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
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 15,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  sectionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.primary,
  },
  expandable: {
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  sectionText: {
    fontSize: 16,
    color: COLORS.textLight,
    lineHeight: 24,
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.accent,
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    ...SHADOWS.medium,
  },
  logoutText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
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
});
