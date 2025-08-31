import { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Modal, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getFirestore, collection, addDoc, query, where, getDocs, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { app } from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import { createAlert } from '/Users/trisul/Desktop/apps/Emp22/app/utils/alertUtils.js';

export default function EmployeeManagementPage() {
  const router = useRouter();
  const { selectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [employees, setEmployees] = useState([]);
  const [name, setName] = useState('');
  const [job, setJob] = useState('');
  const [salary, setSalary] = useState('');
  const [contact, setContact] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const db = getFirestore(app);

  useEffect(() => {
    if (!user || !selectedLocation) {
      setLoading(false);
      if (!user) {
        setError('Please log in to manage employees');
      } else if (!selectedLocation) {
        setError('Please select a location to manage employees');
      }
      return;
    }

    setError('');
    console.log('Setting up Firestore listener for user:', user.uid, 'location:', selectedLocation);
    
    try {
      // Set up real-time listener
      const employeesRef = collection(db, 'employees');
      const q = query(
        employeesRef, 
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );
      
      const unsubscribe = onSnapshot(q, 
        (snapshot) => {
          try {
            console.log('Received snapshot with', snapshot.size, 'employees');
            
            const employeesList = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              console.log('Processing employee document:', doc.id);
              
              employeesList.push({
                id: doc.id,
                ...data,
                salary: parseFloat(data.salary || 0).toFixed(2)
              });
            });
            
            // Sort by name
            employeesList.sort((a, b) => a.name.localeCompare(b.name));
            
            console.log('Successfully processed', employeesList.length, 'employees');
            setEmployees(employeesList);
            setLoading(false);
          } catch (error) {
            console.error("Error processing employees:", error);
            setError("Failed to process employees. Please try again.");
            setLoading(false);
          }
        }, 
        (error) => {
          console.error("Error in real-time listener:", error);
          setError("Failed to listen to employee updates. Please try again.");
          setLoading(false);
        }
      );
      
      return () => {
        console.log('Cleaning up Firestore listener');
        unsubscribe();
      };
    } catch (error) {
      console.error('Error setting up listener:', error);
      setError("Failed to set up employee listener. Please try again.");
      setLoading(false);
    }
  }, [user, selectedLocation]);

  const handleAddEmployee = async () => {
    if (!user) {
      setError('Please log in to add employees');
      return;
    }

    if (!selectedLocation) {
      setError('Please select a location to add employees');
      return;
    }

    const trimmedName = name.trim();
    const trimmedJob = job.trim();
    const trimmedContact = contact.trim();

    if (!trimmedName || !trimmedJob || !salary) {
      setError("Please fill in all required fields");
      return;
    }

    const parsedSalary = parseFloat(salary);
    if (isNaN(parsedSalary) || parsedSalary <= 0) {
      setError("Please enter a valid salary amount");
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const now = new Date();
      const formattedDate = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

      const newEmployee = {
        name: trimmedName,
        job: trimmedJob,
        salary: parsedSalary.toFixed(2),
        contact: trimmedContact,
        joinDate: formattedDate,
        userId: user.uid,
        location: selectedLocation,
        createdAt: now.toISOString()
      };

      console.log('Adding employee:', newEmployee);

      const employeesRef = collection(db, 'employees');
      const docRef = await addDoc(employeesRef, newEmployee);
      
      console.log('Employee added with ID:', docRef.id);

      // Create alert for new employee
      await createAlert(
        user.uid,
        selectedLocation,
        'employee',
        'New Employee Added',
        `Added ${trimmedName} as ${trimmedJob} with salary ₹${parsedSalary.toFixed(2)}`
      );

      setName('');
      setJob('');
      setSalary('');
      setContact('');
      setModalVisible(false);
      setError('');
    } catch (error) {
      console.error('Error in handleAddEmployee:', error);
      setError("Failed to add employee. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (employeeId, employeeName, employeeJob) => {
    if (!user) {
      setError('Please log in to delete employees');
      return;
    }

    Alert.alert(
      "Delete Employee",
      "Are you sure you want to delete this employee?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            setIsSubmitting(true);
            try {
              await deleteDoc(doc(db, 'employees', employeeId));
              
              // Create alert for employee deletion
              await createAlert(
                user.uid,
                selectedLocation,
                'employee',
                'Employee Removed',
                `Removed ${employeeName} from ${employeeJob} position`
              );
              
              setError('');
            } catch (error) {
              console.error('Error deleting employee:', error);
              setError("Failed to delete employee. Please try again.");
            } finally {
              setIsSubmitting(false);
            }
          }
        }
      ]
    );
  };

  if (!selectedLocation) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Employee Management</Text>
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
        <Text style={styles.title}>Employee Management</Text>
        <Text style={styles.locationText}>
          {selectedLocation ? `Managing employees for ${selectedLocation}` : 'Please select a location'}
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
        ) : employees.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No employees added yet</Text>
          </View>
        ) : (
          employees.map((employee) => (
            <View key={employee.id} style={styles.employeeItem}>
              <View style={styles.employeeInfo}>
                <Text style={styles.employeeName}>{employee.name}</Text>
                <View style={styles.employeeDetails}>
                  <View style={styles.detailItem}>
                    <Ionicons name="briefcase-outline" size={16} color={COLORS.textLight} />
                    <Text style={styles.jobText}>{employee.job}</Text>
                  </View>
                  {employee.contact && (
                    <View style={styles.detailItem}>
                      <Ionicons name="call-outline" size={16} color={COLORS.textLight} />
                      <Text style={styles.contactText}>{employee.contact}</Text>
                    </View>
                  )}
                  <View style={styles.detailItem}>
                    <Ionicons name="calendar-outline" size={16} color={COLORS.textLight} />
                    <Text style={styles.dateText}>{employee.joinDate}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.salaryContainer}>
                <Text style={styles.salaryText}>₹{employee.salary}</Text>
                <TouchableOpacity 
                  onPress={() => handleDeleteEmployee(employee.id, employee.name, employee.job)}
                  style={styles.deleteButton}
                  disabled={isSubmitting}
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.accent} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity 
        style={[styles.addButton, (loading || isSubmitting) && styles.disabledButton]} 
        onPress={() => setModalVisible(true)}
        disabled={loading || isSubmitting}
      >
        <Ionicons name="add" size={24} color={COLORS.white} />
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.attendanceButton, (loading || isSubmitting) && styles.disabledButton]} 
        onPress={() => router.push('/attendance')}
        disabled={loading || isSubmitting}
      >
        <Ionicons name="calendar" size={24} color={COLORS.white} />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add New Employee</Text>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => {
                setModalVisible(false);
                setError('');
              }}
              disabled={isSubmitting}
            >
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
            <TextInput 
              style={[styles.modalInput, (loading || isSubmitting) && styles.disabledInput]} 
              placeholder="Employee Name"
              placeholderTextColor={COLORS.textLight}
              value={name} 
              onChangeText={setName}
              editable={!isSubmitting}
            />
            <TextInput 
              style={[styles.modalInput, (loading || isSubmitting) && styles.disabledInput]} 
              placeholder="Job Title"
              placeholderTextColor={COLORS.textLight}
              value={job} 
              onChangeText={setJob}
              editable={!isSubmitting}
            />
            <TextInput 
              style={[styles.modalInput, (loading || isSubmitting) && styles.disabledInput]} 
              placeholder="Contact Number"
              placeholderTextColor={COLORS.textLight}
              keyboardType="phone-pad"
              value={contact} 
              onChangeText={setContact}
              editable={!isSubmitting}
            />
            <TextInput 
              style={[styles.modalInput, (loading || isSubmitting) && styles.disabledInput]} 
              placeholder="Monthly Salary"
              placeholderTextColor={COLORS.textLight}
              keyboardType="numeric" 
              value={salary} 
              onChangeText={setSalary}
              editable={!isSubmitting}
            />
            <TouchableOpacity 
              style={[styles.addEmployeeButton, isSubmitting && styles.disabledButton]} 
              onPress={handleAddEmployee}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>Add Employee</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
    paddingBottom: 120,
  },
  employeeItem: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 8,
  },
  employeeDetails: {
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  jobText: {
    fontSize: 16,
    color: COLORS.textLight,
  },
  contactText: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  salaryText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 8,
  },
  addButton: {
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
  attendanceButton: {
    position: 'absolute',
    bottom: 120,
    right: 90,
    backgroundColor: COLORS.secondary,
    borderRadius: 30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.medium,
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
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalBox: {
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 16,
    width: '90%',
    ...SHADOWS.medium,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  closeButton: {
    position: 'absolute',
    right: 15,
    top: 15,
  },
  modalInput: {
    width: '100%',
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  addEmployeeButton: {
    backgroundColor: COLORS.primary,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 5,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textLight,
    marginTop: 30,
    fontSize: 16,
  },
  salaryContainer: {
    alignItems: 'flex-end',
    gap: 10,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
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
});
