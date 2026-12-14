(() => {
  const DATA = window.SITE_DATA;
  if (!DATA) return;

  const WA_BASE = `https://wa.me/${DATA.brand.whatsappPhone}?text=`;

  const bookingState = {
    shootType: DATA.shootTypes[0],
    packageId: DATA.packages.find((p) => p.recommended)?.id || DATA.packages[0].id,
    month: DATA.months[0],
    city: 'Алматы',
    guests: '2-4 человека',
    upsells: new Set(),
    studioHelp: false,
    name: '',
    comment: '',
  };

  const giftState = {
    recipient: '',
    packageId: DATA.packages.find((p) => p.recommended)?.id || DATA.packages[0].id,
    format: 'Электронный PDF',
  };

  let activeCategory = 'all';
  let activeGuideTab = DATA.guideTabs[0].id;
  let currentSeries = null;
  let currentSlideIdx = 0;

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  let toastTimer = null;
  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  async function copyText(text, okMessage) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMessage);
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = text;
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
      showToast(okMessage);
    }
  }

  /* =========================================================
     1. 2.5D PARALLAX HERO & ADAPTIVE HEADER
     ========================================================= */
  function initHeroParallaxAndHeader() {
    const header = $('#site-header');
    const hero = $('#hero');
    const sceneLayer = $('.layer-scene');
    const titleLayer = $('.hero-title-layer');
    const midLayer = $('.layer-mid');
    const nearLayer = $('.layer-near');

    const alwaysVisible = header?.classList.contains('is-always-visible');
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

    let heroVisible = Boolean(hero);
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;
    let rafId = 0;

    function updateHeader() {
      if (!header || alwaysVisible) return;
      if (window.scrollY > 72) {
        header.classList.add('is-visible');
      } else {
        header.classList.remove('is-visible');
      }
    }

    function applyTransforms() {
      rafId = 0;
      if (prefersReduced || !hero) return;

      const heroH = Math.max(hero.offsetHeight, 1);
      const scrollP = Math.max(0, Math.min(1, window.scrollY / heroH));

      curPx += (targetPx - curPx) * 0.12;
      curPy += (targetPy - curPy) * 0.12;

      if (sceneLayer) {
        const sx = curPx * 8;
        const sy = scrollP * 36 + curPy * 6;
        sceneLayer.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) scale(1.03)`;
      }
      if (titleLayer) {
        const ty = scrollP * 75 + curPy * 4;
        const op = Math.max(0, 1 - scrollP * 1.45);
        titleLayer.style.transform = `translate3d(${(curPx * 4).toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        titleLayer.style.opacity = op.toFixed(3);
      }
      if (midLayer) {
        const mx = -curPx * 14;
        const my = -scrollP * 34 - curPy * 8;
        const ms = 1 + scrollP * 0.04;
        midLayer.style.transform = `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) scale(${ms.toFixed(4)})`;
      }
      if (nearLayer) {
        const nx = -curPx * 24;
        const ny = -scrollP * 72 - curPy * 14;
        const ns = 1 + scrollP * 0.08;
        nearLayer.style.transform = `translate3d(${nx.toFixed(2)}px, ${ny.toFixed(2)}px, 0) scale(${ns.toFixed(4)})`;
      }

      if (
        heroVisible &&
        !coarsePointer &&
        (Math.abs(targetPx - curPx) > 0.002 || Math.abs(targetPy - curPy) > 0.002)
      ) {
        rafId = requestAnimationFrame(applyTransforms);
      }
    }

    function schedule() {
      if (!rafId && heroVisible && !prefersReduced) {
        rafId = requestAnimationFrame(applyTransforms);
      }
    }

    if (hero && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) schedule();
        },
        { threshold: 0 }
      );
      io.observe(hero);
    }

    window.addEventListener(
      'scroll',
      () => {
        updateHeader();
        if (heroVisible) schedule();
      },
      { passive: true }
    );

    if (hero && !coarsePointer && !prefersReduced) {
      hero.addEventListener(
        'mousemove',
        (e) => {
          const rect = hero.getBoundingClientRect();
          targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          schedule();
        },
        { passive: true }
      );
      hero.addEventListener('mouseleave', () => {
        targetPx = 0;
        targetPy = 0;
        schedule();
      });
    }

    updateHeader();
    applyTransforms();
  }

  /* =========================================================
     2. MOBILE DRAWER
     ========================================================= */
  function initMobileDrawer() {
    const toggle = $('#menu-toggle');
    const drawer = $('#mobile-drawer');
    const closeBtn = $('#drawer-close');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer || e.target.closest('a')) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) setOpen(false);
    });
  }

  /* =========================================================
     3. PHILOSOPHY
     ========================================================= */
  function renderPhilosophy() {
    const heading = $('#philosophy-heading');
    const lead = $('#philosophy-lead');
    const grid = $('#pillars-grid');
    if (!grid) return;

    if (heading) heading.textContent = DATA.philosophy.heading;
    if (lead) lead.textContent = DATA.philosophy.lead;
    grid.replaceChildren();
    for (const item of DATA.philosophy.pillars) {
      const card = el('article', 'pillar-card');
      card.append(el('h3', '', item.title), el('p', '', item.text));
      grid.appendChild(card);
    }
  }

  /* =========================================================
     4. PORTFOLIO & SERIES LIGHTBOX
     ========================================================= */
  function renderPortfolioFilters() {
    const bar = $('#portfolio-filters');
    if (!bar) return;
    bar.replaceChildren();
    for (const cat of DATA.categories) {
      const btn = el(
        'button',
        `filter-btn${cat.id === activeCategory ? ' is-active' : ''}`,
        cat.label
      );
      btn.type = 'button';
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        renderPortfolioFilters();
        renderPortfolioGrid();
      });
      bar.appendChild(btn);
    }
  }

  function renderPortfolioGrid() {
    const grid = $('#portfolio-grid');
    if (!grid) return;
    grid.replaceChildren();
    const list =
      activeCategory === 'all'
        ? DATA.series
        : DATA.series.filter((s) => s.category === activeCategory);

    list.forEach((series, idx) => {
      const isWide = series.aspect === 'landscape' && (activeCategory === 'all' || idx === 0);
      const card = el('button', `series-card${isWide ? ' is-wide' : ''}`);
      card.type = 'button';
      card.dataset.seriesId = series.id;

      const media = el('div', 'series-card-media');
      const img = el('img');
      img.src = series.cover;
      img.alt = `${series.title} - ${series.categoryLabel}`;
      img.loading = 'lazy';
      const count = el('span', 'series-count', `${series.photos.length} кадра`);
      media.append(img, count);

      const body = el('div', 'series-card-body');
      body.append(
        el('span', 'series-card-meta', `${series.categoryLabel} · ${series.location}`),
        el('h3', 'series-card-title', series.title),
        el('p', 'series-card-desc', series.description)
      );

      card.append(media, body);
      card.addEventListener('click', () => openSeriesModal(series.id));
      grid.appendChild(card);
    });
  }

  function updateLightboxSlide() {
    if (!currentSeries) return;
    const photo = currentSeries.photos[currentSlideIdx];
    const img = $('#series-main-img');
    if (!img) return;
    img.src = photo.src;
    img.alt = `${currentSeries.title}: ${photo.caption}`;
    $('#series-caption').textContent = `${currentSlideIdx + 1} / ${currentSeries.photos.length} · ${photo.caption}`;

    const thumbs = $('#series-thumbs');
    thumbs.replaceChildren();
    currentSeries.photos.forEach((p, idx) => {
      const btn = el('button', `thumb-btn${idx === currentSlideIdx ? ' is-active' : ''}`);
      btn.type = 'button';
      btn.setAttribute('aria-label', `Кадр ${idx + 1}`);
      const ti = el('img');
      ti.src = p.src;
      ti.alt = '';
      btn.appendChild(ti);
      btn.addEventListener('click', () => {
        currentSlideIdx = idx;
        updateLightboxSlide();
      });
      thumbs.appendChild(btn);
    });
  }

  function openSeriesModal(seriesId) {
    const found = DATA.series.find((s) => s.id === seriesId);
    const dialog = $('#series-dialog');
    if (!found || !dialog) return;
    currentSeries = found;
    currentSlideIdx = 0;
    $('#series-dialog-category').textContent = found.categoryLabel;
    $('#series-dialog-title').textContent = found.title;
    $('#series-dialog-location').textContent = found.location;
    $('#series-dialog-desc').textContent = found.description;
    updateLightboxSlide();
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  }

  function initSeriesDialog() {
    const dialog = $('#series-dialog');
    if (!dialog) return;
    $('#series-dialog-close').addEventListener('click', () => dialog.close());
    $('#series-prev').addEventListener('click', () => {
      if (!currentSeries) return;
      currentSlideIdx = (currentSlideIdx - 1 + currentSeries.photos.length) % currentSeries.photos.length;
      updateLightboxSlide();
    });
    $('#series-next').addEventListener('click', () => {
      if (!currentSeries) return;
      currentSlideIdx = (currentSlideIdx + 1) % currentSeries.photos.length;
      updateLightboxSlide();
    });
    $('#series-book-btn').addEventListener('click', () => {
      if (currentSeries) {
        bookingState.shootType = currentSeries.bookingGenre;
        renderBookingTypeChips();
        updateBookingPreview();
      }
      dialog.close();
      $('#booking')?.scrollIntoView({ behavior: 'smooth' });
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') $('#series-prev').click();
      if (e.key === 'ArrowRight') $('#series-next').click();
    });
  }

  /* =========================================================
     5. PRICING & UPSELLS (SYNCED WITH BOOKING)
     ========================================================= */
  function renderPackages() {
    const grid = $('#packages-grid');
    if (!grid) return;
    grid.replaceChildren();
    for (const pkg of DATA.packages) {
      const card = el('article', `package-card${pkg.recommended ? ' is-recommended' : ''}`);
      if (pkg.recommended) {
        card.appendChild(el('span', 'package-badge', 'Самый частый выбор'));
      }
      card.append(
        el('h3', 'package-name', pkg.name),
        el('p', 'package-price', pkg.price),
        el('p', 'package-duration', pkg.duration),
        el('p', 'package-summary', pkg.summary)
      );
      const ul = el('ul', 'package-features');
      for (const feat of pkg.features) {
        ul.appendChild(el('li', '', feat));
      }
      const btn = el(
        'button',
        `btn ${pkg.recommended ? 'btn-primary' : 'btn-dark'} btn-full`,
        'Выбрать пакет'
      );
      btn.type = 'button';
      btn.addEventListener('click', () => {
        bookingState.packageId = pkg.id;
        const pkgSel = $('#booking-package');
        if (pkgSel) pkgSel.value = pkg.id;
        updateBookingPreview();
        $('#booking')?.scrollIntoView({ behavior: 'smooth' });
      });
      card.append(ul, btn);
      grid.appendChild(card);
    }

    const policy = $('#package-policy');
    if (policy && DATA.packagePolicy) {
      policy.textContent = DATA.packagePolicy;
    }
  }

  function renderUpsells() {
    const list = $('#upsells-list');
    if (!list) return;
    list.replaceChildren();
    for (const up of DATA.upsells) {
      const row = el('div', 'upsell-item');
      const info = el('div', 'upsell-info');
      info.append(
        el('h4', '', `${up.name} · ${up.price}`),
        el('p', '', up.note)
      );
      const selected = bookingState.upsells.has(up.id);
      const btn = el(
        'button',
        `upsell-toggle${selected ? ' is-selected' : ''}`,
        selected ? 'Добавлено' : '+ Добавить'
      );
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(selected));
      btn.addEventListener('click', () => toggleUpsell(up.id));
      row.append(info, btn);
      list.appendChild(row);
    }
  }

  function toggleUpsell(id) {
    if (bookingState.upsells.has(id)) {
      bookingState.upsells.delete(id);
    } else {
      bookingState.upsells.add(id);
    }
    renderUpsells();
    renderBookingUpsellChips();
    updateBookingPreview();
  }

  /* =========================================================
     6. GIFT CERTIFICATE BUILDER
     ========================================================= */
  function initGiftBuilder() {
    const select = $('#gift-package');
    const recipientInput = $('#gift-recipient');
    if (!select || !recipientInput) return;

    const policyNote = $('#gift-policy-note');
    if (policyNote && DATA.giftPolicy) {
      policyNote.textContent = DATA.giftPolicy;
    }

    const formatBtns = document.querySelectorAll('#gift-format-group .seg-btn');

    select.replaceChildren();
    for (const pkg of DATA.packages) {
      const opt = el('option', '', `${pkg.name} - ${pkg.price}`);
      opt.value = pkg.id;
      if (pkg.id === giftState.packageId) opt.selected = true;
      select.appendChild(opt);
    }

    function updateGift() {
      const pkg = DATA.packages.find((p) => p.id === giftState.packageId) || DATA.packages[0];
      const rec = giftState.recipient.trim();
      $('#gift-recipient-preview').textContent = rec ? `Для ${rec}` : 'Для самых близких';
      $('#gift-package-preview').textContent = `${pkg.name} · ${pkg.price}`;
      $('#gift-format-preview').textContent = giftState.format;

      const msg = [
        'Татьяна, здравствуйте!',
        'Хочу оформить подарочный сертификат на фотосессию.',
        `Пакет: ${pkg.name} (${pkg.price})`,
        `Формат: ${giftState.format}`,
        rec ? `Для кого: ${rec}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      $('#gift-wa-btn').href = `${WA_BASE}${encodeURIComponent(msg)}`;
    }

    recipientInput.addEventListener('input', (e) => {
      giftState.recipient = e.target.value;
      updateGift();
    });

    select.addEventListener('change', (e) => {
      giftState.packageId = e.target.value;
      updateGift();
    });

    formatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        giftState.format = btn.dataset.format;
        formatBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        updateGift();
      });
    });

    updateGift();
  }

  /* =========================================================
     7. REVIEWS (CLIENT & WORKSHOP)
     ========================================================= */
  function renderReviewList(containerId, items) {
    const grid = $(containerId);
    if (!grid || !items) return;
    grid.replaceChildren();
    for (const r of items) {
      const card = el('article', 'review-card');
      const quote = el('blockquote', 'review-quote', `«${r.quote}»`);
      const meta = el('div', 'review-meta');
      meta.append(el('strong', '', r.author), el('span', '', r.context));
      card.append(quote, meta);
      grid.appendChild(card);
    }
  }

  /* =========================================================
     8. WORKSHOPS FULL PAGE (/workshops/)
     ========================================================= */
  function renderWorkshopsFullPage() {
    const grid = $('#workshops-full-grid');
    if (!grid) return;
    grid.replaceChildren();

    for (const ws of DATA.workshops) {
      const card = el('article', 'workshop-full-card');
      card.append(
        el('span', 'workshop-tag', ws.tag),
        el('h3', '', ws.title),
        el('p', 'workshop-format', ws.format),
        el('p', 'workshop-seats', ws.seatsNote || ''),
        el('p', 'workshop-summary', ws.summary)
      );

      const ul = el('ul', 'workshop-highlights');
      for (const h of ws.highlights) {
        ul.appendChild(el('li', '', h));
      }
      card.appendChild(ul);

      const footer = el('div', 'workshop-footer');
      footer.appendChild(el('span', 'workshop-price', ws.price));
      const waLink = el('a', 'btn btn-primary btn-sm', 'Записаться в WhatsApp');
      const msg = `Татьяна, здравствуйте! Интересует обучение: ${ws.tag} («${ws.title}»). Подскажите, пожалуйста, ближайшие даты и свободные места.`;
      waLink.href = `${WA_BASE}${encodeURIComponent(msg)}`;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      footer.appendChild(waLink);
      card.appendChild(footer);
      grid.appendChild(card);
    }
  }

  /* =========================================================
     9. SCHEDULE
     ========================================================= */
  function renderSchedule() {
    const grid = $('#schedule-grid');
    if (!grid) return;
    grid.replaceChildren();
    for (const item of DATA.schedule) {
      const card = el('article', 'schedule-card');
      card.append(
        el('h3', 'schedule-city', item.city),
        el('p', 'schedule-dates', item.dates),
        el('p', 'schedule-detail', item.detail)
      );
      const btn = el('button', 'btn btn-ghost', item.actionLabel);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        bookingState.city = item.cityValue;
        document.querySelectorAll('#booking-city-group .seg-btn').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.city === bookingState.city);
        });
        updateBookingPreview();
        $('#booking')?.scrollIntoView({ behavior: 'smooth' });
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
  }

  /* =========================================================
     10. PREPARATION GUIDE & FAQ (/guide/ & home link copy)
     ========================================================= */
  function renderGuideTabs() {
    const tabs = $('#guide-tabs');
    if (!tabs) return;
    tabs.replaceChildren();
    for (const tab of DATA.guideTabs) {
      const btn = el(
        'button',
        `guide-tab${tab.id === activeGuideTab ? ' is-active' : ''}`,
        tab.label
      );
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(tab.id === activeGuideTab));
      btn.addEventListener('click', () => {
        activeGuideTab = tab.id;
        renderGuideTabs();
        renderGuidePanel();
      });
      tabs.appendChild(btn);
    }
  }

  function renderGuidePanel() {
    const panel = $('#guide-panel');
    if (!panel) return;
    const tab = DATA.guideTabs.find((t) => t.id === activeGuideTab) || DATA.guideTabs[0];
    panel.replaceChildren();
    panel.append(
      el('h3', '', tab.title),
      el('p', 'guide-intro', tab.intro)
    );
    const ul = el('ul', 'guide-bullets');
    for (const b of tab.bullets) {
      ul.appendChild(el('li', '', b));
    }
    panel.appendChild(ul);

    if (tab.swatches && tab.swatches.length) {
      const row = el('div', 'swatches-row');
      for (const sw of tab.swatches) {
        const chip = el('span', 'swatch-chip');
        const dot = el('span', 'swatch-dot');
        dot.style.backgroundColor = sw.hex;
        chip.append(dot, el('span', '', sw.name));
        row.appendChild(chip);
      }
      panel.appendChild(row);
    }
  }

  function renderFaq() {
    const list = $('#faq-list');
    if (!list) return;
    list.replaceChildren();
    for (const item of DATA.faq) {
      const details = el('details', 'faq-item');
      details.append(el('summary', '', item.q), el('p', '', item.a));
      list.appendChild(details);
    }
  }

  function initGuideCopyLink() {
    const copyBtn = $('#copy-guide-link');
    if (!copyBtn) return;
    copyBtn.addEventListener('click', () => {
      const isGuidePage = document.body.dataset.page === 'guide';
      const url = isGuidePage
        ? `${window.location.origin}${window.location.pathname}`
        : new URL('guide/', window.location.href).href;
      copyText(url, 'Ссылка на гид скопирована');
    });
  }

  /* =========================================================
     11. SMART BOOKING BRIEF -> WHATSAPP
     ========================================================= */
  function renderBookingTypeChips() {
    const wrap = $('#booking-type-chips');
    if (!wrap) return;
    wrap.replaceChildren();
    for (const t of DATA.shootTypes) {
      const btn = el(
        'button',
        `chip-btn${t === bookingState.shootType ? ' is-active' : ''}`,
        t
      );
      btn.type = 'button';
      btn.addEventListener('click', () => {
        bookingState.shootType = t;
        renderBookingTypeChips();
        updateBookingPreview();
      });
      wrap.appendChild(btn);
    }
  }

  function renderBookingUpsellChips() {
    const wrap = $('#booking-upsell-chips');
    if (!wrap) return;
    wrap.replaceChildren();
    for (const up of DATA.upsells) {
      const active = bookingState.upsells.has(up.id);
      const btn = el('button', `chip-btn${active ? ' is-active' : ''}`, up.name);
      btn.type = 'button';
      btn.addEventListener('click', () => toggleUpsell(up.id));
      wrap.appendChild(btn);
    }
  }

  function buildBookingMessage() {
    const pkg = DATA.packages.find((p) => p.id === bookingState.packageId) || DATA.packages[0];
    const selectedUpsells = DATA.upsells
      .filter((u) => bookingState.upsells.has(u.id))
      .map((u) => u.name);

    const lines = [
      'Татьяна, здравствуйте!',
      `Интересует: ${bookingState.shootType}.`,
      `Пакет: ${pkg.name} (${pkg.price})`,
      `Город: ${bookingState.city}`,
      `Ориентировочно: ${bookingState.month}`,
      bookingState.guests.trim() ? `Участники: ${bookingState.guests.trim()}` : null,
      bookingState.studioHelp ? 'Локация: нужна помощь с подбором студии / локации' : null,
      selectedUpsells.length ? `Дополнительно: ${selectedUpsells.join(', ')}` : null,
      bookingState.name.trim() ? `Меня зовут: ${bookingState.name.trim()}` : null,
      bookingState.comment.trim() ? `Пожелания: ${bookingState.comment.trim()}` : null,
      'Подскажите, пожалуйста, свободные даты.',
    ];
    return lines.filter(Boolean).join('\n');
  }

  function updateBookingPreview() {
    const prev = $('#booking-preview-text');
    const waSubmit = $('#booking-wa-submit');
    if (!prev || !waSubmit) return;
    const msg = buildBookingMessage();
    prev.textContent = msg;
    waSubmit.href = `${WA_BASE}${encodeURIComponent(msg)}`;
  }

  function initBookingBuilder() {
    const pkgSelect = $('#booking-package');
    const monthSelect = $('#booking-month');
    if (!pkgSelect || !monthSelect) return;

    pkgSelect.replaceChildren();
    for (const pkg of DATA.packages) {
      const opt = el('option', '', `${pkg.name} - ${pkg.price}`);
      opt.value = pkg.id;
      if (pkg.id === bookingState.packageId) opt.selected = true;
      pkgSelect.appendChild(opt);
    }

    monthSelect.replaceChildren();
    for (const m of DATA.months) {
      const opt = el('option', '', m);
      opt.value = m;
      if (m === bookingState.month) opt.selected = true;
      monthSelect.appendChild(opt);
    }

    renderBookingTypeChips();
    renderBookingUpsellChips();

    pkgSelect.addEventListener('change', (e) => {
      bookingState.packageId = e.target.value;
      updateBookingPreview();
    });
    monthSelect.addEventListener('change', (e) => {
      bookingState.month = e.target.value;
      updateBookingPreview();
    });
    $('#booking-guests')?.addEventListener('input', (e) => {
      bookingState.guests = e.target.value;
      updateBookingPreview();
    });
    $('#booking-studio-help')?.addEventListener('change', (e) => {
      bookingState.studioHelp = Boolean(e.target.checked);
      updateBookingPreview();
    });
    $('#booking-name')?.addEventListener('input', (e) => {
      bookingState.name = e.target.value;
      updateBookingPreview();
    });
    $('#booking-comment')?.addEventListener('input', (e) => {
      bookingState.comment = e.target.value;
      updateBookingPreview();
    });

    document.querySelectorAll('#booking-city-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        bookingState.city = btn.dataset.city;
        document.querySelectorAll('#booking-city-group .seg-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        updateBookingPreview();
      });
    });

    $('#booking-copy-btn')?.addEventListener('click', () => {
      copyText(buildBookingMessage(), 'Текст заявки скопирован');
    });

    updateBookingPreview();
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function init() {
    const heroTagline = $('#hero-tagline');
    const heroMeta = $('#hero-meta');
    if (heroTagline) heroTagline.textContent = DATA.hero.subtitle;
    if (heroMeta) heroMeta.textContent = DATA.hero.note;

    initHeroParallaxAndHeader();
    initMobileDrawer();
    renderPhilosophy();
    renderPortfolioFilters();
    renderPortfolioGrid();
    initSeriesDialog();
    renderPackages();
    renderUpsells();
    initGiftBuilder();
    renderReviewList('#reviews-grid', DATA.reviews);
    renderReviewList('#workshop-reviews-grid', DATA.workshopReviews);
    renderWorkshopsFullPage();
    renderSchedule();
    renderGuideTabs();
    renderGuidePanel();
    renderFaq();
    initGuideCopyLink();
    initBookingBuilder();
  }

  init();
})();
