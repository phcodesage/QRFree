import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Animated,
  Modal,
  Linking,
  Share,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Flashlight, FlashlightOff, Image as ImageIcon, X, ExternalLink, Copy, Share as ShareIcon, Wifi } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
const SCAN_AREA_SIZE = width * 0.7;

interface ScanResult {
  id: string;
  content: string;
  type: string;
  timestamp: number;
  format?: string;
}

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [scannedData, setScannedData] = useState<ScanResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [lastScan, setLastScan] = useState<string>('');
  const [isScanning, setIsScanning] = useState(true);
  const isFocused = useIsFocused();

  const scanLineAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animate scanning line
    const scanLineLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnimation, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    scanLineLoop.start();

    return () => scanLineLoop.stop();
  }, []);

  const triggerHapticFeedback = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const saveScanToHistory = async (scanResult: ScanResult) => {
    try {
      const existingHistory = await AsyncStorage.getItem('scanHistory');
      const history = existingHistory ? JSON.parse(existingHistory) : [];
      
      // Add new scan to beginning of array
      const updatedHistory = [scanResult, ...history];
      
      // Keep only last 100 scans
      const trimmedHistory = updatedHistory.slice(0, 100);
      
      await AsyncStorage.setItem('scanHistory', JSON.stringify(trimmedHistory));
    } catch (error) {
      console.error('Error saving scan to history:', error);
    }
  };

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    if (!isScanning || data === lastScan) return;

    setLastScan(data);
    setIsScanning(false);

    const scanResult: ScanResult = {
      id: Date.now().toString(),
      content: data,
      type: getContentType(data),
      timestamp: Date.now(),
      format: type,
    };

    triggerHapticFeedback();
    setScannedData(scanResult);
    setShowResult(true);
    saveScanToHistory(scanResult);

    // Pulse animation for successful scan
    Animated.sequence([
      Animated.timing(pulseAnimation, {
        toValue: 1.2,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnimation, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Resume scanning after 3 seconds
    setTimeout(() => {
      setIsScanning(true);
      setLastScan('');
    }, 3000);
  };

  const getContentType = (data: string): string => {
    if (data.startsWith('http://') || data.startsWith('https://')) {
      return 'url';
    }
    if (data.startsWith('WIFI:')) {
      return 'wifi';
    }
    if (data.startsWith('mailto:')) {
      return 'email';
    }
    if (data.startsWith('tel:')) {
      return 'phone';
    }
    return 'text';
  };

  const parseWiFiData = (data: string) => {
    const ssidMatch = data.match(/S:([^;]*)/);
    const passwordMatch = data.match(/P:([^;]*)/);
    const securityMatch = data.match(/T:([^;]*)/);

    return {
      ssid: ssidMatch ? ssidMatch[1] : '',
      password: passwordMatch ? passwordMatch[1] : '',
      security: securityMatch ? securityMatch[1] : 'WPA',
    };
  };

  const handleOpenURL = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert('Error', 'Could not open URL');
    }
  };

  const handleCopyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', 'Content copied to clipboard');
  };

  const handleShare = async (text: string) => {
    try {
      await Share.share({
        message: text,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const pickImageFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant photo library access to scan from gallery');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled) {
        Alert.alert('Feature Coming Soon', 'Gallery scanning will be available in the next update');
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Could not access gallery');
    }
  };

  const closeResultModal = () => {
    setShowResult(false);
    setScannedData(null);
  };

  const renderResultModal = () => {
    if (!scannedData) return null;

    const { content, type } = scannedData;

    return (
      <Modal
        visible={showResult}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Scan Result</Text>
            <TouchableOpacity onPress={closeResultModal} style={styles.closeButton}>
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.resultContent}>
            <View style={styles.contentTypeIndicator}>
              <Text style={styles.contentTypeText}>
                {type.toUpperCase()}
              </Text>
            </View>

            <Text style={styles.contentText}>{content}</Text>

            {type === 'wifi' && (
              <View style={styles.wifiInfo}>
                {(() => {
                  const wifiData = parseWiFiData(content);
                  return (
                    <>
                      <Text style={styles.wifiLabel}>Network: {wifiData.ssid}</Text>
                      <Text style={styles.wifiLabel}>Password: {wifiData.password}</Text>
                      <Text style={styles.wifiLabel}>Security: {wifiData.security}</Text>
                    </>
                  );
                })()}
              </View>
            )}

            <View style={styles.actionButtons}>
              {type === 'url' && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleOpenURL(content)}
                >
                  <ExternalLink size={20} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>Open URL</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleCopyToClipboard(content)}
              >
                <Copy size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Copy</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleShare(content)}
              >
                <ShareIcon size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Camera access is needed to scan QR codes and barcodes</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {isFocused ? (
        <View style={styles.cameraWrapper}>
          <CameraView
            key={isFocused ? 'focused' : 'unfocused'}
            style={styles.camera}
            facing="back"
            enableTorch={flashEnabled}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: [
                'qr',
                'pdf417',
                'aztec',
                'ean13',
                'ean8',
                'upc_a',
                'upc_e',
                'code39',
                'code93',
                'code128',
                'codabar',
                'itf14',
                'datamatrix',
              ],
            }}
          />

          <View style={styles.overlay} pointerEvents="none">
            <View style={styles.topOverlay} />
            
            <View style={styles.middleRow}>
              <View style={styles.sideOverlay} />
              
              <Animated.View
                style={[
                  styles.scanArea,
                  {
                    transform: [{ scale: pulseAnimation }],
                  },
                ]}
              >
                <View style={styles.scanAreaCorners}>
                  <View style={[styles.corner, styles.topLeft]} />
                  <View style={[styles.corner, styles.topRight]} />
                  <View style={[styles.corner, styles.bottomLeft]} />
                  <View style={[styles.corner, styles.bottomRight]} />
                </View>
                
                <Animated.View
                  style={[
                    styles.scanLine,
                    {
                      transform: [
                        {
                          translateY: scanLineAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, SCAN_AREA_SIZE - 4],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              </Animated.View>
              
              <View style={styles.sideOverlay} />
            </View>
            
            <View style={styles.bottomOverlay}>
              <Text style={styles.instructionText}>
                Position QR code or barcode within the frame
              </Text>
            </View>
          </View>

          <View style={styles.controls}>
            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setFlashEnabled(!flashEnabled)}
            >
              {flashEnabled ? (
                <Flashlight size={28} color="#FFFFFF" />
              ) : (
                <FlashlightOff size={28} color="#FFFFFF" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={pickImageFromGallery}
            >
              <ImageIcon size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.cameraPlaceholder} />
      )}

      {renderResultModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  cameraWrapper: {
    flex: 1,
    position: 'relative',
  },
  cameraPlaceholder: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  middleRow: {
    flexDirection: 'row',
    height: SCAN_AREA_SIZE,
  },
  sideOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  scanArea: {
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE,
    position: 'relative',
  },
  scanAreaCorners: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#10B981',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  bottomOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  instructionText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  controls: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 60,
  },
  controlButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 16,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  permissionButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
    marginHorizontal: 20,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 8,
  },
  resultContent: {
    padding: 20,
    flex: 1,
  },
  contentTypeIndicator: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  contentTypeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  contentText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    fontFamily: 'monospace',
  },
  wifiInfo: {
    backgroundColor: '#EEF2FF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  wifiLabel: {
    fontSize: 14,
    color: '#4F46E5',
    marginBottom: 4,
    fontWeight: '500',
  },
  actionButtons: {
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});