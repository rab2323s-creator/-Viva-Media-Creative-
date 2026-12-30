// Follow the opt-in model on the Dubai page. Keep each page’s consent separate.
(() => {
  const seo = document.body.classList.contains('seo-hub');
  const panel = document.querySelector('.hub .consent, .seo-hub .consent');
  if (!panel || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const id = 'G-SR129X7VN0';
  const key = seo ? 'vmc-seo-analytics' : 'vmc-services-analytics';
  let enabled = false;
  let configured = false;

  function setChoice(choice) {
    enabled = choice === 'allow';
    window['ga-disable-' + id] = !enabled;
    panel.querySelector('[role="status"]').textContent = enabled ? 'القياس مفعّل' : 'القياس متوقف';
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

  panel.hidden = false;
  try {
    const saved = localStorage.getItem(key);
    if (saved) setChoice(saved);
  } catch { /* Consent remains in memory when storage is disabled. */ }
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    setChoice(button.value);
    try { localStorage.setItem(key, button.value); } catch { /* Current page only. */ }
  });

  // Report intent, never form contents, URLs or the WhatsApp message.
  const routes = new Map([
    ['/contact/', 'services_consultation_click'],
    ['/influencer-platform/find-influencers/', 'services_influencer_request_click'],
    ['/elite/influencer-partnerships/', 'services_service_click']
  ]);
  document.addEventListener('click', event => {
    if (!enabled) return;
    const link = event.target.closest('a');
    if (!link) return;
    const path = link.getAttribute('href').split('?')[0];
    const params = {
      send_to: id,
      cta_placement: link.closest('section, article[id], header, footer')?.id
    };
    if (seo) params.service_id = 'seo-growth';
    let name = routes.get(path);
    if (link.hostname === 'wa.me') name = 'services_whatsapp_click';
    if (path.startsWith('/work/') && path !== '/work/') {
      name = 'services_case_study_click';
      params.case_id = path.split('/')[2];
    }
    if (path.startsWith('/services/') && path !== '/services/') name = 'services_service_click';
    if (name === 'services_service_click') params.service_id = path.split('/')[2];
    if (name) window.gtag('event', name, params);
  });
})();
