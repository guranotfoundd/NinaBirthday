(function () {
  const siteCfg = window.SITE_CONFIG || {};
  const labels = siteCfg.labels || {};

  const RAW_SUBMISSIONS = Array.isArray(window.SUBMISSIONS) ? window.SUBMISSIONS : [];
  const ICON_POOL = Array.isArray(window.ICONS) ? window.ICONS : [];

  if (siteCfg.pageTitle) document.title = siteCfg.pageTitle;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };
  setText('mainTitle', siteCfg.mainTitle);
  setText('subCaption', siteCfg.subCaption);
  setText('footerText', siteCfg.footerText);
  setText('infoBtnLabel', labels.infoBtn);
  setText('shuffleBtnLabel', labels.shuffleBtn);

  const DEFAULT_ICON_SVG = `
    <svg class="w-6 h-6 text-berry-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  `;

  let currentList = [];
  let filterMode = 'all';

  function formatDisplayName(rawName) {
    const clean = (rawName || 'Anonymous').trim();
    if (siteCfg.showAtPrefix === false) return clean;
    return clean.startsWith('@') ? clean : '@' + clean;
  }

  function detectItemType(item) {
    if (item.type) return item.type;
    if (item.video) return 'video';
    if (item.sound || item.audio) return 'sound';
    if (item.image) return 'image';
    return 'message';
  }

  function shuffleArray(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Tạo bảng tra cứu tên file icon (không đuôi, chữ thường) -> đường dẫn trong icons/
  const iconLookup = new Map();
  ICON_POOL.forEach((iconPath) => {
    const cleanFile = String(iconPath).split('/').pop().split('?')[0];
    const baseName = cleanFile.replace(/\.[^.]+$/, '').toLowerCase();
    if (baseName && !iconLookup.has(baseName)) {
      iconLookup.set(baseName, iconPath);
    }
  });

  function resolveIconForItem(item) {
    const fallbackIcon = siteCfg.defaultIcon || null;
    const rawPath = item.file || item.image || item.video || item.sound || item.audio || '';
    const fileName = String(rawPath).split('/').pop().split('?')[0];
    const stem = fileName.replace(/\.[^.]+$/, '');

    // Cấu trúc: <tên người dùng>_<tên file icon>_blablabla
    const parts = stem.split('_');
    if (parts.length >= 3) {
      const iconKey = parts[1].trim().toLowerCase();
      if (iconKey && iconLookup.has(iconKey)) {
        return iconLookup.get(iconKey);
      }
    }

    // Nếu chỉ có <tên người dùng> hoặc <tên file icon> không có trong folder icons/
    return fallbackIcon;
  }

  function assignIconsByCondition(items) {
    return items.map((item) => ({
      ...item,
      resolvedType: detectItemType(item),
      assignedIcon: resolveIconForItem(item),
    }));
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderAvatarContent(iconPath) {
    if (!iconPath) return DEFAULT_ICON_SVG;
    const safeSrc = escapeHtml(iconPath);
    return `<img src="${safeSrc}" alt="Mascot" loading="lazy" class="w-full h-full object-contain rounded-[10px]" onerror="this.parentElement.innerHTML=\`${DEFAULT_ICON_SVG.replace(/"/g, '&quot;')}\`" />`;
  }

  // ==================== ĐIỀU KIỆN DUCKING BGM KHI PHÁT VIDEO / SOUND ====================
  function pauseOtherCardMedia(currentMedia) {
    document.querySelectorAll('.card-media').forEach((mediaEl) => {
      if (mediaEl !== currentMedia && !mediaEl.paused) {
        mediaEl.pause();
      }
    });
  }

  function hasAnyCardMediaPlaying() {
    return Array.from(document.querySelectorAll('.card-media')).some(
      (mediaEl) => !mediaEl.paused && !mediaEl.ended
    );
  }

  function attachCardMediaListeners() {
    document.querySelectorAll('.card-media').forEach((mediaEl) => {
      mediaEl.addEventListener('play', () => {
        pauseOtherCardMedia(mediaEl);
        if (window.BGM_CONTROLLER) {
          window.BGM_CONTROLLER.duckForMedia();
        }
      });

      const handleMediaStop = () => {
        setTimeout(() => {
          if (!hasAnyCardMediaPlaying() && window.BGM_CONTROLLER) {
            window.BGM_CONTROLLER.restoreAfterMedia();
          }
        }, 60);
      };

      mediaEl.addEventListener('pause', handleMediaStop);
      mediaEl.addEventListener('ended', handleMediaStop);
    });
  }

  // ==================== RENDER GIAO DIỆN THẺ 2 KHUNG ====================
  const cardsGrid = document.getElementById('cardsGrid');
  const emptyState = document.getElementById('emptyState');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptyDesc = document.getElementById('emptyDesc');
  const emptyResetBtn = document.getElementById('emptyResetBtn');
  const counterLabel = document.getElementById('counterLabel');

  function renderCards() {
    // Nếu đang phát video/sound mà người dùng đổi bộ lọc thì trả âm lượng BGM về bình thường
    if (window.BGM_CONTROLLER) {
      window.BGM_CONTROLLER.restoreAfterMedia();
    }

    const filtered = currentList.filter((item) => {
      if (filterMode === 'all') return true;
      return item.resolvedType === filterMode;
    });

    if (counterLabel) {
      counterLabel.textContent = `${filtered.length} / ${currentList.length} bài gửi`;
    }

    if (filtered.length === 0) {
      cardsGrid.innerHTML = '';
      emptyState.classList.remove('hidden');

      if (currentList.length === 0) {
        emptyTitle.textContent = 'Chưa có bài gửi nào!';
        emptyDesc.innerHTML =
          'Đặt file vào <code>images/</code>, <code>videos/</code>, <code>sounds/</code>, <code>messages/</code> và <code>icons/</code> rồi chạy <code>python3 build_data.py</code>.';
        emptyResetBtn.classList.add('hidden');
      } else {
        emptyTitle.textContent = 'Không có bài gửi nào trong mục này!';
        emptyDesc.textContent = 'Bấm "All" để xem toàn bộ tranh vẽ, video, âm thanh và lời chúc nhé.';
        emptyResetBtn.classList.remove('hidden');
      }
      return;
    }

    emptyState.classList.add('hidden');
    cardsGrid.innerHTML = filtered
      .map((item) => {
        const displayName = formatDisplayName(item.name);
        const type = item.resolvedType;

        let innerContentHtml = '';
        if (type === 'image' && item.image) {
          innerContentHtml = `
            <div onclick="openLightbox(${item.id})" class="artwork-zoom-trigger group relative rounded-lg overflow-hidden bg-cream-100">
              <img
                src="${escapeHtml(item.image)}"
                alt="Artwork của ${escapeHtml(displayName)}"
                loading="lazy"
                class="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            </div>
            ${item.message ? `<p class="message-text mt-2.5 text-xs sm:text-sm font-semibold text-berry-700 whitespace-pre-line">${escapeHtml(item.message)}</p>` : ''}
          `;
        } else if (type === 'video' && item.video) {
          innerContentHtml = `
            <video
              class="card-media w-full max-h-[440px] rounded-lg bg-black block"
              src="${escapeHtml(item.video)}"
              controls
              playsinline
              preload="metadata"
            ></video>
            ${item.message ? `<p class="message-text mt-2.5 text-xs sm:text-sm font-semibold text-berry-700 whitespace-pre-line">${escapeHtml(item.message)}</p>` : ''}
          `;
        } else if (type === 'sound' && (item.sound || item.audio)) {
          const soundSrc = item.sound || item.audio;
          innerContentHtml = `
            <div class="flex flex-col gap-2.5 py-1">
              <div class="flex items-center gap-2.5 text-xs sm:text-sm font-extrabold text-berry-700">
                <span class="w-8 h-8 rounded-full bg-berry-200 border border-berry-400 flex items-center justify-center shrink-0">🎵</span>
                <span>${escapeHtml(labels.voiceNoteTitle || 'Voice / Audio Message')}</span>
              </div>
              <audio
                class="card-media w-full h-10"
                src="${escapeHtml(soundSrc)}"
                controls
                preload="metadata"
              ></audio>
            </div>
            ${item.message ? `<p class="message-text mt-2.5 text-xs sm:text-sm font-semibold text-berry-700 whitespace-pre-line">${escapeHtml(item.message)}</p>` : ''}
          `;
        } else {
          innerContentHtml = `
            <p class="message-text text-sm sm:text-[15px] font-semibold text-berry-800 leading-relaxed whitespace-pre-line">${escapeHtml(item.message)}</p>
          `;
        }

        return `
          <article class="sketch-card">
            <!-- Mascot / Icon nhô ra góc trên bên trái -->
            <div class="sketch-mascot">
              ${renderAvatarContent(item.assignedIcon)}
            </div>

            <!-- Hàng @Tên phía trên khung lồng -->
            <div class="sketch-header">
              <h2 class="sketch-author">${escapeHtml(displayName)}</h2>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-cream-50 text-berry-700 border border-berry-300 shrink-0">
                ${escapeHtml(type)}
              </span>
            </div>

            <!-- Khung chữ nhật viền hồng nhạt lồng bên trong -->
            <div class="sketch-inner-box">
              ${innerContentHtml}
            </div>
          </article>
        `;
      })
      .join('');

    attachCardMediaListeners();
  }

  // ==================== LIGHTBOX & MODAL ====================
  const lightboxModal = document.getElementById('lightboxModal');
  const lbAvatar = document.getElementById('lbAvatar');
  const lbAuthor = document.getElementById('lbAuthor');
  const lbImage = document.getElementById('lbImage');
  const lbCaptionBox = document.getElementById('lbCaptionBox');

  window.openLightbox = function (id) {
    const item = currentList.find((x) => x.id === id);
    if (!item || !item.image) return;
    lbAvatar.innerHTML = renderAvatarContent(item.assignedIcon);
    lbAuthor.textContent = formatDisplayName(item.name);
    lbImage.src = item.image;
    if (item.message) {
      lbCaptionBox.textContent = item.message;
      lbCaptionBox.classList.remove('hidden');
    } else {
      lbCaptionBox.classList.add('hidden');
    }
    lightboxModal.classList.remove('hidden');
  };

  function closeLightbox() {
    lightboxModal.classList.add('hidden');
    lbImage.src = '';
  }

  document.getElementById('closeLightboxBtn').addEventListener('click', closeLightbox);
  lightboxModal.addEventListener('click', (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  const helpModal = document.getElementById('helpModal');
  document.getElementById('helpBtn').addEventListener('click', () => helpModal.classList.remove('hidden'));
  document.getElementById('closeHelpBtn').addEventListener('click', () => helpModal.classList.add('hidden'));
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.classList.add('hidden');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      helpModal.classList.add('hidden');
    }
  });

  // ==================== BỘ LỌC & SHUFFLE ====================
  document.querySelectorAll('#filterButtons .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#filterButtons .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      filterMode = btn.dataset.filter || 'all';
      renderCards();
    });
  });

  function shuffleCardsAndIcons() {
    const shuffledCards = shuffleArray(RAW_SUBMISSIONS);
    currentList = assignIconsByCondition(shuffledCards);
  }

  emptyResetBtn.addEventListener('click', () => {
    filterMode = 'all';
    document.querySelectorAll('#filterButtons .filter-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.filter === 'all');
    });
    renderCards();
  });

  document.getElementById('shuffleBtn').addEventListener('click', () => {
    shuffleCardsAndIcons();
    renderCards();
  });

  // ==================== NÚT CUỘN LÊN ĐẦU TRANG ====================
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 280) {
      scrollTopBtn.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-3');
    } else {
      scrollTopBtn.classList.add('opacity-0', 'pointer-events-none', 'translate-y-3');
    }
  });
  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('DOMContentLoaded', () => {
    shuffleCardsAndIcons();
    renderCards();
  });
})();