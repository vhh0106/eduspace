# EduSpace — Hệ Thống Thiết Kế (`DESIGN_SYSTEM.md`)

## 1. Phong cách: Modern Education SaaS
- Sáng sủa, tinh tế, nhiều khoảng trắng có chủ đích, phân cấp thông tin rõ ràng để giáo viên không am hiểu công nghệ vẫn thao tác tự tin ngay lần đầu.
- Hỗ trợ đầy đủ **Light Mode** và **Dark Mode** thông qua CSS Custom Properties (`[data-theme="dark"]` / `.dark`), cho phép Admin ghi đè màu thương hiệu (White-label) tại runtime.
- Tuân thủ **WCAG 2.2 AA**: tỷ lệ tương phản chữ ≥ 4.5:1, focus ring rõ ràng (`focus-visible:ring-2`), hỗ trợ điều hướng bàn phím và `prefers-reduced-motion`.

## 2. Bảng màu chuẩn (Brand Tokens)
| Token | Light Mode | Dark Mode | Mục đích |
|---|---|---|---|
| `--color-primary` | `#4F46E5` (Indigo 600) | `#6366F1` (Indigo 500) | CTA chính, liên kết, trạng thái đang chọn |
| `--color-secondary` | `#06B6D4` (Cyan 500) | `#22D3EE` (Cyan 400) | Điểm nhấn công nghệ, AI, badge phụ |
| `--color-accent` | `#F59E0B` (Amber 500) | `#FBBF24` (Amber 400) | Huy hiệu, sao thưởng, ưu đãi, nổi bật |
| `--color-success` | `#10B981` (Emerald 500) | `#34D399` (Emerald 400) | Hoàn thành, xác nhận, thanh toán thành công |
| `--color-danger` | `#EF4444` (Red 500) | `#F87171` (Red 400) | Cảnh báo, lỗi, hành động xóa |
| `--color-bg` | `#F8FAFC` (Slate 50) | `#0B1120` | Nền trang tổng thể |
| `--color-surface` | `#FFFFFF` | `#111827` | Nền card, modal, sidebar |
| `--color-text` | `#0F172A` (Slate 900) | `#F8FAFC` | Văn bản chính |
| `--color-muted` | `#475569` (Slate 600) | `#94A3B8` | Văn bản mô tả, metadata |

## 3. Typography (Tối ưu dấu tiếng Việt)
- **Heading & UI chính**: `Be Vietnam Pro` (Google Fonts, subset `vietnamese`, weights `500, 600, 700, 800`).
- **Body & Số liệu**: `Inter` (subset `vietnamese`, weights `400, 500, 600, 700`, `tabular-nums` cho bảng điểm & doanh thu).
- **Khu vực Học sinh (`/student`, `/games`)**: `Nunito` (subset `vietnamese`, bo tròn thân thiện, dễ đọc cho trẻ em).

## 4. Hệ thống 22 Component dùng chung (`src/components/ui/`)
1. `Button` (variants: primary, secondary, outline, ghost, danger, accent; loading state)
2. `Input` (label, hint, error message, left/right icon, password toggle)
3. `Select` (accessible native/custom select)
4. `Modal` (ESC close, focus trap, backdrop)
5. `Drawer` (slide-over panel cho bộ lọc, chi tiết, mobile menu)
6. `Dropdown` (keyboard-navigable action menu)
7. `DataTable` (sorting, search, empty/loading state, responsive scroll)
8. `Card` (header, body, footer, interactive hover)
9. `Tabs` (ARIA `tablist`, keyboard arrows)
10. `Tooltip` (hover + focus accessible)
11. `Toast` (success/error/warning/info, auto-dismiss, ARIA `status`)
12. `FileUpload` (drag & drop zone, MIME & size validation)
13. `RichTextEditor` (toolbar định dạng cơ bản + chèn công thức/liên kết, mở rộng Tiptap cho Blog)
14. `SearchBar` (debounce, nút xóa nhanh, phím tắt `⌘K`)
15. `Pagination` (số trang, kích thước trang, điều hướng)
16. `Breadcrumb` (semantic `<nav aria-label="Breadcrumb">`)
17. `Skeleton` (loading placeholder mượt mà)
18. `EmptyState` (icon, tiêu đề, mô tả, CTA hành động)
19. `ErrorState` (thông báo lỗi rõ ràng, nút thử lại)
20. `Sidebar` (collapsible, nhóm điều hướng, badge trạng thái)
21. `Navbar` (Header + Mega Menu + Language/Theme switchers)
22. `CommandPalette` (`Ctrl+K` / `⌘K` tìm kiếm toàn hệ thống & điều hướng nhanh)

## 5. Phân tách trải nghiệm theo 4 vai trò
- **Giáo viên**: Bố cục năng suất cao, nút **Tạo nhanh** nổi bật, widget kéo-thả, bảng dữ liệu gọn gàng.
- **Học sinh**: Font `Nunito`, màu sắc sinh động, minh họa gamification, thanh tiến độ & huy hiệu thân thiện.
- **Phụ huynh**: Tối giản, tập trung thẳng vào lịch học, điểm danh, kết quả và nhận xét của con.
- **Quản trị viên**: Mật độ thông tin tối ưu, 40 mục sidebar phân nhóm rõ ràng, KPI cards & biểu đồ Recharts.
