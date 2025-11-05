import React from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const CreateDefaultAdmin = ({ navigation }) => {

  const createDefaultAdmin = async () => {
    Alert.alert(
      '🔥 สร้าง Admin Account',
      'จะสร้างบัญชี admin@gmail.com ให้อัตโนมัติ',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: '✅ สร้าง Admin',
          onPress: async () => {
            try {
              console.log('🔄 กำลังสร้าง Admin Account...');

              // 1. สร้าง Authentication Account
              const adminCredential = await createUserWithEmailAndPassword(
                auth, 
                'admin@gmail.com', 
                '123456'
              );

              console.log('✅ สร้าง Authentication สำเร็จ:', adminCredential.user.uid);

              // 2. สร้างข้อมูลใน Firestore
              await setDoc(doc(db, 'users', adminCredential.user.uid), {
                name: 'ผู้ดูแลระบบ',
                email: 'admin@gmail.com',
                role: 'admin', // 🔑 สำคัญ: กำหนดเป็น admin
                position: 'ADMIN',
                positionName: 'ผู้ดูแลระบบ',
                phone: '0812345678',
                createdAt: new Date().toISOString(),
                status: 'active',
                permissions: {
                  manageMembers: true,
                  manageTraining: true,
                  sendNotifications: true,
                  viewAnalytics: true,
                  fullAccess: true
                }
              });

              console.log('✅ เพิ่มข้อมูล Firestore สำเร็จ');

              Alert.alert(
                '🎉 สร้าง Admin สำเร็จ!',
                `✅ บัญชีผู้ดูแลถูกสร้างแล้ว

📧 Email: admin@gmail.com
🔐 Password: 123456
🎯 Role: Admin

สามารถใช้บัญชีนี้ล็อกอินเข้าระบบได้ทันที!`,
                [
                  {
                    text: '🔓 ไปล็อกอิน',
                    onPress: () => navigation.navigate('Login')
                  }
                ]
              );

            } catch (error) {
              console.error('❌ Error creating admin:', error);
              
              let errorMessage = 'เกิดข้อผิดพลาดในการสร้างบัญชี';
              
              if (error.code === 'auth/email-already-in-use') {
                errorMessage = '✅ บัญชี admin@gmail.com มีอยู่แล้ว!\nสามารถล็อกอินได้เลย';
              } else if (error.code === 'auth/weak-password') {
                errorMessage = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
              } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'รูปแบบอีเมลไม่ถูกต้อง';
              }
              
              Alert.alert('⚠️ แจ้งเตือน', errorMessage);
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔧 Admin Setup</Text>
        <Text style={styles.subtitle}>สร้างบัญชี Admin เริ่มต้น</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>📋 ข้อมูล Admin ที่จะสร้าง:</Text>
          <Text style={styles.infoItem}>📧 Email: admin@gmail.com</Text>
          <Text style={styles.infoItem}>🔐 Password: 123456</Text>
          <Text style={styles.infoItem}>👤 Role: Admin</Text>
          <Text style={styles.infoItem}>🎯 สิทธิ์: เต็มระบบ</Text>
        </View>

        <TouchableOpacity style={styles.createButton} onPress={createDefaultAdmin}>
          <Text style={styles.createButtonText}>🚀 สร้าง Admin Account</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← กลับ</Text>
        </TouchableOpacity>

        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>⚠️ คำเตือน:</Text>
          <Text style={styles.warningText}>• ใช้สำหรับการทดสอบเท่านั้น</Text>
          <Text style={styles.warningText}>• ในการใช้งานจริงควรเปลี่ยนรหัสผ่าน</Text>
          <Text style={styles.warningText}>• Admin มีสิทธิ์เต็มในระบบ</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#dc3545',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    color: '#ffc1c7',
    fontSize: 16,
  },
  content: {
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#17a2b8',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  infoItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    paddingLeft: 10,
  },
  createButton: {
    backgroundColor: '#28a745',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 20,
  },
  backButtonText: {
    color: '#6c757d',
    fontSize: 16,
  },
  warningBox: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 10,
  },
  warningText: {
    fontSize: 13,
    color: '#856404',
    marginBottom: 5,
  },
});

export default CreateDefaultAdmin;
