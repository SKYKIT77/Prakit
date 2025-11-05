import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { useUser } from '../contexts/UserContext';
import { Ionicons } from '@expo/vector-icons';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { setUser } = useUser();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกอีเมลและรหัสผ่าน');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // ดึงข้อมูลผู้ใช้จาก Firestore
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUser({
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          ...userData
        });

        // ตรวจสอบ role และนำทางไปหน้าที่เหมาะสม
        if (userData.role === 'admin') {
          // นำทางไปหน้า Admin Dashboard
          navigation.reset({
            index: 0,
            routes: [{ name: 'AdminDashboard' }]
          });
          console.log('🔑 Admin login successful:', userData.name);
        } else if (userData.role === 'members') {
          // นำทางไปหน้าหลักสำหรับสมาชิก
          navigation.reset({
            index: 0,
            routes: [{ name: 'MemberDashboard' }]
          });
          console.log('👤 Member login successful:', userData.name);
        } else if (userData.role === 'staff_coach' || userData.position === 'staff_coach' || ['forward_coach', 'midfielder_coach', 'defender_coach', 'goalkeeper_coach'].includes(userData.position)) {
          // นำทางไปหน้า Staff Coach Dashboard
          navigation.reset({
            index: 0,
            routes: [{ name: 'StaffCoachDashboard' }]
          });
          console.log('⚽ Staff Coach login successful:', userData.name, 'Position:', userData.position);
        } else {
          // สำหรับ role อื่น ๆ (backward compatibility)
          navigation.reset({
            index: 0,
            routes: [{ name: 'MemberDashboard' }]
          });
          console.log('👤 User login successful:', userData.name);
        }
      } else {
        Alert.alert('ข้อผิดพลาด', 'ไม่พบข้อมูลผู้ใช้');
      }
    } catch (error) {
      let errorMessage = 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'ไม่พบผู้ใช้นี้ในระบบ';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'รหัสผ่านไม่ถูกต้อง';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'รูปแบบอีเมลไม่ถูกต้อง';
      }
      
      Alert.alert('ข้อผิดพลาด', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (!email) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกอีเมลก่อนกดลืมรหัสผ่าน');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('ข้อผิดพลาด', 'รูปแบบอีเมลไม่ถูกต้อง');
      return;
    }

    Alert.alert(
      'รีเซ็ตรหัสผ่าน',
      `ต้องการส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมล:\n${email}\n\nหรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { 
          text: 'ส่ง', 
          onPress: async () => {
            try {
              setLoading(true);
              console.log('🔐 Sending password reset email to:', email);
              
              // ส่งอีเมลรีเซ็ตรหัสผ่าน (ใช้ default settings)
              await sendPasswordResetEmail(auth, email);
              
              console.log('✅ Password reset email sent successfully');
              
              Alert.alert(
                'สำเร็จ! 📧', 
                `ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมล:\n${email}\n\nกรุณาตรวจสอบอีเมล (รวมถึงในโฟลเดอร์ Spam/Junk)\n\nลิงก์จะหมดอายุภายใน 1 ชั่วโมง`,
                [{ text: 'ตกลง' }]
              );
            } catch (error) {
              console.error('❌ Error sending password reset email:', error);
              console.error('Error code:', error.code);
              console.error('Error message:', error.message);
              
              let errorMessage = 'ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้';
              
              if (error.code === 'auth/user-not-found') {
                errorMessage = 'ไม่พบอีเมลนี้ในระบบ กรุณาตรวจสอบอีเมลอีกครั้ง';
              } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'รูปแบบอีเมลไม่ถูกต้อง';
              } else if (error.code === 'auth/too-many-requests') {
                errorMessage = 'มีการร้องขอมากเกินไป กรุณารอสักครู่แล้วลองใหม่';
              } else if (error.code === 'auth/network-request-failed') {
                errorMessage = 'ไม่สามารถเชื่อมต่ออินเทอร์เน็ตได้ กรุณาตรวจสอบการเชื่อมต่อ';
              } else {
                // แสดง error message จริงเพื่อ debug
                errorMessage = `ไม่สามารถส่งอีเมลได้: ${error.message}`;
              }
              
              Alert.alert('ข้อผิดพลาด', errorMessage);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Ionicons name="football" size={60} color="#4CAF50" />
            </View>
            <Text style={styles.welcomeText}>ยินดีต้อนรับ</Text>
            <Text style={styles.subText}>เข้าสู่ระบบจัดการฝึกซ้อมฟุตบอล</Text>
          </View>

          {/* Form Section */}
          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Ionicons name="mail" size={16} color="#666" /> อีเมล
              </Text>
              <TextInput
                style={styles.input}
                placeholder="กรอกอีเมลของคุณ"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Ionicons name="lock-closed" size={16} color="#666" /> รหัสผ่าน
              </Text>
              <TextInput
                style={styles.input}
                placeholder="กรอกรหัสผ่านของคุณ"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />
            </View>

            <TouchableOpacity
              style={styles.forgotButton}
              onPress={handleForgotPassword}
            >
              <Text style={styles.forgotText}>ลืมรหัสผ่าน?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginButton, loading && styles.disabledButton]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <View style={styles.buttonContent}>
                  <Ionicons name="log-in" size={20} color="white" />
                  <Text style={styles.buttonText}>เข้าสู่ระบบ</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.registerLink}
              onPress={() => navigation.navigate('Register')}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>
                ยังไม่มีบัญชี? <Text style={styles.linkTextBold}>สมัครสมาชิก</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 100,
    height: 100,
    backgroundColor: '#E8F5E8',
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#4CAF50',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a1a',
    textAlign: 'center',
    marginBottom: 8,
  },
  subText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontWeight: '400',
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e1e1e1',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fafafa',
    color: '#333',
    fontWeight: '400',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    paddingVertical: 8,
  },
  forgotText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '500',
  },
  loginButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#4CAF50',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  registerLink: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  linkText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '400',
  },
  linkTextBold: {
    color: '#4CAF50',
    fontWeight: '600',
  },
});

export default LoginScreen;
