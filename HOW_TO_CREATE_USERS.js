// วิธีการสร้างข้อมูลผู้ใช้ใน Firebase

// 1. สร้าง Admin (ผู้ดูแลระบบ)
const createAdmin = async () => {
  try {
    // สร้าง Authentication
    const adminCredential = await createUserWithEmailAndPassword(auth, 'admin@football.com', 'admin123456');
    
    // เพิ่มข้อมูลใน Firestore
    await setDoc(doc(db, 'users', adminCredential.user.uid), {
      name: 'ผู้ดูแลระบบ',
      email: 'admin@football.com',
      role: 'admin', // 🔑 สำคัญ: กำหนด role เป็น admin
      position: 'Administrator',
      positionName: 'ADMIN',
      phone: '0812345678',
      createdAt: new Date().toISOString(),
      status: 'active'
    });
    
    console.log('✅ สร้าง Admin สำเร็จ');
  } catch (error) {
    console.error('❌ Error creating admin:', error);
  }
};

// 2. สร้าง User ทั่วไป (นักฟุตบอล)
const createUser = async () => {
  try {
    // สร้าง Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, 'player1@football.com', 'player123456');
    
    // เพิ่มข้อมูลใน Firestore
    await setDoc(doc(db, 'users', userCredential.user.uid), {
      name: 'สมชาย ใจดี',
      email: 'player1@football.com',
      role: 'user', // 🔑 สำคัญ: กำหนด role เป็น user
      position: 'ST', // ตำแหน่งการเล่น
      positionName: 'กองหน้า',
      phone: '0823456789',
      createdAt: new Date().toISOString(),
      status: 'active'
    });
    
    console.log('✅ สร้าง User สำเร็จ');
  } catch (error) {
    console.error('❌ Error creating user:', error);
  }
};

// 3. ตัวอย่างข้อมูลใน Firestore
/*
Collection: users
Document ID: [user_id]
Data: {
  name: "ชื่อผู้ใช้",
  email: "email@example.com",
  role: "admin" หรือ "user", // 🎯 ตัวกำหนดประเภทผู้ใช้
  position: "ตำแหน่ง",
  phone: "เบอร์โทร",
  ...
}
*/
