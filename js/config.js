window.SITE_CONFIG = {
  pageTitle: 'Artworks & Messages - Birthday Fan Project',
  mainTitle: 'Artworks & Messages',
  subCaption: '🎀 Happy Birthday! Fan Artworks & Wishes Collection 🎀',
  footerText: 'Made with 🩷 & 🍰 for Birthday Celebration',
  showAtPrefix: true, // Tự động thêm @ trước tên người gửi (ví dụ: @NinaFan)
  defaultIcon: 'icons/default.png', // File icon chỉ định khi không có <tên file icon> hoặc không tìm thấy trong icons/

  labels: {
    infoBtn: 'INFO',
    shuffleBtn: 'Shuffle',
    bgmOn: 'BGM: On',
    bgmOff: 'BGM: Off',
    voiceNoteTitle: 'Voice / Audio Message',
  },

  bgm: {
    autoPlayOnLoad: true,
    volume: 0.65,         // Âm lượng BGM bình thường (65%)
    duckedVolume: 0.035,  // Tự giảm BGM xuống 3.5% khi phát video/sound của từng bài
    fallbackSynth: true,
  },
};