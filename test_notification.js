// Quick test script เพื่อเพิ่ม test notification ใน Firebase
// รันในคอนโซลเบราว์เซอร์เมื่อเข้าไปใน Firebase Console

const testNotification = {
  title: "การแจ้งเตือนทดสอบ",
  message: "นี่คือการแจ้งเตือนทดสอบจากแอดมิน เพื่อทดสอบระบบจุดสีแดง",
  type: "training",
  targetUserIds: ["your_user_id_here"], // เปลี่ยนเป็น ID ของสมาชิกที่ต้องการทดสอบ
  createdBy: "admin",
  createdByName: "แอดมิน",
  createdAt: new Date(),
  updatedAt: new Date(),
  readBy: [] // เริ่มต้นเป็น array ว่าง เพื่อให้แสดงเป็น unread
};

// วิธีเพิ่มใน Firebase Console:
// 1. เปิด Firebase Console
// 2. ไปที่ Firestore Database
// 3. เลือก Collection "notifications"
// 4. กด "Add document"
// 5. คัดลอกข้อมูลข้างบนแล้วใส่ลงไป (แต่เปลี่ยน targetUserIds เป็น ID ของสมาชิกจริง)

// หรือใช้คำสั่งใน Firestore Console (ถ้ามีสิทธิ์):
// firebase.firestore().collection('notifications').add(testNotification)