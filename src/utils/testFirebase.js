// ทดสอบการเชื่อมต่อ Firebase
import { auth, db } from '../config/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export const testFirebaseConnection = async () => {
  try {
    console.log('🔥 ทดสอบการเชื่อมต่อ Firebase...');
    
    // ทดสอบ Auth
    const testEmail = `test${Date.now()}@test.com`;
    const testPassword = '123456';
    
    console.log('📧 ทดสอบการสร้างบัญชี Auth...');
    const userCredential = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
    const user = userCredential.user;
    console.log('✅ สร้างบัญชี Auth สำเร็จ:', user.uid);
    
    // ทดสอบ Firestore
    console.log('💾 ทดสอบการเขียน Firestore...');
    const testData = {
      uid: user.uid,
      name: 'Test User',
      email: testEmail,
      createdAt: new Date().toISOString()
    };
    
    await setDoc(doc(db, 'test_users', user.uid), testData);
    console.log('✅ เขียนข้อมูลใน Firestore สำเร็จ');
    
    return { success: true, uid: user.uid };
    
  } catch (error) {
    console.error('❌ เกิดข้อผิดพลาด:', error);
    return { success: false, error: error.message };
  }
};
