(function () {
  const siteCfg = window.SITE_CONFIG || {};
  const labels = siteCfg.labels || {};

  // Nạp dữ liệu chuẩn từ data.js (do build_data.py xuất ra)
  const RAW_SUBMISSIONS = Array.isArray(window.SUBMISSIONS) ? window.SUBMISSIONS : [];
  const ICON_POOL = Array.isArray(window.ICONS) ? window.ICONS : [];

  // Áp dụng nội dung chữ từ js/config.js
  if (siteCfg.pageTitle) document.title = siteCfg.pageTitle;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };
  setText('mainTitle', siteCfg.mainTitle);
  setText('subCaption', siteCfg.subCaption);
  setText('footerText', siteCfg.footerText);
  setText('infoBtnLabel', labels.infoBtn);
  setText('shuffleNoteLabel', labels.shuffleNote);
  setText('onlyImagesLabel', labels.onlyImages);
  setText('onlyMessagesLabel', labels.onlyMessages);
  setText('shuffleBtnLabel', labels.shuffleBtn);

  // SVG mặc định xinh xắn khi thư mục icons/ chưa có file nào
  const DEFAULT_ICON_SVG = `
    <svg class="w-5 h-5 text-berry-500" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  `;

  let currentList = [];
  let filterMode = 'all'; // 'all' | 'images' | 'messages'

  function shuffleArray(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function assignShuffledIcons(items) {
    if (!ICON_POOL.length) {
      return items.map((item) => ({ ...item, assignedIcon: null }));
    }

    let deck = shuffleArray(ICON_POOL);
    let deckIndex = 0;
    let lastPicked = null;

    return items.map((item) => {
      if (deckIndex >= deck.length) {
        deck = shuffleArray(ICON_POOL);
        if (deck.length > 1 && deck[0] === lastPicked) {
          const swapIdx = 1 + Math.floor(Math.random() * (deck.length - 1));
          [deck[0], deck[swapIdx]] = [deck[swapIdx], deck[0]];
        }
        deckIndex = 0;
      }

      const chosenIcon = deck[deckIndex++];
      lastPicked = chosenIcon;
      return { ...item, assignedIcon: chosenIcon };
    });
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
    return `<img src="${safeSrc}" alt="Mascot icon" loading="lazy" class="w-full h-full object-contain rounded-[10px]" onerror="this.parentElement.innerHTML=\`${DEFAULT_ICON_SVG.replace(/"/g, '&quot;')}\`" />`;
  }

  // ==================== RENDER GIAO DIỆN THẺ ====================
  const cardsGrid = document.getElementById('cardsGrid');
  const emptyState = document.getElementById('emptyState');
  const emptyTitle = document.getElementById('emptyTitle');
  const emptyDesc = document.getElementById('emptyDesc');
  const emptyResetBtn = document.getElementById('emptyResetBtn');
  const counterLabel = document.getElementById('counterLabel');

  function renderCards() {
    const filtered = currentList.filter((item) => {
      const hasImage = Boolean(item.image);
      if (filterMode === 'images' && !hasImage) return false;
      if (filterMode === 'messages' && hasImage) return false;
      return true;
    });

    counterLabel.textContent = `Đang hiển thị ${filtered.length} / ${currentList.length} bài gửi`;

    if (filtered.length === 0) {
      cardsGrid.innerHTML = '';
      emptyState.classList.remove('hidden');

      if (currentList.length === 0) {
        emptyTitle.textContent = 'Chưa có dữ liệu ảnh & lời chúc!';
        emptyDesc.innerHTML =
          'Hãy đặt file vào 3 thư mục đồng cấp <code>images/</code>, <code>messages/</code> và <code>icons/</code> (tên file dạng <code>&lt;tên người đăng&gt;_xxxxx.&lt;đuôi&gt;</code>), sau đó chạy <code>python build_data.py</code>.';
        emptyResetBtn.classList.add('hidden');
      } else {
        emptyTitle.textContent = 'Không có bài gửi nào trong mục lọc này!';
        emptyDesc.textContent = 'Tắt bộ lọc để xem toàn bộ tranh vẽ và lời chúc nhé.';
        emptyResetBtn.classList.remove('hidden');
      }
      return;
    }

    emptyState.classList.add('hidden');
    cardsGrid.innerHTML = filtered
      .map((item, idx) => {
        const delay = Math.min(idx * 40, 400);
        const hasImage = Boolean(item.image);

        return `
          <article
            style="animation-delay: ${delay}ms"
            class="masonry-item bg-cream-50 border-2 border-berry-300/85 rounded-2xl overflow-hidden shadow-md hover:shadow-xl hover:border-berry-400 transition-all duration-200"
          >
            <!-- Card Header -->
            <div class="bg-berry-200/90 px-4 py-3 flex items-center justify-between border-b border-berry-300/75">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-9 h-9 rounded-xl bg-cream-50 border border-berry-300 overflow-hidden flex items-center justify-center p-0.5 shrink-0 shadow-xs">
                  ${renderAvatarContent(item.assignedIcon)}
                </div>
                <h2 class="font-display font-bold text-base sm:text-lg text-berry-800 truncate">
                  ${escapeHtml(item.name)}
                </h2>
              </div>

              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide shrink-0 ${
                hasImage
                  ? 'bg-berry-500 text-white'
                  : 'bg-cream-50 text-berry-700 border border-berry-300'
              }">
                ${hasImage ? 'ARTWORK' : 'MESSAGE'}
              </span>
            </div>

            <!-- Card Body -->
            <div class="p-4 sm:p-5">
              ${
                hasImage
                  ? `
                    <div
                      onclick="openLightbox(${item.id})"
                      class="group relative cursor-zoom-in rounded-xl overflow-hidden border border-berry-200 bg-cream-100"
                    >
                      <img
                        src="${escapeHtml(item.image)}"
                        alt="Fanart của ${escapeHtml(item.name)}"
                        loading="lazy"
                        class="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <div class="absolute bottom-2.5 right-2.5 px-3 py-1 rounded-full bg-berry-800/80 text-cream-50 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                        🔍 Phóng to
                      </div>
                    </div>
                    ${
                      item.message
                        ? `<p class="mt-3 text-xs sm:text-sm font-semibold text-berry-700/95 leading-relaxed whitespace-pre-line">${escapeHtml(item.message)}</p>`
                        : ''
                    }
                  `
                  : `
                    <p class="text-sm sm:text-[15px] font-semibold text-berry-800 leading-relaxed whitespace-pre-line">
                      ${escapeHtml(item.message)}
                    </p>
                  `
              }
            </div>
          </article>
        `;
      })
      .join('');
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
    lbAuthor.textContent = item.name;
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
  const onlyImagesToggle = document.getElementById('onlyImagesToggle');
  const onlyMessagesToggle = document.getElementById('onlyMessagesToggle');

  onlyImagesToggle.addEventListener('change', () => {
    if (onlyImagesToggle.checked) {
      onlyMessagesToggle.checked = false;
      filterMode = 'images';
    } else {
      filterMode = 'all';
    }
    renderCards();
  });

  onlyMessagesToggle.addEventListener('change', () => {
    if (onlyMessagesToggle.checked) {
      onlyImagesToggle.checked = false;
      filterMode = 'messages';
    } else {
      filterMode = 'all';
    }
    renderCards();
  });

  function shuffleCardsAndIcons() {
    const shuffledCards = shuffleArray(RAW_SUBMISSIONS);
    currentList = assignShuffledIcons(shuffledCards);
  }

  function resetAllFilters() {
    onlyImagesToggle.checked = false;
    onlyMessagesToggle.checked = false;
    filterMode = 'all';
    shuffleCardsAndIcons();
    renderCards();
  }

  emptyResetBtn.addEventListener('click', resetAllFilters);

  document.getElementById('shuffleBtn').addEventListener('click', () => {
    shuffleCardsAndIcons();
    renderCards();
    showToast('Đã đảo ngẫu nhiên bài gửi & chia lại icon ✨');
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

  // Thông báo nhỏ (Toast)
  function showToast(msg) {
    let toast = document.getElementById('toastBox');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toastBox';
      toast.className =
        'fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-berry-800 text-cream-50 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-full shadow-lg transition-opacity duration-300';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      toast.style.opacity = '0';
    }, 2200);
  }

  // ==================== KHỞI TẠO KHI LOAD TRANG ====================
  window.addEventListener('DOMContentLoaded', () => {
    shuffleCardsAndIcons();
    renderCards();
  });
})();