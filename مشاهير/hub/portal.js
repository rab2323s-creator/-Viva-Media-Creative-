(() => {
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#navigation');
  const narrow = matchMedia('(max-width: 980px)');
  menu.hidden = false;

  function closeMenus() {
    menu.setAttribute('aria-expanded', 'false');
    nav.querySelectorAll('details[open]').forEach(item => item.open = false);
  }

  menu.addEventListener('click', () => {
    if (menu.getAttribute('aria-expanded') === 'true') closeMenus();
    else menu.setAttribute('aria-expanded', 'true');
  });
  narrow.addEventListener('change', closeMenus);
  document.addEventListener('click', event => {
    if (menu.contains(event.target)) return;
    if (!nav.contains(event.target) || event.target.closest('a')) closeMenus();
  });
  document.addEventListener('focusin', event => {
    if (menu.contains(event.target)) return;
    if (!nav.contains(event.target)) closeMenus();
    else nav.querySelectorAll('details[open]').forEach(item => {
      if (!item.contains(event.target)) item.open = false;
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const expanded = nav.querySelector('details[open]');
    if (expanded) {
      expanded.open = false;
      expanded.querySelector('summary').focus();
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      closeMenus();
      menu.focus();
    }
  });

  // User-controlled covers. The landing cover stays visible without JavaScript.
  const covers = document.querySelectorAll('.cover');
  const controls = document.querySelector('.controls');
  let active = 0;
  controls.hidden = false;
  controls.querySelectorAll('button').forEach((button, index) => {
    button.addEventListener('click', () => {
      covers[active].inert = true;
      active = (active + (index ? -1 : 1) + covers.length) % covers.length;
      covers[active].inert = false;
      controls.querySelector('span').textContent = String(active + 1).padStart(2, '0');
      controls.style.setProperty('--progress', (active + 1) / covers.length * 100 + '%');
    });
  });

  // Build a local index from the actual destinations, including the two cover stories.
  const dialog = document.querySelector('dialog');
  const find = document.querySelector('#find');
  const input = dialog.querySelector('input');
  const results = document.querySelector('#results');
  const destinations = new Map();
  function normalize(value) {
    return value.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/\s+/g, ' ').trim();
  }
  // Prefer editorial descriptions and aliases over short navigation labels.
  const editorial = document.querySelectorAll('.lead a, .channels a, .spread a, .feature a, .faq a');
  const navigation = document.querySelectorAll('.directory nav a, #navigation a');
  [...editorial, ...navigation].forEach(link => {
    if (destinations.has(link.href)) return;
    const source = link.closest('.copy') || link;
    const title = link.dataset.title || (source.querySelector('h2, h3') || link).textContent.trim();
    const text = normalize(title + ' ' + source.textContent + ' ' + (link.dataset.alias || ''));
    destinations.set(link.href, {title, text});
  });
  function search() {
    const terms = normalize(input.value).split(' ');
    results.replaceChildren();
    destinations.forEach(({title, text}, href) => {
      if (!terms.every(term => text.includes(term))) return;
      const link = document.createElement('a');
      link.textContent = title;
      link.href = href;
      results.append(link);
    });
    const count = results.childElementCount;
    dialog.querySelector('[role=status]').textContent = count ? 'الوجهات المطابقة (' + count + ')' : 'لم نجد نتيجة. جرّب اسم منصة أو موضوعاً آخر.';
    results.scrollTop = 0;
  }
  find.hidden = false;
  find.addEventListener('click', () => {
    input.value = '';
    search();
    dialog.showModal();
  });
  input.addEventListener('input', search);
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
    if (event.key === 'Enter') results.firstElementChild?.click();
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
})();
