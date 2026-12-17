export type PlayableEngine = 'matching' | 'quiz' | 'word' | 'box';

export interface GameTemplateItem {
  number: string;
  slug: string;
  nameEn: string;
  nameVi: string;
  engine: PlayableEngine;
  category: string;
}

export interface GameContentItem {
  prompt: string;
  answer: string;
  options?: string[];
}

export const GAMES_40_CATALOG: GameTemplateItem[] = [
  { number: '01', slug: 'matching-pairs', nameEn: 'Matching Pairs', nameVi: 'Ghép cặp', engine: 'matching', category: 'Ghi nhớ & Ghép cặp' },
  { number: '02', slug: 'memory-game', nameEn: 'Memory Game', nameVi: 'Lật thẻ ghi nhớ', engine: 'matching', category: 'Ghi nhớ & Ghép cặp' },
  { number: '03', slug: 'quiz', nameEn: 'Quiz', nameVi: 'Trắc nghiệm', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '04', slug: 'true-or-false', nameEn: 'True or False', nameVi: 'Đúng hoặc sai', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '05', slug: 'word-search', nameEn: 'Word Search', nameVi: 'Tìm từ', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '06', slug: 'crossword', nameEn: 'Crossword', nameVi: 'Ô chữ', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '07', slug: 'unscramble', nameEn: 'Unscramble', nameVi: 'Sắp xếp chữ cái', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '08', slug: 'missing-word', nameEn: 'Missing Word', nameVi: 'Điền từ còn thiếu', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '09', slug: 'anagram', nameEn: 'Anagram', nameVi: 'Đảo chữ', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '10', slug: 'hangman', nameEn: 'Hangman', nameVi: 'Đoán từ', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '11', slug: 'bingo', nameEn: 'Bingo', nameVi: 'Bingo học tập', engine: 'box', category: 'Lớp học & May mắn' },
  { number: '12', slug: 'spin-the-wheel', nameEn: 'Spin the Wheel', nameVi: 'Vòng quay', engine: 'box', category: 'Lớp học & May mắn' },
  { number: '13', slug: 'open-the-box', nameEn: 'Open the Box', nameVi: 'Mở hộp bí mật', engine: 'box', category: 'Lớp học & May mắn' },
  { number: '14', slug: 'lucky-number', nameEn: 'Lucky Number', nameVi: 'Con số may mắn', engine: 'box', category: 'Lớp học & May mắn' },
  { number: '15', slug: 'mystery-picture', nameEn: 'Mystery Picture', nameVi: 'Bức tranh bí ẩn', engine: 'box', category: 'Lớp học & May mắn' },
  { number: '16', slug: 'balloon-pop', nameEn: 'Balloon Pop', nameVi: 'Làm vỡ bóng bay', engine: 'quiz', category: 'Tương tác & Phản xạ' },
  { number: '17', slug: 'maze-challenge', nameEn: 'Maze Challenge', nameVi: 'Mê cung kiến thức', engine: 'quiz', category: 'Phiêu lưu & STEAM' },
  { number: '18', slug: 'group-sort', nameEn: 'Group Sort', nameVi: 'Phân loại', engine: 'matching', category: 'Tư duy & Sắp xếp' },
  { number: '19', slug: 'rank-order', nameEn: 'Rank Order', nameVi: 'Sắp xếp thứ tự', engine: 'matching', category: 'Tư duy & Sắp xếp' },
  { number: '20', slug: 'label-diagram', nameEn: 'Label Diagram', nameVi: 'Gắn nhãn hình ảnh', engine: 'matching', category: 'Tư duy & Sắp xếp' },
  { number: '21', slug: 'drag-and-drop', nameEn: 'Drag and Drop', nameVi: 'Kéo thả đáp án', engine: 'matching', category: 'Tư duy & Sắp xếp' },
  { number: '22', slug: 'sentence-builder', nameEn: 'Sentence Builder', nameVi: 'Sắp xếp câu', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '23', slug: 'listening-challenge', nameEn: 'Listening Challenge', nameVi: 'Nghe và chọn', engine: 'quiz', category: 'Từ vựng & Ngôn ngữ' },
  { number: '24', slug: 'spelling-bee', nameEn: 'Spelling Bee', nameVi: 'Đánh vần', engine: 'word', category: 'Từ vựng & Ngôn ngữ' },
  { number: '25', slug: 'picture-quiz', nameEn: 'Picture Quiz', nameVi: 'Đoán hình', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '26', slug: 'audio-quiz', nameEn: 'Audio Quiz', nameVi: 'Đoán âm thanh', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '27', slug: 'speed-quiz', nameEn: 'Speed Quiz', nameVi: 'Trả lời nhanh', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '28', slug: 'team-battle', nameEn: 'Team Battle', nameVi: 'Thi đấu đội', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '29', slug: 'knowledge-race', nameEn: 'Knowledge Race', nameVi: 'Đường đua kiến thức', engine: 'quiz', category: 'Trắc nghiệm & Thi đấu' },
  { number: '30', slug: 'treasure-hunt', nameEn: 'Treasure Hunt', nameVi: 'Truy tìm kho báu', engine: 'box', category: 'Phiêu lưu & STEAM' },
  { number: '31', slug: 'escape-room', nameEn: 'Escape Room', nameVi: 'Giải đố thoát phòng', engine: 'quiz', category: 'Phiêu lưu & STEAM' },
  { number: '32', slug: 'board-game', nameEn: 'Board Game', nameVi: 'Cờ bàn học tập', engine: 'box', category: 'Phiêu lưu & STEAM' },
  { number: '33', slug: 'fishing-game', nameEn: 'Fishing Game', nameVi: 'Câu cá kiến thức', engine: 'quiz', category: 'Tương tác & Phản xạ' },
  { number: '34', slug: 'space-mission', nameEn: 'Space Mission', nameVi: 'Nhiệm vụ không gian', engine: 'quiz', category: 'Phiêu lưu & STEAM' },
  { number: '35', slug: 'math-challenge', nameEn: 'Math Challenge', nameVi: 'Thử thách toán học', engine: 'quiz', category: 'Phiêu lưu & STEAM' },
  { number: '36', slug: 'knowledge-tower', nameEn: 'Knowledge Tower', nameVi: 'Xây tháp kiến thức', engine: 'quiz', category: 'Tương tác & Phản xạ' },
  { number: '37', slug: 'guess-who', nameEn: 'Guess Who', nameVi: 'Đoán nhân vật', engine: 'matching', category: 'Ghi nhớ & Ghép cặp' },
  { number: '38', slug: 'spot-the-difference', nameEn: 'Spot the Difference', nameVi: 'Tìm điểm khác biệt', engine: 'box', category: 'Tương tác & Phản xạ' },
  { number: '39', slug: 'puzzle', nameEn: 'Puzzle', nameVi: 'Ghép hình', engine: 'matching', category: 'Ghi nhớ & Ghép cặp' },
  { number: '40', slug: 'adventure-quest', nameEn: 'Adventure Quest', nameVi: 'Phiêu lưu học tập', engine: 'quiz', category: 'Phiêu lưu & STEAM' },
];

export const DEFAULT_GAME_ITEMS: GameContentItem[] = [
  { prompt: 'Thủ đô của Việt Nam là gì?', answer: 'Hà Nội', options: ['Hà Nội', 'Đà Nẵng', 'Huế', 'Cần Thơ'] },
  { prompt: 'Giá trị của 3² + 4² bằng bao nhiêu?', answer: '25', options: ['14', '20', '25', '49'] },
  { prompt: 'Hành tinh nào gần Mặt Trời nhất?', answer: 'Sao Thủy', options: ['Sao Hỏa', 'Sao Kim', 'Sao Thủy', 'Trái Đất'] },
  { prompt: 'Công thức hóa học của nước là gì?', answer: 'H2O', options: ['CO2', 'H2O', 'O2', 'NaCl'] },
  { prompt: 'Trong STEAM, chữ E đại diện cho lĩnh vực nào?', answer: 'Engineering', options: ['Education', 'Energy', 'Engineering', 'Economics'] },
  { prompt: 'Quá trình cây xanh tạo chất hữu cơ nhờ ánh sáng gọi là gì?', answer: 'Quang hợp', options: ['Hô hấp', 'Quang hợp', 'Bay hơi', 'Ngưng tụ'] },
];

export function generateSessionPin(): string {
  return String(100000 + Math.floor(Math.random() * 900000));
}

export function calculateGameScore(isCorrect: boolean, currentStreak: number): { delta: number; nextStreak: number } {
  if (!isCorrect) return { delta: 0, nextStreak: 0 };
  const nextStreak = currentStreak + 1;
  const streakBonus = Math.min(50, (nextStreak - 1) * 10);
  return { delta: 100 + streakBonus, nextStreak };
}
