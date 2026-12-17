# เปิดแค็ตตาล็อกบน Vercel

ลูกค้าดูสินค้าและติดต่อร้านผ่าน Facebook หรือโทรศัพท์ได้โดยไม่ต้องสมัครสมาชิก ระบบสั่งซื้อ สลิป และการคืนสต็อกถูกพักไว้ใน `src/paused` นอกเส้นทาง Next.js ไม่มีงาน Cron สำหรับคำสั่งซื้อ

## เตรียมเครื่องและบัญชี

ใช้ Node.js 24 กับ npm ในโฟลเดอร์โครงการ เครื่องใหม่ให้รัน `npm ci` และ `npx prisma generate` ก่อน จากนั้นคัดลอก `.env.example` เป็น `.env.deploy.local` เฉพาะเมื่อยังไม่มีไฟล์นี้

ตั้ง SESSION_SECRET และ SEED_ADMIN_PASSWORD แยกกันใน `.env.deploy.local` เก็บรหัสแอดมินไว้ในตัวจัดการรหัสผ่าน ห้ามส่งไฟล์นี้เข้าคลังโค้ด แชต หรือแนบให้บุคคลอื่น เก็บ `.env` เดิมไว้สำหรับฐานในเครื่อง

| ตัวแปร | กรอกอะไร | เพิ่มใน Vercel |
| --- | --- | --- |
| DATABASE_URL | Neon แบบ pooled ที่มี -pooler และ sslmode=require | ใช่ |
| DIRECT_URL | URL แบบ direct ของฐานและ branch เดียวกัน ใช้เริ่มฐานใหม่ | ไม่ |
| SEED_ADMIN_EMAIL | อีเมลแอดมินจริง | ไม่ |
| SEED_ADMIN_PASSWORD | รหัสผ่านใหม่ 16–128 ตัวอักษร | ไม่ |
| SESSION_SECRET | ค่าสุ่มอย่างน้อย 32 ตัวอักษร | ใช่ |
| NEXT_PUBLIC_SITE_URL | ถ้าเว้นว่าง จะใช้ VERCEL_PROJECT_PRODUCTION_URL อัตโนมัติ | ถ้าต้องการกำหนดโดเมนเอง |
| B2_ENDPOINT | Endpoint ของ bucket ใส่หรือเว้น https:// นำหน้าได้ ไม่มีชื่อ bucket ต่อท้าย | ใช่ |
| B2_BUCKET | ชื่อ private bucket | ใช่ |
| B2_KEY_ID | keyID ของ Application Key | ใช่ |
| B2_APPLICATION_KEY | applicationKey ที่แสดงตอนสร้าง | ใช่ |

## เมื่อย้ายสินค้าเข้า Neon แล้ว

ข้าม `neon:init` หากมีสินค้าแล้วและยังไม่มีผู้ใช้ ให้ตรวจว่า URL ทั้งสองชี้ไปยังฐานที่ต้องการ กรอกอีเมลและรหัสแอดมินในเครื่อง แล้วรัน `npm run neon:admin` ครั้งเดียว คำสั่งนี้จะหยุดถ้ามีผู้ใช้อยู่แล้ว จากนั้นตรวจ B2 ด้วย `npm run deploy:check`

Vercel ไม่ได้รับ `.env.deploy.local` จาก GitHub ให้ใส่6 ค่าที่จำเป็นตามตารางใน Production แล้ว Redeploy โปรเจกต์เดิม หากพบข้อความ Missing or invalid B2 configuration ให้เช็กทั้ง 4 ค่า B2 รวมถึงภูมิภาคใน Endpoint

## ตั้งค่าฐานและไฟล์สำหรับฐานใหม่

1. สร้างฐานว่างบน [Neon](https://neon.com/docs/guides/prisma) แล้วคัดลอก connection string ทั้งสองแบบ ใส่ URL ทั้งบรรทัดในเครื่องหมายคำพูด
2. สร้าง private bucket แยกสำหรับร้านบน [Backblaze B2](https://www.backblaze.com/docs/cloud-storage-create-and-manage-app-keys) ใช้ Application Key จำกัดเฉพาะ bucket นี้ ให้สิทธิ์อ่าน เขียน และลบไฟล์ ตั้ง lifecycle สำหรับ prefix `temporary/` เพื่อล้างชิ้นส่วนอัปโหลดที่ค้างและเวอร์ชันเก่า ห้ามตั้งให้ลบไฟล์สินค้าปัจจุบัน รูปและเอกสารที่เผยแพร่ผ่านร้านเข้าถึงได้จาก URL สื่อของเว็บ อย่าอัปโหลดเอกสารที่มีข้อมูลลับ
3. ตรวจว่าเป็นฐานใหม่สำหรับร้าน รัน `npm run neon:init` ครั้งเดียว คำสั่งนี้ใช้ Prisma migrate deploy แล้ว seed สินค้า 13 รายการ หมวดหมู่ 7 หมวด บทความ 4 เรื่องและแอดมินหนึ่งคน ไม่ได้ย้ายข้อมูลที่แก้ไขใน localhost หากต้องการย้ายข้อมูลที่แก้เองให้วางแผนย้ายแยกก่อนเริ่ม ห้ามรัน initial migration ทับฐานเดิมที่มีตารางอยู่แล้ว
4. รัน `npm run deploy:check` เพื่อตรวจฐาน แอดมิน และทดสอบสร้าง อ่าน ลบไฟล์สุ่มหนึ่งไฟล์ใน B2 เก็บรหัสแอดมินให้เรียบร้อย แล้วลบค่า SEED_ADMIN_PASSWORD ออกจากไฟล์เมื่อไม่ต้องใช้แล้ว
5. รูปเดิมใน public/assets ขึ้นไปกับโค้ด ไฟล์ใหม่ที่แอดมินอัปโหลดจะเข้า B2 ส่วน dev ที่ไม่มี B2 จะเก็บไฟล์ใหม่ที่ .local-media เฉพาะเครื่อง

## ทดสอบก่อนเผยแพร่

- สร้างโปรเจกต์ Vercel เลือก Next.js และ Node.js 24 ตั้งค่าตัวแปร 6 ตัวที่ระบุว่าใช้บน Vercel ใน Project Settings → Environment Variables แยก Preview และ Production คนละฐานและ bucket กำหนด URL กับ SESSION_SECRET แยกกัน เปิดการส่ง System Environment Variables ไว้เพื่อให้สคริปต์ตรวจพบ VERCEL
- ใช้ GitHub private repository หรือ Vercel CLI จากโฟลเดอร์นี้ หากใช้ CLI ให้รัน `npx vercel link` เพื่อลิงก์โปรเจกต์ แล้ว `npx vercel deploy` เพื่อสร้าง Preview ตรวจว่าเลือกทีมและชื่อโปรเจกต์ถูกต้อง
- Build ใช้ `npm run build` ซึ่งสร้าง Prisma Client และตรวจการตั้งค่าบน Vercel ไม่มีการ seed หรือ migrate ตอน build
- เปิด /admin เข้าด้วยอีเมลและรหัสผ่านที่กำหนด เลือก **ตั้งค่าร้านค้า** กรอก Facebook เช่น https://www.facebook.com/ชื่อเพจ หรือ https://m.me/ชื่อเพจ และเบอร์โทรไทย แล้วบันทึก เว้นว่างเพื่อซ่อนปุ่ม ตรวจชื่อร้าน ที่อยู่ เวลาทำการ ราคา เงื่อนไขส่งของ และนโยบายคืนสินค้าก่อนเปิดจริง
- ตรวจหน้าแรกบนมือถือ เปิดสินค้าหนึ่งชิ้น ลองคัดลอกรหัส ตรวจลิงก์ Facebook และเบอร์ในแอปโทรศัพท์ ลองอัปโหลดภาพสินค้าและตรวจว่าเปิดได้หลังรีโหลด การตั้งค่าที่บันทึกใน Preview ไม่ย้ายไป Production อัตโนมัติ
- เมื่อผ่านและพร้อมเผยแพร่แล้วจึงใช้ `npx vercel deploy --prod` หากมีปัญหาให้เลือก deployment ที่เคยผ่านการตรวจใน Vercel แล้ว rollback การย้อน deployment ไม่ย้อนข้อมูลใน Neon หรือ B2

[เอกสาร Vercel CLI](https://vercel.com/docs/cli/deploy) · [ตัวแปรระบบ](https://vercel.com/docs/environment-variables) · [การตั้งค่า B2 S3](https://www.backblaze.com/docs/cloud-storage-use-the-aws-sdk-for-javascript-v3-with-backblaze-b2)
