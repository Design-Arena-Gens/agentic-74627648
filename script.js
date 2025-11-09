const state = {
  slides: [],
  index: 0,
  theme: localStorage.getItem('theme') || 'dark'
};

const els = {
  container: document.getElementById('slidesContainer'),
  prev: document.getElementById('prevBtn'),
  next: document.getElementById('nextBtn'),
  progress: document.getElementById('progressBar'),
  pagination: document.getElementById('pagination'),
  themeToggle: document.getElementById('themeToggle'),
  downloadBtn: document.getElementById('downloadBtn')
};

function setTheme(theme) {
  document.documentElement.classList.toggle('light', theme === 'light');
  localStorage.setItem('theme', theme);
  state.theme = theme;
}

function toggleTheme() {
  setTheme(state.theme === 'light' ? 'dark' : 'light');
}

function parseHash() {
  const n = parseInt(location.hash.replace('#', ''), 10);
  return Number.isFinite(n) ? Math.max(0, Math.min(n, state.slides.length - 1)) : 0;
}

function updateHash(index) {
  history.replaceState(null, '', `#${index}`);
}

function createSlideEl(slide, i) {
  const section = document.createElement('section');
  section.className = 'slide' + (i === state.index ? ' active' : '');
  section.setAttribute('role', 'region');
  section.setAttribute('aria-label', slide.title);

  const parts = [];
  if (slide.badge) parts.push(`<span class="tag">${slide.badge}</span>`);
  parts.push(`<h1>${slide.title}</h1>`);
  if (slide.subtitle) parts.push(`<h3>${slide.subtitle}</h3>`);
  if (slide.paragraph) parts.push(`<p>${slide.paragraph}</p>`);
  if (slide.points && slide.points.length) {
    const items = slide.points.map(p => `<li>${p}</li>`).join('');
    parts.push(`<ul>${items}</ul>`);
  }
  if (slide.columns && slide.columns.length) {
    const cols = slide.columns.map(col => {
      const items = (col.points||[]).map(p => `<li>${p}</li>`).join('');
      return `<div><h3>${col.title||''}</h3>${col.paragraph?`<p>${col.paragraph}</p>`:''}${items?`<ul>${items}</ul>`:''}</div>`;
    }).join('');
    parts.push(`<div class="grid">${cols}</div>`);
  }

  section.innerHTML = parts.join('');
  return section;
}

function render() {
  els.container.innerHTML = '';
  state.slides.forEach((s, i) => {
    const el = createSlideEl(s, i);
    if (i === state.index) el.classList.add('active');
    els.container.appendChild(el);
  });

  const pct = state.slides.length > 1 ? (state.index / (state.slides.length - 1)) * 100 : 0;
  els.progress.style.width = `${pct}%`;

  els.pagination.innerHTML = '';
  state.slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot' + (i === state.index ? ' active' : '');
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    els.pagination.appendChild(dot);
  });

  updateHash(state.index);
}

function goTo(i) {
  const clamped = Math.max(0, Math.min(i, state.slides.length - 1));
  if (clamped === state.index) return;
  state.index = clamped;
  render();
}

function next() { goTo(state.index + 1); }
function prev() { goTo(state.index - 1); }

function onKey(e) {
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  else if (e.key.toLowerCase() === 'p') { window.print(); }
}

async function init() {
  try {
    setTheme(state.theme);
    const res = await fetch('/slides.json', { cache: 'no-store' });
    state.slides = await res.json();
    state.index = parseHash();
    render();
  } catch (err) {
    console.error('Failed to load slides', err);
    state.slides = [{ title: 'Error', subtitle: 'Could not load slides.json', paragraph: String(err) }];
    render();
  }

  els.prev.addEventListener('click', prev);
  els.next.addEventListener('click', next);
  els.themeToggle.addEventListener('click', toggleTheme);
  window.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', () => goTo(parseHash()));

  els.downloadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    window.print();
  });
}

init();
