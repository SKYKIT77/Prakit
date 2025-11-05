import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  ScrollView,
  StyleSheet 
} from 'react-native';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const RegisterScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    registrationType: 'player', // 'player' or 'staff_coach'
    position: '', // ชื่อตำแหน่งแบบเต็ม เช่น "กองหลัง (Defender)"
    positionName: '', // รหัสตำแหน่ง เช่น "DF" 
    skillLevel: 'เริ่มต้น'
  });
  const [loading, setLoading] = useState(false);

  const positions = [
    { name: 'กองหลัง (Defender)', code: 'DF' },
    { name: 'กองกลาง (Midfielder)', code: 'MD' }, 
    { name: 'กองหน้า (Forward)', code: 'ST' },
    { name: 'ผู้รักษาประตู (Goalkeeper)', code: 'GK' }
  ];

  const staffCoachPositions = [
    { name: 'สต๊าฟโค้ช', code: 'staff_coach' },
  ];

  const skillLevels = ['เริ่มต้น', 'ปานกลาง', 'ขั้นสูง'];

  const handleRegister = async () => {
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.password || !formData.position) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      Alert.alert('ข้อผิดพลาด', 'รหัสผ่านไม่ตรงกัน');
      return;
    }

    if (formData.password.length < 6) {
      Alert.alert('ข้อผิดพลาด', 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    setLoading(true);
    try {
      // สร้างบัญชีผู้ใช้
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        formData.email, 
        formData.password
      );
      
      // เตรียมข้อมูลสำหรับ Staff Coach หรือ Player
      const userData = {
        uid: userCredential.user.uid,
        firstName: formData.firstName,
        lastName: formData.lastName,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone || '',
        createdBy: 'self-register',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (formData.registrationType === 'staff_coach') {
        // Staff Coach registration
        userData.role = 'staff_coach';
        userData.position = 'staff_coach'; // ตำแหน่งเป็นสต๊าฟโค้ชทั่วไป
        userData.staffTitle = formData.position; // สต๊าฟโค้ช
        userData.isActive = true;
      } else {
        // Player registration  
        userData.role = 'members';
        userData.position = formData.position; // ชื่อตำแหน่งแบบเต็ม
        userData.positionName = formData.positionName; // รหัสตำแหน่ง ST/MD/DF/GK
        userData.skillLevel = formData.skillLevel || 'ปานกลาง';
        userData.profileImage = '';
      }
      
      // บันทึกข้อมูลลง Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), userData);

      const successMessage = formData.registrationType === 'staff_coach' 
        ? 'สมัครสมาชิกสำหรับ Staff Coach เรียบร้อยแล้ว' 
        : 'สมัครสมาชิกเรียบร้อยแล้ว';

      Alert.alert(
        'สำเร็จ', 
        successMessage,
        [{ text: 'ตกลง', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error) {
      let errorMessage = 'เกิดข้อผิดพลาดในการสมัครสมาชิก';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'อีเมลนี้ถูกใช้งานแล้ว';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'รูปแบบอีเมลไม่ถูกต้อง';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'รหัสผ่านไม่ปลอดภัย';
      }
      
      Alert.alert('ข้อผิดพลาด', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>← กลับ</Text>
        </TouchableOpacity>
        <Text style={styles.title}>สมัครสมาชิก</Text>
      </View>

      <ScrollView style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>ชื่อ *</Text>
          <TextInput
            style={styles.input}
            value={formData.firstName}
            onChangeText={(text) => setFormData({...formData, firstName: text})}
            placeholder="กรอกชื่อ"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>นามสกุล *</Text>
          <TextInput
            style={styles.input}
            value={formData.lastName}
            onChangeText={(text) => setFormData({...formData, lastName: text})}
            placeholder="กรอกนามสกุล"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>อีเมล *</Text>
          <TextInput
            style={styles.input}
            value={formData.email}
            onChangeText={(text) => setFormData({...formData, email: text})}
            placeholder="กรอกอีเมล"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>ประเภทการสมัคร *</Text>
          <View style={styles.radioGroup}>
            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => setFormData({
                ...formData, 
                registrationType: 'player',
                position: '',
                positionName: ''
              })}
            >
              <View style={[
                styles.radioCircle,
                formData.registrationType === 'player' && styles.radioSelected
              ]} />
              <Text style={styles.radioText}>นักเตะ (Player)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => setFormData({
                ...formData, 
                registrationType: 'staff_coach',
                position: '',
                positionName: '',
                skillLevel: ''
              })}
            >
              <View style={[
                styles.radioCircle,
                formData.registrationType === 'staff_coach' && styles.radioSelected
              ]} />
              <Text style={styles.radioText}>ผู้ช่วยผู้ดูแลระบบ (Staff Coach)</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>รหัสผ่าน *</Text>
          <TextInput
            style={styles.input}
            value={formData.password}
            onChangeText={(text) => setFormData({...formData, password: text})}
            placeholder="กรอกรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
            secureTextEntry
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>ยืนยันรหัสผ่าน *</Text>
          <TextInput
            style={styles.input}
            value={formData.confirmPassword}
            onChangeText={(text) => setFormData({...formData, confirmPassword: text})}
            placeholder="กรอกรหัสผ่านอีกครั้ง"
            secureTextEntry
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {formData.registrationType === 'staff_coach' ? 'ตำแหน่งโค้ช *' : 'ตำแหน่งการเล่น *'}
          </Text>
          <View style={styles.radioGroup}>
            {(formData.registrationType === 'staff_coach' ? staffCoachPositions : positions).map((position) => (
              <TouchableOpacity
                key={position.code}
                style={styles.radioOption}
                onPress={() => setFormData({
                  ...formData, 
                  position: position.name,
                  positionName: position.code
                })}
              >
                <View style={[
                  styles.radioCircle,
                  formData.position === position.name && styles.radioSelected
                ]} />
                <Text style={styles.radioText}>
                  {formData.registrationType === 'staff_coach' 
                    ? position.name 
                    : `${position.name} (${position.code})`
                  }
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>



        <TouchableOpacity 
          style={[styles.registerButton, loading && styles.disabledButton]}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading 
              ? `กำลังสมัคร${formData.registrationType === 'staff_coach' ? 'Staff Coach' : 'สมาชิก'}...` 
              : `สมัคร${formData.registrationType === 'staff_coach' ? 'Staff Coach' : 'สมาชิก'}`
            }
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.loginLink}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.linkText}>มีบัญชีแล้ว? เข้าสู่ระบบ</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  backText: {
    color: 'white',
    fontSize: 16,
  },
  title: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  form: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  radioGroup: {
    gap: 10,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginRight: 10,
  },
  radioSelected: {
    backgroundColor: '#4CAF50',
  },
  radioText: {
    fontSize: 16,
    color: '#333',
  },
  registerButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginLink: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  linkText: {
    color: '#4CAF50',
    fontSize: 16,
  },
});

export default RegisterScreen;
