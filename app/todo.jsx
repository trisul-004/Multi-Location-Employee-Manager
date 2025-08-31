import { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Alert, Keyboard, ActivityIndicator, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { app } from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import { createAlert } from '/Users/trisul/Desktop/apps/Emp22/app/utils/alertUtils.js';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';



export default function TodoPage() {
  const router = useRouter();
  const { selectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const auth = getAuth(app);
  const db = getFirestore(app);

  useEffect(() => {
    if (user && selectedLocation) {
      loadTasks();
    } else {
      setLoading(false);
      if (!user) {
        setError('Please log in to manage tasks');
      } else if (!selectedLocation) {
        setError('Please select a location to manage tasks');
      }
    }
  }, [user, selectedLocation]);

  const loadTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const tasksRef = collection(db, 'tasks');
      const q = query(
        tasksRef, 
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );
      const querySnapshot = await getDocs(q);
      
      const tasksList = [];
      querySnapshot.forEach((doc) => {
        tasksList.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setTasks(tasksList);
    } catch (error) {
      console.error('Error loading tasks:', error);
      setError('Failed to load tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addTask = async () => {
    if (!user) {
      setError('Please log in to add tasks');
      return;
    }

    if (!selectedLocation) {
      setError('Please select a location to add tasks');
      return;
    }

    if (newTask.trim() === '') return;
    
    setIsSubmitting(true);
    try {
      const now = new Date();
      const formattedDate = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      const formattedTime = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const tasksRef = collection(db, 'tasks');
      await addDoc(tasksRef, {
        text: newTask.trim(),
        completed: false,
        whatsappSent: false,
        date: formattedDate,
        time: formattedTime,
        userId: user.uid,
        location: selectedLocation,
        createdAt: now.toISOString()
      });

      // Create alert for new task
      await createAlert(
        user.uid,
        selectedLocation,
        'task',
        'New Task Added',
        `Added task: ${newTask.trim()}`
      );

      await loadTasks();
      setNewTask('');
      setError('');
    } catch (error) {
      console.error('Error adding task:', error);
      setError('Failed to add task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleTask = async (taskId, completed, taskText) => {
    if (!user) {
      setError('Please log in to update tasks');
      return;
    }

    setIsSubmitting(true);
    try {
      const taskRef = doc(db, 'tasks', taskId);
      await updateDoc(taskRef, {
        completed: !completed
      });
      
      // Create alert for task status change
      await createAlert(
        user.uid,
        selectedLocation,
        'task',
        'Task Status Updated',
        `${taskText} marked as ${!completed ? 'completed' : 'incomplete'}`
      );
      
      await loadTasks();
      setError('');
    } catch (error) {
      console.error('Error toggling task:', error);
      setError('Failed to update task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleWhatsappSent = async (taskId, taskText, currentStatus) => {
    if (!user) {
      setError('Please log in to update tasks');
      return;
    }

    setIsSubmitting(true);
    try {
      const taskRef = doc(db, 'tasks', taskId);
      await updateDoc(taskRef, {
        whatsappSent: !currentStatus
      });
      
      // Create alert for WhatsApp status change
      await createAlert(
        user.uid,
        selectedLocation,
        'task',
        'WhatsApp Photo Status Updated',
        `${taskText} marked as ${!currentStatus ? 'sent' : 'not sent'} on WhatsApp`
      );
      
      await loadTasks();
      setError('');
    } catch (error) {
      console.error('Error updating WhatsApp status:', error);
      setError('Failed to update WhatsApp status. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteTask = async (taskId, taskText) => {
    if (!user) {
      setError('Please log in to delete tasks');
      return;
    }

    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
      
      // Create alert for task deletion
      await createAlert(
        user.uid,
        selectedLocation,
        'task',
        'Task Deleted',
        `Deleted task: ${taskText}`
      );
      
      await loadTasks();
      setError('');
    } catch (error) {
      console.error('Error deleting task:', error);
      setError('Failed to delete task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetTasks = async () => {
    if (!user) {
      setError('Please log in to reset tasks');
      return;
    }

    setIsSubmitting(true);
    try {
      const tasksRef = collection(db, 'tasks');
      const q = query(
        tasksRef, 
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );
      const querySnapshot = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      // Create alert for tasks reset
      await createAlert(
        user.uid,
        selectedLocation,
        'task',
        'Tasks Reset',
        'All tasks have been deleted'
      );
      
      await loadTasks();
      setError('');
    } catch (error) {
      console.error('Error resetting tasks:', error);
      setError('Failed to reset tasks. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmReset = () => {
    Alert.alert(
      "Reset Tasks",
      "Are you sure you want to delete all tasks?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Reset",
          onPress: resetTasks,
          style: "destructive"
        }
      ]
    );
  };

  const filteredTasks = tasks.filter(task =>
    task.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Function to pick and share image
  const sharePhoto = async (taskText) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });

      if (!result.canceled) {
        const imageUri = result.assets[0].uri;
        const whatsappUrl = `whatsapp://send?text=Task: ${taskText}%0APhoto attached`;
        const canOpen = await Linking.canOpenURL(whatsappUrl);
        
        if (canOpen) {
          await Linking.openURL(whatsappUrl);
        } else {
          Alert.alert('Error', 'WhatsApp is not installed on your device');
        }
      }
    } catch (error) {
      console.error('Error sharing photo:', error);
      Alert.alert('Error', 'Failed to share photo');
    }
  };

  // Function to share location
  const shareLocation = async (taskText) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your location.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      const googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
      const whatsappUrl = `whatsapp://send?text=Task: ${taskText}%0ALocation: ${googleMapsUrl}`;
      
      const canOpen = await Linking.canOpenURL(whatsappUrl);
      if (canOpen) {
        await Linking.openURL(whatsappUrl);
      } else {
        Alert.alert('Error', 'WhatsApp is not installed on your device');
      }
    } catch (error) {
      console.error('Error sharing location:', error);
      Alert.alert('Error', 'Failed to share location');
    }
  };

  if (!selectedLocation) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Task Manager</Text>
        </View>
        <View style={styles.centerContent}>
          <Text style={styles.noLocationText}>Select a location to continue</Text>
          <TouchableOpacity 
            style={styles.selectLocationButton}
            onPress={() => router.push('/locations')}
          >
            <Ionicons name="location-outline" size={24} color={COLORS.white} />
            <Text style={styles.selectLocationButtonText}>Select Location</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Tasks</Text>
        <Text style={styles.subtitle}>
          {selectedLocation ? `Managing tasks for ${selectedLocation}` : 'Please select a location'}
        </Text>
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}
      </View>

      <View style={styles.searchRow}>
        <View style={[styles.searchContainer, isFocused && styles.searchFocused]}>
          <Ionicons name="search" size={20} color={COLORS.textLight} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search tasks..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            blurOnSubmit={true}
            editable={!loading && !isSubmitting}
          />
          {searchQuery !== '' && (
            <TouchableOpacity 
              onPress={() => {
                setSearchQuery('');
                Keyboard.dismiss();
              }} 
              style={styles.clearSearch}
              disabled={loading || isSubmitting}
            >
              <Ionicons name="close-circle" size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity 
          onPress={confirmReset} 
          style={[styles.resetButton, (loading || isSubmitting) && styles.disabledButton]}
          disabled={loading || isSubmitting}
        >
          <Ionicons name="refresh" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.taskList} 
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={Keyboard.dismiss}
      >
        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : tasks.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No tasks added yet</Text>
          </View>
        ) : (
          filteredTasks.map((task) => (
            <View key={task.id} style={styles.taskItem}>
              <View style={styles.taskContent}>
                <View style={styles.taskHeader}>
                  <View style={styles.checkboxContainer}>
                    <TouchableOpacity 
                      onPress={() => toggleTask(task.id, task.completed, task.text)} 
                      style={styles.taskCheckbox}
                      disabled={isSubmitting}
                    >
                      <Ionicons 
                        name={task.completed ? 'checkbox' : 'square-outline'} 
                        size={24} 
                        color={COLORS.primary} 
                      />
                      <Text style={styles.checkboxLabel}>Task Done</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      onPress={() => toggleWhatsappSent(task.id, task.text, task.whatsappSent)}
                      style={styles.taskCheckbox}
                      disabled={isSubmitting}
                    >
                      <Ionicons 
                        name={task.whatsappSent ? 'checkbox' : 'square-outline'} 
                        size={24} 
                        color={task.whatsappSent ? COLORS.secondary : COLORS.primary} 
                      />
                      <Text style={styles.checkboxLabel}>Photo Sent</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.taskText, task.completed && styles.completedText]}>
                    {task.text}
                  </Text>

                  <TouchableOpacity 
                    onPress={() => deleteTask(task.id, task.text)}
                    disabled={isSubmitting}
                    style={styles.actionButton}
                  >
                    <Ionicons name="trash-outline" size={24} color={COLORS.accent} />
                  </TouchableOpacity>
                </View>
                <View style={styles.timestampContainer}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.textLight} />
                  <Text style={styles.timestamp}>{task.date}</Text>
                  <Ionicons name="time-outline" size={14} color={COLORS.textLight} />
                  <Text style={styles.timestamp}>{task.time}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, (loading || isSubmitting) && styles.disabledInput]}
          placeholder="Enter new task"
          value={newTask}
          onChangeText={setNewTask}
          editable={!loading && !isSubmitting}
        />
        <TouchableOpacity 
          onPress={addTask} 
          style={[styles.addButton, (loading || isSubmitting) && styles.disabledButton]}
          disabled={loading || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <Ionicons name="add" size={24} color={COLORS.white} />
          )}
        </TouchableOpacity>
      </View>

      {/* Floating Navigation Bar */}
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
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textLight,
    marginBottom: 20,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12, // Space between search bar and reset button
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
  searchFocused: {
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
    padding: 0, // Remove default padding
  },
  clearSearch: {
    padding: 4,
  },
  resetButton: {
    backgroundColor: COLORS.warning,
    borderRadius: 12,
    padding: 12,
    aspectRatio: 1, // Makes it square
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
  },
  taskList: {
    flex: 1,
    paddingHorizontal: 20,
    marginBottom: 80,
  },
  taskItem: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  taskContent: {
    padding: 15,
  },
  taskHeader: {
    flexDirection: 'column',
    gap: 8,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  taskCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  checkboxLabel: {
    fontSize: 14,
    color: COLORS.textLight,
    marginLeft: 4,
  },
  taskText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.text,
    marginVertical: 8,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: COLORS.textLight,
  },
  timestampContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 46,
    marginTop: 8,
  },
  timestamp: {
    fontSize: 14,
    color: COLORS.textLight,
    marginLeft: 4,
    marginRight: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 100,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginRight: 10,
    ...SHADOWS.small,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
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
  disabledInput: {
    opacity: 0.7,
    backgroundColor: COLORS.background,
  },
  noLocationText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  selectLocationButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.medium,
  },
  selectLocationButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  actionButton: {
    padding: 4,
  },
});
