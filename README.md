# Lexora — English Learning Studio (PWA)

Ứng dụng web học tiếng Anh hiện đại, tối giản, có thể học trực tiếp trên trình duyệt hoặc cài đặt như ứng dụng độc lập (PWA) trên iOS & Android.

## Tính năng chính

- **Flashcard SRS (SM-2)**: Lật thẻ 3D, phát âm chuẩn US/UK (có chế độ đọc chậm 0.7x), phím tắt `Space` / `1-4`, tự động tính ngày ôn tập tiếp theo.
- **Trắc nghiệm nhanh (Quiz)**: Ôn phản xạ hai chiều Anh–Việt & Việt–Anh kèm ví dụ ngữ cảnh.
- **Nghe chép chính tả (Dictation)**: Luyện nghe thụ động & chủ động với tốc độ thường/chậm và gợi ý từ.
- **Luyện nói & Shadowing (Speaking)**: Sử dụng Web Speech Recognition chấm điểm độ chính xác từng từ khi đọc từ vựng hoặc cả câu.
- **Tạo bộ từ cá nhân & Dán nhanh danh sách**: Hỗ trợ tạo bộ từ mới hoặc dán danh sách `từ - nghĩa - ví dụ` để chuyển thành thẻ tự động.
- **Đồng bộ đám mây Supabase**: Lưu tài khoản, bộ từ cá nhân, tiến độ SRS, chuỗi ngày học (Streak), điểm XP và lịch sử phiên học với Row-Level Security (RLS).
- **Hỗ trợ Dark/Light mode & PWA**: Giao diện tối giản, cài ra màn hình chính điện thoại.

## Skills tích hợp trong dự án (`.agents/skills/`)

- `frontend-design` (Anthropic)
- `ui-ux-pro-max` (Next Level Builder)
- `web-design-guidelines` (Vercel Labs)
- `composition-patterns` (Vercel Labs)

## Biến môi trường

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```
