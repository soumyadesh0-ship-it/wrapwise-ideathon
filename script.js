(() => {
  'use strict';

  const HERO_BG_START = [200, 16, 126];   // #C8107E Vivid Magenta
  const HERO_BG_END = [251, 242, 232];    // #FBF2E8 Cream
  const HERO_FG_START = [255, 255, 255];  // #FFFFFF White
  const HERO_FG_END = [95, 0, 50];        // #5F0032 Mulberry Wood

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = {
    galleryTabs: [],
    activeTabId: null,
    lightboxIndex: 0,
    lastFocusedTrigger: null
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function lerpChannel(a, b, t) {
    return Math.round(a + (b - a) * t);
  }

  function lerpRgb(start, end, t) {
    return `rgb(${lerpChannel(start[0], end[0], t)}, ${lerpChannel(start[1], end[1], t)}, ${lerpChannel(start[2], end[2], t)})`;
  }

  function isTBD(value) {
    return typeof value === 'string' && value.trim().toUpperCase() === 'TBD';
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function makeBadge(label, variant = 'badge-lime') {
    return el('span', `badge ${variant}`, label);
  }

  function renderValueOrTBD(value) {
    if (value === null || value === undefined || value === '' || isTBD(value)) {
      const wrap = el('span', 'tbd-wrap');
      wrap.append(el('span', 'tbd-text', 'TBD'), makeBadge('Placeholder'));
      return wrap;
    }
    return document.createTextNode(String(value));
  }

  function formatINR(value) {
    if (value === null || value === undefined || value === '' || isTBD(value)) {
      return null;
    }
    const num = Number(value);
    if (Number.isNaN(num)) {
      return String(value);
    }
    const hasDecimals = Math.abs(num % 1) > 0.001;
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2
    });
  }

  function renderCurrencyOrTBD(value) {
    const formatted = formatINR(value);
    if (formatted === null) {
      return renderValueOrTBD('TBD');
    }
    return document.createTextNode(formatted);
  }

  function createMediaElement({ image, webp, alt, eager = false }) {
    const img = document.createElement('img');
    img.src = image;
    img.alt = alt || '';
    if (!eager) {
      img.loading = 'lazy';
    }
    img.decoding = 'async';

    if (webp && webp.trim()) {
      const picture = document.createElement('picture');
      const source = document.createElement('source');
      source.srcset = webp.trim();
      source.type = 'image/webp';
      picture.append(source, img);
      return { wrapper: picture, img };
    }
    return { wrapper: img, img };
  }

  /* ------------------------------------------------------------------------
     HERO SVG INLINE + SCROLL-LINKED TRANSITION
     ------------------------------------------------------------------------ */
  async function inlineHeroLogo() {
    const container = document.getElementById('hero-logo');
    if (!container) return;

    try {
      const res = await fetch('./assets/logo-white.svg');
      if (!res.ok) return;
      const svgText = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, 'image/svg+xml');
      const svg = doc.querySelector('svg');
      if (!svg) return;

      svg.querySelectorAll('[stroke="#FFFFFF"], [stroke="#ffffff"], [stroke="white"]').forEach((n) => {
        n.setAttribute('stroke', 'currentColor');
      });
      svg.querySelectorAll('[fill="#FFFFFF"], [fill="#ffffff"], [fill="white"]').forEach((n) => {
        n.setAttribute('fill', 'currentColor');
      });
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', 'auto');
      container.replaceChildren(svg);
    } catch {
      // Keeps the static <img> fallback cleanly if fetch is unavailable (e.g. file://)
    }
  }

  function setupHeroScroll() {
    const root = document.documentElement;
    const floatingNav = document.getElementById('floating-nav');
    const navLinks = floatingNav ? floatingNav.querySelectorAll('a') : [];
    let rafId = null;

    function updateFromScroll() {
      rafId = null;
      const vh = window.innerHeight || 800;
      const transitionDistance = Math.max(vh * 0.4, 1);
      const progress = clamp(window.scrollY / transitionDistance, 0, 1);

      root.style.setProperty('--hero-bg', lerpRgb(HERO_BG_START, HERO_BG_END, progress));
      root.style.setProperty('--hero-fg', lerpRgb(HERO_FG_START, HERO_FG_END, progress));

      const cueOpacity = clamp(1 - (window.scrollY / (vh * 0.18)), 0, 1);
      root.style.setProperty('--hero-cue-opacity', cueOpacity.toFixed(3));

      if (floatingNav) {
        const showNav = window.scrollY > vh * 0.42;
        floatingNav.classList.toggle('is-visible', showNav);
        floatingNav.setAttribute('aria-hidden', showNav ? 'false' : 'true');
        navLinks.forEach((link) => {
          link.tabIndex = showNav ? 0 : -1;
        });
      }
    }

    function requestUpdate() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    }

    updateFromScroll();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
  }

  /* ------------------------------------------------------------------------
     SITE COPY HYDRATION
     ------------------------------------------------------------------------ */
  function hydrateSiteCopy(site) {
    if (!site) return;

    if (site.hero) {
      const headline = document.getElementById('hero-headline');
      const meta = document.getElementById('hero-meta');
      const scrollText = document.getElementById('hero-scroll-text');
      if (headline && site.hero.headline) headline.textContent = site.hero.headline;
      if (meta && site.hero.meta) meta.textContent = site.hero.meta;
      if (scrollText && site.hero.scrollCue) scrollText.textContent = site.hero.scrollCue;
    }

    if (site.sections) {
      Object.entries(site.sections).forEach(([key, sec]) => {
        const eyebrow = document.getElementById(`${key}-eyebrow`);
        const title = document.getElementById(`${key}-title`);
        const subtitle = document.getElementById(`${key}-subtitle`);
        if (eyebrow && sec.eyebrow) eyebrow.textContent = sec.eyebrow;
        if (title && sec.title) title.textContent = sec.title;
        if (subtitle && sec.subtitle) subtitle.textContent = sec.subtitle;
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. WHO IT'S FOR + LIME CURVE
     ------------------------------------------------------------------------ */
  function buildSmoothPath(points) {
    if (points.length < 2) return '';
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? 0 : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function drawJourneyCurve() {
    const board = document.getElementById('journey-board');
    const svg = document.getElementById('journey-curve');
    const casing = document.getElementById('journey-curve-casing');
    const line = document.getElementById('journey-curve-line');
    if (!board || !svg || !casing || !line) return;

    const dots = Array.from(board.querySelectorAll('.journey-dot'));
    if (dots.length < 2) return;

    const boardRect = board.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) return;

    svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);

    const points = dots.map((dot) => {
      const r = dot.getBoundingClientRect();
      return {
        x: r.left - boardRect.left + r.width / 2,
        y: r.top - boardRect.top + r.height / 2
      };
    });

    const d = buildSmoothPath(points);
    casing.setAttribute('d', d);
    line.setAttribute('d', d);
  }

  function renderJourney(data) {
    const list = document.getElementById('journey-stages');
    if (!list || !data?.stages) return;

    const desktopOffsetsY = [50, 36, 24, 12, 2];
    const mobileOffsetsX = [-4, 5, -3, 5, 0];

    const frag = document.createDocumentFragment();
    data.stages.forEach((item, index) => {
      const li = el('li', 'journey-stage');
      li.dataset.stage = item.id || String(index + 1);

      const dotSlot = el('div', 'journey-dot-slot');
      const dot = el('span', 'journey-dot');
      dot.setAttribute('aria-hidden', 'true');
      dot.style.setProperty('--dot-offset-y', `${desktopOffsetsY[index] ?? 24}px`);
      dot.style.setProperty('--dot-offset-x', `${mobileOffsetsX[index] ?? 0}px`);
      dotSlot.append(dot);

      const card = el('article', 'card journey-card');
      const head = el('div', 'journey-card__head');
      const title = el('h3', 'journey-card__title', item.stage);
      const feeling = el('span', 'journey-feeling', item.feeling);
      head.append(title, feeling);

      const dl = el('dl', 'journey-dl');
      const rows = [
        ['Does', item.does],
        ['Thinks', item.thinks],
        ['Feels', item.feels],
        ['Outcome', item.outcome]
      ];
      rows.forEach(([label, val]) => {
        const rowWrap = el('div', 'journey-row');
        const dt = el('dt', '', label);
        const dd = el('dd');
        dd.append(renderValueOrTBD(val));
        rowWrap.append(dt, dd);
        dl.append(rowWrap);
      });

      card.append(head, dl);
      li.append(dotSlot, card);
      frag.append(li);
    });

    list.replaceChildren(frag);

    const board = document.getElementById('journey-board');
    if (board && 'ResizeObserver' in window) {
      const ro = new ResizeObserver(() => window.requestAnimationFrame(drawJourneyCurve));
      ro.observe(board);
    }
    window.addEventListener('resize', () => window.requestAnimationFrame(drawJourneyCurve), { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.requestAnimationFrame(drawJourneyCurve));
    }
    window.requestAnimationFrame(drawJourneyCurve);
  }

  /* ------------------------------------------------------------------------
     3. ROADMAP
     ------------------------------------------------------------------------ */
  function renderRoadmap(data) {
    const list = document.getElementById('roadmap-list');
    if (!list || !data?.milestones) return;

    const reduceMotion = reducedMotionQuery.matches;
    const frag = document.createDocumentFragment();

    data.milestones.forEach((step) => {
      const li = el('li', reduceMotion ? 'roadmap-item' : 'roadmap-item js-reveal');

      const badge = el('span', 'roadmap-badge', String(step.step));
      badge.setAttribute('aria-hidden', 'true');

      const card = el('article', 'card roadmap-card');
      const title = el('h3', 'roadmap-card__title', `${step.step}. ${step.title}`);
      const desc = el('p', 'roadmap-card__desc');
      desc.append(renderValueOrTBD(step.description));

      const rule = el('div', 'roadmap-rule');
      rule.append(el('span', 'roadmap-rule__label', 'Rule'), el('span', '', step.rule));

      const figure = el('figure', 'roadmap-media');
      const { wrapper } = createMediaElement({
        image: step.image,
        webp: step.webp,
        alt: step.alt || `Milestone ${step.step}: ${step.title}`
      });
      figure.append(wrapper);

      card.append(title, desc, rule, figure);
      li.append(badge, card);
      frag.append(li);
    });

    list.replaceChildren(frag);

    if (reduceMotion) return;

    const items = list.querySelectorAll('.roadmap-item.js-reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    items.forEach((item) => observer.observe(item));
  }

  /* ------------------------------------------------------------------------
     4. GALLERY + LIGHTBOX
     ------------------------------------------------------------------------ */
  function getActiveTab() {
    return state.galleryTabs.find((t) => t.id === state.activeTabId) || state.galleryTabs[0];
  }

  function renderGalleryItems() {
    const masonry = document.getElementById('gallery-masonry');
    const panel = document.getElementById('gallery-panel');
    const tab = getActiveTab();
    if (!masonry || !panel || !tab) return;

    panel.setAttribute('aria-labelledby', `tab-${tab.id}`);
    const frag = document.createDocumentFragment();

    tab.items.forEach((item, idx) => {
      const figure = el('figure', 'gallery-item');
      const trigger = el('button', 'card gallery-trigger');
      trigger.type = 'button';
      trigger.setAttribute('aria-label', `Open image: ${item.alt || tab.label}`);
      trigger.addEventListener('click', () => openLightbox(idx, trigger));

      const { wrapper } = createMediaElement({
        image: item.image,
        webp: item.webp,
        alt: item.alt || `${tab.label} ${idx + 1}`
      });

      const caption = el('figcaption', 'gallery-caption');
      if (isTBD(item.caption)) {
        caption.append(el('span', '', item.alt || `${tab.label} ${idx + 1}`), makeBadge('Placeholder'));
      } else {
        caption.append(el('span', '', item.caption || item.alt || ''));
      }

      trigger.append(wrapper, caption);
      figure.append(trigger);
      frag.append(figure);
    });

    masonry.replaceChildren(frag);
  }

  function setActiveGalleryTab(tabId) {
    state.activeTabId = tabId;
    const tabButtons = document.querySelectorAll('#gallery-tabs .gallery-tab');
    tabButtons.forEach((btn) => {
      const selected = btn.dataset.tabId === tabId;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      btn.tabIndex = selected ? 0 : -1;
    });
    renderGalleryItems();
  }

  function renderGallery(data) {
    const tabsWrap = document.getElementById('gallery-tabs');
    if (!tabsWrap || !data?.tabs?.length) return;

    state.galleryTabs = data.tabs;
    state.activeTabId = data.tabs[0].id;

    const frag = document.createDocumentFragment();
    data.tabs.forEach((tab, idx) => {
      const btn = el('button', 'gallery-tab', tab.label);
      btn.type = 'button';
      btn.id = `tab-${tab.id}`;
      btn.dataset.tabId = tab.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-controls', 'gallery-panel');
      btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      btn.tabIndex = idx === 0 ? 0 : -1;
      btn.addEventListener('click', () => setActiveGalleryTab(tab.id));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextIndex = (idx + dir + data.tabs.length) % data.tabs.length;
        const nextTab = data.tabs[nextIndex];
        setActiveGalleryTab(nextTab.id);
        document.getElementById(`tab-${nextTab.id}`)?.focus();
      });
      frag.append(btn);
    });

    tabsWrap.replaceChildren(frag);
    renderGalleryItems();
  }

  function updateLightboxView() {
    const tab = getActiveTab();
    if (!tab || !tab.items.length) return;
    const total = tab.items.length;
    state.lightboxIndex = ((state.lightboxIndex % total) + total) % total;
    const item = tab.items[state.lightboxIndex];

    const img = document.getElementById('lightbox-img');
    const counter = document.getElementById('lightbox-counter');
    const caption = document.getElementById('lightbox-caption');

    if (img) {
      img.src = item.webp && item.webp.trim() ? item.webp.trim() : item.image;
      img.alt = item.alt || tab.label;
    }
    if (counter) {
      counter.textContent = `${state.lightboxIndex + 1} / ${total}`;
    }
    if (caption) {
      caption.replaceChildren();
      if (isTBD(item.caption)) {
        caption.append(el('span', '', `${item.alt || tab.label} `), makeBadge('Placeholder'));
      } else {
        caption.textContent = item.caption || item.alt || '';
      }
    }
  }

  function openLightbox(index, triggerEl) {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;
    state.lightboxIndex = index;
    state.lastFocusedTrigger = triggerEl || document.activeElement;
    updateLightboxView();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('lightbox-close')?.focus();
  }

  function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocusedTrigger && typeof state.lastFocusedTrigger.focus === 'function') {
      state.lastFocusedTrigger.focus();
    }
  }

  function setupLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;

    document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
    document.getElementById('lightbox-prev')?.addEventListener('click', () => {
      state.lightboxIndex -= 1;
      updateLightboxView();
    });
    document.getElementById('lightbox-next')?.addEventListener('click', () => {
      state.lightboxIndex += 1;
      updateLightboxView();
    });
    lightbox.querySelector('[data-lightbox-close]')?.addEventListener('click', closeLightbox);

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        state.lightboxIndex += 1;
        updateLightboxView();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        state.lightboxIndex -= 1;
        updateLightboxView();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. MARKET
     ------------------------------------------------------------------------ */
  function renderMarket(data) {
    const grid = document.getElementById('market-grid');
    if (!grid || !data?.stats) return;

    const frag = document.createDocumentFragment();
    data.stats.forEach((stat) => {
      const card = el('article', 'card market-card');
      const top = el('div');

      const val = el('div', 'market-card__value');
      val.append(renderValueOrTBD(stat.value));

      const label = el('p', 'market-card__label');
      label.append(renderValueOrTBD(stat.label));
      top.append(val, label);

      const sourceWrap = el('div', 'market-card__source');
      const hasSource = stat.source && String(stat.source).trim() !== '' && !isTBD(stat.source);
      if (!hasSource) {
        sourceWrap.append(el('span', '', 'Source:'), makeBadge('Source needed'));
      } else if (stat.sourceUrl && String(stat.sourceUrl).trim() !== '') {
        const link = el('a', '', stat.source);
        link.href = stat.sourceUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        sourceWrap.append(el('span', '', 'Source:'), link);
      } else {
        sourceWrap.append(el('span', '', `Source: ${stat.source}`));
      }

      card.append(top, sourceWrap);
      frag.append(card);
    });

    grid.replaceChildren(frag);
  }

  /* ------------------------------------------------------------------------
     6. COSTS (Indian digit grouping + bold totals)
     ------------------------------------------------------------------------ */
  function resolveScaleTotal(row, vol) {
    const rawTotal = row.totals?.[String(vol)];
    if (rawTotal === 'auto') {
      const u = Number(row.units?.[String(vol)]);
      return Number.isNaN(u) ? 'TBD' : u * vol;
    }
    return rawTotal ?? 'TBD';
  }

  function renderScaleTable(scale) {
    const wrap = document.getElementById('cost-scale-wrap');
    const titleEl = document.getElementById('cost-scale-title');
    if (!wrap || !scale) return;
    if (titleEl && scale.title) titleEl.textContent = scale.title;

    const volumes = scale.volumes || [1000, 5000, 10000];
    const table = el('table', 'cost-table');

    const thead = document.createElement('thead');
    const r1 = document.createElement('tr');
    const thItem = el('th', '', 'Item');
    thItem.rowSpan = 2;
    thItem.scope = 'col';
    r1.append(thItem);

    volumes.forEach((v) => {
      const thVol = el('th', 'num', `${v.toLocaleString('en-IN')} units`);
      thVol.colSpan = 2;
      thVol.scope = 'colgroup';
      r1.append(thVol);
    });

    const r2 = document.createElement('tr');
    volumes.forEach(() => {
      r2.append(el('th', 'num', 'Unit'), el('th', 'num is-total', 'Total'));
    });
    thead.append(r1, r2);

    const tbody = document.createElement('tbody');
    const volSums = {};
    volumes.forEach((v) => { volSums[v] = { sum: 0, complete: true }; });

    (scale.rows || []).forEach((row) => {
      const tr = document.createElement('tr');
      const tdItem = el('td');
      tdItem.append(renderValueOrTBD(row.item));
      tr.append(tdItem);

      volumes.forEach((v) => {
        const key = String(v);
        const unitVal = row.units?.[key] ?? 'TBD';
        const totalVal = resolveScaleTotal(row, v);

        const tdUnit = el('td', 'num');
        tdUnit.append(renderCurrencyOrTBD(unitVal));

        const tdTotal = el('td', 'num is-total');
        tdTotal.append(renderCurrencyOrTBD(totalVal));

        const numTotal = Number(totalVal);
        if (!Number.isNaN(numTotal) && !isTBD(totalVal) && totalVal !== '') {
          volSums[v].sum += numTotal;
        } else {
          volSums[v].complete = false;
        }

        tr.append(tdUnit, tdTotal);
      });
      tbody.append(tr);
    });

    const tfoot = document.createElement('tfoot');
    const footRow = document.createElement('tr');
    footRow.append(el('td', 'is-total', scale.summaryTotal?.label || 'Total'));

    volumes.forEach((v) => {
      const key = String(v);
      const summaryUnit = scale.summaryTotal?.units?.[key] ?? 'TBD';
      let summaryTotal = scale.summaryTotal?.totals?.[key] ?? 'TBD';
      if (summaryTotal === 'auto') {
        summaryTotal = volSums[v].complete ? volSums[v].sum : 'TBD';
      }

      const tdU = el('td', 'num is-total');
      tdU.append(renderCurrencyOrTBD(summaryUnit));
      const tdT = el('td', 'num is-total');
      tdT.append(renderCurrencyOrTBD(summaryTotal));
      footRow.append(tdU, tdT);
    });
    tfoot.append(footRow);

    table.append(thead, tbody, tfoot);
    wrap.replaceChildren(table);
  }

  function renderSamplingTable(sampling) {
    const wrap = document.getElementById('cost-sampling-wrap');
    const titleEl = document.getElementById('cost-sampling-title');
    if (!wrap || !sampling) return;
    if (titleEl && sampling.title) titleEl.textContent = sampling.title;

    const table = el('table', 'cost-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    [
      ['Item', ''],
      ['Quantity', 'num'],
      ['Unit cost', 'num'],
      ['Total', 'num is-total'],
      ['Purpose', '']
    ].forEach(([label, cls]) => {
      const th = el('th', cls, label);
      th.scope = 'col';
      hr.append(th);
    });
    thead.append(hr);

    const tbody = document.createElement('tbody');
    let samplingSum = 0;
    let sumComplete = true;

    (sampling.rows || []).forEach((row) => {
      const tr = document.createElement('tr');
      const tdItem = el('td');
      tdItem.append(renderValueOrTBD(row.item));

      const tdQty = el('td', 'num');
      tdQty.append(renderValueOrTBD(row.quantity));

      const tdUnit = el('td', 'num');
      tdUnit.append(renderCurrencyOrTBD(row.unitCost));

      let rowTotal = row.total;
      if (rowTotal === 'auto') {
        const q = Number(row.quantity);
        const u = Number(row.unitCost);
        rowTotal = (!Number.isNaN(q) && !Number.isNaN(u)) ? q * u : 'TBD';
      }

      const tdTotal = el('td', 'num is-total');
      tdTotal.append(renderCurrencyOrTBD(rowTotal));

      const numTotal = Number(rowTotal);
      if (!Number.isNaN(numTotal) && !isTBD(rowTotal) && rowTotal !== '') {
        samplingSum += numTotal;
      } else {
        sumComplete = false;
      }

      const tdPurpose = el('td');
      tdPurpose.append(renderValueOrTBD(row.purpose));

      tr.append(tdItem, tdQty, tdUnit, tdTotal, tdPurpose);
      tbody.append(tr);
    });

    const tfoot = document.createElement('tfoot');
    const fr = document.createElement('tr');
    const tdLabel = el('td', 'is-total', sampling.summaryTotal?.label || 'Total');
    tdLabel.colSpan = 3;

    let sumVal = sampling.summaryTotal?.total ?? 'TBD';
    if (sumVal === 'auto') {
      sumVal = sumComplete ? samplingSum : 'TBD';
    }
    const tdSum = el('td', 'num is-total');
    tdSum.append(renderCurrencyOrTBD(sumVal));
    const tdEmpty = el('td', '', '');

    fr.append(tdLabel, tdSum, tdEmpty);
    tfoot.append(fr);

    table.append(thead, tbody, tfoot);
    wrap.replaceChildren(table);
  }

  function renderCosts(data) {
    if (!data) return;
    renderScaleTable(data.scaleTable);
    renderSamplingTable(data.samplingTable);
  }

  /* ------------------------------------------------------------------------
     7. TEAM
     ------------------------------------------------------------------------ */
  function renderTeam(data) {
    const grid = document.getElementById('team-grid');
    if (!grid || !data?.members) return;

    const frag = document.createDocumentFragment();
    data.members.forEach((member, idx) => {
      const card = el('article', 'card team-card');
      const media = el('div', 'team-card__media');
      const altName = isTBD(member.name) ? `Team Crimson member ${idx + 1}` : member.name;
      const { wrapper } = createMediaElement({
        image: member.photo,
        webp: member.webp,
        alt: altName
      });
      media.append(wrapper);

      const body = el('div', 'team-card__body');
      const name = el('h3', 'team-card__name');
      name.append(renderValueOrTBD(member.name));

      const role = el('p', 'team-card__role');
      role.append(renderValueOrTBD(member.role));

      body.append(name, role);
      card.append(media, body);
      frag.append(card);
    });

    grid.replaceChildren(frag);
  }

  /* ------------------------------------------------------------------------
     8. CONTACT & FOOTER
     ------------------------------------------------------------------------ */
  function renderContact(data) {
    const card = document.getElementById('contact-card');
    const footerCopy = document.getElementById('footer-copy');
    if (!card || !data) return;

    const grid = el('div', 'contact-grid');
    const fields = [
      { label: 'Email', value: data.email, type: 'email' },
      { label: 'Phone', value: data.phone, type: 'phone' },
      { label: 'Instagram', value: data.instagram, type: 'instagram' },
      { label: 'Location', value: data.location, type: 'text' }
    ];

    fields.forEach(({ label, value, type }) => {
      const item = el('div', 'contact-item');
      item.append(el('span', 'contact-item__label', label));

      const valWrap = el('div', 'contact-item__value');
      if (isTBD(value) || !value) {
        valWrap.append(renderValueOrTBD('TBD'));
      } else if (type === 'email') {
        const a = el('a', '', value);
        a.href = `mailto:${value}`;
        valWrap.append(a);
      } else if (type === 'phone') {
        const a = el('a', '', value);
        a.href = `tel:${String(value).replace(/\s+/g, '')}`;
        valWrap.append(a);
      } else if (type === 'instagram') {
        const handle = String(value).replace(/^@/, '');
        const a = el('a', '', value.startsWith('http') ? value : `@${handle}`);
        a.href = value.startsWith('http') ? value : `https://instagram.com/${handle}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        valWrap.append(a);
      } else {
        valWrap.textContent = value;
      }

      item.append(valWrap);
      grid.append(item);
    });

    card.replaceChildren(grid);

    if (footerCopy && data.footer) {
      footerCopy.textContent = data.footer;
    }
  }

  /* ------------------------------------------------------------------------
     INIT
     ------------------------------------------------------------------------ */
  async function loadJSON(path) {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(`Failed to load ${path}: ${res.status}`);
    }
    return res.json();
  }

  async function init() {
    inlineHeroLogo();
    setupHeroScroll();
    setupLightbox();

    const files = [
      './data/site.json',
      './data/journey.json',
      './data/roadmap.json',
      './data/gallery.json',
      './data/market.json',
      './data/costs.json',
      './data/team.json',
      './data/contact.json'
    ];

    const results = await Promise.allSettled(files.map(loadJSON));
    const data = results.map((r) => (r.status === 'fulfilled' ? r.value : null));

    hydrateSiteCopy(data[0]);
    renderJourney(data[1]);
    renderRoadmap(data[2]);
    renderGallery(data[3]);
    renderMarket(data[4]);
    renderCosts(data[5]);
    renderTeam(data[6]);
    renderContact(data[7]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
