import { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, StyleSheet, Modal, Alert, ActivityIndicator, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocationContext } from '/Users/trisul/Desktop/apps/Emp22/app/LocationContext.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { getFirestore, collection, addDoc, query, where, getDocs, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { getAuth } from 'firebase/auth';
import { app } from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { AuthContext } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';
// import Pdf from 'react-native-pdf';
// import RNFetchBlob from 'react-native-blob-util';

export default function DocumentsPage() {
  const router = useRouter();
  const { selectedLocation } = useContext(LocationContext);
  const { user } = useContext(AuthContext);
  const [documents, setDocuments] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentDescription, setDocumentDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const db = getFirestore(app);
  const storage = getStorage(app);

  useEffect(() => {
    if (!user || !selectedLocation) {
      setLoading(false);
      if (!user) {
        setError('Please log in to manage documents');
      } else if (!selectedLocation) {
        setError('Please select a location to manage documents');
      }
      return;
    }

    setError('');
    console.log('Setting up Firestore listener for user:', user.uid, 'location:', selectedLocation);
    
    try {
      // Set up real-time listener
      const documentsRef = collection(db, 'documents');
      const q = query(
        documentsRef, 
        where('userId', '==', user.uid),
        where('location', '==', selectedLocation)
      );
      
      const unsubscribe = onSnapshot(q, 
        (snapshot) => {
          try {
            console.log('Received snapshot with', snapshot.size, 'documents');
            
            const documentsList = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              console.log('Processing document:', doc.id);
              
              documentsList.push({
                id: doc.id,
                ...data
              });
            });
            
            // Sort by createdAt in descending order
            documentsList.sort((a, b) => 
              (b.createdAt || '').localeCompare(a.createdAt || '')
            );
            
            console.log('Successfully processed', documentsList.length, 'documents');
            setDocuments(documentsList);
            setLoading(false);
          } catch (error) {
            console.error("Error processing documents:", error);
            setError("Failed to process documents. Please try again.");
            setLoading(false);
          }
        }, 
        (error) => {
          console.error("Error in real-time listener:", error);
          setError("Failed to listen to document updates. Please try again.");
          setLoading(false);
        }
      );
      
      return () => {
        console.log('Cleaning up Firestore listener');
        unsubscribe();
      };
    } catch (error) {
      console.error('Error setting up listener:', error);
      setError("Failed to set up document listener. Please try again.");
      setLoading(false);
    }
  }, [user, selectedLocation]);

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true
      });

      console.log('Document picker result:', result);

      if (!result.canceled && result.assets && result.assets[0]) {
        const file = result.assets[0];
        
        // Check file size (limit to 5MB)
        if (file.size > 5 * 1024 * 1024) {
          Alert.alert('Error', 'File size should not exceed 5MB');
          return;
        }

        // Verify it's a PDF
        if (!file.mimeType || !file.mimeType.toLowerCase().includes('pdf')) {
          Alert.alert('Error', 'Please select a PDF file');
          return;
        }

        console.log('Selected file:', file);
        setSelectedFile(file);
        setDocumentTitle(file.name);
      }
    } catch (err) {
      console.error('Error picking document:', err);
      setError('Unable to pick document. Please try again.');
    }
  };

  const handleAddDocument = async () => {
    if (!user) {
      setError('Please log in to add documents');
      return;
    }

    if (!selectedLocation) {
      setError('Please select a location to add documents');
      return;
    }

    const trimmedTitle = documentTitle.trim();
    const trimmedDescription = documentDescription.trim();

    if (!trimmedTitle) {
      setError("Please enter a document title");
      return;
    }

    if (!selectedFile) {
      setError("Please select a PDF file");
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const now = new Date();
      const timestamp = now.getTime();
      
      // Sanitize the filename to remove special characters
      const sanitizedTitle = trimmedTitle.replace(/[^a-zA-Z0-9]/g, '_');
      const storageFileName = `documents/${user.uid}/${selectedLocation}/${timestamp}_${sanitizedTitle}.pdf`;
      
      console.log('Starting file upload process...');
      console.log('File details:', {
        uri: selectedFile.uri,
        name: selectedFile.name,
        size: selectedFile.size,
        mimeType: selectedFile.mimeType
      });

      // Create storage reference
      const storageRef = ref(storage, storageFileName);
      console.log('Storage reference created:', storageRef.fullPath);

      try {
        // Read the file as binary data using FileSystem
        const fileContent = await FileSystem.readAsStringAsync(selectedFile.uri, {
          encoding: FileSystem.EncodingType.Base64
        });
        
        console.log('File read successfully, size:', fileContent.length);

        // Convert base64 to blob
        const blob = await new Promise((resolve, reject) => {
          const byteCharacters = atob(fileContent);
          const byteArrays = [];
          
          for (let offset = 0; offset < byteCharacters.length; offset += 512) {
            const slice = byteCharacters.slice(offset, offset + 512);
            const byteNumbers = new Array(slice.length);
            
            for (let i = 0; i < slice.length; i++) {
              byteNumbers[i] = slice.charCodeAt(i);
            }
            
            const byteArray = new Uint8Array(byteNumbers);
            byteArrays.push(byteArray);
          }
          
          const blob = new Blob(byteArrays, { type: 'application/pdf' });
          resolve(blob);
        });

        console.log('Blob created successfully, size:', blob.size);

        // Upload the blob
        const uploadResult = await uploadBytes(storageRef, blob);
        console.log('Upload successful:', uploadResult);

        // Get download URL
        const downloadURL = await getDownloadURL(storageRef);
        console.log('Download URL obtained:', downloadURL);

        // Add document metadata to Firestore
        const newDocument = {
          title: trimmedTitle,
          description: trimmedDescription,
          fileName: selectedFile.name,
          fileSize: selectedFile.size,
          fileType: 'application/pdf',
          storageFileName: storageFileName,
          downloadURL: downloadURL,
          userId: user.uid,
          location: selectedLocation,
          createdAt: now.toISOString(),
          platform: Platform.OS
        };

        console.log('Adding document metadata to Firestore...');
        const documentsRef = collection(db, 'documents');
        const docRef = await addDoc(documentsRef, newDocument);
        console.log('Document metadata added with ID:', docRef.id);

        // Clean up
        setDocumentTitle('');
        setDocumentDescription('');
        setSelectedFile(null);
        setModalVisible(false);
        setError('');

        // Show success message
        Alert.alert('Success', 'Document uploaded successfully');
      } catch (uploadError) {
        console.error('Error during file processing:', uploadError);
        throw new Error(`File processing failed: ${uploadError.message}`);
      }
    } catch (error) {
      console.error('Error in handleAddDocument:', error);
      setError(`Failed to add document: ${error.message}`);
      
      // Show detailed error alert
      Alert.alert(
        'Upload Error',
        `Failed to upload document: ${error.message}. Please try again or contact support if the problem persists.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDocument = async (documentId, storageFileName) => {
    if (!user) {
      setError('Please log in to delete documents');
      return;
    }

    Alert.alert(
      "Delete Document",
      "Are you sure you want to delete this document?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            setIsSubmitting(true);
            try {
              // Delete file from Storage
              const storageRef = ref(storage, storageFileName);
              await deleteObject(storageRef);
              
              // Delete metadata from Firestore
              await deleteDoc(doc(db, 'documents', documentId));
              setError('');
            } catch (error) {
              console.error('Error deleting document:', error);
              setError("Failed to delete document. Please try again.");
            } finally {
              setIsSubmitting(false);
            }
          }
        }
      ]
    );
  };

  const openDocument = async (downloadURL) => {
    try {
      const supported = await Linking.canOpenURL(downloadURL);
      if (supported) {
        await Linking.openURL(downloadURL);
      } else {
        Alert.alert("Error", "Cannot open this document");
      }
    } catch (error) {
      console.error('Error opening document:', error);
      setError("Failed to open document. Please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Documents</Text>
        <Text style={styles.subtitle}>
          {selectedLocation ? `Managing documents for ${selectedLocation}` : 'Please select a location'}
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
        ) : documents.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>No documents added yet</Text>
          </View>
        ) : (
          documents.map((doc) => (
            <View key={doc.id} style={styles.documentItem}>
              <View style={styles.documentContent}>
                <TouchableOpacity 
                  style={styles.documentHeader}
                  onPress={() => openDocument(doc.downloadURL)}
                >
                  <Ionicons name="document-text" size={24} color={COLORS.primary} />
                  <Text style={styles.documentTitle}>{doc.title}</Text>
                  <Ionicons name="open-outline" size={20} color={COLORS.primary} />
                </TouchableOpacity>
                {doc.description && (
                  <Text style={styles.documentDescription}>{doc.description}</Text>
                )}
                <View style={styles.fileInfo}>
                  <Ionicons name="document" size={20} color={COLORS.primary} />
                  <Text style={styles.fileName}>{doc.fileName}</Text>
                  <Text style={styles.fileSize}>
                    {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                  </Text>
                </View>
                <View style={styles.documentFooter}>
                  <View style={styles.dateContainer}>
                    <Ionicons name="calendar-outline" size={16} color={COLORS.textLight} />
                    <Text style={styles.dateText}>
                      {new Date(doc.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </Text>
                  </View>
                  <TouchableOpacity 
                    onPress={() => handleDeleteDocument(doc.id, doc.storageFileName)}
                    disabled={isSubmitting}
                  >
                    <Ionicons name="trash-outline" size={20} color={COLORS.accent} />
                  </TouchableOpacity>
                </View>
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

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add New Document</Text>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => {
                setModalVisible(false);
                setDocumentTitle('');
                setDocumentDescription('');
                setSelectedFile(null);
                setError('');
              }}
              disabled={isSubmitting}
            >
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.uploadButton, isSubmitting && styles.disabledButton]}
              onPress={pickDocument}
              disabled={isSubmitting}
            >
              <Ionicons name="cloud-upload" size={24} color={COLORS.white} />
              <Text style={styles.uploadButtonText}>Select PDF Document</Text>
            </TouchableOpacity>

            {selectedFile && (
              <View style={styles.fileInfo}>
                <Ionicons name="document" size={20} color={COLORS.primary} />
                <Text style={styles.fileName} numberOfLines={1}>
                  {selectedFile.name}
                </Text>
                <Text style={styles.fileSize}>
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </Text>
              </View>
            )}

            <TextInput 
              style={[styles.modalInput, (loading || isSubmitting) && styles.disabledInput]}
              placeholder="Document Title"
              placeholderTextColor={COLORS.textLight}
              value={documentTitle}
              onChangeText={setDocumentTitle}
              editable={!isSubmitting}
            />
            <TextInput 
              style={[styles.modalInput, styles.textArea, (loading || isSubmitting) && styles.disabledInput]}
              placeholder="Document Description (Optional)"
              placeholderTextColor={COLORS.textLight}
              value={documentDescription}
              onChangeText={setDocumentDescription}
              multiline
              numberOfLines={4}
              editable={!isSubmitting}
            />
            <TouchableOpacity 
              style={[styles.addDocumentButton, isSubmitting && styles.disabledButton]}
              onPress={handleAddDocument}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>Add Document</Text>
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
  subtitle: {
    fontSize: 18,
    color: COLORS.textLight,
  },
  scrollView: {
    flex: 1,
    padding: 20,
    paddingBottom: 120,
  },
  documentItem: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 15,
    ...SHADOWS.medium,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  documentContent: {
    padding: 20,
  },
  documentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  documentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
    flex: 1,
  },
  documentDescription: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 10,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginVertical: 10,
    gap: 8,
  },
  fileName: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  fileSize: {
    fontSize: 12,
    color: COLORS.textLight,
  },
  documentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textLight,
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
  uploadButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    gap: 10,
    ...SHADOWS.medium,
  },
  uploadButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  addDocumentButton: {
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
    textAlign: 'center',
    color: COLORS.textLight,
    marginTop: 30,
    fontSize: 16,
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
});