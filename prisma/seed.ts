import { PrismaClient, PlanTier } from '@prisma/client';
import { ALL_PERMISSIONS, ROLE_DEFINITIONS } from '../src/lib/auth/rbac';
import { hashPassword } from '../src/lib/auth/password';

const prisma = new PrismaClient();

const DEFAULT_BRANDING = {
  brandName: 'EduSpace',
  taglineVi: 'Hệ sinh thái giáo dục số toàn diện cho giáo viên, học sinh và nhà trường',
  taglineEn: 'Comprehensive Digital Education Ecosystem for Teachers, Students & Schools',
  domain: 'vhhedu.tech',
  logoText: 'EduSpace',
  primaryColor: '#4F46E5',
  secondaryColor: '#06B6D4',
  accentColor: '#F59E0B',
  supportEmail: 'support@vhhedu.tech',
  hotline: '1900 6868',
  companyName: 'EduSpace Education Technology',
  address: 'Việt Nam • vhhedu.tech',
};

const LANDING_SECTIONS = [
  {
    key: 'hero',
    sortOrder: 1,
    titleVi: 'Dạy học sáng tạo hơn mỗi ngày với Hệ sinh thái AI & Học liệu EduSpace',
    titleEn: 'Teach smarter every day with the EduSpace AI & Learning Ecosystem',
    subtitleVi:
      'Tích hợp 25 công cụ AI giáo viên, 40 trò chơi học tập, 30 tiện ích lớp học, kho học liệu chuẩn chương trình, STEAM Hub và LMS trên một nền tảng duy nhất.',
    subtitleEn:
      '25 AI teacher tools, 40 learning games, 30 classroom utilities, curriculum resources, STEAM Hub, and LMS in one unified SaaS platform.',
  },
  {
    key: 'smart_search',
    sortOrder: 2,
    titleVi: 'Tìm kiếm thông minh toàn hệ sinh thái',
    titleEn: 'Smart Ecosystem Search',
    subtitleVi: 'Tra cứu nhanh tài liệu, công cụ AI, bài viết, trò chơi, dự án STEAM, khóa học và sản phẩm số.',
    subtitleEn: 'Instantly find resources, AI tools, blog articles, games, STEAM projects, courses, and digital products.',
  },
  {
    key: 'featured_tools',
    sortOrder: 3,
    titleVi: 'Danh mục công cụ giáo dục nổi bật',
    titleEn: 'Featured Education Tools',
    subtitleVi: 'Thiết kế riêng cho giáo viên Việt Nam — thao tác trực quan, không cần kỹ năng công nghệ phức tạp.',
    subtitleEn: 'Built for educators — intuitive workflows with zero technical friction.',
  },
  {
    key: 'ai_showcase',
    sortOrder: 4,
    titleVi: 'Trợ lý AI hỗ trợ giáo viên tiết kiệm 70% thời gian soạn giảng',
    titleEn: 'AI Teacher Assistant saves 70% of lesson prep time',
    subtitleVi: '25 công cụ AI từ giáo án, đề kiểm tra, phiếu bài tập, slide trình chiếu đến nhận xét học sinh cá nhân hóa.',
    subtitleEn: '25 specialized AI tools from lesson plans, exams, worksheets, and slides to personalized student feedback.',
  },
  {
    key: 'latest_resources',
    sortOrder: 5,
    titleVi: 'Kho học liệu số mới nhất',
    titleEn: 'Latest Digital Resources',
    subtitleVi: 'Học liệu được phân loại chuẩn theo cấp học, khối lớp, môn học và bộ sách.',
    subtitleEn: 'Organized by grade band, subject, curriculum, and license.',
  },
  {
    key: 'featured_games',
    sortOrder: 6,
    titleVi: 'Trò chơi học tập tương tác nổi bật',
    titleEn: 'Featured Interactive Learning Games',
    subtitleVi: 'Nhập 1 bộ câu hỏi — chuyển đổi tức thì sang 40 trò chơi lớp học và thi đấu trực tuyến.',
    subtitleEn: 'Enter one question set — play instantly across 40 classroom and live competition templates.',
  },
  {
    key: 'featured_steam',
    sortOrder: 7,
    titleVi: 'Dự án STEAM theo quy trình 8 bước Engineering Design Process',
    titleEn: 'STEAM Projects powered by the 8-Step Engineering Design Process',
    subtitleVi: 'Đầy đủ danh sách vật liệu, hướng dẫn an toàn, phiếu học tập và Rubric đánh giá.',
    subtitleEn: 'Complete with materials list, safety notes, worksheets, and grading rubrics.',
  },
  {
    key: 'bestsellers',
    sortOrder: 8,
    titleVi: 'Sản phẩm số & Học liệu bán chạy',
    titleEn: 'Best-Selling Digital Products',
    subtitleVi: 'Cấp quyền tải tức thì sau xác minh thanh toán phía máy chủ, bảo hành cập nhật phiên bản.',
    subtitleEn: 'Instant server-verified delivery with version updates and personal library access.',
  },
  {
    key: 'recommended_courses',
    sortOrder: 9,
    titleVi: 'Khóa học LMS đề xuất',
    titleEn: 'Recommended LMS Courses',
    subtitleVi: 'Học theo lộ trình bài bản, ghi nhớ vị trí video và cấp chứng nhận hoàn thành.',
    subtitleEn: 'Structured learning paths with video resume and verified completion certificates.',
  },
  {
    key: 'role_benefits',
    sortOrder: 10,
    titleVi: 'Trải nghiệm thiết kế riêng cho từng vai trò',
    titleEn: 'Tailored Experience for Every Role',
    subtitleVi: 'Giáo viên tối ưu năng suất · Học sinh hào hứng · Phụ huynh an tâm · Nhà trường minh bạch.',
    subtitleEn: 'Productive for teachers · Engaging for students · Clear for parents · Data-driven for schools.',
  },
  {
    key: 'live_stats',
    sortOrder: 11,
    titleVi: 'Số liệu vận hành thực tế từ hệ thống',
    titleEn: 'Real-Time Platform Metrics',
    subtitleVi: 'Mọi con số dưới đây được truy vấn trực tiếp từ cơ sở dữ liệu PostgreSQL.',
    subtitleEn: 'Every metric below is queried live from PostgreSQL.',
  },
  {
    key: 'testimonials',
    sortOrder: 12,
    titleVi: 'Đánh giá từ giáo viên & nhà trường đã xác minh',
    titleEn: 'Verified Educator Reviews',
    subtitleVi: 'Phản hồi thực tế từ cộng đồng sử dụng EduSpace trong giảng dạy hằng ngày.',
    subtitleEn: 'Real feedback from educators using EduSpace daily.',
  },
  {
    key: 'pricing',
    sortOrder: 13,
    titleVi: 'Bảng giá gói thành viên minh bạch',
    titleEn: 'Transparent Membership Plans',
    subtitleVi: 'Bắt đầu miễn phí và nâng cấp linh hoạt khi nhu cầu giảng dạy mở rộng.',
    subtitleEn: 'Start free and scale effortlessly as your teaching grows.',
  },
  {
    key: 'faq',
    sortOrder: 14,
    titleVi: 'Câu hỏi thường gặp',
    titleEn: 'Frequently Asked Questions',
    subtitleVi: 'Giải đáp nhanh về tài khoản, AI Credit, bản quyền học liệu và gói trường học.',
    subtitleEn: 'Quick answers about accounts, AI credits, licensing, and school plans.',
  },
  {
    key: 'newsletter',
    sortOrder: 15,
    titleVi: 'Nhận học liệu miễn phí & cập nhật công cụ mới mỗi tuần',
    titleEn: 'Get weekly free resources & new tool updates',
    subtitleVi: 'Đăng ký bản tin EduSpace — cam kết không spam, hủy bất cứ lúc nào.',
    subtitleEn: 'Subscribe to the EduSpace newsletter — zero spam, unsubscribe anytime.',
  },
];

async function main() {
  console.log('Seeding EduSpace core RBAC, plans, settings, and dev sample data...');

  // 1. Permissions
  for (const perm of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }

  // 2. 10 Roles + RolePermissions
  const allPermRecords = await prisma.permission.findMany();
  const permByCode = new Map(allPermRecords.map((p) => [p.code, p.id]));

  for (const r of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { nameVi: r.nameVi, nameEn: r.nameEn, description: r.description, rank: r.rank },
      create: {
        code: r.code,
        nameVi: r.nameVi,
        nameEn: r.nameEn,
        description: r.description,
        rank: r.rank,
      },
    });

    for (const pCode of r.permissions) {
      const permissionId = permByCode.get(pCode);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  // 3. 4 SaaS Plans
  const plansData = [
    {
      tier: PlanTier.FREE,
      nameVi: 'Miễn phí (Free)',
      nameEn: 'Free',
      descriptionVi: 'Trải nghiệm các công cụ cơ bản và kho học liệu miễn phí.',
      descriptionEn: 'Explore core tools and free digital resources.',
      priceMonthly: 0,
      priceYearly: 0,
      aiCreditsMonth: 20,
      maxClassrooms: 1,
      maxGames: 5,
      storageLimitMb: 500,
      isCustom: false,
      isHighlighted: false,
      sortOrder: 1,
      featuresJson: {
        basicTools: '✓',
        freeResources: '✓',
        premiumResources: 'Giới hạn',
        aiCredits: '20 / tháng',
        classrooms: '1 lớp',
        games: '5 trò chơi',
        docProcessing: 'Giới hạn',
        advancedExport: '—',
        storage: '500 MB',
        orgManagement: '—',
        prioritySupport: '—',
      },
    },
    {
      tier: PlanTier.BASIC,
      nameVi: 'Cơ bản (Basic)',
      nameEn: 'Basic',
      descriptionVi: 'Dành cho giáo viên sử dụng thường xuyên trên lớp.',
      descriptionEn: 'Built for everyday classroom teaching.',
      priceMonthly: 49000,
      priceYearly: 490000,
      aiCreditsMonth: 200,
      maxClassrooms: 5,
      maxGames: 50,
      storageLimitMb: 5120,
      isCustom: false,
      isHighlighted: false,
      sortOrder: 2,
      featuresJson: {
        basicTools: '✓',
        freeResources: '✓',
        premiumResources: '✓',
        aiCredits: '200 / tháng',
        classrooms: '5 lớp',
        games: '50 trò chơi',
        docProcessing: '✓',
        advancedExport: '✓',
        storage: '5 GB',
        orgManagement: '—',
        prioritySupport: '—',
      },
    },
    {
      tier: PlanTier.PRO,
      nameVi: 'Chuyên nghiệp (Pro)',
      nameEn: 'Pro',
      descriptionVi: 'Tối đa hiệu suất AI, trò chơi, Design Studio và hỗ trợ ưu tiên.',
      descriptionEn: 'Maximum AI capacity, games, Design Studio, and priority support.',
      priceMonthly: 99000,
      priceYearly: 990000,
      aiCreditsMonth: 1000,
      maxClassrooms: 30,
      maxGames: 500,
      storageLimitMb: 30720,
      isCustom: false,
      isHighlighted: true,
      sortOrder: 3,
      featuresJson: {
        basicTools: '✓',
        freeResources: '✓',
        premiumResources: '✓',
        aiCredits: '1.000 / tháng',
        classrooms: '30 lớp',
        games: '500 trò chơi',
        docProcessing: '✓',
        advancedExport: '✓',
        storage: '30 GB',
        orgManagement: '—',
        prioritySupport: '✓',
      },
    },
    {
      tier: PlanTier.SCHOOL,
      nameVi: 'Trường học (School)',
      nameEn: 'School',
      descriptionVi: 'Quản trị toàn trường, phân quyền tổ chức và hạn mức tùy chỉnh.',
      descriptionEn: 'Organization-wide governance, custom quotas, and dedicated support.',
      priceMonthly: 0,
      priceYearly: 0,
      aiCreditsMonth: 10000,
      maxClassrooms: 500,
      maxGames: 5000,
      storageLimitMb: 204800,
      isCustom: true,
      isHighlighted: false,
      sortOrder: 4,
      featuresJson: {
        basicTools: '✓',
        freeResources: '✓',
        premiumResources: '✓',
        aiCredits: 'Tùy chỉnh',
        classrooms: 'Tùy chỉnh',
        games: 'Tùy chỉnh',
        docProcessing: '✓',
        advancedExport: '✓',
        storage: 'Tùy chỉnh',
        orgManagement: '✓',
        prioritySupport: '✓',
      },
    },
  ];

  for (const plan of plansData) {
    await prisma.plan.upsert({
      where: { tier: plan.tier },
      update: plan,
      create: plan,
    });
  }

  // 4. Branding & Landing Sections
  await prisma.siteSetting.upsert({
    where: { key: 'branding' },
    update: {},
    create: { key: 'branding', value: DEFAULT_BRANDING },
  });

  for (const sec of LANDING_SECTIONS) {
    await prisma.landingSection.upsert({
      where: { key: sec.key },
      update: {},
      create: sec,
    });
  }

  // 5. Dev/Preview sample accounts & showcase data (NEVER seeded on Production main)
  const allowSampleSeed =
    process.env.SEED_SAMPLE_DATA !== 'false' &&
    (process.env.SEED_SAMPLE_DATA === 'true' ||
      process.env.VERCEL_ENV === 'preview' ||
      process.env.NODE_ENV !== 'production');
  if (allowSampleSeed) {
    const freePlan = await prisma.plan.findUniqueOrThrow({ where: { tier: PlanTier.FREE } });
    const proPlan = await prisma.plan.findUniqueOrThrow({ where: { tier: PlanTier.PRO } });
    const rolesMap = new Map((await prisma.role.findMany()).map((r) => [r.code, r.id]));

    const devUsers = [
      {
        email: 'admin@eduspace.local',
        fullName: 'Quản trị viên EduSpace (Dev)',
        roleCode: 'SUPER_ADMIN' as const,
        planId: proPlan.id,
        credits: 1000,
        schoolName: 'EduSpace HQ',
      },
      {
        email: 'teacher@eduspace.local',
        fullName: 'Cô Nguyễn Minh Anh (Dev)',
        roleCode: 'TEACHER' as const,
        planId: proPlan.id,
        credits: 850,
        schoolName: 'THCS Chu Văn An',
      },
      {
        email: 'student@eduspace.local',
        fullName: 'Em Trần Gia Bảo (Dev)',
        roleCode: 'STUDENT' as const,
        planId: freePlan.id,
        credits: 20,
        schoolName: 'Lớp 7A1 - THCS Chu Văn An',
      },
      {
        email: 'parent@eduspace.local',
        fullName: 'Phụ huynh Trần Văn Hùng (Dev)',
        roleCode: 'PARENT' as const,
        planId: freePlan.id,
        credits: 20,
        schoolName: 'Phụ huynh lớp 7A1',
      },
    ];

    const defaultPasswordHash = hashPassword('EduSpace@2026');
    const createdUsers: Record<string, string> = {};

    for (const u of devUsers) {
      const user = await prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: {
          email: u.email,
          fullName: u.fullName,
          passwordHash: defaultPasswordHash,
          emailVerifiedAt: new Date(),
          isSampleData: true,
          profile: {
            create: {
              schoolName: u.schoolName,
              subjectArea: u.roleCode === 'TEACHER' ? 'Toán học & STEAM' : undefined,
              gradeLevel: u.roleCode === 'STUDENT' ? 'Lớp 7' : undefined,
              storageUsedMb: u.roleCode === 'TEACHER' ? 420 : 12,
            },
          },
          creditWallet: {
            create: {
              balance: u.credits,
              transactions: {
                create: {
                  type: 'GRANT',
                  amount: u.credits,
                  balanceAfter: u.credits,
                  reason: 'Cấp AI Credit khởi tạo môi trường phát triển',
                  idempotencyKey: `seed-credit-${u.email}`,
                },
              },
            },
          },
          subscriptions: {
            create: {
              planId: u.planId,
              status: 'ACTIVE',
            },
          },
        },
      });
      createdUsers[u.email] = user.id;

      const roleId = rolesMap.get(u.roleCode);
      if (roleId) {
        const existingRole = await prisma.userRole.findFirst({
          where: { userId: user.id, roleId, organizationId: null },
        });
        if (!existingRole) {
          await prisma.userRole.create({
            data: { userId: user.id, roleId },
          });
        }
      }
    }

    const teacherId = createdUsers['teacher@eduspace.local'];
    const studentId = createdUsers['student@eduspace.local'];
    const parentId = createdUsers['parent@eduspace.local'];

    if (parentId && studentId) {
      await prisma.parentStudentLink.upsert({
        where: { parentId_studentId: { parentId, studentId } },
        update: { status: 'VERIFIED', verifiedAt: new Date() },
        create: { parentId, studentId, status: 'VERIFIED', verifiedAt: new Date() },
      });
    }

    if (teacherId) {
      await prisma.classroom.upsert({
        where: { code: 'TOAN7A1' },
        update: {},
        create: {
          teacherId,
          name: 'Toán 7A1 — Niên khóa 2026–2027',
          code: 'TOAN7A1',
          subject: 'Toán học',
          gradeLevel: 'Lớp 7',
          studentCount: 38,
        },
      });
      await prisma.classroom.upsert({
        where: { code: 'STEAM6B' },
        update: {},
        create: {
          teacherId,
          name: 'CLB STEAM Robotics Khối 6',
          code: 'STEAM6B',
          subject: 'STEAM',
          gradeLevel: 'Lớp 6',
          studentCount: 24,
        },
      });

      const blogCat = await prisma.category.upsert({
        where: { slug: 'ung-dung-ai-trong-giao-duc' },
        update: {},
        create: {
          slug: 'ung-dung-ai-trong-giao-duc',
          nameVi: 'Ứng dụng AI trong giáo dục',
          nameEn: 'AI in Education',
          scope: 'BLOG',
        },
      });

      await prisma.post.upsert({
        where: { slug: 'huong-dan-soan-giao-an-va-de-kiem-tra-bang-ai' },
        update: {},
        create: {
          slug: 'huong-dan-soan-giao-an-va-de-kiem-tra-bang-ai',
          titleVi: 'Hướng dẫn soạn giáo án chuẩn CV 5512 & đề kiểm tra CV 7991 bằng AI trong 5 phút',
          excerptVi: 'Quy trình thực tế giúp giáo viên chuẩn hóa ma trận đề, đặc tả và phiếu học tập nhanh chóng.',
          contentVi:
            '## 1. Xác định mục tiêu bài học\nSử dụng công cụ AI Lesson Plan trên EduSpace giúp giáo viên nhập tên bài học, bộ sách và thời lượng để nhận khung giáo án đầy đủ.\n\n## 2. Tạo ma trận & đề kiểm tra chuẩn\nKết hợp AI Exam Generator để phân bổ 4 mức độ nhận thức: Nhận biết, Thông hiểu, Vận dụng và Vận dụng cao.',
          status: 'PUBLISHED',
          publishedAt: new Date(),
          viewCount: 1240,
          authorId: teacherId,
          categoryId: blogCat.id,
          isSampleData: true,
        },
      });

      const sampleResources = [
        {
          slug: 'bo-giao-an-toan-7-ket-noi-tri-thuc',
          title: 'Bộ Giáo án Toán 7 — Kết nối tri thức (Trọn năm học)',
          description: 'Trình bày chuẩn Công văn 5512, kèm phiếu học tập và slide tương tác.',
          resourceType: 'LESSON_PLAN',
          gradeLevel: 'Lớp 7',
          subject: 'Toán học',
          fileFormat: 'DOCX + PPTX',
          isFree: true,
          priceVnd: 0,
          downloadCount: 342,
          authorId: teacherId,
          isSampleData: true,
        },
        {
          slug: 'ngan-hang-de-kiem-tra-tieng-anh-5-global-success',
          title: 'Ngân hàng 20 Đề kiểm tra Tiếng Anh 5 Global Success (Có Audio)',
          description: 'Đầy đủ 4 kỹ năng Nghe - Nói - Đọc - Viết kèm ma trận đặc tả và đáp án chi tiết.',
          resourceType: 'EXAM',
          gradeLevel: 'Lớp 5',
          subject: 'Tiếng Anh',
          fileFormat: 'DOCX + MP3',
          isFree: false,
          priceVnd: 59000,
          downloadCount: 189,
          authorId: teacherId,
          isSampleData: true,
        },
        {
          slug: 'bo-flashcard-tu-vung-khoa-hoc-tu-nhien-6',
          title: '120 Flashcard trực quan Khoa học Tự nhiên 6',
          description: 'Thiết kế sẵn khổ A4/A5 sẵn sàng in màu hoặc trình chiếu trên lớp.',
          resourceType: 'FLASHCARD',
          gradeLevel: 'Lớp 6',
          subject: 'Khoa học tự nhiên',
          fileFormat: 'PDF',
          isFree: true,
          priceVnd: 0,
          downloadCount: 518,
          authorId: teacherId,
          isSampleData: true,
        },
      ];

      for (const res of sampleResources) {
        await prisma.resource.upsert({ where: { slug: res.slug }, update: {}, create: res });
      }
    }

    const sampleGames = [
      {
        slug: 'matching-pairs',
        nameVi: 'Ghép cặp kiến thức (Matching Pairs)',
        nameEn: 'Matching Pairs',
        description: 'Ghép khái niệm với định nghĩa hoặc từ vựng với hình ảnh minh họa.',
        category: 'Từ vựng & Khái niệm',
        playCount: 1840,
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'speed-quiz',
        nameVi: 'Đấu trường Trắc nghiệm Tốc độ (Speed Quiz)',
        nameEn: 'Speed Quiz',
        description: 'Thi đấu trực tuyến realtime qua mã PIN trên điện thoại/máy tính bảng.',
        category: 'Thi đấu lớp học',
        playCount: 2560,
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'spin-the-wheel',
        nameVi: 'Vòng quay May mắn (Spin the Wheel)',
        nameEn: 'Spin the Wheel',
        description: 'Gọi tên học sinh hoặc bốc thăm câu hỏi kiểm tra bài cũ sinh động.',
        category: 'Khởi động lớp học',
        playCount: 3120,
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'escape-room',
        nameVi: 'Giải đố Thoát phòng (Escape Room)',
        nameEn: 'Escape Room',
        description: 'Vượt qua chuỗi mật mã toán học và khoa học để mở khóa kho báu.',
        category: 'Tư duy & STEAM',
        playCount: 980,
        isFeatured: true,
        isSampleData: true,
      },
    ];
    for (const g of sampleGames) {
      await prisma.gameTemplate.upsert({ where: { slug: g.slug }, update: {}, create: g });
    }

    const sampleSteam = [
      {
        slug: 'thiet-ke-cau-giay-chiu-luc',
        title: 'Thiết kế Cầu giấy chịu lực (Quy trình 8 bước EDP)',
        summary: 'Học sinh vận dụng kết cấu hình tam giác để chế tạo mô hình cầu chịu tải trọng lớn nhất từ giấy A4.',
        gradeBand: 'Tiểu học',
        difficulty: 'Cơ bản',
        durationMin: 90,
        pillars: ['S', 'E', 'A', 'M'],
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'he-thong-tuoi-cay-tu-dong-mini',
        title: 'Mô hình Hệ thống tưới cây tự động thông minh',
        summary: 'Ứng dụng cảm biến độ ẩm đất và lập trình điều khiển bơm nước tiết kiệm cho vườn trường.',
        gradeBand: 'THCS',
        difficulty: 'Trung bình',
        durationMin: 135,
        pillars: ['S', 'T', 'E', 'M'],
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'may-loc-nuoc-sinh-hoc-xanh',
        title: 'Chế tạo Máy lọc nước đa tầng từ vật liệu tự nhiên',
        summary: 'Thử nghiệm hiệu quả lọc của than hoạt tính, cát mịn và sỏi trong bảo vệ nguồn nước sạch.',
        gradeBand: 'THPT',
        difficulty: 'Nâng cao',
        durationMin: 90,
        pillars: ['S', 'E', 'M'],
        isFeatured: true,
        isSampleData: true,
      },
    ];
    for (const st of sampleSteam) {
      await prisma.steamProject.upsert({ where: { slug: st.slug }, update: {}, create: st });
    }

    const sampleCourses = [
      {
        slug: 'ung-dung-ai-trong-day-hoc-hien-dai',
        title: 'Ứng dụng AI tạo học liệu, đề thi & trò chơi tương tác cho giáo viên',
        summary: 'Lộ trình 12 bài thực hành cầm tay chỉ việc dành cho giáo viên mọi cấp học.',
        instructor: 'TS. Lê Hoàng Nam',
        level: 'Cơ bản → Nâng cao',
        lessonsCount: 12,
        priceVnd: 0,
        enrolledCount: 640,
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'thiet-ke-bai-hoc-steam-theo-edp',
        title: 'Thiết kế & Tổ chức dự án STEAM chuẩn 8 bước Engineering Design Process',
        summary: 'Kèm bộ 15 giáo án mẫu, bảng tiêu chí Rubric và kinh nghiệm triển lãm sản phẩm học sinh.',
        instructor: 'ThS. Phạm Thu Hà',
        level: 'Trung cấp',
        lessonsCount: 16,
        priceVnd: 299000,
        enrolledCount: 285,
        isFeatured: true,
        isSampleData: true,
      },
    ];
    for (const c of sampleCourses) {
      await prisma.course.upsert({ where: { slug: c.slug }, update: {}, create: c });
    }

    const sampleProducts = [
      {
        slug: 'combo-template-slide-day-hoc-tuong-tac-2026',
        title: 'Combo 100+ Template PowerPoint & Trò chơi lớp học tương tác',
        summary: 'Dễ dàng chỉnh sửa, tối ưu font tiếng Việt, đi kèm hướng dẫn sử dụng chi tiết.',
        productType: 'BUNDLE',
        priceVnd: 199000,
        salePriceVnd: 129000,
        soldCount: 412,
        isFeatured: true,
        isSampleData: true,
      },
      {
        slug: 'bo-phieu-bai-tap-phat-trien-tu-duy-toan-tieu-hoc',
        title: 'Bộ 300 Phiếu bài tập Phát triển Tư duy Toán Tiểu học (PDF + DOCX)',
        summary: 'Phân hóa 3 mức độ năng lực, sẵn sàng in ấn hoặc giao bài trực tuyến.',
        productType: 'DIGITAL',
        priceVnd: 149000,
        salePriceVnd: 99000,
        soldCount: 276,
        isFeatured: true,
        isSampleData: true,
      },
    ];
    for (const p of sampleProducts) {
      await prisma.product.upsert({ where: { slug: p.slug }, update: {}, create: p });
    }

    const existingTestimonials = await prisma.testimonial.count();
    if (existingTestimonials === 0) {
      await prisma.testimonial.createMany({
        data: [
          {
            authorName: 'Cô Nguyễn Thị Lan',
            authorRole: 'Giáo viên Toán THCS',
            schoolOrOrg: 'THCS Nguyễn Trường Tộ, Hà Nội',
            quoteVi:
              'Từ khi dùng EduSpace, thời gian soạn ma trận đề kiểm tra và phiếu bài tập phân hóa giảm hẳn một nửa. Giao diện cực kỳ dễ dùng!',
            quoteEn: 'EduSpace cut my exam and worksheet preparation time in half with an effortlessly clean UI.',
            rating: 5,
            isVerified: true,
            isSampleData: true,
          },
          {
            authorName: 'Thầy Trần Quốc Bảo',
            authorRole: 'Tổ trưởng Chuyên môn STEAM',
            schoolOrOrg: 'Hệ thống Liên cấp Việt Mỹ',
            quoteVi:
              'Quy trình STEAM 8 bước và các trò chơi tương tác giúp học sinh hứng thú rõ rệt, phụ huynh cũng nắm được tiến độ rất minh bạch.',
            quoteEn: 'The 8-step STEAM workflow and interactive games boosted engagement across all grades.',
            rating: 5,
            isVerified: true,
            isSampleData: true,
          },
          {
            authorName: 'Chị Lê Minh Thư',
            authorRole: 'Phụ huynh học sinh lớp 5',
            schoolOrOrg: 'TP. Hồ Chí Minh',
            quoteVi:
              'Mình rất thích cách hệ thống khen thưởng tiến bộ cá nhân thay vì so sánh điểm thấp, con tự giác làm bài tập mỗi tối.',
            quoteEn: 'I love how gamification rewards personal progress safely without negative rankings.',
            rating: 5,
            isVerified: true,
            isSampleData: true,
          },
        ],
      });
    }
  }

  console.log('EduSpace seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
