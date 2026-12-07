/**
 * File cấu hình nhanh nội dung hiển thị & nhạc nền.
 * Khi muốn đổi tiêu đề, câu phụ đề, footer hay âm lượng nhạc, chỉ cần sửa tại đây.
 */
window.SITE_CONFIG = {
  pageTitle: 'Artworks & Messages - Birthday Fan Project',
  mainTitle: 'Artworks & Messages',
  subCaption: '🎀 Happy Birthday! Fan Artworks & Wishes Collection 🎀',
  footerText: 'Made with 🩷 & 🍰 for Birthday Celebration ',
  labels: {
    infoBtn: 'INFO',
    shuffleNote: 'Thứ tự & Icon ngẫu nhiên ✦',
    onlyImages: 'Only Images',
    onlyMessages: 'Only messages',
    shuffleBtn: 'Shuffle',
    bgmOn: 'BGM: On',
    bgmOff: 'BGM: Off',
  },

  bgm: {
    autoPlayOnLoad: true, // Tự bật khi vào trang (hoặc ngay cú click đầu tiên nếu trình duyệt chặn)
    volume: 0.65,         // Âm lượng từ 0.0 đến 1.0
    fallbackSynth: true,  // Phát giai điệu hộp nhạc Happy Birthday dự phòng nếu thiếu file .mp3
  },
};