import { z } from "zod";
import fs from "fs";
import path from "path";
import {
  PrismaClient,
  UserRole,
  ConditionGrade,
  ArtifactType3D,
  ProductStatus,
  ShowcaseTheme,
} from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

interface ManifestItem {
  kind: string;
  cutoutUrl?: string;
  images: Array<{
    role: string;
    url: string;
    highResUrl: string;
    sourceFile: string;
    width: number;
    height: number;
  }>;
  textures3d: {
    front?: string;
    back?: string;
    frontBump?: string;
    backBump?: string;
  };
}

async function main() {
  console.log("Seeding Rattanakal Archive database...");

  const email = z.string().trim().email().parse(process.env.SEED_ADMIN_EMAIL).toLowerCase();
  const password = z.string().min(16).max(128).parse(process.env.SEED_ADMIN_PASSWORD);
  if (await prisma.product.count() || await prisma.user.count()) {
    throw new Error("Seed requires a new database. Existing data was not changed.");
  }
  // 1. Store settings
  const defaultSettings: Record<string, string> = {
    brandNameTh: "หอสะสม รัตนกาล",
    brandNameEn: "Rattanakal Archive",
    taglineTh: "หอจัดแสดงและซื้อขายวัตถุสะสมทางประวัติศาสตร์",
    contactPhone: "",
    facebookUrl: "",
    contactEmail: "curatorial@rattanakal.archive",
    contactLine: "@rattanakal.archive",
    galleryAddress:
      "อาคารหอสะสม รัตนกาล เขตพระนคร กรุงเทพมหานคร 10200 (นัดหมายเข้าชมล่วงหน้า)",
    officeHours: "อังคาร – อาทิตย์ เวลา 10:00 – 18:00 น. (ปิดวันจันทร์)",
    shippingFeeThb: "150",
    freeShippingThresholdThb: "10000",
    insuranceRatePercent: "0",
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.storeSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  const admin = await prisma.user.create({
    data: { email, passwordHash: hashPassword(password), fullName: "ผู้ดูแลร้าน", role: UserRole.ADMIN }
  });

  // 3. Categories (All 7 core categories from specification)
  const categoriesData = [
    {
      slug: "amulets",
      nameTh: "พระเครื่อง",
      nameEn: "Sacred Amulets",
      description:
        "พระเครื่องโบราณและพระเครื่องยอดนิยมที่ผ่านการบันทึกภาพถ่ายจริงและตรวจสอบรายละเอียดอย่างเป็นระบบ",
      displayOrder: 1,
      coverImage: null,
      curatorialNote:
        "หมวดหมู่นี้อยู่ระหว่างการจัดทำทะเบียนภาพถ่ายความละเอียดสูงและตรวจสอบหลักฐานของวัตถุจริง หอสะสมจะลงรายการเฉพาะเมื่อมีภาพถ่ายและข้อมูลที่ตรวจสอบได้ครบถ้วนเท่านั้น ติดต่อร้านเพื่อสอบถามรายการที่กำลังตามหา",
    },
    {
      slug: "buddha-statues",
      nameTh: "พระบูชา",
      nameEn: "Buddha Statues",
      description:
        "พระพุทธรูปบูชาสมัยต่าง ๆ และงานพุทธศิลป์ที่มีบันทึกสกุลช่างและลักษณะโลหะชัดเจน",
      displayOrder: 2,
      coverImage: null,
      curatorialNote:
        "ขณะนี้อยู่ระหว่างการคัดสรรและบันทึกข้อมูลเชิงพิพิธภัณฑ์สำหรับรายการพระบูชา ท่านสามารถส่งคำสอบถามถึงภัณฑารักษ์หากกำลังตามหาพุทธศิลป์เฉพาะยุคสมัย",
    },
    {
      slug: "coins",
      nameTh: "เหรียญกษาปณ์",
      nameEn: "Historic Trade & Circulation Coins",
      description:
        "เหรียญเงินโบราณและเหรียญกษาปณ์หมุนเวียนแห่งภูมิภาคเอเชียและสากลในคริสต์ศตวรรษที่ 19–20",
      displayOrder: 3,
      coverImage: "/assets/items/qing-xuantong-3-silver-dollar-1911/01_front.webp",
      curatorialNote: null,
    },
    {
      slug: "commemorative-coins",
      nameTh: "เหรียญที่ระลึก",
      nameEn: "Commemorative Medallions",
      description:
        "เหรียญที่ระลึกในวโรกาสมหามงคลและวาระสำคัญของสถาบันหลักในประเทศไทย",
      displayOrder: 4,
      coverImage: "/assets/items/rama-ix-50th-royal-wedding-2543/01_front.webp",
      curatorialNote: null,
    },
    {
      slug: "thai-banknotes",
      nameTh: "ธนบัตรไทย",
      nameEn: "Siam & Thai Banknotes",
      description:
        "ธนบัตรรัฐบาลสยามสมัยรัชกาลที่ 6 ถึงรัชกาลที่ 8 พิมพ์โดยบริษัท โทมัส เดอ ลา รู กรุงลอนดอน",
      displayOrder: 5,
      coverImage: "/assets/items/siam-banknote-type1-1-baht-2465/01_front.webp",
      curatorialNote: null,
    },
    {
      slug: "foreign-banknotes",
      nameTh: "ธนบัตรต่างประเทศ",
      nameEn: "World Banknotes",
      description:
        "ธนบัตรเก่าจากภูมิภาคเอเชีย ยุโรป และอารยธรรมการค้าสากลที่มีคุณค่าทางประวัติศาสตร์การเงิน",
      displayOrder: 6,
      coverImage: null,
      curatorialNote:
        "รายการธนบัตรต่างประเทศอยู่ระหว่างการตรวจสอบสภาพกระดาษและบันทึกหมายเลขฉบับจริงก่อนเปิดจำหน่าย",
    },
    {
      slug: "rare-collectibles",
      nameTh: "ของสะสมหายาก",
      nameEn: "Rare Archival Specimens",
      description:
        "รายการวัตถุสะสมคัดสรรพิเศษที่มีความสำคัญทางประวัติศาสตร์และจำนวนจำกัดเพียงหนึ่งชิ้น",
      displayOrder: 7,
      coverImage: "/assets/items/siam-banknote-type3-rama7-5-baht-2477/01_front.webp",
      curatorialNote: null,
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        nameTh: cat.nameTh,
        nameEn: cat.nameEn,
        description: cat.description,
        displayOrder: cat.displayOrder,
        coverImage: cat.coverImage,
        curatorialNote: cat.curatorialNote,
      },
      create: cat,
    });
    categoryMap[cat.slug] = saved.id;
  }

  // 4. Load processed real-photo manifest
  const manifestPath = path.join(
    process.cwd(),
    "public",
    "assets",
    "items",
    "manifest.json"
  );
  const manifest: Record<string, ManifestItem> = JSON.parse(
    fs.readFileSync(manifestPath, "utf-8")
  );

  // 5. All 13 Verified Real Items (100% factual inscriptions & historical metadata; ZERO fake certificates)
  const productsData = [
    {
      catalogCode: "RK-CN-1911-001",
      slug: "qing-xuantong-3-silver-dollar-1911",
      nameTh: "เหรียญเงินราชวงศ์ชิง 1 ดอลลาร์ (ต้าชิงอิ๋นปี้) ปีเซวียนถ่งที่ 3",
      nameEn: "China Qing Dynasty Xuantong Year 3 Silver Dollar (1911)",
      subtitle: "大清銀幣 宣統三年 • ลายมังกรเมฆา 壹圓 ONE DOLLAR",
      categorySlug: "coins",
      yearBE: 2454,
      yearCE: 1911,
      eraLabel: "ปลายราชวงศ์ชิง (ค.ศ. 1911 / พ.ศ. 2454)",
      edition: "รุ่นมาตรฐานปีเซวียนถ่งที่ 3 (Xuantong Year 3)",
      makerOrMint: "โรงกษาปณ์กลางเทียนจิน (Tientsin Central Mint)",
      country: "จีน (ราชวงศ์ชิง)",
      material: "โลหะสีเงิน (สเปกมาตรฐานรุ่น เงิน .900 — แนะนำตรวจโลหะประกอบ)",
      dimensions: "เส้นผ่านศูนย์กลางมาตรฐานรุ่นประมาณ 39 มม.",
      weight: "น้ำหนักมาตรฐานรุ่นประมาณ 26.7 กรัม",
      serialNumber: null,
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "รายละเอียดลายมังกร เกล็ด หนวด และตัวอักษรจีน-แมนจูคมชัด มีคราบความเก่าธรรมชาติ (Patina) สม่ำเสมอตามขอบเหรียญ พิจารณาจากภาพถ่ายจริง",
      history:
        "เหรียญต้าชิงอิ๋นปี้ (大清銀幣) ปีเซวียนถ่งที่ 3 ออกใช้ในปี ค.ศ. 1911 (พ.ศ. 2454) ในรัชสมัยจักรพรรดิปูยี เพื่อปฏิรูประบบเงินตราของราชวงศ์ชิงให้เป็นมาตรฐานเดียวกันทั่วประเทศ แกะแม่พิมพ์โดย Luigi Giorgi หัวหน้าช่างแกะสลักชาวอิตาลีประจำโรงกษาปณ์เทียนจิน นับเป็นเหรียญมังกรรุ่นสุดท้ายของราชวงศ์ชิงก่อนการปฏิวัติซินไฮ่ในปลายปีเดียวกัน",
      provenanceNote:
        "เก็บรักษาในตลับสะสมส่วนบุคคล (ถาดกำมะหยี่สีแดงตามภาพถ่ายจริง) ยังไม่มีใบรับรองจากสถาบันตรวจเกรดภายนอก (เช่น NGC/PCGS) แนบมาพร้อมวัตถุ ผู้ซื้อสามารถตรวจสอบภาพขยายความละเอียดสูงและนัดตรวจสภาพจริงก่อนรับมอบ",
      priceThb: 18500,
      stock: 1,
      isFeatured: true,
      isNewArrival: true,
      isHeroShowcase: true,
      heroOrder: 1,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-CN-1927-002",
      slug: "roc-sun-yat-sen-memento-dollar-1927",
      nameTh: "เหรียญเงินสาธารณรัฐจีน ที่ระลึกสถาปนาประเทศ (ดร.ซุน ยัตเซ็น)",
      nameEn: "Republic of China Sun Yat-sen Memento Silver Dollar (1927)",
      subtitle: "中華民國 開國紀念幣 • MEMENTO BIRTH OF REPUBLIC OF CHINA (รุ่นดาว 6 แฉก)",
      categorySlug: "coins",
      yearBE: 2470,
      yearCE: 1927,
      eraLabel: "สาธารณรัฐจีน (ค.ศ. 1927 / พ.ศ. 2470)",
      edition: "รุ่นดาวหกแฉก (Six-Pointed Stars / Memento Dollar)",
      makerOrMint: "โรงกษาปณ์สาธารณรัฐจีน (หนานจิง / เทียนจิน)",
      country: "จีน (สาธารณรัฐจีน)",
      material: "โลหะสีเงิน (สเปกมาตรฐานรุ่น เงิน .890)",
      dimensions: "เส้นผ่านศูนย์กลางมาตรฐานรุ่นประมาณ 39 มม.",
      weight: "น้ำหนักมาตรฐานรุ่นประมาณ 26.7 กรัม",
      serialNumber: null,
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "พระฉายาลักษณ์ดร.ซุน ยัตเซ็น และช่อรวงข้าวด้านหลังชัดเจน ขอบเฟืองและอักษรภาษาอังกฤษ MEMENTO BIRTH OF REPUBLIC OF CHINA สมบูรณ์",
      history:
        "เหรียญที่ระลึกการสถาปนาสาธารณรัฐจีน (開國紀念幣) ประดับภาพด้านข้างของ ดร.ซุน ยัตเซ็น เดิมผลิตขึ้นครั้งแรกในปี ค.ศ. 1912 และกลับมาผลิตในปริมาณมากในปี ค.ศ. 1927 ด้วยรูปแบบดาวหกแฉกสองข้างเหนืออักษร MEMENTO เพื่อใช้เป็นเหรียญเงินมาตรฐานหมุนเวียนแทนเหรียญหยวนซื่อไข่",
      provenanceNote:
        "เก็บรักษาในชุดสะสมส่วนบุคคล ยังไม่มีใบรับรองจากสถาบันเกรดภายนอกแนบ สามารถขอภาพถ่ายเพิ่มหรือตรวจสอบรายละเอียดพื้นผิวผ่านระบบซูมบนเว็บไซต์",
      priceThb: 9800,
      stock: 1,
      isFeatured: true,
      isNewArrival: true,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-GB-1901-003",
      slug: "british-trade-dollar-1901",
      nameTh: "เหรียญเงินการค้าอังกฤษ บริแทนเนีย (British Trade Dollar) ค.ศ. 1901",
      nameEn: "British Trade Dollar Standing Britannia Silver Coin (1901)",
      subtitle: "ONE DOLLAR • เทพีบริแทนเนียถือตรีศูลและโล่ยูเนียนแจ็ก ปี 1901",
      categorySlug: "coins",
      yearBE: 2444,
      yearCE: 1901,
      eraLabel: "ยุคการค้าเอเชียตะวันออก (ค.ศ. 1901 / พ.ศ. 2444)",
      edition: "ปี ค.ศ. 1901",
      makerOrMint: "โรงกษาปณ์อินเดียภายใต้จักรวรรดิอังกฤษ (Bombay / Calcutta Mint)",
      country: "สหราชอาณาจักร (การค้าตะวันออกไกล)",
      material: "โลหะสีเงิน (สเปกมาตรฐานรุ่น เงิน .900)",
      dimensions: "เส้นผ่านศูนย์กลางมาตรฐานรุ่นประมาณ 39 มม.",
      weight: "น้ำหนักมาตรฐานรุ่นประมาณ 26.96 กรัม",
      serialNumber: null,
      conditionGrade: ConditionGrade.VERY_FINE,
      conditionNote:
        "ผิวเหรียญมีร่องรอยการหมุนเวียนและโทนเงินเก่าตามกาลเวลา ปี ค.ศ. 1901 ด้านล่างองค์เทพีบริแทนเนียและลวดลายอักษรจีน-ยาวีด้านหลังมองเห็นชัดเจน",
      history:
        "British Trade Dollar ออกใช้ระหว่าง ค.ศ. 1895–1935 เพื่อรองรับการค้าทางทะเลในฮ่องกง ช่องแคบมะละกา และเอเชียตะวันออกเฉียงใต้ ออกแบบโดย George William de Saulles ด้านหน้าเป็นรูปเทพีบริแทนเนียยืนถือตรีศูลและโล่เบื้องหน้าเรือสำเภา ด้านหลังแสดงมูลค่า 1 ดอลลาร์ในอักษรจีน (壹圓) และอักษรยาวีมลายูในกรอบลายกนก",
      provenanceNote:
        "จัดเก็บในชุดสะสมส่วนบุคคล ยังไม่มีใบรับรองสถาบันเกรดภายนอกแนบ รายละเอียดทั้งหมดอ้างอิงจากภาพถ่ายวัตถุจริง",
      priceThb: 7500,
      stock: 1,
      isFeatured: true,
      isNewArrival: false,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-JP-1896-004",
      slug: "japan-meiji-29-one-yen-1896",
      nameTh: "เหรียญเงินญี่ปุ่น 1 เยน ลายมังกร สมัยเมจิ ปีที่ 29 (ค.ศ. 1896)",
      nameEn: "Empire of Japan Meiji Year 29 Silver 1 Yen Dragon Coin (1896)",
      subtitle: "大日本 明治二十九年 • 416 ONE YEN 900",
      categorySlug: "coins",
      yearBE: 2439,
      yearCE: 1896,
      eraLabel: "ยุคเมจิ จักรวรรดิญี่ปุ่น (ค.ศ. 1896 / พ.ศ. 2439)",
      edition: "เมจิ ปีที่ 29 (明治二十九年)",
      makerOrMint: "โรงกษาปณ์โอซาก้า (Osaka Mint, Japan)",
      country: "ญี่ปุ่น",
      material: "โลหะสีเงิน (416 เกรน เงินบริสุทธิ์ .900 ตามอักษรบนเหรียญ)",
      dimensions: "เส้นผ่านศูนย์กลางมาตรฐานรุ่นประมาณ 38.1 มม.",
      weight: "น้ำหนักมาตรฐานรุ่นประมาณ 26.96 กรัม",
      serialNumber: null,
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "มีคราบออกซิเดชันสีทองน้ำตาล (Natural Toning) เด่นชัดทั้งสองด้าน ลวดลายมังกร ช่อดอกเบญจมาศ และอักษร 一圓 คมชัด",
      history:
        "เหรียญเงิน 1 เยนสมัยเมจิ (明治銀貨) ผลิตขึ้นตามพระราชบัญญัติเงินตราใหม่ของญี่ปุ่นเพื่อเทียบมาตรฐานเดียวกับเหรียญการค้าเม็กซิโกและดอลลาร์การค้าสากล ด้านหน้าประดับมังกรญี่ปุ่นล้อมด้วยอักษร 大日本 明治二十九年 และสเปก 416 • ONE YEN • 900 ด้านหลังเป็นอักษร 一圓 ล้อมช่อเพาโลเนียและตราเบญจมาศ 16 กลีบ",
      provenanceNote:
        "ชุดสะสมส่วนบุคคล ยังไม่มีใบรับรองสถาบันเกรดภายนอกแนบ สามารถใช้เครื่องมือซูมเพื่อพิจารณาคราบโทนสีและรายละเอียดเกล็ดมังกรจากภาพถ่ายจริง",
      priceThb: 8900,
      stock: 1,
      isFeatured: true,
      isNewArrival: true,
      isHeroShowcase: true,
      heroOrder: 3,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-IC-1931-005",
      slug: "french-indochina-1-piastre-1931",
      nameTh: "เหรียญเงินอินโดจีนฝรั่งเศส 1 เปียสตร์ (มารียานน์) ค.ศ. 1931",
      nameEn: "French Indochina 1 Piastre Silver Coin Marianne (1931)",
      subtitle: "RÉPUBLIQUE FRANÇAISE • INDO-CHINE FRANÇAISE 1 PIASTRE 1931",
      categorySlug: "coins",
      yearBE: 2474,
      yearCE: 1931,
      eraLabel: "อินโดจีนฝรั่งเศส (ค.ศ. 1931 / พ.ศ. 2474)",
      edition: "ปี ค.ศ. 1931 (แบบมารียานน์ — ช่างแกะสลัก Émile Lindauer)",
      makerOrMint: "โรงกษาปณ์ปารีส (Monnaie de Paris)",
      country: "อินโดจีนฝรั่งเศส",
      material: "โลหะสีเงิน (สเปกมาตรฐานรุ่น เงิน .900)",
      dimensions: "เส้นผ่านศูนย์กลางมาตรฐานรุ่นประมาณ 35 มม.",
      weight: "น้ำหนักมาตรฐานรุ่นประมาณ 20 กรัม",
      serialNumber: null,
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "ภาพหันข้างของเทพีมารียานน์ประดับช่อมะกอกและลายเซ็นช่าง EM. LINDAUER ชัดเจน ด้านหลังอักษร 1 PIASTRE 1931 และลวดลายรวงข้าวคมสมบูรณ์",
      history:
        "เหรียญ 1 เปียสตร์อินโดจีนฝรั่งเศส ปี ค.ศ. 1931 เป็นรุ่นเดียวที่ผลิตในรูปแบบภาพมารียานน์ (Marianne) ผลงานออกแบบของ Émile Lindauer โดยปรับลดน้ำหนักลงเหลือ 20 กรัมตามการปฏิรูปมาตรฐานทองคำของอินโดจีนฝรั่งเศส มีความเชื่อมโยงทางประวัติศาสตร์การค้าชายแดนกับสยามอย่างใกล้ชิด",
      provenanceNote:
        "เก็บรักษาในชุดสะสมส่วนบุคคล ยังไม่มีใบรับรองภายนอกแนบ แสดงภาพถ่ายด้านหน้า-หลังของเหรียญจริงทุกมุม",
      priceThb: 4800,
      stock: 1,
      isFeatured: false,
      isNewArrival: false,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-MX-1896-006",
      slug: "mexico-8-reales-1896-mo-am",
      nameTh: "เหรียญเงินเม็กซิโก 8 เรอัล (Cap & Rays) ค.ศ. 1896 โรงกษาปณ์ Mo AM",
      nameEn: "Republic of Mexico 8 Reales Silver Coin 1896 Mo AM",
      subtitle: "REPÚBLICA MEXICANA • 8R Mo 1896 A M 10Ds 20Gs (เหรียญนกอินทรีเม็กซิโก)",
      categorySlug: "coins",
      yearBE: 2439,
      yearCE: 1896,
      eraLabel: "สาธารณรัฐเม็กซิโก (ค.ศ. 1896 / พ.ศ. 2439)",
      edition: "8 Reales ปี 1896 โรงกษาปณ์เม็กซิโกซิตี้ (Mo) ผู้ตรวจโลหะ AM",
      makerOrMint: "โรงกษาปณ์เม็กซิโกซิตี้ (Casa de Moneda de México — Mo)",
      country: "เม็กซิโก",
      material: "โลหะสีเงิน (10 Dineros 20 Granos = เงินบริสุทธิ์ .9027)",
      dimensions: "เส้นผ่านศูนย์กลางมาตรฐานรุ่นประมาณ 39 มม.",
      weight: "น้ำหนักมาตรฐานรุ่นประมาณ 27.07 กรัม",
      serialNumber: null,
      conditionGrade: ConditionGrade.VERY_FINE,
      conditionNote:
        "ตรานกอินทรีคาบงูบนต้นกระบองเพชรด้านหน้าและหมวกเสรีภาพเปล่งรัศมี (LIBERTAD) ด้านหลังชัดเจน อ่านอักษร 8R Mo 1896 A M 10Ds 20Gs ได้ครบถ้วน",
      history:
        "เหรียญเงินเม็กซิโก 8 เรอัล หรือที่นักสะสมชาวไทยสมัยก่อนเรียกว่า 'เหรียญนก' หรือ 'เหรียญแปดเหลี่ยม/เหรียญเม็กซิกัน' เป็นสกุลเงินการค้าหลักของโลกในคริสต์ศตวรรษที่ 19 และถูกใช้อย่างแพร่หลายในสยามสมัยรัชกาลที่ 4–5 ก่อนการสถาปนาระบบเหรียญกษาปณ์สมัยใหม่อย่างสมบูรณ์ เหรียญชิ้นนี้ผลิตที่โรงกษาปณ์เม็กซิโกซิตี้ (Mo) ในปี ค.ศ. 1896 ภายใต้ผู้ตรวจโลหะ A.M.",
      provenanceNote:
        "เก็บรักษาในชุดสะสมส่วนบุคคล ยังไม่มีใบรับรองสถาบันเกรดภายนอกแนบ",
      priceThb: 5600,
      stock: 1,
      isFeatured: false,
      isNewArrival: false,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-TH-2543-007",
      slug: "rama-ix-50th-royal-wedding-2543",
      nameTh: "เหรียญที่ระลึก ราชาภิเษกสมรส ครบ 50 ปี (28 เมษายน พ.ศ. 2543)",
      nameEn: "King Rama IX & Queen Sirikit 50th Royal Wedding Anniversary Medal (B.E. 2543)",
      subtitle: "พระปรมาภิไธยย่อ ภปร และพระนามาภิไธยย่อ สก • ๒๘ เมษายน พ.ศ. ๒๕๔๓",
      categorySlug: "commemorative-coins",
      yearBE: 2543,
      yearCE: 2000,
      eraLabel: "รัชกาลที่ 9 (พ.ศ. 2543 / ค.ศ. 2000)",
      edition: "วโรกาสราชาภิเษกสมรสครบ 50 ปี (28 เมษายน 2543)",
      makerOrMint: "กองกษาปณ์ กรมธนารักษ์",
      country: "ประเทศไทย",
      material: "โลหะสีเงิน (บรรจุในตลับอะคริลิกพร้อมขอบรองเดิม)",
      dimensions: "จัดเก็บในตลับอะคริลิกป้องกันผิว",
      weight: "ตามมาตรฐานรุ่นที่ระลึก (บรรจุในตลับ)",
      serialNumber: null,
      conditionGrade: ConditionGrade.MINT_UNC,
      conditionNote:
        "สภาพเดิมในตลับใส ผิวเหรียญสะอาด รายละเอียดพระบรมรูปคู่และพระปรมาภิไธยย่อ ภปร–สก ด้านหลังคมชัด ไม่ผ่านการใช้งาน",
      history:
        "จัดสร้างขึ้นเนื่องในมหามงคลวโรกาสพระราชพิธีราชาภิเษกสมรสครบ 50 ปี ของพระบาทสมเด็จพระบรมชนกาธิเบศร มหาภูมิพลอดุลยเดชมหาราช บรมนาถบพิตร และสมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง เมื่อวันที่ 28 เมษายน พ.ศ. 2543",
      provenanceNote:
        "เก็บรักษาในตลับอะคริลิกและกล่องกำมะหยี่ตามภาพถ่ายจริง ยังไม่มีใบรับรองสถาบันเกรดภายนอกแนบ",
      priceThb: 4500,
      stock: 1,
      isFeatured: true,
      isNewArrival: false,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-TH-2543-008",
      slug: "rama-ix-50th-coronation-2543",
      nameTh: "เหรียญที่ระลึก 50 ปี บรมราชาภิเษก รัชกาลที่ 9 (5 พฤษภาคม พ.ศ. 2543)",
      nameEn: "King Rama IX 50th Coronation Anniversary Commemorative Medal (B.E. 2543)",
      subtitle: "เราจะครองแผ่นดินโดยธรรม เพื่อประโยชน์สุขแห่งมหาชนชาวสยาม • ๕ พฤษภาคม ๒๕๔๓",
      categorySlug: "commemorative-coins",
      yearBE: 2543,
      yearCE: 2000,
      eraLabel: "รัชกาลที่ 9 (พ.ศ. 2543 / ค.ศ. 2000)",
      edition: "วโรกาสครบ 50 ปี พระราชพิธีบรมราชาภิเษก",
      makerOrMint: "กรมธนารักษ์ / หน่วยงานจัดสร้าง พ.ศ. 2543",
      country: "ประเทศไทย",
      material: "โลหะสีเงิน (บรรจุในตลับอะคริลิก)",
      dimensions: "จัดเก็บในตลับอะคริลิกพร้อมขอบรอง",
      weight: "ตามมาตรฐานรุ่นที่ระลึก (บรรจุในตลับ)",
      serialNumber: null,
      conditionGrade: ConditionGrade.MINT_UNC,
      conditionNote:
        "สภาพเดิมในตลับ ไม่ผ่านการใช้งาน จารึกพระปฐมบรมราชโองการด้านหน้าและข้อความ ๕๐ ปี บรมราชาภิเษก ๕ พฤษภาคม ๒๕๔๓ ทรงพระเจริญ ด้านหลังคมชัดสมบูรณ์",
      history:
        "จัดสร้างเป็นที่ระลึกเนื่องในโอกาสครบ 50 ปีแห่งพระราชพิธีบรมราชาภิเษก วันที่ 5 พฤษภาคม พ.ศ. 2543 ด้านหน้าเชิญพระบรมสาทิสลักษณ์พระบาทสมเด็จพระเจ้าอยู่หัว รัชกาลที่ 9 พร้อมจารึกพระปฐมบรมราชโองการ 'เราจะครองแผ่นดินโดยธรรม เพื่อประโยชน์สุขแห่งมหาชนชาวสยาม'",
      provenanceNote:
        "เก็บรักษาในตลับและกล่องเดิมตามภาพถ่ายจริง ยังไม่มีใบรับรองภายนอกแนบ",
      priceThb: 4200,
      stock: 1,
      isFeatured: false,
      isNewArrival: true,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_SILVER,
    },
    {
      catalogCode: "RK-TH-2543-009",
      slug: "revenue-department-85th-anniversary-2543",
      nameTh: "เหรียญที่ระลึก ครบ 85 ปี วันสถาปนากรมสรรพากร กระทรวงการคลัง (2 กันยายน 2543)",
      nameEn: "85th Anniversary of the Revenue Department Ministry of Finance Bronze Medal (B.E. 2543)",
      subtitle: "เนื้อทองแดง • ตอกโค้ดด้านหลัง • ๒ กันยายน ๒๕๔๓",
      categorySlug: "commemorative-coins",
      yearBE: 2543,
      yearCE: 2000,
      eraLabel: "รัชกาลที่ 9 (พ.ศ. 2543 / ค.ศ. 2000)",
      edition: "ครบ 85 ปี วันสถาปนากรมสรรพากร กระทรวงการคลัง",
      makerOrMint: "กรมสรรพากร กระทรวงการคลัง",
      country: "ประเทศไทย",
      material: "เนื้อทองแดง (Bronze/Copper) บรรจุตลับอะคริลิก",
      dimensions: "จัดเก็บในตลับอะคริลิกใส",
      weight: "ตามมาตรฐานรุ่นที่ระลึกเนื้อทองแดง",
      serialNumber: "ตอกโค้ดกำกับด้านล่าง (ตามภาพถ่ายด้านหลัง)",
      conditionGrade: ConditionGrade.MINT_UNC,
      conditionNote:
        "ผิวทองแดงเดิมงดงาม บรรจุในตลับใส ด้านหลังประดิษฐานตราพระอุเทนและข้อความ 'ครบ ๘๕ ปี วันสถาปนากรมสรรพากร กระทรวงการคลัง ๒ กันยายน ๒๕๔๓' พร้อมโค้ดตอกชัดเจน",
      history:
        "จัดสร้างขึ้นเมื่อวันที่ 2 กันยายน พ.ศ. 2543 ในโอกาสวันสถาปนากรมสรรพากร กระทรวงการคลัง ครบ 85 ปี ด้านหน้าอัญเชิญพระบรมรูปพระบาทสมเด็จพระเจ้าอยู่หัว รัชกาลที่ 9 ด้านหลังประดับตราสัญลักษณ์พระอุเทนประจำกรมสรรพากร",
      provenanceNote:
        "เก็บรักษาในตลับอะคริลิกตามภาพถ่ายจริง ยังไม่มีใบรับรองภายนอกแนบ",
      priceThb: 2900,
      stock: 1,
      isFeatured: false,
      isNewArrival: false,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.COIN_BRONZE,
    },
    {
      catalogCode: "RK-BN-2465-010",
      slug: "siam-banknote-type1-1-baht-2465",
      nameTh: "ธนบัตรรัฐบาลสยาม แบบ 1 ชนิดราคา 1 บาท (One Tical) ลงวันที่ 20 ธันวาคม พ.ศ. 2465",
      nameEn: "Government of Siam Type 1 One Tical Banknote (20th December 1922)",
      subtitle: "ธนบัตรหน้าเดียว (Uniface) • หมายเลข V/8 50238 • ลายพระนาม กิติยากรวรลักษณ์",
      categorySlug: "thai-banknotes",
      yearBE: 2465,
      yearCE: 1922,
      eraLabel: "รัชกาลที่ 6 (พ.ศ. 2465 / ค.ศ. 1922)",
      edition: "ธนบัตรแบบ 1 ชนิดราคา 1 บาท (พิมพ์หน้าเดียว — Uniface)",
      makerOrMint: "บริษัท โทมัส เดอ ลา รู จำกัด (Thomas De La Rue & Co., London)",
      country: "ประเทศไทย (ราชอาณาจักรสยาม)",
      material: "กระดาษฝ้ายพิมพ์ธนบัตรแบบโบราณ (เก็บในซองพลาสติกใส)",
      dimensions: "ขนาดมาตรฐานธนบัตรแบบ 1 ชนิด 1 บาท (ประมาณ 148 × 89 มม.)",
      weight: null,
      serialNumber: "V/8 50238 (๕๐๒๓๘)",
      conditionGrade: ConditionGrade.VERY_FINE,
      conditionNote:
        "เนื้อกระดาษครบสมบูรณ์ ลายน้ำและลวดลายเฟืองสีเขียวอมเทาคมชัด ตัวเลขหมวด V/8 50238 วันที่ 20th December 1922 / ๒๐ ธันวาคม ๒๔๖๕ และลายเซ็นเสนาบดีกระทรวงพระคลังอ่านชัดเจน",
      history:
        "ธนบัตรรัฐบาลสยาม แบบ 1 เป็นธนบัตรรุ่นแรกของประเทศไทย เริ่มประกาศใช้ตั้งแต่ พ.ศ. 2445 พิมพ์เพียงด้านเดียว (Uniface) ด้วยเครื่องพิมพ์จากบริษัท โทมัส เดอ ลา รู กรุงลอนดอน ฉบับนี้ลงวันที่ 20 ธันวาคม พ.ศ. 2465 (ค.ศ. 1922) ในรัชสมัยพระบาทสมเด็จพระมงกุฎเกล้าเจ้าอยู่หัว รัชกาลที่ 6 มีลายพระนาม พระเจ้าบรมวงศ์เธอ กรมพระจันทบุรีนฤนาถ (กิติยากรวรลักษณ์) เสนาบดีกระทรวงพระคลังมหาสมบัติ",
      provenanceNote:
        "เก็บรักษาในซองสะสมแบบใส หมายเลขฉบับจริง V/8 50238 ตรงตามภาพถ่ายทุกมุม ยังไม่มีใบรับรองเกรดจากสถาบันภายนอก (เช่น PMG) แนบมาด้วย",
      priceThb: 14500,
      stock: 1,
      isFeatured: true,
      isNewArrival: true,
      isHeroShowcase: true,
      heroOrder: 2,
      artifactType3D: ArtifactType3D.BANKNOTE,
    },
    {
      catalogCode: "RK-BN-2474-011",
      slug: "siam-banknote-type2-5-baht-2474",
      nameTh: "ธนบัตรรัฐบาลสยาม แบบ 2 ชนิดราคา 5 บาท ลงวันที่ 1 ธันวาคม พ.ศ. 2474",
      nameEn: "Government of Siam Type 2 Five Baht Banknote (1st December 1931)",
      subtitle: "หลังภาพพระราชพิธีจรดพระนังคัลแรกนาขวัญ • หมายเลข S/1 11751 • ลายเซ็น ศุภโยคเกษม",
      categorySlug: "thai-banknotes",
      yearBE: 2474,
      yearCE: 1931,
      eraLabel: "รัชกาลที่ 7 (พ.ศ. 2474 / ค.ศ. 1931)",
      edition: "ธนบัตรแบบ 2 รุ่น 2 ชนิดราคา 5 บาท",
      makerOrMint: "บริษัท โทมัส เดอ ลา รู จำกัด (Thomas De La Rue & Co., London)",
      country: "ประเทศไทย (ราชอาณาจักรสยาม)",
      material: "กระดาษพิมพ์ธนบัตรแบบ 2 หน้า (เก็บในซองใส)",
      dimensions: "ขนาดมาตรฐานธนบัตรแบบ 2 ชนิด 5 บาท (ประมาณ 145 × 82 มม.)",
      weight: null,
      serialNumber: "S/1 11751 (ส/๑ ๑๑๗๕๑)",
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "สีม่วง-เขียวสดคมชัด ทั้งด้านหน้าที่มีตราครุฑและช้างสามเศียร และด้านหลังภาพพระราชพิธีจรดพระนังคัลแรกนาขวัญ หมายเลข S/1 11751 วันที่ 1st December 1931 และลายเซ็นเสนาบดีกระทรวงพระคลัง 'ศุภโยคเกษม' ชัดเจน",
      history:
        "ธนบัตรแบบ 2 เป็นธนบัตรชุดแรกของไทยที่พิมพ์ลวดลายทั้งสองด้าน เพื่อป้องกันการปลอมแปลง ด้านหลังชนิดราคา 5 บาทประดับภาพพระราชพิธีจรดพระนังคัลแรกนาขวัญอันเป็นเอกลักษณ์ ฉบับนี้ลงวันที่ 1 ธันวาคม พ.ศ. 2474 (ค.ศ. 1931) ในรัชกาลที่ 7 ลงนามโดยพระวรวงศ์เธอ พระองค์เจ้าศุภโยคเกษม เสนาบดีกระทรวงพระคลังมหาสมบัติ",
      provenanceNote:
        "เก็บรักษาในซองสะสมส่วนบุคคล หมายเลขฉบับจริง S/1 11751 (ส/๑ ๑๑๗๕๑) ยังไม่มีใบรับรอง PMG แนบ สามารถตรวจพิจารณาภาพขยายหน้า-หลังได้ครบถ้วน",
      priceThb: 19500,
      stock: 1,
      isFeatured: true,
      isNewArrival: true,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.BANKNOTE,
    },
    {
      catalogCode: "RK-BN-2477-012",
      slug: "siam-banknote-type3-rama7-5-baht-2477",
      nameTh: "ธนบัตรรัฐบาลสยาม แบบ 3 รุ่น 1 (รัชกาลที่ 7) ชนิดราคา 5 บาท พ.ศ. 2477",
      nameEn: "Government of Siam Type 3 Series 1 King Rama VII 5 Baht Banknote (15th July 1934)",
      subtitle: "หลังภาพพระสมุทรเจดีย์ • หมายเลข K/8 70945 • ลายเซ็น เจ้าพระยาศรีธรรมาธิเบศ",
      categorySlug: "rare-collectibles",
      yearBE: 2477,
      yearCE: 1934,
      eraLabel: "รัชกาลที่ 7 (พ.ศ. 2477 / ค.ศ. 1934)",
      edition: "ธนบัตรแบบ 3 รุ่น 1 (พระบรมฉายาสาทิสลักษณ์ ร.7) ชนิด 5 บาท",
      makerOrMint: "บริษัท โทมัส เดอ ลา รู จำกัด (Thomas De La Rue & Co., London)",
      country: "ประเทศไทย (ราชอาณาจักรสยาม)",
      material: "กระดาษพิมพ์ธนบัตรแบบ 2 หน้าพร้อมลายน้ำ (เก็บในซองใส)",
      dimensions: "ขนาดมาตรฐานธนบัตรแบบ 3 ชนิด 5 บาท (ประมาณ 145 × 82 มม.)",
      weight: null,
      serialNumber: "K/8 70945 (๗๐๙๔๕)",
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "พระบรมฉายาสาทิสลักษณ์รัชกาลที่ 7 ด้านหน้าและภาพพระสมุทรเจดีย์ด้านหลังคมชัดสีสันดี หมายเลขสีแดง K/8 70945 วันที่ 15th July, 1934 / ๑๕ กรกฎาคม ๒๔๗๗ และลายเซ็น 'เจ้าพระยาศรีธรรมาธิเบศ' อ่านชัดเจน",
      history:
        "ธนบัตรรัฐบาลสยาม แบบ 3 เป็นธนบัตรชุดแรกของไทยที่เชิญพระบรมฉายาสาทิสลักษณ์พระมหากษัตริย์ลงพิมพ์บนธนบัตร โดยรุ่นที่ 1 เชิญพระบรมฉายาสาทิสลักษณ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว (รัชกาลที่ 7) และมีระยะเวลาหมุนเวียนสั้นก่อนทรงสละราชสมบัติในเดือนมีนาคม พ.ศ. 2477 (ค.ศ. 1935) จึงเป็นที่ต้องการสูงในหมู่นักสะสม ฉบับนี้ลงวันที่ 15 กรกฎาคม พ.ศ. 2477 ลงนามโดยเจ้าพระยาศรีธรรมาธิเบศ รัฐมนตรีว่าการกระทรวงการคลัง",
      provenanceNote:
        "เก็บรักษาในซองสะสมส่วนบุคคล หมายเลขฉบับจริง K/8 70945 ตรงตามภาพถ่ายจริงทุกประการ ยังไม่มีใบรับรองเกรดจากสถาบันภายนอกแนบ",
      priceThb: 28000,
      stock: 1,
      isFeatured: true,
      isNewArrival: true,
      isHeroShowcase: true,
      heroOrder: 4,
      artifactType3D: ArtifactType3D.BANKNOTE,
    },
    {
      catalogCode: "RK-BN-2479-013",
      slug: "siam-banknote-type3-rama8-5-baht-2479",
      nameTh: "ธนบัตรรัฐบาลสยาม แบบ 3 รุ่น 2 (รัชกาลที่ 8 ทรงพระเยาว์) ชนิดราคา 5 บาท พ.ศ. 2479",
      nameEn: "Government of Siam Type 3 Series 2 King Rama VIII 5 Baht Banknote (1st May 1936)",
      subtitle: "หลังภาพพระสมุทรเจดีย์ • หมายเลข K/29 93086 • ลายเซ็น ไชยยศสมบัติ",
      categorySlug: "thai-banknotes",
      yearBE: 2479,
      yearCE: 1936,
      eraLabel: "รัชกาลที่ 8 (พ.ศ. 2479 / ค.ศ. 1936)",
      edition: "ธนบัตรแบบ 3 รุ่น 2 (พระบรมฉายาสาทิสลักษณ์ ร.8 ทรงพระเยาว์) ชนิด 5 บาท",
      makerOrMint: "บริษัท โทมัส เดอ ลา รู จำกัด (Thomas De La Rue & Co., London)",
      country: "ประเทศไทย (ราชอาณาจักรสยาม)",
      material: "กระดาษพิมพ์ธนบัตรแบบ 2 หน้าพร้อมลายน้ำ (เก็บในซองใส)",
      dimensions: "ขนาดมาตรฐานธนบัตรแบบ 3 ชนิด 5 บาท (ประมาณ 145 × 82 มม.)",
      weight: null,
      serialNumber: "K/29 93086 (๒๙ ๙๓๐๘๖)",
      conditionGrade: ConditionGrade.EXTREMELY_FINE,
      conditionNote:
        "สภาพกระดาษแข็งแรง ลวดลายพิมพ์ด้านหน้า-หลังคมชัด หมายเลขสีแดง K/29 93086 วันที่ 1st May, 1936 / ๑ พฤษภาคม ๒๔๗๙ และลายเซ็น 'ไชยยศสมบัติ' รัฐมนตรีว่าการกระทรวงการคลังชัดเจน",
      history:
        "ธนบัตรแบบ 3 รุ่น 2 เชิญพระบรมฉายาสาทิสลักษณ์พระบาทสมเด็จพระปรเมนทรมหาอานันทมหิดล (รัชกาลที่ 8) ขณะทรงพระเยาว์ แทนรุ่นแรกโดยยังคงองค์ประกอบลวดลายพระสมุทรเจดีย์และเรือใบด้านหลัง พิมพ์โดยบริษัท โทมัส เดอ ลา รู กรุงลอนดอน ฉบับนี้ลงวันที่ 1 พฤษภาคม พ.ศ. 2479 (ค.ศ. 1936) ลงนามโดยพระยาไชยยศสมบัติ รัฐมนตรีว่าการกระทรวงการคลัง",
      provenanceNote:
        "เก็บรักษาในซองสะสมส่วนบุคคล หมายเลขฉบับจริง K/29 93086 ตรงตามภาพถ่ายจริง ยังไม่มีใบรับรองสถาบันภายนอกแนบ",
      priceThb: 22500,
      stock: 1,
      isFeatured: true,
      isNewArrival: false,
      isHeroShowcase: false,
      heroOrder: 0,
      artifactType3D: ArtifactType3D.BANKNOTE,
    },
  ];

  // Map curated 5-item showcase presentation & domain metadata per verified item
  const showcaseExtras: Record<
    string,
    {
      isHeroShowcase: boolean;
      heroOrder: number;
      showcaseTheme: ShowcaseTheme;
      showcaseScale: number;
      showcaseOffsetY: number;
      showcaseHeadlineTh: string;
      showcaseSubwordTh: string;
      showcaseHeadlineEn: string;
      showcaseSubwordEn: string;
      denomination?: string;
      signatures?: string;
    }
  > = {
    "qing-xuantong-3-silver-dollar-1911": {
      isHeroShowcase: true,
      heroOrder: 1,
      showcaseTheme: ShowcaseTheme.SILVER_COIN,
      showcaseScale: 1.0,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "เรื่องราว",
      showcaseSubwordTh: "ผ่านเหรียญ",
      showcaseHeadlineEn: "Historic",
      showcaseSubwordEn: "Coins",
      denomination: "1 ดอลลาร์ (壹圓 ONE DOLLAR)",
    },
    "siam-banknote-type1-1-baht-2465": {
      isHeroShowcase: true,
      heroOrder: 2,
      showcaseTheme: ShowcaseTheme.ANTIQUE_BANKNOTE,
      showcaseScale: 1.08,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "ประวัติศาสตร์",
      showcaseSubwordTh: "บนธนบัตร",
      showcaseHeadlineEn: "Timeless",
      showcaseSubwordEn: "Currency",
      denomination: "หนึ่งบาท (ONE TICAL)",
      signatures: "กิติยากรวรลักษณ์ (เสนาบดีกระทรวงพระคลัง)",
    },
    "revenue-department-85th-anniversary-2543": {
      isHeroShowcase: true,
      heroOrder: 3,
      showcaseTheme: ShowcaseTheme.BRONZE_COIN,
      showcaseScale: 0.96,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "คุณค่า",
      showcaseSubwordTh: "เหนือกาลเวลา",
      showcaseHeadlineEn: "Beyond",
      showcaseSubwordEn: "Time",
      denomination: "เหรียญที่ระลึกเนื้อทองแดง",
    },
    "siam-banknote-type3-rama7-5-baht-2477": {
      isHeroShowcase: true,
      heroOrder: 4,
      showcaseTheme: ShowcaseTheme.ANTIQUE_BANKNOTE,
      showcaseScale: 1.08,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "มรดก",
      showcaseSubwordTh: "แห่งกาลเวลา",
      showcaseHeadlineEn: "Heritage",
      showcaseSubwordEn: "Collection",
      denomination: "ห้าบาท (5 BAHT)",
      signatures: "เจ้าพระยาศรีธรรมาธิเบศ (รัฐมนตรีว่าการกระทรวงการคลัง)",
    },
    "japan-meiji-29-one-yen-1896": {
      isHeroShowcase: true,
      heroOrder: 5,
      showcaseTheme: ShowcaseTheme.SILVER_COIN,
      showcaseScale: 1.0,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "อารยธรรม",
      showcaseSubwordTh: "แห่งโลหะเงิน",
      showcaseHeadlineEn: "Silver",
      showcaseSubwordEn: "Archive",
      denomination: "1 เยน (一圓 ONE YEN)",
    },
    "siam-banknote-type2-5-baht-2474": {
      isHeroShowcase: false,
      heroOrder: 0,
      showcaseTheme: ShowcaseTheme.ANTIQUE_BANKNOTE,
      showcaseScale: 1.06,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "ประวัติศาสตร์",
      showcaseSubwordTh: "บนธนบัตร",
      showcaseHeadlineEn: "Timeless",
      showcaseSubwordEn: "Currency",
      denomination: "ห้าบาท (5 BAHT)",
      signatures: "ศุภโยคเกษม (เสนาบดีกระทรวงพระคลัง)",
    },
    "siam-banknote-type3-rama8-5-baht-2479": {
      isHeroShowcase: false,
      heroOrder: 0,
      showcaseTheme: ShowcaseTheme.ANTIQUE_BANKNOTE,
      showcaseScale: 1.06,
      showcaseOffsetY: 0,
      showcaseHeadlineTh: "มรดก",
      showcaseSubwordTh: "แห่งกาลเวลา",
      showcaseHeadlineEn: "Heritage",
      showcaseSubwordEn: "Collection",
      denomination: "ห้าบาท (5 BAHT)",
      signatures: "ไชยยศสมบัติ (รัฐมนตรีว่าการกระทรวงการคลัง)",
    },
  };

  for (const p of productsData) {
    const asset = manifest[p.slug];
    if (!asset) {
      throw new Error(`Missing manifest entry for ${p.slug}`);
    }
    const extra = showcaseExtras[p.slug];

    const existing = await prisma.product.findUnique({
      where: { slug: p.slug },
    });

    const defaultTheme =
      p.artifactType3D === ArtifactType3D.BANKNOTE
        ? ShowcaseTheme.ANTIQUE_BANKNOTE
        : p.artifactType3D === ArtifactType3D.COIN_BRONZE
          ? ShowcaseTheme.BRONZE_COIN
          : ShowcaseTheme.SILVER_COIN;

    const dataPayload = {
      catalogCode: p.catalogCode,
      slug: p.slug,
      nameTh: p.nameTh,
      nameEn: p.nameEn,
      subtitle: p.subtitle,
      categoryId: categoryMap[p.categorySlug],
      yearBE: p.yearBE,
      yearCE: p.yearCE,
      eraLabel: p.eraLabel,
      edition: p.edition,
      makerOrMint: p.makerOrMint,
      country: p.country,
      material: p.material,
      dimensions: p.dimensions,
      weight: p.weight,
      serialNumber: p.serialNumber,
      conditionGrade: p.conditionGrade,
      conditionNote: p.conditionNote,
      history: p.history,
      provenanceNote: p.provenanceNote,
      priceThb: p.priceThb,
      stock: p.stock,
      status: ProductStatus.AVAILABLE,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isHeroShowcase: extra ? extra.isHeroShowcase : false,
      heroOrder: extra ? extra.heroOrder : 0,
      showcaseTheme: extra ? extra.showcaseTheme : defaultTheme,
      showcaseScale: extra ? extra.showcaseScale : 1.0,
      showcaseOffsetY: extra ? extra.showcaseOffsetY : 0,
      showcaseCutoutUrl: asset.cutoutUrl ?? `/assets/items/${p.slug}/cutout.webp`,
      showcaseHeadlineTh: extra?.showcaseHeadlineTh ?? "มรดก",
      showcaseSubwordTh: extra?.showcaseSubwordTh ?? "แห่งกาลเวลา",
      showcaseHeadlineEn: extra?.showcaseHeadlineEn ?? "Heritage",
      showcaseSubwordEn: extra?.showcaseSubwordEn ?? "Collection",
      denomination: extra?.denomination ?? null,
      signatures: extra?.signatures ?? null,
      artifactType3D: p.artifactType3D,
      textureFrontUrl: asset.textures3d.front ?? null,
      textureBackUrl: asset.textures3d.back ?? null,
      textureFrontBump: asset.textures3d.frontBump ?? null,
      textureBackBump: asset.textures3d.backBump ?? null,
      is3DPhotoMapped: true,
      authenticityStatus: "UNATTACHED",
    };

    let product;
    if (existing) {
      product = await prisma.product.update({
        where: { id: existing.id },
        data: dataPayload,
      });
      await prisma.productImage.deleteMany({ where: { productId: product.id } });
    } else {
      product = await prisma.product.create({ data: dataPayload });
    }

    for (let i = 0; i < asset.images.length; i++) {
      const img = asset.images[i];
      const roleLabel =
        img.role === "front"
          ? "ด้านหน้า"
          : img.role === "back"
            ? "ด้านหลัง"
            : `มุมรายละเอียดที่ ${i + 1}`;
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: img.url,
          highResUrl: img.highResUrl,
          role: img.role,
          altTh: `${p.nameTh} — ภาพถ่าย${roleLabel}`,
          displayOrder: i,
        },
      });
    }
  }

  // 6. Editorial Historical Articles (100% verifiable historical reference essays)
  const articlesData = [
    {
      slug: "evolution-of-siam-banknotes-type-1-to-type-3",
      titleTh: "วิวัฒนาการธนบัตรรัฐบาลสยาม แบบ 1 ถึง แบบ 3: จากหน้าเดียวสู่พระบรมฉายาสาทิสลักษณ์",
      titleEn: "Evolution of Government of Siam Banknotes (Type 1 to Type 3)",
      category: "ประวัติศาสตร์ธนบัตรไทย",
      eraTag: "พ.ศ. 2445 – 2479",
      coverImage: "/assets/items/siam-banknote-type1-1-baht-2465/01_front.webp",
      excerpt:
        "ทำความเข้าใจจุดเปลี่ยนสำคัญของธนบัตรรัฐบาลสยามที่พิมพ์โดยบริษัท โทมัส เดอ ลา รู กรุงลอนดอน ตั้งแต่ธนบัตรหน้าเดียวแบบ 1 ภาพพระราชพิธีแรกนาขวัญแบบ 2 จนถึงธนบัตรแบบ 3 สมัยรัชกาลที่ 7 และรัชกาลที่ 8",
      content: `การประกาศใช้ธนบัตรรัฐบาลสยามอย่างเป็นทางการเมื่อวันที่ 7 กันยายน พ.ศ. 2445 ในรัชสมัยพระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว รัชกาลที่ 5 ถือเป็นหมุดหมายสำคัญที่นำพาระบบเศรษฐกิจของประเทศเข้าสู่ยุคธนบัตรสมัยใหม่

### ธนบัตรแบบ 1 (พ.ศ. 2445 – 2468): เอกลักษณ์พิมพ์หน้าเดียว
ธนบัตรแบบ 1 พิมพ์โดยบริษัท โทมัส เดอ ลา รู จำกัด (Thomas De La Rue & Company Limited) แห่งกรุงลอนดอน มีจุดเด่นคือการพิมพ์ลวดลายเฉพาะด้านหน้าเพียงด้านเดียว (Uniface) ระบุข้อความ 'รัฐบาลสยาม สัญญาจะจ่ายเงินให้แก่ผู้นำธนบัตรนี้มาขึ้นเป็นเงินตราสยาม' พร้อมตัวเลขหมวดอักษรและลายเซ็นเจ้าพนักงานกับเสนาบดีกระทรวงพระคลังมหาสมบัติ

### ธนบัตรแบบ 2 (พ.ศ. 2468 – 2477): ศิลปะสองหน้าและภาพพระราชพิธีแรกนาขวัญ
ในปลายรัชกาลที่ 6 ต่อเนื่องสู่รัชกาลที่ 7 รัฐบาลได้นำธนบัตรแบบ 2 ซึ่งพิมพ์ลวดลายทั้งสองด้านออกใช้เพื่อยกระดับความปลอดภัย ด้านหน้าประดับตราครุฑและช้างสามเศียร ส่วนด้านหลังชนิดราคา 5 บาท แสดงภาพพระราชพิธีจรดพระนังคัลแรกนาขวัญอันวิจิตร

### ธนบัตรแบบ 3 (พ.ศ. 2477 – 2481): พระบรมฉายาสาทิสลักษณ์ครั้งแรกบนธนบัตรไทย
ธนบัตรแบบ 3 นับเป็นครั้งแรกที่มีการอัญเชิญพระบรมฉายาสาทิสลักษณ์ของพระมหากษัตริย์ลงพิมพ์บนด้านหน้าธนบัตร โดยรุ่นที่ 1 เป็นพระบรมฉายาสาทิสลักษณ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว รัชกาลที่ 7 (พ.ศ. 2477) ซึ่งออกใช้เพียงช่วงเวลาสั้น ๆ ก่อนเปลี่ยนเป็นรุ่นที่ 2 พระบรมฉายาสาทิสลักษณ์พระบาทสมเด็จพระเจ้าอยู่หัวอานันทมหิดล รัชกาลที่ 8 ขณะทรงพระเยาว์ (เริ่ม พ.ศ. 2479) โดยมีภาพพระสมุทรเจดีย์เป็นองค์ประกอบสำคัญทางด้านหลัง`,
    },
    {
      slug: "silver-trade-dollars-of-east-and-southeast-asia",
      titleTh: "เหรียญเงินการค้าแห่งเอเชียในคริสต์ศตวรรษที่ 19–20: จากเม็กซิโก 8 เรอัล ถึง ต้าชิงอิ๋นปี้",
      titleEn: "Silver Trade Dollars Across East & Southeast Asia (1896–1931)",
      category: "ประวัติศาสตร์เหรียญกษาปณ์",
      eraTag: "ค.ศ. 1896 – 1931",
      coverImage: "/assets/items/british-trade-dollar-1901/01_front.webp",
      excerpt:
        "เจาะลึกบทบาทของเหรียญเงินมาตรฐานน้ำหนักประมาณ 27 กรัม ที่เชื่อมโยงการค้าระหว่างทวีปอเมริกา ยุโรป ญี่ปุ่น จีน อินโดจีน และสยามในยุคเศรษฐกิจเรือกลไฟ",
      content: `ตลอดคริสต์ศตวรรษที่ 19 ถึงต้นคริสต์ศตวรรษที่ 20 โลหะเงินคือมาตรฐานหลักของการค้าระหว่างประเทศในภูมิภาคเอเชียตะวันออกและเอเชียตะวันออกเฉียงใต้ เมืองท่าสำคัญตั้งแต่กวางโจว ฮ่องกง สิงคโปร์ ไซ่ง่อน โยโกฮามา ไปจนถึงกรุงเทพมหานคร ต่างใช้เหรียญเงินขนาดใหญ่ที่มีมาตรฐานน้ำหนักและเนื้อเงินใกล้เคียงกันเป็นสื่อกลาง

### เหรียญเม็กซิโก 8 เรอัล: ต้นแบบแห่งความเชื่อมั่น
เหรียญเงิน 8 เรอัลจากสาธารณรัฐเม็กซิโก (น้ำหนักมาตรฐาน 27.07 กรัม เนื้อเงิน .9027) ได้รับความไว้วางใจจากพ่อค้าทั่วเอเชียจนกลายเป็นเกณฑ์อ้างอิงให้ชาติมหาอำนาจอื่น ๆ ผลิตเหรียญของตนขึ้นมารองรับการค้า

### เหรียญญี่ปุ่น 1 เยนสมัยเมจิ และ British Trade Dollar
ญี่ปุ่นเริ่มผลิตเหรียญเงิน 1 เยนลายมังกร ณ โรงกษาปณ์โอซาก้าเพื่อใช้ค้าขายกับต่างประเทศ ขณะที่จักรวรรดิอังกฤษออกเหรียญ British Trade Dollar รูปเทพีบริแทนเนียตั้งแต่ปี ค.ศ. 1895 โดยระบุมูลค่าทั้งภาษาอังกฤษ จีน และยาวีมลายูบนเหรียญเดียวกัน

### จุดเปลี่ยนแห่งศตวรรษที่ 20: ต้าชิงอิ๋นปี้ สาธารณรัฐจีน และเปียสตร์อินโดจีน
ในปี ค.ศ. 1911 ราชวงศ์ชิงได้ผลิตเหรียญต้าชิงอิ๋นปี้ปีเซวียนถ่งที่ 3 เป็นเหรียญมาตรฐานระดับชาติ ก่อนที่สาธารณรัฐจีนจะออกเหรียญที่ระลึก ดร.ซุน ยัตเซ็น (ค.ศ. 1927) และอินโดจีนฝรั่งเศสจะออกเหรียญ 1 เปียสตร์มารียานน์ในปี ค.ศ. 1931 วัตถุเหล่านี้จึงไม่ได้เป็นเพียงโลหะเงิน หากแต่เป็นหลักฐานทางภูมิรัฐศาสตร์และการค้าที่จับต้องได้`,
    },
    {
      slug: "commemorative-medals-year-2543-rama-ix",
      titleTh: "บันทึกวโรกาสมหามงคล พ.ศ. 2543 ผ่านเหรียญที่ระลึกในรัชกาลที่ 9",
      titleEn: "Commemorative Medallions of B.E. 2543 During the Reign of King Rama IX",
      category: "เหรียญที่ระลึกไทย",
      eraTag: "พ.ศ. 2543",
      coverImage: "/assets/items/rama-ix-50th-coronation-2543/01_front.webp",
      excerpt:
        "พ.ศ. 2543 เป็นปีแห่งวาระสำคัญครบ 50 ปี ทั้งพระราชพิธีราชาภิเษกสมรส (28 เมษายน) และพระราชพิธีบรมราชาภิเษก (5 พฤษภาคม) พร้อมเหรียญที่ระลึกจากหน่วยงานราชการสำคัญ",
      content: `ปีพุทธศักราช 2543 นับเป็นปีมหามงคลสำคัญในรัชสมัยพระบาทสมเด็จพระบรมชนกาธิเบศร มหาภูมิพลอดุลยเดชมหาราช บรมนาถบพิตร เนื่องจากเป็นวาระครบรอบ 50 ปี ของสองเหตุการณ์สำคัญในประวัติศาสตร์ราชวงศ์ไทย ได้แก่

1. **พระราชพิธีราชาภิเษกสมรส ครบ 50 ปี (28 เมษายน พ.ศ. 2543)** — เหรียญที่ระลึกประดับพระบรมรูปคู่และอัญเชิญพระปรมาภิไธยย่อ ภปร คู่กับพระนามาภิไธยย่อ สก
2. **พระราชพิธีบรมราชาภิเษก ครบ 50 ปี (5 พฤษภาคม พ.ศ. 2543)** — เหรียญที่ระลึกจารึกพระปฐมบรมราชโองการ 'เราจะครองแผ่นดินโดยธรรม เพื่อประโยชน์สุขแห่งมหาชนชาวสยาม'
3. **วาระสถาปนาหน่วยงานสำคัญในปีเดียวกัน** — เช่น เหรียญที่ระลึกครบ 85 ปี วันสถาปนากรมสรรพากร กระทรวงการคลัง (2 กันยายน พ.ศ. 2543) เนื้อทองแดงซึ่งมีโค้ดตอกกำกับด้านหลัง

การเก็บรักษาเหรียญที่ระลึกเหล่านี้ให้อยู่ในตลับอะคริลิกเดิมและหลีกเลี่ยงการขัดล้างผิวโลหะ จะช่วยคงคุณค่าและรายละเอียดความคมชัดไว้ได้ยาวนาน`,
    },
    {
      slug: "collector-guide-inspecting-patina-serials-and-provenance",
      titleTh: "หลักการพิจารณาและเก็บรักษาวัตถุสะสมอย่างมืออาชีพสำหรับนักสะสมทุกระดับ",
      titleEn: "Curatorial Guide: Inspecting Surface Patina, Serials & Provenance",
      category: "คู่มือนักสะสม",
      eraTag: "มาตรฐานหอสะสม",
      coverImage: "/assets/items/japan-meiji-29-one-yen-1896/01_front.webp",
      excerpt:
        "เหตุใดนักสะสมระดับพิพิธภัณฑ์จึงไม่ล้างผิวเหรียญเก่า วิธีอ่านหมวดอักษรและลายเซ็นบนธนบัตรสยาม และความสำคัญของความโปร่งใสด้านหลักฐานและใบรับรอง",
      content: `การสะสมวัตถุทางประวัติศาสตร์ไม่ว่าจะเป็นเหรียญกษาปณ์ ธนบัตรโบราณ หรือพระเครื่อง ล้วนตั้งอยู่บนหลักการสำคัญ 3 ประการ คือ สภาพเดิมแท้ (Originality) ความชัดเจนของรายละเอียด (Detail) และความโปร่งใสของข้อมูล (Transparency)

### 1. ห้ามขัดล้างผิวเหรียญโบราณ
คราบความเก่าหรือ Toning ที่เกิดขึ้นตามธรรมชาติจากปฏิกิริยาของโลหะเงินกับอากาศตลอดหลายทศวรรษ เป็นส่วนหนึ่งของประวัติศาสตร์และช่วยยืนยันสภาพเดิมของเหรียญ การขัดล้างด้วยน้ำยาเคมีจะทำลายพื้นผิวจุลภาคและลดคุณค่าทางสะสมลงอย่างถาวร

### 2. การอ่านรายละเอียดบนธนบัตรเก่า
สำหรับธนบัตรรัฐบาลสยาม ควรพิจารณาพร้อมกัน 4 จุด คือ (ก) ลายน้ำในเนื้อกระดาษ (ข) หมายเลขหมวดอักษรและเลขไทย-อารบิกที่ต้องตรงกัน (ค) วันที่ออกใช้ และ (ง) ลายเซ็นเสนาบดีหรือรัฐมนตรีว่าการกระทรวงการคลังในยุคนั้น

### 3. ความโปร่งใสเรื่องใบรับรอง
หอสะสม รัตนกาล ยึดหลักไม่กล่าวอ้างใบรับรองที่ไม่มีอยู่จริง หากวัตถุชิ้นใดผ่านการตรวจเกรดจากสถาบันสากลหรือมีเอกสารรับรองจากสมาคมที่เชื่อถือได้ เราจะแสดงเลขที่เอกสารและภาพถ่ายใบรับรองจริงกำกับไว้ชัดเจน ส่วนรายการที่ยังไม่มีใบรับรองจะระบุตามข้อเท็จจริงพร้อมเปิดโอกาสให้ผู้ซื้อตรวจสอบภาพความละเอียดสูงก่อนตัดสินใจทุกครั้ง`,
    },
  ];

  for (const art of articlesData) {
    await prisma.article.upsert({
      where: { slug: art.slug },
      update: {
        titleTh: art.titleTh,
        titleEn: art.titleEn,
        category: art.category,
        eraTag: art.eraTag,
        coverImage: art.coverImage,
        excerpt: art.excerpt,
        content: art.content,
      },
      create: {
        ...art,
        authorId: admin.id,
        isPublished: true,
      },
    });
  }

  // Initial Audit Log entry
  const existingAudit = await prisma.auditLog.count();
  if (existingAudit === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: "SYSTEM_SEED",
        entityType: "CATALOG",
        summary:
          "นำเข้าทะเบียนวัตถุสะสมจริงจำนวน 13 รายการ หมวดหมู่ 7 หมวด และบทความประวัติศาสตร์ 4 บทความ",
      },
    });
  }

  console.log("Seeding complete: 7 categories, 13 verified products, 4 articles, 1 admin.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
