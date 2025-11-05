# 🔥 วิธีเพิ่ม Admin Account ใน Firebase Console

## ขั้นตอนที่ 1: สร้าง Authentication
1. เข้า Firebase Console → https://console.firebase.google.com
2. เลือก Project ของคุณ
3. เข้าเมนู "Authentication" → "Users"
4. กด "Add user"
5. ใส่ข้อมูล:
   - Email: admin@gmail.com
   - Password: 123456
6. กด "Add user"

## ขั้นตอนที่ 2: เพิ่มข้อมูลใน Firestore
1. เข้าเมนู "Firestore Database"
2. เข้า Collection "users"
3. กด "Add document"
4. ใส่ Document ID = [User ID ที่ได้จาก Authentication]
5. เพิ่ม Fields:

```
name: "ผู้ดูแลระบบ"
email: "admin@gmail.com"
role: "admin"                    # 🔑 สำคัญที่สุด!
position: "ADMIN"
positionName: "ผู้ดูแลระบบ"
phone: "0812345678"
createdAt: "2025-09-18T10:00:00Z"
status: "active"
```

6. กด "Save"

## ✅ เสร็จแล้ว!
ตอนนี้สามารถล็อกอินด้วย:
- Email: admin@gmail.com
- Password: 123456
- จะเข้าไปที่ Admin Dashboard อัตโนมัติ
