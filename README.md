# วาดรูปกับน้องวิน 🎨

เกมวาดรูป 2 คนแบบ online: เข้าห้อง → โฮสต์เลือกเวลา + จำนวนรูป → สุ่มโจทย์ปั่น ๆ → แต่ละคนวาดบนกระดาษของตัวเอง → หมดเวลา → เทียบผลงานทุก round

## ต้องมี
- Node.js 20+
- npm

## รัน
```bash
npm install
npm run dev
```

จากนั้นเปิด:
- Client: http://localhost:5173
- Server: http://localhost:3001

เปิดเว็บ 2 หน้าต่าง/2 เครื่องใน network เดียวกัน แล้วใช้ room code เดียวกัน

## Production
```bash
npm run build
npm start
```

Server จะเสิร์ฟ client ที่ `client/dist` และเปิดที่ `http://localhost:3001`

## หมายเหตุ
เวอร์ชันนี้ใช้ Socket.IO ส่งข้อมูล stroke เพื่อให้ทั้งสองคนเห็นสถานะห้องและเกมตรงกันแบบ real-time
