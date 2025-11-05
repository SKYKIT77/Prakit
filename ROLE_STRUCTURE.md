# 🎯 โครงสร้าง Role ในระบบ

## 📊 ประเภทผู้ใช้งาน

### 👑 **Admin (ผู้ดูแลระบบ)**
```json
{
  "role": "admin",
  "name": "ผู้ดูแลระบบ",
  "email": "admin@gmail.com",
  "position": "ADMIN",
  "positionName": "ผู้ดูแลระบบ"
}
```
**สิทธิ์:**
- เข้าถึง AdminDashboard
- จัดการสมาชิก (CRUD)
- จัดการตารางฝึกซ้อม
- ส่งการแจ้งเตือน
- วิเคราะห์ข้อมูล

### ⚽ **Members (สมาชิกนักฟุตบอล)**
```json
{
  "role": "members",
  "name": "นักฟุตบอล",
  "email": "player@gmail.com",
  "position": "ST",
  "positionName": "กองหน้า"
}
```
**สิทธิ์:**
- เข้าถึง MemberDashboard
- ดูโปรไฟล์
- ดูตารางฝึกซ้อม
- ดูประวัติการฝึก
- รับการแจ้งเตือน

## 🔄 การทำงานของระบบ

### **Login Flow:**
```
📱 LoginScreen
    ↓ (ตรวจสอบ role)
┌─────────────────┬─────────────────┐
│ role: "admin"   │ role: "members" │
│       ↓         │        ↓        │
│ AdminDashboard  │ MemberDashboard │
└─────────────────┴─────────────────┘
```

### **ข้อมูลที่แสดงใน AdminDashboard:**
- จำนวนสมาชิก = `role: "members"`
- ข้อมูลการฝึกซ้อม
- การแจ้งเตือน
- สถิติต่าง ๆ

## 📋 วิธีสร้างข้อมูลใน Firebase

### **1. สร้าง Admin:**
```
Collection: users
Document: [auto-id]
Data: {
  "name": "ผู้ดูแลระบบ",
  "email": "admin@gmail.com",
  "role": "admin",
  "position": "ADMIN",
  "positionName": "ผู้ดูแลระบบ"
}
```

### **2. สร้าง Members:**
```
Collection: users  
Document: [auto-id]
Data: {
  "name": "ชื่อนักฟุตบอล",
  "email": "player@gmail.com", 
  "role": "members",
  "position": "ST|MD|DF|GK",
  "positionName": "กองหน้า|กองกลาง|กองหลัง|ผู้รักษาประตู"
}
```

## ⚡ **การใช้งาน**

### **สำหรับ Admin:**
- Email: admin@gmail.com
- Password: 123456
- เข้าไป: AdminDashboard

### **สำหรับ Members:**
- สร้างผ่าน MemberManagement
- จะได้ role: "members" อัตโนมัติ
- เข้าไป: MemberDashboard

## 🔒 **ความปลอดภัย**

ระบบจะตรวจสอบ role ก่อนให้เข้าถึงหน้าต่าง ๆ:
- Admin เท่านั้นที่เข้า AdminDashboard ได้
- Members เข้าได้เฉพาะ MemberDashboard
- ไม่สามารถเข้าหน้าที่ไม่มีสิทธิ์ได้

## 📈 **สถิติที่แสดง**

AdminDashboard จะแสดง:
- **จำนวนสมาชิก:** นับจาก role = "members"
- **การฝึกซ้อม:** นับจาก collection "trainings"  
- **การแจ้งเตือน:** นับจาก collection "notifications"
- **วิเคราะห์ข้อมูล:** วิเคราะห์เฉพาะ role = "members"
