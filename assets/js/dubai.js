(() => {
  const menu = document.querySelector('.menu');
  const mobile = window.matchMedia('(max-width: 900px)');
  const syncMenu = () => { menu.open = !mobile.matches; };
  syncMenu();
  mobile.addEventListener('change', syncMenu);

  function closeMenu() {
    menu.querySelectorAll('details[open]').forEach(item => { item.open = false; });
    syncMenu();
  }

  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const active = menu.querySelector('details[open]') || (mobile.matches && menu.open && menu);
    if (active) {
      active.open = false;
      active.querySelector('summary').focus();
    }
  });

  // Keep the content and the orbit independent of scripting.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      entry.target.classList.toggle('paused', !entry.isIntersecting);
    });
    observer.observe(document.querySelector('.heroScene'));
  }

  const consent = document.querySelector('.consent');
  const status = consent.querySelector('[role="status"]');
  const key = 'vmc-dubai-analytics';
  const id = 'G-SR129X7VN0';
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  let enabled = false;
  let configured = false;
  function setChoice(choice) {
    enabled = choice === 'allow';
    window['ga-disable-' + id] = !enabled;
    status.textContent = enabled ? 'القياس مفعّل' : 'القياس متوقف';
    if (!enabled || configured) return;

    configured = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      const tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.appendChild(tag);
      window.gtag('js', new Date());
    }
    window.gtag('config', id, {
      page_location: document.querySelector('link[rel="canonical"]').href,
      page_referrer: '',
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
  }

  consent.hidden = false;
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage is optional. */ }
  if (saved) setChoice(saved);
  consent.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    setChoice(button.value);
    try { localStorage.setItem(key, button.value); } catch { /* Session only. */ }
  });

  // Count outbound intent only. Never pass URLs, message text or form fields.
  const routes = new Map([
    ['/influencer-platform/find-influencers/', 'dubai_influencer_request_click'],
    ['/contact/', 'dubai_contact_click'],
    ['/ar/influencer-campaign-cost-calculator/', 'dubai_calculator_click']
  ]);
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!enabled || !link) return;
    const path = link.getAttribute('href');
    let name = routes.get(path);
    if (link.hostname === 'wa.me') name = 'dubai_whatsapp_click';
    if (path.startsWith('/work/') && path !== '/work/') name = 'dubai_case_study_click';
    if (name) window.gtag('event', name, { send_to: id });
  });
})();
