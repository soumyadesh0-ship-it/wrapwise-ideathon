(() => {
  'use strict';

  const SITE = window.SITE || {};
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const modalStack = [];
  let activeStepIndex = 0;
  let activeGalleryTab = null;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function getImage(key) {
    const entry = SITE.images && SITE.images[key];
    return entry || { url: '', alt: '' };
  }

  function formatINR(value) {
    if (value === null || value === undefined || value === '' || String(value).trim().toUpperCase() === 'TBD') {
      return 'TBD';
    }
    const num = Number(value);
    if (Number.isNaN(num)) return String(value);
    const hasDecimals = Math.abs(num % 1) > 0.001;
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2
    });
  }

  /* ------------------------------------------------------------------------
     A. SCROLL-DRIVEN HERO (transform & opacity only, via requestAnimationFrame)
     ------------------------------------------------------------------------ */
  function setupHero() {
    const hero = document.getElementById('hero');
    const stage = document.getElementById('hero-stage');
    const bgCream = document.getElementById('hero-bg-cream');
    const sqTL = document.getElementById('hero-sq-tl');
    const sqBR = document.getElementById('hero-sq-br');
    const lockup = document.getElementById('hero-lockup');
    const bfWrap = document.getElementById('hero-butterfly');
    const wmWrap = document.getElementById('hero-wordmark');
    const bfWhite = document.getElementById('bf-white');
    const bfMul = document.getElementById('bf-mulberry');
    const wmWhite = document.getElementById('wm-white');
    const wmMul = document.getElementById('wm-mulberry');
    const hint = document.getElementById('hero-scroll-hint');

    if (!hero || !stage || !lockup || !bfWrap || !wmWrap) return;

    if (hint && SITE.hero && SITE.hero.scrollHint) {
      hint.textContent = SITE.hero.scrollHint;
    }

    let rafPending = false;

    function applyHeroProgress() {
      rafPending = false;
      const stageH = stage.clientHeight || window.innerHeight || 800;
      const heroTop = hero.offsetTop;
      const maxScroll = Math.max(hero.offsetHeight - stageH, 1);
      const scrollY = window.scrollY || window.pageYOffset || 0;

      const reduce = reducedMotionQuery.matches;
      const p = reduce ? 1 : clamp((scrollY - heroTop) / maxScroll, 0, 1);

      const bfWidth = bfWrap.offsetWidth || 180;
      const wmWidth = wmWrap.offsetWidth || 200;
      const bfFinalW = bfWidth * 0.4;
      const gap = window.innerWidth < 520 ? 12 : 18;

      // Butterfly scales 1 -> 0.4 and shifts left of centre by p
      const bfScale = 1 - 0.6 * p;
      const bfX = -p * ((wmWidth + gap) / 2);
      bfWrap.style.transform = `translate3d(${bfX.toFixed(2)}px, 0, 0) scale(${bfScale.toFixed(4)})`;

      // Wordmark hidden at p=0; fades in and slides from +40px between p=0.35 and p=1
      const wmP = clamp((p - 0.35) / 0.65, 0, 1);
      const wmFinalX = (bfFinalW + gap) / 2;
      const wmX = wmFinalX + 40 * (1 - wmP);
      wmWrap.style.opacity = wmP.toFixed(3);
      wmWrap.style.transform = `translate3d(${wmX.toFixed(2)}px, 0, 0)`;

      // Background & logo colour change between p=0.6 and p=1
      const colorP = clamp((p - 0.6) / 0.4, 0, 1);
      if (bgCream) bgCream.style.opacity = colorP.toFixed(3);
      if (bfWhite) bfWhite.style.opacity = (1 - colorP).toFixed(3);
      if (wmWhite) wmWhite.style.opacity = (1 - colorP).toFixed(3);
      if (bfMul) bfMul.style.opacity = colorP.toFixed(3);
      if (wmMul) wmMul.style.opacity = colorP.toFixed(3);

      const sqOpacity = 1 - 0.72 * colorP;
      if (sqTL) sqTL.style.opacity = sqOpacity.toFixed(3);
      if (sqBR) sqBR.style.opacity = sqOpacity.toFixed(3);

      // Move final lockup to top of sticky stage as p reaches 1
      const liftP = reduce ? 1 : clamp((p - 0.45) / 0.55, 0, 1);
      const lockupY = reduce ? -(stageH * 0.14) : -liftP * (stageH * 0.28);
      lockup.style.transform = `translate3d(0, ${lockupY.toFixed(2)}px, 0)`;

      // Scroll hint appears near p=1 and fades out once user scrolls past hero
      if (hint) {
        const pastDistance = scrollY - (heroTop + maxScroll);
        const pastFade = pastDistance > 0 ? clamp(1 - pastDistance / 140, 0, 1) : 1;
        const hintIn = reduce ? 1 : clamp((p - 0.85) / 0.15, 0, 1);
        hint.style.opacity = (hintIn * pastFade).toFixed(3);
        hint.style.transform = `translate3d(0, ${lockupY.toFixed(2)}px, 0)`;
      }
    }

    function onScrollOrResize() {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(applyHeroProgress);
      }
    }

    applyHeroProgress();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', onScrollOrResize);
    }
  }

  /* ------------------------------------------------------------------------
     4. MOBILE NAVIGATION MENU
     ------------------------------------------------------------------------ */
  function setupNavigation() {
    const toggle = document.getElementById('nav-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    function closeMenu() {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      menu.hidden = open;
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
    });

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  /* ------------------------------------------------------------------------
     B. OVERVIEW VIDEO
     ------------------------------------------------------------------------ */
  function renderVideo() {
    const v = SITE.video;
    const frame = document.getElementById('video-frame');
    const heading = document.getElementById('overview-heading');
    const caption = document.getElementById('overview-caption');
    if (!v || !frame) return;

    if (heading && v.heading) heading.textContent = v.heading;
    if (caption && v.caption) caption.textContent = v.caption;

    const yt = (v.youtube || '').trim();
    if (yt) {
      let embedUrl = yt;
      if (!yt.startsWith('http')) {
        embedUrl = `https://www.youtube-nocookie.com/embed/${yt}`;
      } else if (yt.includes('watch?v=')) {
        const id = new URL(yt).searchParams.get('v');
        if (id) embedUrl = `https://www.youtube-nocookie.com/embed/${id}`;
      } else if (yt.includes('youtu.be/')) {
        const id = yt.split('youtu.be/')[1].split('?')[0];
        if (id) embedUrl = `https://www.youtube-nocookie.com/embed/${id}`;
      }
      const iframe = document.createElement('iframe');
      iframe.src = embedUrl;
      iframe.title = v.heading || 'wrapwise overview video';
      iframe.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      frame.replaceChildren(iframe);
      return;
    }

    const poster = getImage(v.poster);
    const video = document.createElement('video');
    video.controls = true;
    video.preload = 'metadata';
    if (poster.url) video.poster = poster.url;
    const source = document.createElement('source');
    source.src = v.src;
    source.type = 'video/mp4';
    video.append(source);
    frame.replaceChildren(video);
  }

  /* ------------------------------------------------------------------------
     C. PROBLEM AND SOLUTION
     ------------------------------------------------------------------------ */
  function renderProblemSolution() {
    const grid = document.getElementById('text-grid');
    const heading = document.getElementById('ps-heading');
    const text = SITE.text;
    if (!grid || !text) return;

    if (heading && text.sectionHeading) heading.textContent = text.sectionHeading;

    const blocks = [
      { tag: 'Problem', data: text.problem },
      { tag: 'Solution', data: text.solution },
      { tag: 'Audience', data: text.whoItIsFor }
    ];

    const frag = document.createDocumentFragment();
    blocks.forEach(({ tag, data }) => {
      if (!data) return;
      const card = el('article', 'text-card');
      card.append(
        el('span', 'chip-lime text-card__label', tag),
        el('h3', 'text-card__title', data.title),
        el('p', 'text-card__body', data.body)
      );
      frag.append(card);
    });
    grid.replaceChildren(frag);
  }

  /* ------------------------------------------------------------------------
     MODAL POPUP MANAGER (Focus trap + Esc close)
     ------------------------------------------------------------------------ */
  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((node) => !node.hidden && node.offsetParent !== null);
  }

  function openPopup(popupId, triggerEl, focusTargetEl) {
    const popup = document.getElementById(popupId);
    if (!popup) return;
    popup.hidden = false;
    document.body.style.overflow = 'hidden';
    modalStack.push({ popup, opener: triggerEl || document.activeElement });

    const focusables = getFocusable(popup);
    const firstFocus = focusTargetEl || focusables[0];
    if (firstFocus && typeof firstFocus.focus === 'function') {
      firstFocus.focus();
    }
  }

  function closeTopPopup() {
    const entry = modalStack.pop();
    if (!entry) return;
    entry.popup.hidden = true;
    if (modalStack.length === 0) {
      document.body.style.overflow = '';
    }
    if (entry.opener && typeof entry.opener.focus === 'function') {
      entry.opener.focus();
    }
  }

  function closePopupById(popupId) {
    const idx = modalStack.findIndex((m) => m.popup.id === popupId);
    if (idx === -1) return;
    while (modalStack.length > idx) {
      closeTopPopup();
    }
  }

  function setupModals() {
    document.querySelectorAll('[data-close-popup]').forEach((node) => {
      node.addEventListener('click', () => closePopupById(node.dataset.closePopup));
    });

    document.addEventListener('keydown', (e) => {
      if (modalStack.length === 0) return;
      const top = modalStack[modalStack.length - 1];

      if (e.key === 'Escape') {
        e.preventDefault();
        closeTopPopup();
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusable(top.popup);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     D. THE JOURNEY (9-step grid + popup with prev/next)
     ------------------------------------------------------------------------ */
  function updateStepPopup(index) {
    const steps = SITE.roadmap && SITE.roadmap.steps;
    if (!steps || !steps.length) return;
    activeStepIndex = ((index % steps.length) + steps.length) % steps.length;
    const step = steps[activeStepIndex];
    const imgData = getImage(step.image);

    document.getElementById('step-popup-title').textContent = `${step.step}. ${step.title}`;
    const imgEl = document.getElementById('step-popup-img');
    imgEl.src = imgData.url;
    imgEl.alt = imgData.alt || step.title;
    document.getElementById('step-popup-desc').textContent = step.description;
    document.getElementById('step-popup-rule').textContent = step.rule;
    document.getElementById('step-popup-counter').textContent = `Step ${activeStepIndex + 1} of ${steps.length}`;
  }

  function renderJourney() {
    const rm = SITE.roadmap;
    const grid = document.getElementById('journey-grid');
    if (!rm || !grid) return;

    const heading = document.getElementById('journey-heading');
    const sub = document.getElementById('journey-subtitle');
    if (heading && rm.heading) heading.textContent = rm.heading;
    if (sub && rm.subtitle) sub.textContent = rm.subtitle;

    const frag = document.createDocumentFragment();
    (rm.steps || []).forEach((step, idx) => {
      const btn = el('button', 'journey-tile');
      btn.type = 'button';
      btn.append(
        el('span', 'step-badge', String(step.step)),
        el('h3', 'journey-tile__title', step.title),
        el('p', 'journey-tile__summary', step.summary)
      );
      btn.addEventListener('click', () => {
        updateStepPopup(idx);
        openPopup('step-popup', btn);
      });
      frag.append(btn);
    });
    grid.replaceChildren(frag);

    document.getElementById('step-prev')?.addEventListener('click', () => updateStepPopup(activeStepIndex - 1));
    document.getElementById('step-next')?.addEventListener('click', () => updateStepPopup(activeStepIndex + 1));
  }

  /* ------------------------------------------------------------------------
     E. PRODUCT AND PACKAGING (popup gallery + click-to-enlarge)
     ------------------------------------------------------------------------ */
  function renderGalleryGrid() {
    const gal = SITE.gallery;
    const grid = document.getElementById('gallery-grid');
    if (!gal || !grid) return;
    const tab = (gal.tabs || []).find((t) => t.id === activeGalleryTab) || gal.tabs[0];
    if (!tab) return;

    grid.setAttribute('aria-labelledby', `gal-tab-${tab.id}`);
    const frag = document.createDocumentFragment();

    (tab.images || []).forEach((imgKey) => {
      const imgData = getImage(imgKey);
      const btn = el('button', 'gallery-thumb media-panel');
      btn.type = 'button';
      btn.setAttribute('aria-label', `Enlarge image: ${imgData.alt}`);

      const img = document.createElement('img');
      img.className = 'gallery-thumb__img';
      img.src = imgData.url;
      img.alt = imgData.alt;
      img.loading = 'lazy';

      const cap = el('span', 'gallery-thumb__cap', imgData.alt);
      btn.append(img, cap);

      btn.addEventListener('click', () => {
        const zoomImg = document.getElementById('zoom-img');
        const zoomTitle = document.getElementById('zoom-title');
        const zoomCaption = document.getElementById('zoom-caption');
        if (zoomImg) {
          zoomImg.src = imgData.url;
          zoomImg.alt = imgData.alt;
        }
        if (zoomTitle) zoomTitle.textContent = tab.label;
        if (zoomCaption) zoomCaption.textContent = imgData.alt;
        openPopup('zoom-popup', btn);
      });

      frag.append(btn);
    });

    grid.replaceChildren(frag);
  }

  function renderGallery() {
    const gal = SITE.gallery;
    if (!gal) return;

    const heading = document.getElementById('product-heading');
    const sub = document.getElementById('product-subtitle');
    const openBtn = document.getElementById('open-gallery-btn');
    const tabsWrap = document.getElementById('gallery-tabs');

    if (heading && gal.heading) heading.textContent = gal.heading;
    if (sub && gal.subtitle) sub.textContent = gal.subtitle;
    if (openBtn && gal.buttonLabel) openBtn.textContent = gal.buttonLabel;

    if (tabsWrap && gal.tabs && gal.tabs.length) {
      activeGalleryTab = gal.tabs[0].id;
      const frag = document.createDocumentFragment();

      gal.tabs.forEach((tab, idx) => {
        const btn = el('button', 'gallery-tab', tab.label);
        btn.type = 'button';
        btn.id = `gal-tab-${tab.id}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', 'gallery-grid');
        btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        btn.addEventListener('click', () => {
          activeGalleryTab = tab.id;
          tabsWrap.querySelectorAll('.gallery-tab').forEach((b) => {
            b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
          });
          renderGalleryGrid();
        });
        frag.append(btn);
      });

      tabsWrap.replaceChildren(frag);
      renderGalleryGrid();
    }

    openBtn?.addEventListener('click', () => {
      openPopup('gallery-popup', openBtn);
    });
  }

  /* ------------------------------------------------------------------------
     F & G. ACCORDIONS (Why this matters & Costs)
     ------------------------------------------------------------------------ */
  function setupAccordion(toggleId, panelId) {
    const btn = document.getElementById(toggleId);
    const panel = document.getElementById(panelId);
    if (!btn || !panel) return;

    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      panel.hidden = expanded;
      const icon = btn.querySelector('.accordion__icon');
      if (icon) icon.textContent = expanded ? '+' : '−';
    });
  }

  function renderStats() {
    const st = SITE.stats;
    const grid = document.getElementById('stats-grid');
    const sourceEl = document.getElementById('stats-source');
    const heading = document.getElementById('market-heading');
    if (!st || !grid) return;

    if (heading && st.heading) heading.textContent = st.heading;

    const frag = document.createDocumentFragment();
    (st.items || [])
      .filter((item) => item.show !== false)
      .forEach((item) => {
        const card = el('article', 'stat-card');
        card.append(
          el('div', 'stat-card__value', item.value),
          el('p', 'stat-card__label', item.label)
        );
        if (item.needs_check) {
          card.append(el('span', 'chip-lime stat-card__check', 'Needs verification'));
        }
        frag.append(card);
      });
    grid.replaceChildren(frag);

    if (sourceEl) {
      sourceEl.replaceChildren(document.createTextNode(`${st.sourceText} `));
      if (st.sourceUrl) {
        const a = el('a', '', st.sourceUrl);
        a.href = st.sourceUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        sourceEl.append(a);
      }
    }

    setupAccordion('market-toggle', 'market-panel');
  }

  function renderCosts() {
    const costs = SITE.costs;
    const stack = document.getElementById('costs-stack');
    const heading = document.getElementById('costs-heading');
    if (!costs || !stack) return;

    if (heading && costs.heading) heading.textContent = costs.heading;

    const frag = document.createDocumentFragment();

    // Table A: Product and packaging at scale
    if (costs.scaleTable) {
      const s = costs.scaleTable;
      const block = el('div', 'cost-block');
      block.append(el('h3', 'cost-block__title', s.title));

      const scroll = el('div', 'table-scroll');
      const table = el('table', 'cost-table');

      const thead = document.createElement('thead');
      const r1 = document.createElement('tr');
      const thItem = el('th', '', 'Item');
      thItem.rowSpan = 2;
      r1.append(thItem);
      const vols = s.volumes || [1000, 5000, 10000];
      vols.forEach((v) => {
        const th = el('th', 'num', `${v.toLocaleString('en-IN')} units`);
        th.colSpan = 2;
        r1.append(th);
      });
      const r2 = document.createElement('tr');
      vols.forEach(() => {
        r2.append(el('th', 'num', 'Unit'), el('th', 'num is-total', 'Total'));
      });
      thead.append(r1, r2);

      const tbody = document.createElement('tbody');
      (s.rows || []).forEach((row) => {
        const tr = document.createElement('tr');
        tr.append(el('td', '', row.item));
        vols.forEach((v) => {
          tr.append(
            el('td', 'num', formatINR(row.units?.[v])),
            el('td', 'num is-total', formatINR(row.totals?.[v]))
          );
        });
        tbody.append(tr);
      });

      const tfoot = document.createElement('tfoot');
      const fr = document.createElement('tr');
      fr.append(el('td', 'is-total', s.summaryTotal?.label || 'Total'));
      vols.forEach((v) => {
        fr.append(
          el('td', 'num is-total', formatINR(s.summaryTotal?.units?.[v])),
          el('td', 'num is-total', formatINR(s.summaryTotal?.totals?.[v]))
        );
      });
      tfoot.append(fr);

      table.append(thead, tbody, tfoot);
      scroll.append(table);
      block.append(scroll);
      if (s.note) block.append(el('p', 'cost-block__note', s.note));
      frag.append(block);
    }

    // Table B: Sampling
    if (costs.samplingTable) {
      const samp = costs.samplingTable;
      const block = el('div', 'cost-block');
      block.append(el('h3', 'cost-block__title', samp.title));

      const scroll = el('div', 'table-scroll');
      const table = el('table', 'cost-table');

      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      [
        ['Item', ''],
        ['Quantity', 'num'],
        ['Unit cost', 'num'],
        ['Total', 'num is-total'],
        ['Purpose', '']
      ].forEach(([lbl, cls]) => hr.append(el('th', cls, lbl)));
      thead.append(hr);

      const tbody = document.createElement('tbody');
      (samp.rows || []).forEach((row) => {
        const tr = document.createElement('tr');
        tr.append(
          el('td', '', row.item),
          el('td', 'num', row.quantity || 'TBD'),
          el('td', 'num', formatINR(row.unitCost)),
          el('td', 'num is-total', formatINR(row.total)),
          el('td', '', row.purpose)
        );
        tbody.append(tr);
      });

      const tfoot = document.createElement('tfoot');
      const fr = document.createElement('tr');
      const lbl = el('td', 'is-total', samp.summaryTotal?.label || 'Total');
      lbl.colSpan = 3;
      fr.append(lbl, el('td', 'num is-total', formatINR(samp.summaryTotal?.total)), el('td', '', ''));
      tfoot.append(fr);

      table.append(thead, tbody, tfoot);
      scroll.append(table);
      block.append(scroll);
      if (samp.note) block.append(el('p', 'cost-block__note', samp.note));
      
      frag.append(block);
    }

    stack.replaceChildren(frag);
    setupAccordion('costs-toggle', 'costs-panel');
  }

  /* ------------------------------------------------------------------------
     H. TEAM
     ------------------------------------------------------------------------ */
  function renderTeam() {
    const team = SITE.team;
    const grid = document.getElementById('team-grid');
    const heading = document.getElementById('team-heading');
    const sub = document.getElementById('team-subtitle');
    if (!team || !grid) return;

    if (heading && team.heading) heading.textContent = team.heading;
    if (sub && team.subtitle) sub.textContent = team.subtitle;

    const frag = document.createDocumentFragment();
    const mentorFrag = document.createDocumentFragment();
    [...(team.members || []), team.mentor].filter(Boolean).forEach((m) => {
      const card = el('article', 'team-card');
      const imgData = getImage(m.photo);

      const media = el('div', 'team-card__media');
      const imgWrap = el('div', 'team-card__img-wrap media-panel');
      const img = document.createElement('img');
      img.src = imgData.url;
      img.alt = imgData.alt || m.name;
      img.loading = 'lazy';
      if (m.imgPosition) img.style.objectPosition = m.imgPosition;
      if (m.imgZoom && m.imgZoom !== 1) {
        img.style.transform = `scale(${m.imgZoom})`;
        img.style.transformOrigin = m.imgPosition || 'center';
      }
      imgWrap.append(img);
      media.append(imgWrap);

      const body = el('div', 'team-card__body');
      body.append(
        el('h3', 'team-card__name', m.name),
        el('p', 'team-card__role', `Role: ${m.role}`),
        el('p', 'team-card__college', `${m.branch} · ${m.college}`)
      );

      if (m.phone && m.phone.trim()) {
        const phoneP = el('p', 'team-card__phone');
        const tel = el('a', '', m.phone);
        tel.href = `tel:${m.phone.replace(/\s+/g, '')}`;
        phoneP.append(document.createTextNode('Phone: '), tel);
        body.append(phoneP);
      }

      if (m.email && m.email !== 'TBD') {
        const emailP = el('p', 'team-card__email');
        const mail = el('a', '', m.email);
        mail.href = `mailto:${m.email}`;
        emailP.append(mail);
        body.append(emailP);
      }

      if (m.linkedin && m.linkedin !== 'TBD') {
        const actions = el('div', 'team-card__actions');
        const li = el('a', 'btn-primary btn-sm', 'LinkedIn');
        li.href = m.linkedin;
        li.target = '_blank';
        li.rel = 'noopener noreferrer';
        actions.append(li);
        body.append(actions);
      }

      card.append(media, body);
      frag.append(card);
    });

    grid.replaceChildren(frag);
    const mentorGrid = document.getElementById('mentor-grid');
    if (mentorGrid) mentorGrid.replaceChildren(mentorFrag);
  }

  /* ------------------------------------------------------------------------
     I. CONTACT & FOOTER
     ------------------------------------------------------------------------ */
  function renderContactAndFooter() {
    const c = SITE.contact;
    const card = document.getElementById('contact-card');
    const heading = document.getElementById('contact-heading');
    const brand = document.getElementById('footer-brand');
    const copy = document.getElementById('footer-copy');
    if (brand && c && c.footerBrand) brand.textContent = c.footerBrand;
    if (copy && c && c.footerText) copy.textContent = c.footerText;
    if (!c || !card) return;

    if (heading && c.heading) heading.textContent = c.heading;
    if (brand && c.footerBrand) brand.textContent = c.footerBrand;
    if (copy && c.footerText) copy.textContent = c.footerText;

    const grid = el('div', 'contact-grid');

    // Email
    const emailItem = el('div', 'contact-item');
    emailItem.append(el('span', 'contact-item__label', 'Email'));
    const emailVal = el('div', 'contact-item__value');
    if (c.email && c.email !== 'TBD') {
      const a = el('a', '', c.email);
      a.href = `mailto:${c.email}`;
      emailVal.append(a);
    } else {
      emailVal.textContent = 'TBD';
    }
    emailItem.append(emailVal);
    grid.append(emailItem);

    // Optional Instagram
    if (c.instagram && c.instagram.trim()) {
      const igItem = el('div', 'contact-item');
      igItem.append(el('span', 'contact-item__label', 'Instagram'));
      const igVal = el('div', 'contact-item__value');
      const handle = c.instagram.replace(/^@/, '');
      const a = el('a', '', c.instagram.startsWith('http') ? c.instagram : `@${handle}`);
      a.href = c.instagram.startsWith('http') ? c.instagram : `https://instagram.com/${handle}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      igVal.append(a);
      igItem.append(igVal);
      grid.append(igItem);
    }

    // Location
    const locItem = el('div', 'contact-item');
    locItem.append(
      el('span', 'contact-item__label', 'Location'),
      el('div', 'contact-item__value', c.location || 'PCCOE, Pune')
    );
    grid.append(locItem);

    card.replaceChildren(grid);
  }

  /* ------------------------------------------------------------------------
     INIT
     ------------------------------------------------------------------------ */
  function init() {
    setupHero();
    setupNavigation();
    setupModals();
    renderVideo();
    renderProblemSolution();
    renderJourney();
    renderGallery();
    renderStats();
    renderCosts();
    renderTeam();
    renderContactAndFooter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
