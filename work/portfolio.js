'use strict';

const menu = document.querySelector('#menu');
const navigation = document.querySelector('#navigation');
menu.hidden = false;
function toggleMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  if (open) navigation.querySelector('a').focus();
}
menu.addEventListener('click', () => toggleMenu(!navigation.classList.contains('open')));
navigation.addEventListener('click', () => toggleMenu(false));
document.addEventListener('focusin', event => {
  if (!navigation.contains(event.target) && event.target !== menu) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

// Manual navigation keeps each result and its source together.
const frames = [...document.querySelectorAll('.frame')];
const controls = document.querySelector('.controls');
let current = 0;
function showFrame(index) {
  current = (index + frames.length) % frames.length;
  frames.forEach((frame, i) => { frame.hidden = i !== current; });
  controls.querySelector('b').textContent = String(current + 1).padStart(2, '0');
  controls.querySelector('i').style.setProperty('--progress', (current + 1) / frames.length);
}
controls.querySelector('.position span').textContent = String(frames.length).padStart(2, '0');
controls.querySelectorAll('button').forEach((button, i) => {
  button.addEventListener('click', () => showFrame(current + (i ? 1 : -1)));
});
showFrame(0);
controls.hidden = frames.length < 2;

const directory = document.querySelector('#cases');
const filters = document.querySelector('#filters');
const refine = document.querySelector('#refine');
const facets = document.querySelector('#facets');
const selects = [...facets.querySelectorAll('select')];
const buttons = [...filters.querySelectorAll('[data-service]')];
const projects = [...document.querySelectorAll('#projects article')].map(node => ({
  node,
  tags: Object.fromEntries(Object.entries(node.dataset).map(([key, value]) => [key, value.split(' ')]))
}));
const context = document.querySelector('#context');
const empty = document.querySelector('#empty');
let service = buttons[0];

function expand(open) {
  facets.hidden = !open;
  refine.setAttribute('aria-expanded', String(open));
}
refine.addEventListener('click', () => expand(facets.hidden));

function apply(writeHash = true) {
  const params = new URLSearchParams();
  const key = service.dataset.service;
  if (key) params.set('service', key);
  const active = selects.filter(select => select.value);
  for (const select of active) params.set(select.name, select.value);
  const subset = projects.filter(({ tags }) =>
    active.every(select => tags[select.name].includes(select.value)));
  for (const button of buttons) {
    const id = button.dataset.service;
    const count = id ? subset.filter(p => p.tags.service.includes(id)).length : subset.length;
    button.querySelector('small').textContent = count;
    button.setAttribute('aria-pressed', String(service === button));
  }
  const matches = new Set(subset.filter(p => !key || p.tags.service.includes(key)));
  for (const project of projects) project.node.hidden = !matches.has(project);
  document.querySelector('#matches').textContent = `المشاريع المعروضة  ${matches.size} من ${projects.length}`;
  document.querySelector('#active').textContent = active.map(s => s.selectedOptions[0].text).join(' · ');
  filters.querySelector('[data-reset]').hidden = !params.size;
  refine.classList.toggle('selected', active.length > 0);
  empty.hidden = !!matches.size;
  context.hidden = !params.size || !matches.size;
  context.querySelector('strong').textContent = service.dataset.prompt || 'هل تبحث عن تجربة مشابهة في سوقك؟';
  context.querySelector('a:last-child').href = service.dataset.link || '/services/';

  if (writeHash) {
    const hash = params.size ? '#cases?' + params : '#cases';
    history.replaceState(history.state, '', hash);
  }
}

function restore() {
  const deepLink = location.hash.startsWith('#cases?');
  const params = new URLSearchParams(deepLink ? location.hash.slice(7) : '');
  service = buttons.find(btn => btn.dataset.service === params.get('service')) || buttons[0];
  for (const select of selects) {
    select.value = params.get(select.name) || '';
    if (select.selectedIndex < 0) select.selectedIndex = 0;
  }
  expand(selects.some(s => s.value));
  apply(false);
  if (deepLink) directory.scrollIntoView();
}

buttons.forEach(button => button.addEventListener('click', () => {
  service = button;
  apply();
}));
selects.forEach(select => select.addEventListener('change', () => apply()));
document.querySelectorAll('[data-reset]').forEach(button => button.addEventListener('click', () => {
  service = buttons[0];
  for (const select of selects) select.value = '';
  expand(false);
  apply();
  service.focus();
}));
window.addEventListener('hashchange', restore);
filters.hidden = false;
restore();
