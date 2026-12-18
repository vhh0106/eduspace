import { describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import {
  classifyPh,
  computeOhmLaw,
  computePendulumPeriod,
  generateAwardCode,
  generateShortCode,
} from '@/modules/extensions/helpers';

describe('Phase 11 — Virtual Lab, QR Manager, Certificates, AI Chat PDF & Help Center', () => {
  it('computes Virtual Lab physics/chemistry models and valid codes accurately', () => {
    expect(computeOhmLaw(12, 6)).toEqual({ voltageV: 12, resistanceOhm: 6, currentA: 2, powerW: 24 });

    const earthPendulum = computePendulumPeriod(1, 9.81);
    expect(earthPendulum.periodSec).toBeCloseTo(2.006, 2);

    expect(classifyPh(2).nature).toBe('ACID');
    expect(classifyPh(7).nature).toBe('NEUTRAL');
    expect(classifyPh(12).nature).toBe('BASE');

    expect(generateShortCode(6)).toMatch(/^[a-z0-9]{6}$/);
    expect(generateAwardCode()).toMatch(/^EDU-AWARD-[0-9A-F]{8}$/);
  });

  it('persists QR Link, verifiable IssuedCertificate, PdfChatSession, and SupportTicket in PostgreSQL', async () => {
    const teacher = await db.user.findUnique({ where: { email: 'teacher@eduspace.local' } });
    expect(teacher).toBeTruthy();

    const shortCode = `t${generateShortCode(5)}`;
    const verifyCode = generateAwardCode();

    const qr = await db.qrLink.create({
      data: {
        ownerId: teacher!.id,
        shortCode,
        title: '[TEST] QR Lớp 5A',
        targetUrl: 'https://www.vhhedu.tech/join',
        category: 'Lớp học',
      },
    });

    const cert = await db.issuedCertificate.create({
      data: {
        issuerId: teacher!.id,
        verifyCode,
        recipientName: 'Nguyễn Minh Anh',
        title: 'Giấy khen STEAM',
        achievement: 'Hoàn thành xuất sắc dự án cầu giấy',
        schoolName: 'THCS Chu Văn An',
        signatory: 'Hiệu trưởng',
        issuedDate: '18/12/2026',
      },
    });

    const chat = await db.pdfChatSession.create({
      data: {
        userId: teacher!.id,
        documentName: 'Test.pdf',
        documentText: 'Nội dung kiểm thử tài liệu giáo dục chuẩn GDPT 2018.',
        messagesJson: [{ role: 'user', text: 'Tóm tắt?', createdAt: new Date().toISOString() }],
      },
    });

    const ticket = await db.supportTicket.create({
      data: {
        userId: teacher!.id,
        fullName: teacher!.fullName,
        email: teacher!.email,
        category: 'Hỗ trợ kỹ thuật',
        subject: '[TEST] Câu hỏi kiểm thử',
        message: 'Đây là yêu cầu hỗ trợ tự động từ Vitest.',
      },
    });

    try {
      const updatedQr = await db.qrLink.update({
        where: { id: qr.id },
        data: { scanCount: { increment: 1 } },
      });
      expect(updatedQr.scanCount).toBe(1);

      const foundCert = await db.issuedCertificate.findUnique({ where: { verifyCode } });
      expect(foundCert?.recipientName).toBe('Nguyễn Minh Anh');
      expect(chat.documentName).toBe('Test.pdf');
      expect(ticket.status).toBe('OPEN');
    } finally {
      await db.qrLink.delete({ where: { id: qr.id } }).catch(() => {});
      await db.issuedCertificate.delete({ where: { id: cert.id } }).catch(() => {});
      await db.pdfChatSession.delete({ where: { id: chat.id } }).catch(() => {});
      await db.supportTicket.delete({ where: { id: ticket.id } }).catch(() => {});
    }
  });
});
