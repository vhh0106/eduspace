export interface ClassroomToolDef {
  id: string;
  number: string;
  nameVi: string;
  group: 'random' | 'time' | 'class' | 'interactive';
  description: string;
  interactiveKey: string;
}

export const CLASSROOM_30_TOOLS: ClassroomToolDef[] = [
  { id: 'wheel', number: '01', nameVi: 'Vòng quay may mắn', group: 'random', description: 'Quay ngẫu nhiên tên học sinh hoặc phần thưởng trên màn chiếu.', interactiveKey: 'wheel' },
  { id: 'random-student', number: '02', nameVi: 'Chọn học sinh ngẫu nhiên', group: 'random', description: 'Gọi tên học sinh không lặp lại từ danh sách lớp.', interactiveKey: 'random-student' },
  { id: 'group-maker', number: '03', nameVi: 'Chia nhóm ngẫu nhiên', group: 'random', description: 'Tự động chia lớp thành các nhóm cân bằng.', interactiveKey: 'group-maker' },
  { id: 'countdown', number: '04', nameVi: 'Đồng hồ đếm ngược', group: 'time', description: 'Đếm ngược thời gian thảo luận có âm báo.', interactiveKey: 'countdown' },
  { id: 'stopwatch', number: '05', nameVi: 'Đồng hồ bấm giờ', group: 'time', description: 'Bấm giờ hoạt động và ghi mốc vòng (Lap).', interactiveKey: 'stopwatch' },
  { id: 'score-counter', number: '06', nameVi: 'Bộ đếm điểm', group: 'class', description: 'Cộng/trừ điểm nhanh trong tiết học.', interactiveKey: 'scoreboard' },
  { id: 'team-scoreboard', number: '07', nameVi: 'Bảng điểm đội nhóm', group: 'class', description: 'Theo dõi điểm thi đua nhiều tổ/đội trực tiếp.', interactiveKey: 'scoreboard' },
  { id: 'whiteboard', number: '08', nameVi: 'Bảng trắng tương tác', group: 'interactive', description: 'Vẽ minh họa, viết công thức và xuất ảnh PNG.', interactiveKey: 'whiteboard' },
  { id: 'dice', number: '09', nameVi: 'Xúc xắc ngẫu nhiên', group: 'random', description: 'Tung 1–3 xúc xắc cho hoạt động toán và trò chơi.', interactiveKey: 'dice-coin-num' },
  { id: 'coin', number: '10', nameVi: 'Tung đồng xu', group: 'random', description: 'Tung đồng xu Sấp / Ngửa chọn lượt chơi.', interactiveKey: 'dice-coin-num' },
  { id: 'random-number', number: '11', nameVi: 'Sinh số ngẫu nhiên', group: 'random', description: 'Sinh số trong khoảng tùy chỉnh (từ min đến max).', interactiveKey: 'dice-coin-num' },
  { id: 'traffic-light', number: '12', nameVi: 'Đèn giao thông lớp học', group: 'class', description: 'Tín hiệu Xanh (Thảo luận) · Vàng (Nói nhỏ) · Đỏ (Yên lặng).', interactiveKey: 'traffic-light' },
  { id: 'noise-meter', number: '13', nameVi: 'Đo độ ồn lớp học', group: 'interactive', description: 'Đo âm lượng thực tế qua micro (Web Audio API).', interactiveKey: 'noise-meter' },
  { id: 'live-poll', number: '14', nameVi: 'Bình chọn trực tiếp', group: 'interactive', description: 'Tạo câu hỏi khảo sát nhanh và hiển thị biểu đồ cột.', interactiveKey: 'live-poll' },
  { id: 'word-cloud', number: '15', nameVi: 'Đám mây từ khóa', group: 'interactive', description: 'Tổng hợp ý kiến học sinh thành đám mây từ nổi bật.', interactiveKey: 'word-cloud' },
  { id: 'qr-attendance', number: '16', nameVi: 'Điểm danh bằng QR', group: 'class', description: 'Tạo mã điểm danh nhanh và đếm sĩ số lớp.', interactiveKey: 'attendance' },
  { id: 'seating-chart', number: '17', nameVi: 'Sơ đồ chỗ ngồi', group: 'class', description: 'Sắp xếp vị trí bàn học trực quan theo hàng/cột.', interactiveKey: 'seating-chart' },
  { id: 'reward-board', number: '18', nameVi: 'Bảng khen thưởng', group: 'class', description: 'Ghi nhận sao thưởng tích cực cho học sinh/tổ.', interactiveKey: 'scoreboard' },
  { id: 'mystery-box', number: '19', nameVi: 'Hộp quà bí mật', group: 'random', description: 'Chọn hộp số mở phần thưởng hoặc câu hỏi bất ngờ.', interactiveKey: 'mystery-box' },
  { id: 'question-draw', number: '20', nameVi: 'Bốc thăm câu hỏi', group: 'random', description: 'Rút ngẫu nhiên câu hỏi ôn tập không lặp lại.', interactiveKey: 'question-draw' },
  { id: 'ambient-music', number: '21', nameVi: 'Nhạc nền lớp học', group: 'time', description: 'Âm thanh nền êm dịu giúp học sinh tập trung làm bài.', interactiveKey: 'ambient-music' },
  { id: 'class-rules', number: '22', nameVi: 'Bảng nội quy', group: 'class', description: 'Trình chiếu bộ nội quy lớp học tích cực.', interactiveKey: 'projector-board' },
  { id: 'teaching-calendar', number: '23', nameVi: 'Lịch giảng dạy', group: 'time', description: 'Ghi chú lịch dạy và mốc kiểm tra trong tuần.', interactiveKey: 'timetable' },
  { id: 'timetable', number: '24', nameVi: 'Thời khóa biểu', group: 'time', description: 'Bảng thời khóa biểu Thứ 2 – Thứ 7 chỉnh sửa nhanh.', interactiveKey: 'timetable' },
  { id: 'pomodoro', number: '25', nameVi: 'Pomodoro Timer', group: 'time', description: 'Chu kỳ học tập trung 25 phút – nghỉ 5 phút.', interactiveKey: 'countdown' },
  { id: 'exit-ticket', number: '26', nameVi: 'Phiếu đánh giá cuối giờ', group: 'interactive', description: 'Thu nhanh mức độ hiểu bài cuối tiết học.', interactiveKey: 'live-poll' },
  { id: 'headcount', number: '27', nameVi: 'Bộ đếm sĩ số', group: 'class', description: 'Đếm nhanh Có mặt / Vắng / Đi muộn theo lớp.', interactiveKey: 'attendance' },
  { id: 'text-projector', number: '28', nameVi: 'Công cụ trình chiếu văn bản', group: 'interactive', description: 'Phóng to đề bài, hướng dẫn lớn rõ trên máy chiếu.', interactiveKey: 'projector-board' },
  { id: 'task-board', number: '29', nameVi: 'Bảng theo dõi nhiệm vụ', group: 'class', description: 'Danh sách nhiệm vụ tiết học đánh dấu hoàn thành.', interactiveKey: 'task-board' },
  { id: 'classroom-screen', number: '30', nameVi: 'Màn hình điều khiển lớp học', group: 'interactive', description: 'Chế độ toàn màn hình kết hợp nhiều tiện ích song song.', interactiveKey: 'wheel' },
];
