import { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
import { getFirestore, collection, query, where, getDocs, doc, updateDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { app } from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { createAlert } from '/Users/trisul/Desktop/apps/Emp22/app/utils/alertUtils.js';

export default function AttendancePage() {
  const router = useRouter();
  const { selectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [employees, setEmployees] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const db = getFirestore(app);

  useEffect(() => {
    if (!user || !selectedLocation) {
      setLoading(false);
      if (!user) {
        setError('Please log in to manage attendance');
      } else if (!selectedLocation) {
        setError('Please select a location to manage attendance');
      }
      return;
    }

    setError('');
    console.log('Setting up Firestore listener for attendance');

    try {
      // Set up real-time listener for employees
      const employeesRef = collection(db, 'employees');
      const q = query(
        employeesRef,
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );

      const unsubscribe = onSnapshot(q,
        async (snapshot) => {
          try {
            const employeesList = [];
            for (const doc of snapshot.docs) {
              const employeeData = doc.data();
              
              // Get attendance records for this employee
              const attendanceRef = collection(db, 'attendance');
              const attendanceQuery = query(
                attendanceRef,
                where('employeeId', '==', doc.id),
                where('userId', '==', user.uid),
                where('location', '==', selectedLocation)
              );
              
              const attendanceSnapshot = await getDocs(attendanceQuery);
              const attendance = [];
              attendanceSnapshot.forEach(attDoc => {
                attendance.push(attDoc.data());
              });

              employeesList.push({
                id: doc.id,
                ...employeeData,
                attendance: attendance
              });
            }

            setEmployees(employeesList);
            setLoading(false);
          } catch (error) {
            console.error("Error processing employees:", error);
            setError("Failed to load attendance data");
            setLoading(false);
          }
        },
        (error) => {
          console.error("Error in real-time listener:", error);
          setError("Failed to listen to employee updates");
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (error) {
      console.error('Error setting up listener:', error);
      setError("Failed to set up employee listener");
      setLoading(false);
    }
  }, [user, selectedLocation]);

  const markAttendance = async (employee, status) => {
    if (!user || !selectedLocation) return;

    try {
      const today = format(selectedDate, 'yyyy-MM-dd');
      const attendanceRef = doc(db, 'attendance', `${employee.id}_${today}`);

      const attendanceData = {
        employeeId: employee.id,
        employeeName: employee.name,
        userId: user.uid,
        location: selectedLocation,
        date: today,
        status: status,
        timestamp: new Date().toISOString()
      };

      // Update local state immediately
      setEmployees(prevEmployees => 
        prevEmployees.map(emp => {
          if (emp.id === employee.id) {
            const updatedAttendance = emp.attendance.filter(a => a.date !== today);
            return {
              ...emp,
              attendance: [...updatedAttendance, attendanceData]
            };
          }
          return emp;
        })
      );

      await setDoc(attendanceRef, attendanceData);

      // Create alert for attendance
      await createAlert(
        user.uid,
        selectedLocation,
        'attendance',
        'Attendance Marked',
        `Marked ${employee.name} as ${status} for ${format(selectedDate, 'dd MMM yyyy')}`
      );

    } catch (error) {
      console.error('Error marking attendance:', error);
      setError("Failed to mark attendance");
      // Revert local state on error
      setEmployees(prevEmployees => [...prevEmployees]);
    }
  };

  const getAttendanceStatus = (employee) => {
    const today = format(selectedDate, 'yyyy-MM-dd');
    const attendance = employee.attendance.find(a => a.date === today);
    return attendance?.status || 'pending';
  };

  const getAttendanceStats = (employee) => {
    const attendance = employee.attendance || [];
    const total = attendance.length;
    const present = attendance.filter(a => a.status === 'present').length;
    const absent = attendance.filter(a => a.status === 'absent').length;
    const percentage = total ? ((present / total) * 100).toFixed(1) : 0;
    
    return { present, absent, percentage };
  };

  if (!selectedLocation) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Attendance</Text>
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
        <Text style={styles.title}>Attendance</Text>
        <Text style={styles.locationText}>
          {selectedLocation ? `Managing attendance for ${selectedLocation}` : 'Please select a location'}
        </Text>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <TouchableOpacity 
          style={styles.dateSelector}
          onPress={() => setShowDatePicker(true)}
        >
          <Ionicons name="calendar-outline" size={24} color={COLORS.primary} />
          <Text style={styles.dateText}>
            {format(selectedDate, 'dd MMM yyyy')}
          </Text>
          <Ionicons 
            name={showDatePicker ? "chevron-up" : "chevron-down"} 
            size={20} 
            color={COLORS.primary} 
          />
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selected) => {
            setShowDatePicker(false);  // Always close the picker after selection
            if (selected) {
              setSelectedDate(selected);
            }
          }}
          maximumDate={new Date()}
        />
      )}

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : employees.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No employees added yet</Text>
            <TouchableOpacity
              style={styles.addEmployeeButton}
              onPress={() => router.push('/employee')}
            >
              <Ionicons name="person-add" size={20} color={COLORS.white} />
              <Text style={styles.buttonText}>Add Employees</Text>
            </TouchableOpacity>
          </View>
        ) : (
          employees.map(employee => (
            <View key={employee.id} style={styles.employeeCard}>
              <View style={styles.employeeHeader}>
                <View style={styles.employeeInfo}>
                  <Text style={styles.employeeName}>{employee.name}</Text>
                  <Text style={styles.employeeJob}>{employee.job}</Text>
                </View>
                <View style={styles.statsContainer}>
                  {getAttendanceStatus(employee) === 'present' && (
                    <View style={[styles.statusBadge, styles.presentBadge]}>
                      <Text style={styles.statusText}>Present</Text>
                    </View>
                  )}
                  {getAttendanceStatus(employee) === 'absent' && (
                    <View style={[styles.statusBadge, styles.absentBadge]}>
                      <Text style={styles.statusText}>Absent</Text>
                    </View>
                  )}
                  {getAttendanceStatus(employee) === 'pending' && (
                    <View style={[styles.statusBadge, styles.pendingBadge]}>
                      <Text style={styles.statusText}>Pending</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{getAttendanceStats(employee).present}</Text>
                  <Text style={styles.statLabel}>Present</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{getAttendanceStats(employee).absent}</Text>
                  <Text style={styles.statLabel}>Absent</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{getAttendanceStats(employee).percentage}%</Text>
                  <Text style={styles.statLabel}>Attendance</Text>
                </View>
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[
                    styles.actionButton, 
                    styles.presentButton,
                    getAttendanceStatus(employee) === 'present' && styles.activeButton
                  ]}
                  onPress={() => markAttendance(employee, 'present')}
                >
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.white} />
                  <Text style={styles.actionButtonText}>Mark Present</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.actionButton, 
                    styles.absentButton,
                    getAttendanceStatus(employee) === 'absent' && styles.activeButton
                  ]}
                  onPress={() => markAttendance(employee, 'absent')}
                >
                  <Ionicons name="close-circle" size={20} color={COLORS.white} />
                  <Text style={styles.actionButtonText}>Mark Absent</Text>
                </TouchableOpacity>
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
            <Ionicons name="home-outline" size={24} color={COLORS.white} />
            <Text style={styles.navText}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/employee')}
          >
            <Ionicons name="people-outline" size={24} color={COLORS.white} />
            <Text style={styles.navText}>Employees</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/alert')}
          >
            <Ionicons name="notifications-outline" size={24} color={COLORS.white} />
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
    marginBottom: 16,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: 12,
    ...SHADOWS.small,
    gap: 8,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingBottom: 100,
  },
  employeeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  employeeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
  },
  employeeJob: {
    fontSize: 14,
    color: COLORS.textLight,
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  presentBadge: {
    backgroundColor: COLORS.secondary,
  },
  absentBadge: {
    backgroundColor: COLORS.accent,
  },
  pendingBadge: {
    backgroundColor: COLORS.textLight,
  },
  statusText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
    backgroundColor: COLORS.background,
    padding: 15,
    borderRadius: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
    ...SHADOWS.small,
  },
  presentButton: {
    backgroundColor: COLORS.secondary,
  },
  absentButton: {
    backgroundColor: COLORS.accent,
  },
  activeButton: {
    opacity: 0.7,
  },
  actionButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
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
    marginBottom: 20,
  },
  errorText: {
    color: COLORS.accent,
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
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
  addEmployeeButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.medium,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
}); 