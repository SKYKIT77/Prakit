import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth } from '../config/firebase';

const ChangePasswordScreen = ({ navigation }) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleChangePassword = async () => {
    // ตรวจสอบข้อมูล
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    if (formData.newPassword.length < 6) {
      Alert.alert('ข้อผิดพลาด', 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      Alert.alert('ข้อผิดพลาด', 'รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    try {
      setLoading(true);

      // สร้าง credential สำหรับ reauthenticate
      const credential = EmailAuthProvider.credential(
        user.email,
        formData.currentPassword
      );

      // ยืนยันตัวตนด้วยรหัสผ่านปัจจุบัน
      await reauthenticateWithCredential(auth.currentUser, credential);

      // เปลี่ยนรหัสผ่าน
      await updatePassword(auth.currentUser, formData.newPassword);

      Alert.alert(
        'สำเร็จ! 🎉', 
        'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว',
        [
          {
            text: 'ตกลง',
            onPress: () => {
              setFormData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
              });
              navigation.goBack();
            }
          }
        ]
      );

    } catch (error) {
      console.error('Error changing password:', error);
      
      let errorMessage = 'ไม่สามารถเปลี่ยนรหัสผ่านได้';
      
      switch (error.code) {
        case 'auth/wrong-password':
          errorMessage = 'รหัสผ่านปัจจุบันไม่ถูกต้อง';
          break;
        case 'auth/weak-password':
          errorMessage = 'รหัสผ่านใหม่ไม่แข็งแรงพอ';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'มีการพยายามเปลี่ยนรหัสผ่านมากเกินไป กรุณาลองใหม่ในภายหลัง';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'เชื่อมต่อเครือข่ายไม่ได้ กรุณาตรวจสอบการเชื่อมต่อ';
          break;
      }
      
      Alert.alert('ข้อผิดพลาด', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>เปลี่ยนรหัสผ่าน</Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.content}>
        {/* คำแนะนำ */}
        <View style={styles.infoSection}>
          <Ionicons name="information-circle" size={20} color="#2196F3" />
          <Text style={styles.infoText}>
            กรุณากรอกรหัสผ่านปัจจุบันและรหัสผ่านใหม่ที่ต้องการเปลี่ยน
          </Text>
        </View>

        {/* ฟอร์มเปลี่ยนรหัสผ่าน */}
        <View style={styles.formSection}>
          {/* รหัสผ่านปัจจุบัน */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>รหัสผ่านปัจจุบัน *</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                value={formData.currentPassword}
                onChangeText={(text) => setFormData({...formData, currentPassword: text})}
                placeholder="กรอกรหัสผ่านปัจจุบัน"
                secureTextEntry={!showCurrentPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                <Ionicons 
                  name={showCurrentPassword ? "eye" : "eye-off"} 
                  size={20} 
                  color="#666" 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* รหัสผ่านใหม่ */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>รหัสผ่านใหม่ *</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                value={formData.newPassword}
                onChangeText={(text) => setFormData({...formData, newPassword: text})}
                placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                secureTextEntry={!showNewPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                <Ionicons 
                  name={showNewPassword ? "eye" : "eye-off"} 
                  size={20} 
                  color="#666" 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* ยืนยันรหัสผ่านใหม่ */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>ยืนยันรหัสผ่านใหม่ *</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                value={formData.confirmPassword}
                onChangeText={(text) => setFormData({...formData, confirmPassword: text})}
                placeholder="ยืนยันรหัสผ่านใหม่"
                secureTextEntry={!showConfirmPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Ionicons 
                  name={showConfirmPassword ? "eye" : "eye-off"} 
                  size={20} 
                  color="#666" 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* ข้อมูลความปลอดภัย */}
          <View style={styles.securityTips}>
            <Text style={styles.securityTitle}>💡 คำแนะนำสำหรับรหัสผ่านที่ปลอดภัย:</Text>
            <Text style={styles.securityTip}>• ใช้อย่างน้อย 8 ตัวอักษร</Text>
            <Text style={styles.securityTip}>• ผสมตัวอักษรใหญ่-เล็ก ตัวเลข และสัญลักษณ์</Text>
            <Text style={styles.securityTip}>• หลีกเลี่ยงข้อมูลส่วนตัวที่เดาได้ง่าย</Text>
            <Text style={styles.securityTip}>• ไม่ควรใช้รหัสผ่านเดิมซ้ำ</Text>
          </View>

          {/* ปุ่มเปลี่ยนรหัสผ่าน */}
          <TouchableOpacity
            style={[styles.changeButton, loading && styles.disabledButton]}
            onPress={handleChangePassword}
            disabled={loading}
          >
            <Ionicons name="key" size={20} color="#fff" />
            <Text style={styles.changeButtonText}>
              {loading ? 'กำลังเปลี่ยนรหัสผ่าน...' : 'เปลี่ยนรหัสผ่าน'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#4CAF50',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 34,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  infoSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 12,
    lineHeight: 20,
  },
  formSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  securityTips: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  securityTip: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
    paddingLeft: 8,
  },
  changeButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 8,
    marginTop: 10,
  },
  changeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default ChangePasswordScreen;
