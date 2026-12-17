import { PrismaClient, PlanTier } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding EduSpace E-commerce products, AI Credit packs, Plan upgrades, and Coupons...');

  const products = [
    {
      slug: 'goi-basic-1-thang',
      title: 'Gói Thành viên Basic (1 tháng)',
      summary: '200 AI Credit/tháng, 5 lớp học, 50 trò chơi, 5 GB lưu trữ và xuất file nâng cao.',
      description: 'Tự động kích hoạt quyền Basic ngay sau khi xác minh thanh toán phía máy chủ.',
      productType: 'PLAN',
      categoryName: 'Gói thành viên',
      priceVnd: 49000,
      salePriceVnd: null,
      creditGrant: 200,
      planTierGrant: PlanTier.BASIC,
      isFeatured: true,
      isFlashSale: false,
      isSampleData: false,
    },
    {
      slug: 'goi-pro-1-thang',
      title: 'Gói Thành viên Pro (1 tháng)',
      summary: '1.000 AI Credit/tháng, 30 lớp học, 500 trò chơi, 30 GB lưu trữ & hỗ trợ ưu tiên.',
      description: 'Lựa chọn tối ưu cho giáo viên sáng tạo học liệu và sử dụng 25 công cụ AI chuyên sâu.',
      productType: 'PLAN',
      categoryName: 'Gói thành viên',
      priceVnd: 99000,
      salePriceVnd: null,
      creditGrant: 1000,
      planTierGrant: PlanTier.PRO,
      isFeatured: true,
      isFlashSale: false,
      isSampleData: false,
    },
    {
      slug: 'goi-nap-500-ai-credit',
      title: 'Gói Nạp 500 AI Credit (Không hết hạn)',
      summary: 'Cộng trực tiếp 500 lượt AI Credit vào ví để dùng cho 25 công cụ AI giáo viên.',
      description: 'Giao dịch cộng credit chạy trong ACID Transaction với khóa chống trùng lặp.',
      productType: 'CREDIT_PACK',
      categoryName: 'AI Credit',
      priceVnd: 69000,
      salePriceVnd: 49000,
      creditGrant: 500,
      planTierGrant: null,
      isFeatured: true,
      isFlashSale: true,
      isSampleData: false,
    },
    {
      slug: 'combo-template-slide-day-hoc-tuong-tac-2026',
      title: 'Combo 100+ Template PowerPoint & Trò chơi lớp học tương tác',
      summary: 'Dễ dàng chỉnh sửa, tối ưu font tiếng Việt, đi kèm hướng dẫn sử dụng chi tiết.',
      description: 'Sản phẩm số cấp quyền tải xuống tức thì, tối đa 10 lượt tải, tự động cập nhật phiên bản mới.',
      productType: 'BUNDLE',
      categoryName: 'Template & Slide',
      priceVnd: 199000,
      salePriceVnd: 129000,
      creditGrant: 0,
      planTierGrant: null,
      fileKey: 'digital/combo-100-slides-2026-v1.zip',
      fileVersion: '1.2',
      maxDownloads: 10,
      isFeatured: true,
      isFlashSale: true,
      isSampleData: true,
    },
    {
      slug: 'bo-phieu-bai-tap-phat-trien-tu-duy-toan-tieu-hoc',
      title: 'Bộ 300 Phiếu bài tập Phát triển Tư duy Toán Tiểu học (PDF + DOCX)',
      summary: 'Phân hóa 3 mức độ năng lực, sẵn sàng in ấn hoặc giao bài trực tuyến.',
      description: 'Kèm đáp án chi tiết và giấy phép sử dụng cho cá nhân giáo viên.',
      productType: 'DIGITAL',
      categoryName: 'Phiếu học tập',
      priceVnd: 149000,
      salePriceVnd: 99000,
      creditGrant: 0,
      planTierGrant: null,
      fileKey: 'digital/300-phieu-toan-tieu-hoc-v1.zip',
      fileVersion: '1.0',
      maxDownloads: 10,
      isFeatured: true,
      isFlashSale: false,
      isSampleData: true,
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
  }

  const coupons = [
    {
      code: 'EDUSPACE20',
      description: 'Giảm 20% cho đơn hàng từ 50.000đ (tối đa 50.000đ)',
      discountType: 'PERCENT' as const,
      value: 20,
      minOrderVnd: 50000,
      maxDiscount: 50000,
      usageLimit: 1000,
      isActive: true,
    },
    {
      code: 'GIAOVIEN50K',
      description: 'Giảm trực tiếp 50.000đ cho đơn hàng từ 120.000đ',
      discountType: 'FIXED_VND' as const,
      value: 50000,
      minOrderVnd: 120000,
      maxDiscount: null,
      usageLimit: 500,
      isActive: true,
    },
  ];

  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: c,
      create: c,
    });
  }

  console.log('E-commerce seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
