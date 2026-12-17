import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Phase 9 — STEAM Hub details, LMS curriculum (sections & lessons)...');

  // 1. STEAM projects: enrich with materials, cost, group mode, safety
  const steamDetails: Array<{
    slug: string;
    title?: string;
    summary?: string;
    gradeBand?: string;
    difficulty?: string;
    durationMin?: number;
    pillars?: string[];
    materials: string[];
    costLevel: string;
    groupMode: string;
    groupSize: number;
    safetyNote: string;
  }> = [
    {
      slug: 'thiet-ke-cau-giay-chiu-luc',
      materials: ['Giấy A4/bìa cứng', 'Băng dính', 'Kéo', 'Thước kẻ', 'Quả cân hoặc chai nước'],
      costLevel: 'Thấp',
      groupMode: 'Nhóm',
      groupSize: 4,
      safetyNote: 'Sử dụng kéo dưới sự hướng dẫn của giáo viên.',
    },
    {
      slug: 'he-thong-tuoi-cay-tu-dong-mini',
      materials: ['Mạch Arduino/Micro:bit', 'Cảm biến độ ẩm đất', 'Bơm nước mini 5V', 'Ống dẫn', 'Dây nối'],
      costLevel: 'Trung bình',
      groupMode: 'Nhóm',
      groupSize: 4,
      safetyNote: 'Chỉ sử dụng nguồn điện 5V, tách biệt nước khỏi mạch điện.',
    },
    {
      slug: 'may-loc-nuoc-sinh-hoc-xanh',
      materials: ['Chai nhựa 1.5L', 'Than hoạt tính', 'Cát mịn', 'Sỏi nhỏ', 'Bông gòn'],
      costLevel: 'Thấp',
      groupMode: 'Nhóm',
      groupSize: 3,
      safetyNote: 'Không uống nước sau khi lọc thử nghiệm.',
    },
    {
      slug: 'xe-chay-bang-bong-bay',
      title: 'Xe đua chạy bằng lực đẩy bóng bay',
      summary: 'Khám phá định luật III Newton bằng cách chế tạo xe đua từ vật liệu tái chế và bóng bay.',
      gradeBand: 'Tiểu học',
      difficulty: 'Dễ',
      durationMin: 60,
      pillars: ['S', 'T', 'E'],
      materials: ['Hộp sữa giấy', 'Nắp chai', 'Que xiên', 'Ống hút', 'Bóng bay'],
      costLevel: 'Thấp',
      groupMode: 'Cá nhân',
      groupSize: 1,
      safetyNote: 'Cẩn thận với đầu nhọn của que xiên.',
    },
    {
      slug: 'tranh-cat-mau-sac-ky-thuat',
      title: 'Tranh cát nghệ thuật & quang phổ màu sắc',
      summary: 'Kết hợp nghệ thuật và khoa học ánh sáng để tạo tác phẩm tranh cát nhiều lớp màu.',
      gradeBand: 'Mầm non',
      difficulty: 'Dễ',
      durationMin: 40,
      pillars: ['S', 'A'],
      materials: ['Cát màu', 'Giấy keo hai mặt', 'Khay đựng', 'Đèn pin'],
      costLevel: 'Thấp',
      groupMode: 'Cá nhân',
      groupSize: 1,
      safetyNote: 'Không để trẻ đưa cát lên mắt, miệng.',
    },
  ];

  for (const st of steamDetails) {
    const { slug, materials, costLevel, groupMode, groupSize, safetyNote, ...rest } = st;
    await prisma.steamProject.upsert({
      where: { slug },
      update: { materials, costLevel, groupMode, groupSize, safetyNote },
      create: {
        slug,
        title: rest.title || slug,
        summary: rest.summary || '',
        gradeBand: rest.gradeBand || 'Tiểu học',
        difficulty: rest.difficulty || 'Dễ',
        durationMin: rest.durationMin || 45,
        pillars: rest.pillars || ['S'],
        materials,
        costLevel,
        groupMode,
        groupSize,
        safetyNote,
        isFeatured: false,
        isSampleData: true,
      },
    });
  }

  // 2. LMS curriculum
  const curricula: Record<
    string,
    Array<{
      title: string;
      lessons: Array<{
        title: string;
        contentType: 'VIDEO' | 'TEXT' | 'QUIZ';
        videoUrl?: string;
        content?: string;
        quizJson?: Array<{ prompt: string; options: string[]; answer: string }>;
        durationMin: number;
        isPreview?: boolean;
      }>;
    }>
  > = {
    'ung-dung-ai-trong-day-hoc-hien-dai': [
      {
        title: 'Chương 1 — Làm quen AI trong giáo dục',
        lessons: [
          {
            title: 'AI tạo sinh là gì? Cơ hội & giới hạn trong lớp học',
            contentType: 'VIDEO',
            videoUrl: 'https://www.youtube.com/embed/2ePf9rue1Ao',
            content: 'Tổng quan về AI tạo sinh, cách mô hình ngôn ngữ hoạt động và nguyên tắc sử dụng có trách nhiệm.',
            durationMin: 12,
            isPreview: true,
          },
          {
            title: 'Viết prompt hiệu quả cho giáo viên (công thức R-T-F-C)',
            contentType: 'TEXT',
            content:
              'Công thức R-T-F-C: Role (Vai trò) — Task (Nhiệm vụ) — Format (Định dạng) — Constraints (Ràng buộc).\n\nVí dụ: "Bạn là giáo viên Toán lớp 7 (Role). Hãy soạn 10 câu trắc nghiệm về tỉ lệ thức (Task), trình bày dạng bảng gồm câu hỏi, 4 đáp án và đáp án đúng (Format), mức độ nhận biết – thông hiểu theo chương trình GDPT 2018 (Constraints)."',
            durationMin: 8,
          },
          {
            title: 'Kiểm tra nhanh: Nguyên tắc dùng AI an toàn',
            contentType: 'QUIZ',
            quizJson: [
              {
                prompt: 'Thông tin nào KHÔNG nên đưa vào prompt AI công cộng?',
                options: ['Chủ đề bài học', 'Họ tên và điểm số học sinh', 'Mục tiêu bài dạy', 'Khối lớp'],
                answer: 'Họ tên và điểm số học sinh',
              },
              {
                prompt: 'Sau khi AI tạo đề kiểm tra, giáo viên cần làm gì?',
                options: ['Dùng ngay', 'Kiểm tra lại tính chính xác', 'Xóa đáp án', 'Không cần làm gì'],
                answer: 'Kiểm tra lại tính chính xác',
              },
            ],
            durationMin: 5,
          },
        ],
      },
      {
        title: 'Chương 2 — Thực hành tạo học liệu với EduSpace AI',
        lessons: [
          {
            title: 'Tạo giáo án 5512 bằng AI Lesson Plan',
            contentType: 'VIDEO',
            videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
            content: 'Hướng dẫn từng bước sử dụng công cụ AI Lesson Plan và chỉnh sửa giáo án theo mẫu Công văn 5512.',
            durationMin: 15,
          },
          {
            title: 'Biến đề kiểm tra thành trò chơi tương tác',
            contentType: 'TEXT',
            content:
              'Bước 1: Tạo đề bằng AI Quiz Generator.\nBước 2: Vào /games → Tạo trò chơi mới → dán câu hỏi theo định dạng "Câu hỏi | Đáp án | Lựa chọn".\nBước 3: Chuyển đổi giữa 40 mẫu trò chơi và mở phòng thi đấu PIN cho cả lớp.',
            durationMin: 10,
          },
        ],
      },
    ],
    'thiet-ke-bai-hoc-steam-theo-edp': [
      {
        title: 'Chương 1 — Quy trình thiết kế kỹ thuật 8 bước (EDP)',
        lessons: [
          {
            title: 'Tổng quan 8 bước EDP: Hỏi → Tìm hiểu → Tưởng tượng → Lập kế hoạch → Chế tạo → Thử nghiệm → Cải tiến → Chia sẻ',
            contentType: 'VIDEO',
            videoUrl: 'https://www.youtube.com/embed/MAhpfFt_mWM',
            content: 'Phân tích từng bước của Engineering Design Process và vai trò của giáo viên ở mỗi bước.',
            durationMin: 14,
            isPreview: true,
          },
          {
            title: 'Xây dựng Rubric đánh giá sản phẩm STEAM',
            contentType: 'TEXT',
            content:
              'Rubric 4 tiêu chí: (1) Tính khoa học, (2) Tính sáng tạo, (3) Tính thẩm mỹ & hoàn thiện, (4) Kỹ năng hợp tác & thuyết trình. Mỗi tiêu chí chia 4 mức: Xuất sắc — Tốt — Đạt — Cần cố gắng (chỉ dùng ngôn ngữ khích lệ).',
            durationMin: 10,
          },
          {
            title: 'Kiểm tra: Thứ tự các bước EDP',
            contentType: 'QUIZ',
            quizJson: [
              {
                prompt: 'Bước nào diễn ra ngay sau "Thử nghiệm"?',
                options: ['Chia sẻ', 'Cải tiến', 'Lập kế hoạch', 'Hỏi'],
                answer: 'Cải tiến',
              },
              {
                prompt: 'Bước đầu tiên của EDP là gì?',
                options: ['Chế tạo', 'Tưởng tượng', 'Hỏi (xác định vấn đề)', 'Thử nghiệm'],
                answer: 'Hỏi (xác định vấn đề)',
              },
            ],
            durationMin: 5,
          },
        ],
      },
    ],
  };

  for (const [courseSlug, sections] of Object.entries(curricula)) {
    const course = await prisma.course.findUnique({ where: { slug: courseSlug } });
    if (!course) continue;
    const existingSections = await prisma.courseSection.count({ where: { courseId: course.id } });
    if (existingSections > 0) continue;

    let totalLessons = 0;
    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const s = sections[sIdx];
      await prisma.courseSection.create({
        data: {
          courseId: course.id,
          title: s.title,
          position: sIdx,
          lessons: {
            create: s.lessons.map((l, lIdx) => ({
              title: l.title,
              contentType: l.contentType,
              videoUrl: l.videoUrl,
              content: l.content,
              quizJson: l.quizJson,
              durationMin: l.durationMin,
              isPreview: Boolean(l.isPreview),
              position: lIdx,
            })),
          },
        },
      });
      totalLessons += s.lessons.length;
    }
    await prisma.course.update({ where: { id: course.id }, data: { lessonsCount: totalLessons } });
  }

  // 3. Paid courses are sold via the Shop (checkout → entitlement → enrollment unlock)
  const paidCourses = await prisma.course.findMany({ where: { priceVnd: { gt: 0 } } });
  for (const c of paidCourses) {
    await prisma.product.upsert({
      where: { slug: `course-${c.slug}` },
      update: { priceVnd: c.priceVnd },
      create: {
        slug: `course-${c.slug}`,
        title: `Khóa học: ${c.title}`,
        summary: c.summary,
        description: 'Sau khi thanh toán được xác minh, bạn có thể ghi danh khóa học tại /courses.',
        productType: 'DIGITAL',
        categoryName: 'Khóa học trực tuyến',
        priceVnd: c.priceVnd,
        maxDownloads: 1,
        isFeatured: false,
        isSampleData: false,
      },
    });
  }

  console.log('Phase 9 seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
