import { useState, useEffect, useContext } from "react";
import { 
  View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Keyboard, Alert, Platform, ActivityIndicator
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, addDoc, deleteDoc, doc, orderBy, onSnapshot, initializeFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { app } from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { LocationContext } from "/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js";
import { AuthContext } from "/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js";
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import { createAlert } from '/Users/trisul/Desktop/apps/Emp22/app/utils/alertUtils.js';

export default function CashFlowPage() {
  const router = useRouter();
  const { selectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const auth = getAuth(app);
  const db = getFirestore(app);

  useEffect(() => {
    if (!user || !selectedLocation) {
      setLoading(false);
      if (!user) {
        setError('Please log in to manage transactions');
      } else if (!selectedLocation) {
        setError('Please select a location to manage transactions');
      }
      return;
    }

    setError('');
    console.log('Setting up Firestore listener for user:', user.uid, 'location:', selectedLocation);
    
    try {
      // Set up real-time listener
      const transactionsRef = collection(db, 'transactions');
      const q = query(
        transactionsRef, 
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );
      
      const unsubscribe = onSnapshot(q, 
        (snapshot) => {
          try {
            console.log('Received snapshot with', snapshot.size, 'transactions');
            
            const transactionsList = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              console.log('Processing transaction document:', doc.id);
              
              // Ensure amount is a string
              const amount = data.amount?.toString() || "0.00";
              
              transactionsList.push({
                id: doc.id,
                ...data,
                amount: amount
              });
            });
            
            // Sort by createdAt in descending order
            transactionsList.sort((a, b) => 
              (b.createdAt || '').localeCompare(a.createdAt || '')
            );
            
            console.log('Successfully processed', transactionsList.length, 'transactions');
            setTransactions(transactionsList);
            setLoading(false);
          } catch (error) {
            console.error("Error processing transactions:", error);
            setError("Failed to process transactions. Please try again.");
            setLoading(false);
          }
        }, 
        (error) => {
          console.error("Error in real-time listener:", error);
          setError("Failed to listen to transaction updates. Please try again.");
          setLoading(false);
        }
      );
      
      return () => {
        console.log('Cleaning up Firestore listener');
        unsubscribe();
      };
    } catch (error) {
      console.error('Error setting up listener:', error);
      setError("Failed to set up transaction listener. Please try again.");
      setLoading(false);
    }
  }, [user, selectedLocation]);

  const handleTransaction = async (type) => {
    if (!user) {
      setError('Please log in to add transactions');
      return;
    }

    if (!selectedLocation) {
      setError('Please select a location to add transactions');
      return;
    }

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setError("Please enter a description");
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid positive amount");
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
      const formattedTime = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const newTransaction = {
        description: trimmedDescription,
        amount: parsedAmount.toFixed(2),
        type: type,
        paid: type === "paid",
        received: type === "received",
        date: formattedDate,
        time: formattedTime,
        userId: user.uid,
        location: selectedLocation,
        createdAt: now.toISOString(),
        platform: Platform.OS
      };

      console.log('Adding transaction:', newTransaction);

      const transactionsRef = collection(db, 'transactions');
      const docRef = await addDoc(transactionsRef, newTransaction);
      
      // Create alert for new transaction
      await createAlert(
        user.uid,
        selectedLocation,
        'cashflow',
        'New Transaction Added',
        `${type === 'received' ? 'Received' : 'Paid'} ₹${parsedAmount.toFixed(2)} for ${trimmedDescription}`
      );

      console.log('Transaction added with ID:', docRef.id);

      setAmount("");
      setDescription("");
      Keyboard.dismiss();
      setError('');
    } catch (error) {
      console.error('Error in handleTransaction:', error);
      setError("Failed to add transaction. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteTransaction = async (transactionId, transactionData) => {
    if (!user) {
      setError('Please log in to delete transactions');
      return;
    }

    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, 'transactions', transactionId));
      
      // Create alert for transaction deletion
      await createAlert(
        user.uid,
        selectedLocation,
        'cashflow',
        'Transaction Deleted',
        `Deleted ${transactionData.type === 'received' ? 'received' : 'paid'} transaction of ₹${transactionData.amount} for ${transactionData.description}`
      );
      
      setError('');
    } catch (error) {
      console.error('Error deleting transaction:', error);
      setError("Failed to delete transaction. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetTransactions = async () => {
    if (!user) {
      setError('Please log in to reset transactions');
      return;
    }

    setIsSubmitting(true);
    try {
      const transactionsRef = collection(db, 'transactions');
      const q = query(
        transactionsRef, 
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );
      const querySnapshot = await getDocs(q);
      
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      // Create alert for transactions reset
      await createAlert(
        user.uid,
        selectedLocation,
        'cashflow',
        'Transactions Reset',
        'All transactions have been deleted'
      );
      
      setError('');
    } catch (error) {
      console.error('Error resetting transactions:', error);
      setError("Failed to reset transactions. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmReset = () => {
    Alert.alert(
      "Reset Transactions",
      "Are you sure you want to delete all transactions?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Reset", onPress: resetTransactions, style: "destructive" }
      ]
    );
  };

  const filteredTransactions = transactions.filter(transaction =>
    transaction.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalBalance = transactions.reduce((acc, transaction) => {
    const amount = parseFloat(transaction.amount);
    if (transaction.received) return acc + amount;
    if (transaction.paid) return acc - amount;
    return acc;
  }, 0);

  if (!selectedLocation) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Cash Flow</Text>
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
        <Text style={styles.title}>Cash Flow</Text>
        <Text style={styles.subtitle}>
          {selectedLocation ? `Managing transactions for ${selectedLocation}` : 'Please select a location'}
        </Text>
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}
      </View>

      <View style={styles.balanceSection}>
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Balance: </Text>
          <Text style={[
            styles.balanceAmount,
            totalBalance >= 0 ? styles.positiveBalance : styles.negativeBalance
          ]}>
            ₹{totalBalance.toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={styles.searchRow}>
        <View style={[styles.searchContainer, isFocused && styles.searchFocused]}>
          <Ionicons name="search" size={20} color={COLORS.textLight} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search transactions..."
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
        style={styles.transactionList} 
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={Keyboard.dismiss}
      >
        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No transactions added yet</Text>
          </View>
        ) : (
          filteredTransactions.map((transaction) => (
            <View key={transaction.id} style={styles.transactionItem}>
              <View style={styles.transactionContent}>
                <View style={styles.transactionHeader}>
                  <View style={styles.transactionInfo}>
                    <Ionicons
                      name={transaction.received ? "arrow-up-circle" : "arrow-down-circle"}
                      size={24}
                      color={transaction.received ? COLORS.secondary : COLORS.accent}
                    />
                    <View style={styles.transactionDetails}>
                      <Text style={styles.transactionText}>{transaction.description}</Text>
                      <Text style={[
                        styles.transactionAmount,
                        { color: transaction.received ? COLORS.secondary : COLORS.accent }
                      ]}>
                        {transaction.received ? "+" : "-"}₹{transaction.amount}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity 
                    onPress={() => deleteTransaction(transaction.id, transaction)}
                    disabled={isSubmitting}
                  >
                    <Ionicons name="trash-outline" size={24} color={COLORS.accent} />
                  </TouchableOpacity>
                </View>
                <View style={styles.timestampContainer}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.textLight} />
                  <Text style={styles.timestamp}>{transaction.date}</Text>
                  <Ionicons name="time-outline" size={14} color={COLORS.textLight} />
                  <Text style={styles.timestamp}>{transaction.time}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <View style={styles.descriptionContainer}>
            <TextInput
              style={[styles.descriptionInput, (loading || isSubmitting) && styles.disabledInput]}
              placeholder="Description"
              value={description}
              onChangeText={setDescription}
              editable={!loading && !isSubmitting}
            />
          </View>
          <View style={styles.amountContainer}>
            <TextInput
              style={[styles.amountInput, (loading || isSubmitting) && styles.disabledInput]}
              placeholder="Amount"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              editable={!loading && !isSubmitting}
            />
          </View>
        </View>
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.button, 
              styles.receivedButton,
              (loading || isSubmitting) && styles.disabledButton
            ]}
            onPress={() => handleTransaction("received")}
            disabled={loading || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="arrow-up-circle" size={24} color={COLORS.white} />
                <Text style={styles.buttonText}>Received</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button, 
              styles.paidButton,
              (loading || isSubmitting) && styles.disabledButton
            ]}
            onPress={() => handleTransaction("paid")}
            disabled={loading || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="arrow-down-circle" size={24} color={COLORS.white} />
                <Text style={styles.buttonText}>Paid</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Navigation Bar */}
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
    padding: 15,
    paddingBottom: 25,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textLight,
  },
  boldLocation: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  balanceSection: {
    paddingHorizontal: 15,
    paddingBottom: 10,
  },
  balanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.warning,
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  positiveBalance: {
    color: COLORS.secondary,
  },
  negativeBalance: {
    color: COLORS.accent,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 15,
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
    padding: 0,
  },
  clearSearch: {
    padding: 4,
  },
  resetButton: {
    backgroundColor: COLORS.warning,
    borderRadius: 12,
    padding: 12,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
  },
  transactionList: {
    flex: 1,
    paddingHorizontal: 15,
  },
  transactionItem: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  transactionContent: {
    padding: 15,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  transactionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionDetails: {
    marginLeft: 12,
    flex: 1,
  },
  transactionText: {
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 4,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  receivedAmount: {
    color: COLORS.secondary,
  },
  paidAmount: {
    color: COLORS.accent,
  },
  timestampContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 36,
  },
  timestamp: {
    fontSize: 14,
    color: COLORS.textLight,
    marginLeft: 4,
    marginRight: 12,
  },
  inputSection: {
    padding: 15,
    paddingBottom: 90,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    ...SHADOWS.medium,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 10,
  },
  descriptionContainer: {
    flex: 2,
  },
  descriptionInput: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  amountContainer: {
    flex: 1,
  },
  amountInput: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    textAlign: 'right',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  receivedButton: {
    backgroundColor: COLORS.secondary,
  },
  paidButton: {
    backgroundColor: COLORS.accent,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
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
  inputError: {
    borderColor: COLORS.accent,
  },
  disabledButton: {
    opacity: 0.7,
  },
  disabledInput: {
    opacity: 0.7,
    backgroundColor: COLORS.background,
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

