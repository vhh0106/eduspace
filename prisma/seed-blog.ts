import { PrismaClient } from '@prisma/client';
import { BLOG_14_CATEGORIES, estimateReadingMinutes } from '../src/modules/blog/content';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding 14 Blog categories, tags, sample posts, versions, and comments...');

  for (const cat of BLOG_14_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nameVi: cat.nameVi, nameEn: cat.nameEn, sortOrder: cat.sortOrder, scope: 'BLOG' },
      create: { ...cat, scope: 'BLOG' },
    });
  }

  const tags = [
    { slug: 'ai-giao-duc', nameVi: 'AI Giáo dục', nameEn: 'AI Education' },
    { slug: 'cv-5512', nameVi: 'CV 5512', nameEn: 'CV 5512' },
    { slug: 'cv-7991', nameVi: 'CV 7991', nameEn: 'CV 7991' },
    { slug: 'steam-edp', nameVi: 'STEAM 8 bước', nameEn: 'STEAM EDP' },
    { slug: 'gamification', nameVi: 'Trò chơi hóa', nameEn: 'Gamification' },
    { slug: 'toan-thcs', nameVi: 'Toán THCS', nameEn: 'Middle School Math' },
  ];

  const tagMap = new Map<string, string>();
  for (const t of tags) {
    const rec = await prisma.tag.upsert({ where: { slug: t.slug }, update: {}, create: t });
    tagMap.set(t.slug, rec.id);
  }

  const allowSampleSeed =
    process.env.SEED_SAMPLE_DATA !== 'false' &&
    (process.env.SEED_SAMPLE_DATA === 'true' ||
      process.env.VERCEL_ENV === 'preview' ||
      process.env.NODE_ENV !== 'production');
  if (!allowSampleSeed) {
    console.log('Production mode: only seeded 14 categories & base tags.');
    return;
  }

  const teacher = await prisma.user.findUnique({ where: { email: 'teacher@eduspace.local' } });
  const admin = await prisma.user.findUnique({ where: { email: 'admin@eduspace.local' } });
  const authorId = teacher?.id || admin?.id;
  if (!authorId) {
    console.warn('No dev author found. Run npm run db:seed first.');
    return;
  }

  const catAi = await prisma.category.findUnique({ where: { slug: 'ung-dung-ai-trong-giao-duc' } });
  const catSteam = await prisma.category.findUnique({ where: { slug: 'steam' } });
  const catMethod = await prisma.category.findUnique({ where: { slug: 'phuong-phap-giang-day' } });

  const articles = [
    {
      slug: 'huong-dan-soan-giao-an-va-de-kiem-tra-bang-ai',
      titleVi: 'Hướng dẫn soạn giáo án chuẩn CV 5512 & đề kiểm tra CV 7991 bằng AI trong 5 phút',
      excerptVi: 'Quy trình thực tế giúp giáo viên chuẩn hóa ma trận đề, bảng đặc tả và phiếu học tập phân hóa nhanh chóng.',
      categoryId: catAi?.id,
      embeddedGameSlug: 'speed-quiz',
      tagSlugs: ['ai-giao-duc', 'cv-5512', 'cv-7991'],
      seoTitle: 'Soạn giáo án CV 5512 & đề kiểm tra CV 7991 bằng AI | EduSpace',
      seoDesc: 'Hướng dẫn chi tiết 3 bước ứng dụng AI tạo giáo án, ma trận đề và phiếu bài tập phân hóa trên EduSpace.',
      contentVi: `## 1. Xác định mục tiêu bài học theo chuẩn chương trình
Sử dụng công cụ AI Lesson Plan trên EduSpace giúp giáo viên nhập tên bài học, bộ sách (Kết nối tri thức, Chân trời sáng tạo, Cánh diều) và thời lượng để nhận khung giáo án đầy đủ 4 hoạt động.

### 1.1 Chuẩn bị yêu cầu cần đạt
- Nêu rõ năng lực đặc thù và phẩm chất cần hình thành.
- Đính kèm câu hỏi gợi mở gắn với thực tiễn đời sống học sinh.

## 2. Thiết kế ma trận & công thức tính điểm chuẩn CV 7991
Phân bổ tỉ lệ 4 mức độ nhận thức hợp lý giúp đánh giá chính xác năng lực học sinh:

| Mức độ nhận thức | Tỉ lệ gợi ý | Loại câu hỏi phù hợp |
|---|---|---|
| Nhận biết | 40% | Trắc nghiệm 4 lựa chọn, Đúng/Sai |
| Thông hiểu | 30% | Trắc nghiệm trả lời ngắn, Điền khuyết |
| Vận dụng | 20% | Tự luận ngắn, Giải quyết tình huống |
| Vận dụng cao | 10% | Bài toán thực tế liên môn |

Ví dụ công thức tính điểm trung bình có hệ số:
$$\\bar{x} = \\frac{\\sum_{i=1}^{n} x_i \\cdot w_i}{\\sum_{i=1}^{n} w_i}$$

> Mẹo chuyên môn: Luôn rà soát lại dữ kiện thực tế và đáp án AI sinh ra trước khi giao cho lớp học.

## 3. Chuyển đổi đề sang trò chơi tương tác lớp học
Từ bộ câu hỏi đã duyệt, giáo viên có thể đẩy thẳng sang trò chơi Speed Quiz hoặc Matching Pairs để học sinh ôn tập hào hứng ngay trong 10 phút cuối giờ.`,
    },
    {
      slug: 'quy-trinh-8-buoc-engineering-design-process-cho-lop-hoc-steam',
      titleVi: 'Áp dụng quy trình 8 bước Engineering Design Process (EDP) vào tiết học STEAM',
      excerptVi: 'Cách tổ chức nhóm, thiết kế phiếu ghi nhật ký thử nghiệm và chấm điểm minh bạch bằng Rubric cho học sinh Tiểu học & THCS.',
      categoryId: catSteam?.id,
      embeddedGameSlug: 'escape-room',
      tagSlugs: ['steam-edp', 'toan-thcs'],
      seoTitle: 'Quy trình 8 bước EDP cho dự án STEAM | EduSpace',
      seoDesc: 'Hướng dẫn tổ chức dự án STEAM theo 8 bước Engineering Design Process kèm Rubric đánh giá học sinh.',
      contentVi: `## 1. Vì sao nên dạy STEAM theo quy trình 8 bước EDP?
Engineering Design Process giúp học sinh không chỉ làm thủ công mà thực sự rèn tư duy kỹ thuật: đặt giả thuyết, thử nghiệm, đo đạc số liệu và cải tiến dựa trên bằng chứng.

## 2. Chi tiết 8 bước triển khai trên lớp
- Bước 1: Xác định vấn đề thực tiễn cần giải quyết.
- Bước 2: Tìm hiểu kiến thức nền liên môn (S-T-E-A-M).
- Bước 3: Đề xuất nhiều ý tưởng phác thảo.
- Bước 4: Lập kế hoạch vật liệu, ngân sách và phân công nhóm.
- Bước 5: Chế tạo mô hình mẫu (Prototype).
- Bước 6: Thử nghiệm và ghi nhật ký kết quả đo.
- Bước 7: Cải tiến thiết kế dựa trên lỗi thử nghiệm.
- Bước 8: Trình bày sản phẩm và trưng bày tại triển lãm lớp học.

## 3. Đánh giá công bằng bằng bảng tiêu chí Rubric
Thay vì chỉ chấm sản phẩm cuối cùng, giáo viên phân bổ 40% điểm cho quá trình hợp tác nhóm và nhật ký cải tiến.`,
    },
    {
      slug: 'gamification-an-toan-tao-dong-luc-hoc-tap-cho-hoc-sinh',
      titleVi: 'Gamification an toàn trong giáo dục: Khuyến khích tiến bộ thay vì áp lực xếp hạng',
      excerptVi: 'Nguyên tắc thiết kế điểm XP, huy hiệu và thử thách lớp học giúp mọi học sinh đều cảm thấy được ghi nhận.',
      categoryId: catMethod?.id,
      embeddedGameSlug: 'matching-pairs',
      tagSlugs: ['gamification'],
      seoTitle: 'Gamification an toàn cho học sinh | EduSpace',
      seoDesc: 'Cách ứng dụng trò chơi hóa và khen thưởng tích cực trong lớp học mà không gây áp lực cho trẻ em.',
      contentVi: `## 1. Điểm khác biệt của Gamification sư phạm
Trò chơi hóa trong giáo dục cần tập trung vào động lực nội tại: giúp học sinh thấy rõ sự tiến bộ của chính mình qua từng tuần.

## 2. 3 nguyên tắc vàng khi bật Gamification trên EduSpace
- Ghi nhận chuỗi ngày học tập (Streak) và nỗ lực hoàn thành mục tiêu cá nhân.
- Tuyệt đối không công khai điểm thấp hay bảng xếp hạng cuối lớp.
- Cho phép giáo viên bật hoặc tắt từng tính năng tùy theo độ tuổi học sinh.`,
    },
  ];

  for (const art of articles) {
    const post = await prisma.post.upsert({
      where: { slug: art.slug },
      update: {
        titleVi: art.titleVi,
        excerptVi: art.excerptVi,
        contentVi: art.contentVi,
        categoryId: art.categoryId,
        seoTitle: art.seoTitle,
        seoDesc: art.seoDesc,
        embeddedGameSlug: art.embeddedGameSlug,
        readingMinutes: estimateReadingMinutes(art.contentVi),
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
      create: {
        slug: art.slug,
        titleVi: art.titleVi,
        excerptVi: art.excerptVi,
        contentVi: art.contentVi,
        categoryId: art.categoryId,
        authorId,
        seoTitle: art.seoTitle,
        seoDesc: art.seoDesc,
        embeddedGameSlug: art.embeddedGameSlug,
        readingMinutes: estimateReadingMinutes(art.contentVi),
        status: 'PUBLISHED',
        publishedAt: new Date(),
        viewCount: 320,
        isSampleData: true,
      },
    });

    // Attach tags
    for (const ts of art.tagSlugs) {
      const tagId = tagMap.get(ts);
      if (!tagId) continue;
      await prisma.postTag.upsert({
        where: { postId_tagId: { postId: post.id, tagId } },
        update: {},
        create: { postId: post.id, tagId },
      });
    }

    // Ensure v1 version exists
    await prisma.postVersion.upsert({
      where: { postId_versionNumber: { postId: post.id, versionNumber: 1 } },
      update: {},
      create: {
        postId: post.id,
        versionNumber: 1,
        titleVi: post.titleVi,
        excerptVi: post.excerptVi,
        contentVi: post.contentVi,
        changeNote: 'Phiên bản xuất bản đầu tiên',
        editorId: authorId,
      },
    });
  }

  // Seed 2 sample comments on first post (1 APPROVED, 1 PENDING for moderation queue)
  const firstPost = await prisma.post.findUnique({
    where: { slug: 'huong-dan-soan-giao-an-va-de-kiem-tra-bang-ai' },
  });
  if (firstPost) {
    const count = await prisma.comment.count({ where: { postId: firstPost.id } });
    if (count === 0) {
      await prisma.comment.createMany({
        data: [
          {
            postId: firstPost.id,
            authorId,
            content: 'Bài hướng dẫn rất rõ ràng, bảng phân bổ 4 mức độ nhận thức cực kỳ dễ áp dụng cho tổ chuyên môn!',
            status: 'APPROVED',
            moderatedById: admin?.id ?? authorId,
            moderatedAt: new Date(),
          },
          {
            postId: firstPost.id,
            guestName: 'Cô Phạm Thu Trang (Đang chờ duyệt)',
            content: 'Nhờ Admin chia sẻ thêm mẫu đề kiểm tra môn Ngữ Văn theo CV 7991 ạ!',
            status: 'PENDING',
          },
        ],
      });
    }
  }

  console.log('Blog CMS seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
