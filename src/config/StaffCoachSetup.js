// Staff Coach Setup Demo Data
// This file contains sample data for setting up Staff Coach positions in Firebase

// Sample Staff Coach Users
const staffCoachUsers = [
  {
    id: 'forward_coach_demo',
    email: 'forward.coach@football.com',
    password: 'password123',
    name: 'โค้ชสมชาย กองหน้า',
    role: 'staff_coach',
    position: 'forward_coach', // This is the key field for Staff Coach role
    phone: '081-234-5678',
    createdAt: new Date(),
    isActive: true
  },
  {
    id: 'midfielder_coach_demo', 
    email: 'midfielder.coach@football.com',
    password: 'password123',
    name: 'โค้ชสมศักดิ์ กองกลาง',
    role: 'staff_coach',
    position: 'midfielder_coach',
    phone: '081-345-6789',
    createdAt: new Date(),
    isActive: true
  },
  {
    id: 'defender_coach_demo',
    email: 'defender.coach@football.com', 
    password: 'password123',
    name: 'โค้ชสมปอง กองหลัง',
    role: 'staff_coach',
    position: 'defender_coach',
    phone: '081-456-7890',
    createdAt: new Date(),
    isActive: true
  },
  {
    id: 'goalkeeper_coach_demo',
    email: 'goalkeeper.coach@football.com',
    password: 'password123', 
    name: 'โค้ชสมควร ผู้รักษาประตู',
    role: 'staff_coach',
    position: 'goalkeeper_coach',
    phone: '081-567-8901',
    createdAt: new Date(),
    isActive: true
  }
];

// Sample Players for Each Position
const samplePlayers = [
  // Forward players
  {
    name: 'นักเตะกองหน้า 1',
    email: 'forward1@football.com',
    password: 'player123',
    role: 'user',
    position: 'กองหน้าซ้าย',
    phone: '082-111-1111'
  },
  {
    name: 'นักเตะกองหน้า 2', 
    email: 'forward2@football.com',
    password: 'player123',
    role: 'user',
    position: 'กองหน้าขวา',
    phone: '082-111-2222'
  },
  {
    name: 'นักเตะกองหน้า 3',
    email: 'forward3@football.com', 
    password: 'player123',
    role: 'user',
    position: 'กองหน้ากลาง',
    phone: '082-111-3333'
  },
  // Midfielder players
  {
    name: 'นักเตะกองกลาง 1',
    email: 'mid1@football.com',
    password: 'player123', 
    role: 'user',
    position: 'กองกลางรุก',
    phone: '082-222-1111'
  },
  {
    name: 'นักเตะกองกลาง 2',
    email: 'mid2@football.com',
    password: 'player123',
    role: 'user', 
    position: 'กองกลางรับ',
    phone: '082-222-2222'
  },
  // Defender players
  {
    name: 'นักเตะกองหลัง 1',
    email: 'def1@football.com',
    password: 'player123',
    role: 'user',
    position: 'กองหลังซ้าย', 
    phone: '082-333-1111'
  },
  {
    name: 'นักเตะกองหลัง 2',
    email: 'def2@football.com',
    password: 'player123',
    role: 'user',
    position: 'กองหลังขวา',
    phone: '082-333-2222'
  },
  // Goalkeeper
  {
    name: 'ผู้รักษาประตู 1',
    email: 'gk1@football.com', 
    password: 'player123',
    role: 'user',
    position: 'ผู้รักษาประตู',
    phone: '082-444-1111'
  }
];

// Sample Training Data
const sampleTrainings = [
  {
    title: 'การฝึกยิงประตู',
    description: 'ฝึกซ้อมการยิงประตูในสถานการณ์ต่าง ๆ',
    category: 'กองหน้า',
    targetPositions: ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก'],
    duration: 90,
    maxParticipants: 15,
    createdBy: 'forward_coach_demo'
  },
  {
    title: 'การฝึกส่งบอล',
    description: 'ฝึกซ้อมการส่งบอลสั้นและยาว',
    category: 'กองกลาง', 
    targetPositions: ['กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง'],
    duration: 90,
    maxParticipants: 15,
    createdBy: 'midfielder_coach_demo'
  },
  {
    title: 'การฝึกป้องกัน',
    description: 'ฝึกซ้อมการป้องกันแบบต่าง ๆ',
    category: 'กองหลัง',
    targetPositions: ['กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ'],
    duration: 90,
    maxParticipants: 15,
    createdBy: 'defender_coach_demo'
  },
  {
    title: 'การฝึกรับบอล',
    description: 'ฝึกซ้อมการรับบอลและการออกมารับบอล',
    category: 'ผู้รักษาประตู',
    targetPositions: ['ผู้รักษาประตู'],
    duration: 90,
    maxParticipants: 5,
    createdBy: 'goalkeeper_coach_demo'
  }
];

// Instructions for Setup
const setupInstructions = `
📋 วิธีการติดตั้งข้อมูล Staff Coach Demo:

1. สร้าง Staff Coach Users ใน Firebase Authentication:
   - สร้าง user accounts ด้วยอีเมลและรหัสผ่านจาก staffCoachUsers
   
2. เพิ่มข้อมูล Staff Coach ใน Firestore collection 'users':
   - แต่ละ document ใช้ UID จาก Firebase Authentication
   - เพิ่ม field 'position' ที่สำคัญ: forward_coach, midfielder_coach, defender_coach, goalkeeper_coach
   
3. เพิ่มข้อมูลนักเตะ ใน Firestore collection 'users':
   - สร้าง user accounts ด้วยข้อมูลจาก samplePlayers
   - ตั้งค่า role เป็น 'user' และ position ตามตำแหน่งที่เล่น
   
4. เพิ่มข้อมูลการฝึกซ้อม ใน Firestore collection 'trainings':
   - เพิ่มการฝึกซ้อมตัวอย่างจาก sampleTrainings
   
5. ทดสอบการเข้าสู่ระบบ:
   - ใช้อีเมลและรหัสผ่านของ Staff Coach เพื่อทดสอบ
   - ระบบจะนำทางไปยัง StaffCoachDashboard โดยอัตโนมัติ

🔐 ข้อมูลการเข้าสู่ระบบ Staff Coach:
- Forward Coach: forward.coach@football.com / password123
- Midfielder Coach: midfielder.coach@football.com / password123  
- Defender Coach: defender.coach@football.com / password123
- Goalkeeper Coach: goalkeeper.coach@football.com / password123

⚽ คุณสมบัติหลักของ Staff Coach:
✅ จัดการนักเตะเฉพาะตำแหน่ง
✅ จัดตารางฝึกซ้อมเฉพาะตำแหน่ง
✅ ดูผลการฝึกของสมาชิก
✅ แจ้งเตือนสมาชิกเฉพาะกลุ่ม
✅ วิเคราะห์ข้อมูลด้วยอัลกอริทึม
✅ รายงานประสิทธิภาพ
✅ คำแนะนำการปรับปรุง
✅ ติดตามแนวโน้มผลงาน
`;

console.log(setupInstructions);

export {
  staffCoachUsers,
  samplePlayers,
  sampleTrainings,
  setupInstructions
};