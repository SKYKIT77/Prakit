📋 วิธีการ Deploy Firestore Rules ผ่าน Firebase Console

🚨 **IMPORTANT**: Rules ที่คุณให้มา `allow read, write: if false;` จะปฏิเสธการเข้าถึงทั้งหมด!

✅ **Rules ที่แนะนำ**:

**สำหรับการทดสอบ (Test Rules):**
```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // อนุญาตให้ user ที่ล็อกอินแล้วเข้าถึงได้ทุกอย่าง
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

**สำหรับ Production (Secure Rules):**
```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Users สามารถอ่าน/เขียนข้อมูลตัวเองเท่านั้น
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Test users collection
    match /test_users/{userId} {
      allow read, write: if request.auth != null;
    }
    
    // Training data อ่านได้ทุกคน เขียนได้เฉพาะ admin
    match /trainings/{trainingId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (request.auth.token.email == 'admin@gmail.com' ||
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
  }
}
```

🌐 **ขั้นตอนการ Deploy**:
1. ไปที่ https://console.firebase.google.com/
2. เลือกโปรเจกต์ "football-316fd"
3. ไปที่ Firestore Database > Rules tab
4. คัดลอก rules ที่ต้องการ (แนะนำ Test Rules ก่อน)
5. คลิก "Publish"

⚠️ **หมายเหตุ**: ใช้ Test Rules ก่อน แล้วจึงเปลี่ยนเป็น Production Rules ในภายหลัง
