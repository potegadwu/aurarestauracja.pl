document.addEventListener('DOMContentLoaded', () => {
  // 1. Version Switcher Logic
  const body = document.body;
  const switchBtns = document.querySelectorAll('.switch-btn');

  function setTopVersion(version) {
    body.setAttribute('data-top-version', version);
    switchBtns.forEach(btn => {
      if (btn.getAttribute('data-version') === version) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    localStorage.setItem('aura_top_version', version);
  }

  // Load saved version or default to version 3 (wybrana przez użytkownika)
  let savedVersion = localStorage.getItem('aura_top_version');
  if (!savedVersion || savedVersion === '1') {
    savedVersion = '3';
  }
  setTopVersion(savedVersion);

  switchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-version');
      setTopVersion(v);
    });
  });

  // 2. Interactive Video Logic (Desktop Hover + Mobile Scroll/Touch Autoplay, zawsze cicho / muted)
  const heroSliderEl = document.getElementById('hero');
  const videoCards = document.querySelectorAll('.video-card');
  const isTouchOrMobile = () =>
    (window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches) ||
    window.innerWidth <= 1024;

  function isVideoSlideVisible() {
    if (!heroSliderEl || !heroSliderEl.classList.contains('hero-slider')) return true;
    return heroSliderEl.getAttribute('data-active-slide') !== '1';
  }

  function tryPlayCardVideo(card) {
    const video = card.querySelector('video');
    if (!video || !isVideoSlideVisible()) return;
    video.muted = true;
    video.playsInline = true;
    const p = video.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        card.classList.add('playing');
      }).catch(() => {});
    } else {
      card.classList.add('playing');
    }
  }

  function isCardInViewport(card) {
    const r = card.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    return r.bottom > 40 && r.top < vh - 40;
  }

  function playVisibleMobileVideos() {
    if (!isTouchOrMobile() || !isVideoSlideVisible()) return;
    videoCards.forEach(card => {
      if (isCardInViewport(card)) {
        tryPlayCardVideo(card);
      }
    });
  }

  videoCards.forEach(card => {
    const video = card.querySelector('video');
    if (!video) return;
    const startTime = parseFloat(card.getAttribute('data-start') || '0');
    video.muted = true;
    video.playsInline = true;

    // Set initial video frame
    video.addEventListener('loadedmetadata', () => {
      if (startTime > 0 && video.paused) {
        try { video.currentTime = startTime; } catch {}
      }
    });

    // Desktop hover play
    card.addEventListener('mouseenter', () => {
      if (isTouchOrMobile()) return;
      tryPlayCardVideo(card);
    });

    card.addEventListener('mouseleave', () => {
      if (isTouchOrMobile()) return;
      video.pause();
      if (startTime > 0) {
        try { video.currentTime = startTime; } catch {}
      }
      card.classList.remove('playing');
    });

    // Click / tap toggle (silent)
    card.addEventListener('click', () => {
      if (video.paused) {
        tryPlayCardVideo(card);
      } else {
        video.pause();
        card.classList.remove('playing');
      }
    });

    // Loop cleanly to start frame
    video.addEventListener('ended', () => {
      try { video.currentTime = startTime; } catch {}
      tryPlayCardVideo(card);
    });
  });

  if (videoCards.length > 0 && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      if (!isTouchOrMobile()) return;
      entries.forEach(entry => {
        const card = entry.target;
        const video = card.querySelector('video');
        if (!video) return;
        if (entry.isIntersecting && isVideoSlideVisible()) {
          tryPlayCardVideo(card);
        } else if (!entry.isIntersecting && !video.paused) {
          video.pause();
          card.classList.remove('playing');
        }
      });
    }, { threshold: 0.25 });

    videoCards.forEach(card => videoObserver.observe(card));
  }

  let mobileScrollTick = false;
  function onMobileTouchOrScroll() {
    if (!isTouchOrMobile() || mobileScrollTick) return;
    mobileScrollTick = true;
    requestAnimationFrame(() => {
      playVisibleMobileVideos();
      mobileScrollTick = false;
    });
  }
  window.addEventListener('scroll', onMobileTouchOrScroll, { passive: true });
  window.addEventListener('touchstart', onMobileTouchOrScroll, { passive: true });
  window.addEventListener('touchmove', onMobileTouchOrScroll, { passive: true });

  // 3. Side Menu Drawer Logic
  const drawer = document.getElementById('sideMenuDrawer');
  const backdrop = document.getElementById('menuBackdrop');
  const openTriggers = document.querySelectorAll('.menu-open-trigger');
  const closeBtn = document.getElementById('drawerCloseBtn');

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  openTriggers.forEach(btn => btn.addEventListener('click', openDrawer));
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  // 4. Reservation Modal Logic
  const modalBackdrop = document.getElementById('reservationModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const bookBtns = document.querySelectorAll('.btn-book, .open-modal-trigger');

  function openModal(e) {
    if (e) e.preventDefault();
    modalBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modalBackdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  bookBtns.forEach(btn => btn.addEventListener('click', openModal));
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

  // Handle ESC key to close drawer or modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      closeModal();
    }
  });

  // 5. Reservation Subpage Form Logic (rezerwacja.html)
  const resDateInput = document.getElementById('resDate');
  if (resDateInput) {
    // Prevent selecting dates in the past
    resDateInput.min = new Date().toISOString().split('T')[0];
  }

  const recaptchaCard = document.getElementById('recaptchaCard');
  const recaptchaCheck = document.getElementById('recaptchaCheck');
  let isRecaptchaVerified = false;

  if (recaptchaCard && recaptchaCheck) {
    function toggleRecaptcha() {
      isRecaptchaVerified = !isRecaptchaVerified;
      if (isRecaptchaVerified) {
        recaptchaCheck.classList.add('checked');
        recaptchaCard.setAttribute('aria-checked', 'true');
      } else {
        recaptchaCheck.classList.remove('checked');
        recaptchaCard.setAttribute('aria-checked', 'false');
      }
    }

    recaptchaCard.addEventListener('click', toggleRecaptcha);
    recaptchaCard.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleRecaptcha();
      }
    });
  }

  const resPageForm = document.getElementById('reservationPageForm');
  const resSuccessMessage = document.getElementById('resSuccessMessage');

  if (resPageForm) {
    resPageForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Check required fields
      if (!resPageForm.checkValidity()) {
        resPageForm.reportValidity();
        return;
      }

      if (!isRecaptchaVerified) {
        alert('Prosimy o zaznaczenie pola "Nie jestem robotem".');
        if (recaptchaCard) recaptchaCard.focus();
        return;
      }

      // Hide form, info columns and form heading, show clean confirmation message
      resPageForm.style.display = 'none';
      const infoCols = document.querySelector('.res-info-columns');
      if (infoCols) {
        infoCols.style.display = 'none';
      }
      const formHeading = document.getElementById('formHeading');
      if (formHeading) {
        formHeading.style.display = 'none';
      }
      if (resSuccessMessage) {
        resSuccessMessage.classList.add('active');
        resSuccessMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  // 6. Menu Page Category Tabs Interactivity (menu.html)
  const categoryBtns = document.querySelectorAll('.category-btn');
  const categoryPanels = document.querySelectorAll('.menu-category-panel');

  function activateCategory(catId, shouldScroll = false) {
    if (!catId) return;

    let targetBtn = null;
    let targetPanel = null;

    categoryBtns.forEach(btn => {
      if (btn.getAttribute('data-category') === catId) {
        btn.classList.add('active');
        targetBtn = btn;
      } else {
        btn.classList.remove('active');
      }
    });

    if (targetBtn) {
      const catNav = targetBtn.closest('.menu-categories-nav');
      if (catNav && catNav.scrollWidth > catNav.clientWidth) {
        const leftTarget = targetBtn.offsetLeft - (catNav.clientWidth / 2) + (targetBtn.offsetWidth / 2);
        catNav.scrollTo({ left: Math.max(0, leftTarget), behavior: 'smooth' });
      }
    }

    categoryPanels.forEach(panel => {
      if (panel.getAttribute('data-category') === catId) {
        panel.classList.add('active');
        targetPanel = panel;
      } else {
        panel.classList.remove('active');
      }
    });

    // Ukryj tabelę alergenów oraz odznakę dla: alkohole, napoje zimne, napoje gorące (ciepłe)
    const noAllergenCategories = ['alkohole', 'napoje-zimne', 'napoje-gorace'];
    const allergensSection = document.getElementById('alergeny');
    const allergensNotice = document.querySelector('.menu-allergens-notice');
    const allergensBadge = document.getElementById('menuAllergensBadge');

    if (noAllergenCategories.includes(catId)) {
      if (allergensSection) allergensSection.style.display = 'none';
      if (allergensNotice) allergensNotice.style.display = 'none';
      if (allergensBadge) allergensBadge.style.display = 'none';
    } else {
      if (allergensSection) allergensSection.style.display = 'block';
      if (allergensNotice) allergensNotice.style.display = 'block';
      if (allergensBadge) allergensBadge.style.display = '';
    }

    if (shouldScroll && targetPanel) {
      const stickyNav = document.querySelector('.menu-nav-sticky-section');
      const offset = (stickyNav ? stickyNav.offsetHeight : 120) + 90;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = targetPanel.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });
    }
  }

  categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const catId = btn.getAttribute('data-category');
      activateCategory(catId, false);
      if (history.replaceState) {
        history.replaceState(null, null, `#${catId}`);
      } else {
        location.hash = catId;
      }
    });
  });

  // Handle URL hash on page load or on hashchange
  function checkUrlHash() {
    const hash = window.location.hash.replace('#', '');
    if (hash && hash !== 'alergeny') {
      activateCategory(hash, false);
    }
  }

  // 7. Career Page Category Tabs Interactivity (kariera.html)
  const careerTabBtns = document.querySelectorAll('.career-tab-btn');
  const careerPanels = document.querySelectorAll('.career-job-panel');

  function activateCareerPosition(posId) {
    if (!posId) return;

    careerTabBtns.forEach(btn => {
      if (btn.getAttribute('data-position') === posId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    careerPanels.forEach(panel => {
      if (panel.getAttribute('data-position') === posId) {
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
      }
    });
  }

  if (careerTabBtns.length > 0 && careerPanels.length > 0) {
    careerTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const pos = btn.getAttribute('data-position');
        activateCareerPosition(pos);
        if (history.replaceState) {
          history.replaceState(null, null, `#${pos}`);
        } else {
          location.hash = pos;
        }
      });
    });

    // Check hash on page load
    const initialPos = window.location.hash.replace('#', '').replace('oferta-', '');
    if (initialPos && ['manager', 'kelner', 'kucharz'].includes(initialPos)) {
      activateCareerPosition(initialPos);
    }
  }

  // 8. Responsive Mobile & Tablet Navigation Drawer + Sticky Header Offset
  const siteHeader = document.getElementById('siteHeader');
  const headerContainer = siteHeader ? siteHeader.querySelector('.header-container') : null;
  const headerRightArea = siteHeader ? siteHeader.querySelector('.header-right-area') : null;
  const desktopNavLinks = siteHeader ? siteHeader.querySelectorAll('.nav-links a.nav-link') : [];

  function syncHeaderHeightVar() {
    if (!siteHeader) return;
    document.documentElement.style.setProperty('--header-h', `${siteHeader.offsetHeight}px`);
  }

  if (siteHeader && headerRightArea && desktopNavLinks.length > 0 && !siteHeader.querySelector('.mobile-menu-toggle')) {
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'mobile-menu-toggle';
    toggleBtn.setAttribute('aria-label', 'Otwórz menu nawigacji');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-controls', 'mobileNavDrawer');
    toggleBtn.innerHTML = '<span class="mobile-menu-bar"></span><span class="mobile-menu-bar"></span><span class="mobile-menu-bar"></span>';

    const actionCol = headerRightArea.querySelector('.header-action-column');
    if (actionCol) {
      headerRightArea.insertBefore(toggleBtn, actionCol);
    } else {
      headerRightArea.appendChild(toggleBtn);
    }

    const drawer = document.createElement('nav');
    drawer.id = 'mobileNavDrawer';
    drawer.className = 'mobile-nav-drawer';
    drawer.setAttribute('aria-label', 'Nawigacja mobilna');

    const ul = document.createElement('ul');
    ul.className = 'mobile-nav-list';
    desktopNavLinks.forEach(srcLink => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = srcLink.getAttribute('href');
      a.textContent = Array.from(srcLink.childNodes)
        .map(node => (node.nodeName === 'BR' ? ' ' : (node.textContent || '')))
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
      if (srcLink.classList.contains('active')) {
        a.classList.add('active');
      }
      a.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        toggleBtn.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
      li.appendChild(a);
      ul.appendChild(li);
    });
    drawer.appendChild(ul);
    siteHeader.appendChild(drawer);

    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('is-open');
      toggleBtn.classList.toggle('is-open', isOpen);
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      toggleBtn.setAttribute('aria-label', isOpen ? 'Zamknij menu nawigacji' : 'Otwórz menu nawigacji');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        drawer.classList.remove('is-open');
        toggleBtn.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  syncHeaderHeightVar();
  window.addEventListener('resize', syncHeaderHeightVar);
  window.addEventListener('load', syncHeaderHeightVar);

  // 9. Alternating 2-Slide Hero Slider (3 Videos <-> 3 Watercolor Sketches)
  const heroSlider = document.getElementById('hero');
  if (heroSlider && heroSlider.classList.contains('hero-slider')) {
    const slides = Array.from(heroSlider.querySelectorAll('.hero-slide'));
    const toggleCircleBtn = document.getElementById('heroToggleBtn');

    if (slides.length > 1) {
      let currentSlide = parseInt(heroSlider.getAttribute('data-active-slide') || '0', 10);
      if (Number.isNaN(currentSlide) || currentSlide < 0 || currentSlide >= slides.length) {
        currentSlide = 0;
      }
      let autoTimer = null;
      let isHoveringHero = false;
      const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const SLIDE_INTERVAL_MS = 7500;

      function isAnyHeroVideoPlaying() {
        return Array.from(heroSlider.querySelectorAll('video')).some(v => !v.paused && !v.ended);
      }

      function pauseAllHeroVideos() {
        heroSlider.querySelectorAll('.video-card').forEach(card => {
          const v = card.querySelector('video');
          if (v && !v.paused) {
            v.pause();
            card.classList.remove('playing');
          }
        });
      }

      function goToSlide(index) {
        const nextIdx = (index + slides.length) % slides.length;
        if (nextIdx === currentSlide && slides[nextIdx].classList.contains('active')) return;
        currentSlide = nextIdx;
        heroSlider.setAttribute('data-active-slide', String(currentSlide));

        if (currentSlide !== 0) {
          pauseAllHeroVideos();
        } else {
          setTimeout(playVisibleMobileVideos, 60);
        }

        slides.forEach((s, i) => {
          const isAct = i === currentSlide;
          s.classList.toggle('active', isAct);
          s.setAttribute('aria-hidden', isAct ? 'false' : 'true');
        });
      }

      function areSketchesReady() {
        const imgs = Array.from(heroSlider.querySelectorAll('.sketch-hero-img'));
        return imgs.length > 0 && imgs.every(img => img.complete && img.naturalWidth > 0);
      }

      function scheduleNext() {
        if (autoTimer) clearTimeout(autoTimer);
        if (prefersReducedMotion) return;
        autoTimer = setTimeout(() => {
          const nextIdx = (currentSlide + 1) % slides.length;
          if (!document.hidden && !isHoveringHero && !isAnyHeroVideoPlaying()) {
            if (nextIdx !== 1 || areSketchesReady()) {
              goToSlide(nextIdx);
            }
          }
          scheduleNext();
        }, SLIDE_INTERVAL_MS);
      }

      if (toggleCircleBtn) {
        toggleCircleBtn.addEventListener('click', () => {
          goToSlide(currentSlide + 1);
          scheduleNext();
        });
      }

      heroSlider.addEventListener('mouseenter', (e) => {
        if (e.target && e.target.closest && e.target.closest('.hero-toggle-circle')) return;
        isHoveringHero = true;
      });
      heroSlider.addEventListener('mouseleave', () => {
        isHoveringHero = false;
      });
      heroSlider.addEventListener('focusin', () => {
        isHoveringHero = true;
      });
      heroSlider.addEventListener('focusout', () => {
        isHoveringHero = false;
      });

      scheduleNext();
    }
  }

  // 10. Okrągły seledynowy button "DO GÓRY" na mobile i tablecie na wszystkich podstronach
  if (!document.querySelector('.mobile-scroll-top-btn')) {
    const scrollTopBtn = document.createElement('button');
    scrollTopBtn.type = 'button';
    scrollTopBtn.className = 'mobile-scroll-top-btn';
    scrollTopBtn.setAttribute('aria-label', 'Wróć na górę strony');
    scrollTopBtn.innerHTML = '<span>Do<br>góry</span>';
    document.body.appendChild(scrollTopBtn);

    const toggleScrollTopVisibility = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight || 0;
      const winHeight = window.innerHeight || 0;
      const nearBottom = docHeight > winHeight && (y + winHeight >= docHeight - 240);
      scrollTopBtn.classList.toggle('is-visible', y > 160 || nearBottom);
    };

    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', toggleScrollTopVisibility, { passive: true });
    window.addEventListener('resize', toggleScrollTopVisibility, { passive: true });
    toggleScrollTopVisibility();
  }

  // 11. Płynne przewijanie na stronie Dostawa i do sekcji Alergenów
  const deliveryCue = document.querySelector('.delivery-scroll-cue');
  if (deliveryCue) {
    deliveryCue.addEventListener('click', (e) => {
      const target = document.getElementById('dostawaTresc');
      if (!target) return;
      e.preventDefault();
      const headerH = siteHeader ? siteHeader.offsetHeight : 90;
      const topPos = target.getBoundingClientRect().top + window.scrollY - headerH - 8;
      window.scrollTo({ top: Math.max(0, topPos), behavior: 'smooth' });
    });
  }

  const allergensBadgeLink = document.getElementById('menuAllergensBadge');
  if (allergensBadgeLink) {
    allergensBadgeLink.addEventListener('click', (e) => {
      const target = document.getElementById('alergeny');
      if (!target) return;
      e.preventDefault();
      const headerH = siteHeader ? siteHeader.offsetHeight : 90;
      const stickyNav = document.querySelector('.menu-nav-sticky-section');
      const navH = stickyNav ? stickyNav.offsetHeight : 60;
      const topPos = target.getBoundingClientRect().top + window.scrollY - headerH - navH - 12;
      window.scrollTo({ top: Math.max(0, topPos), behavior: 'smooth' });
    });
  }
});

