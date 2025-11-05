## 🎯 วิธีการแยก Admin และ User - คู่มือการใช้งาน

### 📋 **ขั้นตอนการตั้งค่าผู้ใช้**

#### **วิธีที่ 1: สร้างผ่าน Firebase Console (แนะนำ)**
1. เข้า Firebase Console → Authentication
2. เพิ่มผู้ใช้ใหม่ด้วยอีเมลและรหัสผ่าน
3. เข้า Firestore → Collection "users" 
4. สร้าง Document ใหม่ด้วย User ID จาก Authentication
5. เพิ่มข้อมูล:
```json
{
  "name": "ชื่อผู้ใช้",
  "email": "email@example.com", 
  "role": "admin", // หรือ "user"
  "position": "ADMIN", // หรือ "ST", "MD", "DF", "GK"
  "positionName": "ผู้ดูแลระบบ",
  "phone": "0812345678",
  "createdAt": "2025-01-01T00:00:00.000Z",
  "status": "active"
}
```

#### **วิธีที่ 2: สร้างผ่าน App (สำหรับ Admin)**
```javascript
// ใน MemberManagement.js มีฟังก์ชันสร้างสมาชิกใหม่
const createNewMember = () => {
  // ฟอร์มสร้างสมาชิกใหม่
  // จะสร้างทั้ง Authentication และ Firestore record
  // role จะถูกกำหนดเป็น "user" อัตโนมัติ
};
```

### 🔐 **ตัวอย่างข้อมูลผู้ใช้**

#### **Admin Account:**
- Email: `admin@football.com`
- Password: `admin123456`  
- Role: `admin`
- หน้าที่เข้า: **AdminDashboardNew**

#### **User Account:**
- Email: `player1@football.com`
- Password: `player123456`
- Role: `user` 
- หน้าที่เข้า: **MemberDashboard**

### 🔄 **Flow การทำงาน**

```
📱 Login Screen
    ↓ (ใส่ email/password)
🔍 ตรวจสob role ใน Firestore
    ↓
┌─────────────────┬─────────────────┐
│   role: "admin" │   role: "user"  │
│        ↓        │        ↓        │
│ AdminDashboard  │ MemberDashboard │
│  - จัดการสมาชิก   │  - ดูโปรไฟล์     │ 
│  - จัดการฝึกซ้อม  │  - ดูตารางฝึก    │
│  - ส่งการแจ้งเตือน │  - ประวัติการฝึก  │
│  - วิเคราะห์ข้อมูล │  - รับการแจ้งเตือน │
└─────────────────┴─────────────────┘
```

### 🛡️ **ระบบป้องกัน**

```javascript
// ตัวอย่างการป้องกันในหน้า Admin
const AdminOnlyScreen = ({ navigation }) => {
  const { user } = useUser();
  
  useEffect(() => {
    // ตรวจสอบสิทธิ์
    if (!user || user.role !== 'admin') {
      Alert.alert('ไม่มีสิทธิ์เข้าถึง', 'หน้านี้สำหรับผู้ดูแลเท่านั้น');
      navigation.goBack();
    }
  }, [user]);
  
  // ...
};
```

### 📱 **การทดสอบ**

1. **สร้าง Admin:**
   - ใช้ Firebase Console สร้างผู้ใช้ด้วย role: "admin"
   - ลองล็อกอิน → ควรเข้า AdminDashboard

2. **สร้าง User:**
   - ใช้หน้า MemberManagement สร้างสมาชิก
   - ลองล็อกอินด้วยบัญชีสมาชิก → ควรเข้า MemberDashboard

### 🎨 **หน้าจอแยกตาม Role**

#### **Admin Screens:**
- AdminDashboardNew
- MemberManagement  
- TrainingManagement
- NotificationManagement
- DataAnalytics

#### **User Screens:**
- MemberDashboard
- ProfileScreen
- TrainingHistory
- PerformanceScreen

### ⚙️ **การปรับแต่ง**

หากต้องการเพิ่ม Role อื่น เช่น "coach":
1. แก้ไข LoginScreen เพิ่ม condition
2. สร้างหน้าจอสำหรับ Coach
3. ปรับ Navigation ใน App.js
