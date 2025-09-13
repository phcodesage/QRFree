import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
  ScrollView,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trash2, Shield, Info, ExternalLink, Bell, Vibrate, Database, CircleHelp as HelpCircle, Zap, Palette, Globe, Accessibility } from 'lucide-react-native';

export default function SettingsScreen() {
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [historyCount, setHistoryCount] = useState(0);

  useEffect(() => {
    loadSettings();
    loadHistoryCount();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await AsyncStorage.getItem('appSettings');
      if (settings) {
        const parsedSettings = JSON.parse(settings);
        setHistoryEnabled(parsedSettings.historyEnabled ?? true);
        setSoundEnabled(parsedSettings.soundEnabled ?? true);
        setVibrationEnabled(parsedSettings.vibrationEnabled ?? true);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadHistoryCount = async () => {
    try {
      const history = await AsyncStorage.getItem('scanHistory');
      if (history) {
        const parsedHistory = JSON.parse(history);
        setHistoryCount(parsedHistory.length);
      }
    } catch (error) {
      console.error('Error loading history count:', error);
    }
  };

  const saveSettings = async (newSettings: any) => {
    try {
      await AsyncStorage.setItem('appSettings', JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const toggleHistoryEnabled = async (value: boolean) => {
    setHistoryEnabled(value);
    const newSettings = {
      historyEnabled: value,
      soundEnabled,
      vibrationEnabled,
    };
    await saveSettings(newSettings);

    if (!value) {
      Alert.alert(
        'History Disabled',
        'New scans will not be saved to history. Existing history will remain until manually cleared.'
      );
    }
  };

  const toggleSoundEnabled = async (value: boolean) => {
    setSoundEnabled(value);
    const newSettings = {
      historyEnabled,
      soundEnabled: value,
      vibrationEnabled,
    };
    await saveSettings(newSettings);
  };

  const toggleVibrationEnabled = async (value: boolean) => {
    setVibrationEnabled(value);
    const newSettings = {
      historyEnabled,
      soundEnabled,
      vibrationEnabled: value,
    };
    await saveSettings(newSettings);
  };

  const clearAllHistory = () => {
    Alert.alert(
      'Clear All History',
      'Are you sure you want to delete all scan history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('scanHistory');
              setHistoryCount(0);
              Alert.alert('Success', 'History cleared successfully');
            } catch (error) {
              console.error('Error clearing history:', error);
              Alert.alert('Error', 'Could not clear history');
            }
          },
        },
      ]
    );
  };

  const showPrivacyInfo = () => {
    Alert.alert(
      'Privacy Information',
      'This app only stores scan history locally on your device. No data is sent to external servers. You can disable history saving or clear existing history at any time.',
      [{ text: 'OK' }]
    );
  };

  const showAboutInfo = () => {
    Alert.alert(
      'About QR & Barcode Scanner',
      'Version 1.0.0\n\nA powerful QR code and barcode scanner with automatic detection, history management, and smart content handling.\n\nSupports: QR codes, UPC, EAN, Code 128, Code 39, PDF417, and more.\n\nSee upcoming features in the roadmap section below.',
      [{ text: 'OK' }]
    );
  };

  const showUpcomingFeatures = () => {
    Alert.alert(
      'Coming Soon',
      'These features are planned for future updates:\n\n• URL safety warnings and previews\n• Contact cards & calendar events\n• Dark mode & UI themes\n• Export scan history\n• Home screen widget\n• Enhanced scanning in difficult conditions\n• Multilingual support\n• Accessibility improvements',
      [{ text: 'OK' }]
    );
  };

  const openSupportEmail = () => {
    Linking.openURL('mailto:support@qrscanner.app?subject=QR Scanner Support');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Scanning</Text>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Bell size={20} color="#6B7280" />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Sound Feedback</Text>
              <Text style={styles.settingDescription}>Play sound on successful scan</Text>
            </View>
          </View>
          <Switch
            value={soundEnabled}
            onValueChange={toggleSoundEnabled}
            trackColor={{ false: '#E5E7EB', true: '#86EFAC' }}
            thumbColor={soundEnabled ? '#10B981' : '#D1D5DB'}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Vibrate size={20} color="#6B7280" />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Vibration Feedback</Text>
              <Text style={styles.settingDescription}>Vibrate on successful scan</Text>
            </View>
          </View>
          <Switch
            value={vibrationEnabled}
            onValueChange={toggleVibrationEnabled}
            trackColor={{ false: '#E5E7EB', true: '#86EFAC' }}
            thumbColor={vibrationEnabled ? '#10B981' : '#D1D5DB'}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>History</Text>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Database size={20} color="#6B7280" />
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Save Scan History</Text>
              <Text style={styles.settingDescription}>
                {historyCount} scans stored locally
              </Text>
            </View>
          </View>
          <Switch
            value={historyEnabled}
            onValueChange={toggleHistoryEnabled}
            trackColor={{ false: '#E5E7EB', true: '#86EFAC' }}
            thumbColor={historyEnabled ? '#10B981' : '#D1D5DB'}
          />
        </View>

        <TouchableOpacity style={styles.actionItem} onPress={clearAllHistory}>
          <Trash2 size={20} color="#EF4444" />
          <View style={styles.settingText}>
            <Text style={styles.actionLabel}>Clear All History</Text>
            <Text style={styles.settingDescription}>Delete all saved scans</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy & Security</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={showPrivacyInfo}>
          <Shield size={20} color="#6B7280" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Privacy Information</Text>
            <Text style={styles.settingDescription}>How your data is handled</Text>
          </View>
          <ExternalLink size={16} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={openSupportEmail}>
          <HelpCircle size={20} color="#6B7280" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>Contact Support</Text>
            <Text style={styles.settingDescription}>Get help or report issues</Text>
          </View>
          <ExternalLink size={16} color="#9CA3AF" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem} onPress={showAboutInfo}>
          <Info size={20} color="#6B7280" />
          <View style={styles.settingText}>
            <Text style={styles.settingLabel}>About</Text>
            <Text style={styles.settingDescription}>App version and information</Text>
          </View>
          <ExternalLink size={16} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          QR & Barcode Scanner v1.0.0{'\n'}
          Built with privacy in mind
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginLeft: 20,
  },
  settingItem: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
  actionItem: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#EF4444',
    marginBottom: 2,
  },
  upcomingItem: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  upcomingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 2,
  },
  comingSoonBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  comingSoonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4F46E5',
  },
  footer: {
    padding: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
});