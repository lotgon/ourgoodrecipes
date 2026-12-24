const searchInput = document.getElementById('recipeSearch');
const count = document.getElementById('recipeCount');
const empty = document.getElementById('emptyState');
const recipeList = document.getElementById('recipeList');
const ingredientFilters = document.getElementById('ingredientFilters');
let selectedType = 'all';
let selectedStatus = 'all';
let selectedRating = 'all';
const RATING_KEY = 'our-good-recipes-ratings-v1';

const RECIPE_IDS_BY_TITLE = {
  'Хрустящая говядина в сладком тайском чили-соусе': 'crispy-beef-sweet-thai-chili',
  'Лёгкий суп с пельменями, овощами и хамоном': 'light-dumpling-jamon-soup',
  'Салат с авокадо, моцареллой, помидорами и базиликом': 'avocado-mozzarella-tomato-basil-salad',
  'Салат с авокадо, яйцом, огурцом, сухариками и хамоном': 'avocado-egg-cucumber-croutons-jamon-salad',
  'Курица с баклажанами, брокколи и сыром': 'chicken-eggplant-broccoli-cheese',
  'Липкий острый тофу с рисом': 'sticky-spicy-tofu-rice',
  'Хрустящий запечённый картофель': 'crispy-roast-potatoes',
  'Овсяный тарт с черникой': 'oat-blueberry-tart',
  'Овсяное печенье без глютена': 'oatmeal-cookies-gluten-free'
};

function getButtons() { return Array.from(document.querySelectorAll('.ingredient-chip')); }

const CATEGORY_PATTERNS = {
  soup: /\\b(?:суп|супы|супчик|минестроне|борщ|бульон|уха)\\b|soup/i,
  salad: /\\b(?:салат|салаты)\\b|salad/i,
  pie: /\\b(?:пирог|пироги|тарт|тарты|киш)\\b|\\b(?:pie|tart|quiche)\\b/i,
  cake: /\\b(?:торт|торты|медовик|чизкейк)\\b|\\b(?:cake|cheesecake)\\b/i,
  cookies: /\\b(?:печенье|печенья|куки|cookie|cookies)\\b/i,
  porridge: /\\b(?:каша|каши|кашу|кашей|пшённая|пшенная)\\b|porridge/i,
  pancakes: /\\b(?:блин|блины|блинчики|оладьи)\\b|pancake/i,
  main: /\\b(?:говядина|индейка|курица|лосось|рыба|тофу|мясо|пельмени)\\b|\\b(?:beef|turkey|chicken|salmon|tofu)\\b/i,
  side: /\\b(?:гарнир|картофель|картошка|рис с|запечённый картофель|запеченный картофель)\\b|side dish/i,
  snack: /\\b(?:закуска|закуски|хумус|намазка)\\b|snack/i
};
function matchesCategory(card, category) {
  if (category === 'all') return true;
  const text = [card.querySelector('h3')?.textContent || '', card.innerText || '', card.dataset.search || ''].join(' ').toLowerCase().replace(/ё/g, 'е');
  const pattern = CATEGORY_PATTERNS[category];
  return !!pattern && pattern.test(text);
}
function getCards() { return Array.from(document.querySelectorAll('.recipe-card, .recipe-card-static')); }
function getRatings() { try { return JSON.parse(localStorage.getItem(RATING_KEY) || '{}'); } catch (error) { return {}; } }
function saveRatings(ratings) { localStorage.setItem(RATING_KEY, JSON.stringify(ratings)); }

function slugifyRecipeId(value) {
  return String(value || '').toLowerCase().trim().replace(/ё/g, 'е').replace(/[^a-z0-9а-я]+/g, '-').replace(/^-+|-+$/g, '');
}

function ensureRecipeIds(root) {
  root.querySelectorAll('.recipe-card, .recipe-card-static').forEach(function(card) {
    const title = card.querySelector('h3');
    if (!card.dataset.recipeId && title) {
      const text = title.textContent.trim();
      card.dataset.recipeId = RECIPE_IDS_BY_TITLE[text] || slugifyRecipeId(text);
    }
    if (card.dataset.recipeId && !card.id) card.id = 'recipe-' + card.dataset.recipeId;
  });
}

function recipePageUrl(id) { return /^blogger-\d+$/.test(id) ? 'recipes/blogger.html?id=' + encodeURIComponent(id) : 'recipes/' + encodeURIComponent(id) + '.html'; }

function setupRecipeNavigation(root) {
  ensureRecipeIds(root);
  root.querySelectorAll('.recipe-card, .recipe-card-static').forEach(function(card) {
    if (card.dataset.recipeNavigationBound === 'true' || !card.dataset.recipeId) return;
    card.dataset.recipeNavigationBound = 'true';
    const href = recipePageUrl(card.dataset.recipeId);
    const title = card.querySelector('h3');
    if (title && !title.querySelector('a')) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = title.textContent;
      link.style.color = 'inherit';
      link.style.textDecoration = 'none';
      title.textContent = '';
      title.appendChild(link);
    }
    const details = card.querySelector('.recipe-details');
    const summary = details && details.querySelector('summary');
    if (summary) {
      summary.textContent = 'Открыть рецепт';
      summary.addEventListener('click', function(event) {
        event.preventDefault();
        window.location.href = href;
      });
    } else {
      const content = card.querySelector('.recipe-content');
      if (content && !content.querySelector('.recipe-open-link')) {
        const link = document.createElement('a');
        link.className = 'recipe-open-link';
        link.href = href;
        link.textContent = 'Открыть рецепт →';
        link.style.display = 'inline-block';
        link.style.marginTop = '10px';
        link.style.fontWeight = '700';
        content.appendChild(link);
      }
    }
  });
}

function normalizeStatuses(root) {
  root.querySelectorAll('.recipe-card, .recipe-card-static').forEach(function(card) {
    const badges = Array.from(card.querySelectorAll('.recipe-badges span'));
    let approved = card.dataset.approved === 'true';
    let tryIt = card.dataset.try === 'true';
    badges.forEach(function(span) {
      const text = span.textContent.trim();
      if (text === 'Проверен' || text === 'Одобрен' || text === 'Одобрено') approved = true;
      if (text === 'Попробовать') tryIt = true;
    });
    card.dataset.approved = approved ? 'true' : 'false';
    card.dataset.try = tryIt ? 'true' : 'false';
    if (approved) {
      const visual = card.querySelector('.recipe-visual');
      if (visual && !visual.querySelector('.approved-ribbon')) {
        const ribbon = document.createElement('span');
        ribbon.className = 'approved-ribbon';
        ribbon.textContent = 'Одобрен';
        visual.appendChild(ribbon);
      }
    }
  });
}

function getPublishedDate(card) {
  const published = Array.from(card.querySelectorAll('.recipe-meta span')).find(function(span) { return span.textContent.trim().startsWith('Опубликован:'); });
  if (!published) return 0;
  const match = published.textContent.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  return match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])).getTime() : 0;
}
function sortNewestFirst() { getCards().sort(function(a, b) { return getPublishedDate(b) - getPublishedDate(a); }).forEach(function(card) { recipeList.appendChild(card); }); }

function ensureFilterPanel() {
  if (document.getElementById('recipeFilters')) return;
  const heading = document.querySelector('.recipes-section .recipes-heading');
  if (!heading) return;
  const panel = document.createElement('div');
  panel.id = 'recipeFilters'; panel.className = 'recipe-filters';
  panel.innerHTML = '<div class="filter-group"><span class="filter-label">Статус</span><div class="filter-row"><button class="filter-chip active" type="button" data-status-filter="all">Все</button><button class="filter-chip" type="button" data-status-filter="approved">✓ Одобрено</button><button class="filter-chip" type="button" data-status-filter="try">🧑‍🍳 Попробовать</button></div></div><div class="filter-group"><span class="filter-label">Оценка</span><div class="filter-row"><button class="filter-chip active" type="button" data-rating-filter="all">Любая</button><button class="filter-chip" type="button" data-rating-filter="10">10/10</button><button class="filter-chip" type="button" data-rating-filter="9">9/10+</button><button class="filter-chip" type="button" data-rating-filter="8">8/10+</button><button class="filter-chip" type="button" data-rating-filter="7">7/10+</button><button class="filter-chip" type="button" data-rating-filter="6">6/10+</button><button class="filter-chip" type="button" data-rating-filter="5">5/10+</button><button class="filter-chip" type="button" data-rating-filter="none">Без оценки</button></div></div>';
  heading.insertAdjacentElement('afterend', panel);
  panel.querySelectorAll('[data-status-filter]').forEach(function(button) { button.addEventListener('click', function() { selectedStatus = button.dataset.statusFilter; panel.querySelectorAll('[data-status-filter]').forEach(function(item) { item.classList.toggle('active', item === button); }); render(); }); });
  panel.querySelectorAll('[data-rating-filter]').forEach(function(button) { button.addEventListener('click', function() { selectedRating = button.dataset.ratingFilter; panel.querySelectorAll('[data-rating-filter]').forEach(function(item) { item.classList.toggle('active', item === button); }); render(); }); });
}

function renderRating(card) {
  const id = card.dataset.recipeId || (card.querySelector('h3') && card.querySelector('h3').textContent.trim());
  if (!id || card.querySelector('.recipe-rating')) return;
  const current = Number(getRatings()[id] || 0);
  const wrapper = document.createElement('div'); wrapper.className = 'recipe-rating';
  const title = document.createElement('span'); title.className = 'rating-title'; title.textContent = current ? 'Ваша оценка' : 'Оценить';
  const stars = document.createElement('div'); stars.className = 'rating-stars';
  for (let value = 1; value <= 10; value += 1) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'rating-star' + (value <= current ? ' selected' : ''); button.textContent = '★'; button.title = value + '/10';
    button.addEventListener('click', function(event) { event.preventDefault(); const ratings = getRatings(); ratings[id] = value; saveRatings(ratings); refreshRatings(); render(); });
    stars.appendChild(button);
  }
  const valueLabel = document.createElement('strong'); valueLabel.className = 'rating-value'; valueLabel.textContent = current ? current + '/10' : '—/10';
  wrapper.appendChild(title); wrapper.appendChild(stars); wrapper.appendChild(valueLabel);
  const content = card.querySelector('.recipe-content'); if (content) content.appendChild(wrapper);
}
function refreshRatings() { getCards().forEach(function(card) { const old = card.querySelector('.recipe-rating'); if (old) old.remove(); renderRating(card); }); }

function render() {
  const query = searchInput.value.toLowerCase().trim(); const ratings = getRatings(); let visible = 0;
  getCards().forEach(function(card) {
    const id = card.dataset.recipeId || ''; const rating = Number(ratings[id] || 0); const tags = (card.dataset.filterTags || '').split(/\s+/);
    const byType = matchesCategory(card, selectedType);
    const byText = query === '' || (card.innerText + ' ' + (card.dataset.search || '')).toLowerCase().includes(query);
    const byStatus = selectedStatus === 'all' || (selectedStatus === 'approved' && card.dataset.approved === 'true') || (selectedStatus === 'try' && card.dataset.try === 'true');
    const byRating = selectedRating === 'all' || (selectedRating === 'none' ? rating === 0 : rating >= Number(selectedRating));
    const show = byType && byText && byStatus && byRating; card.hidden = !show; if (show) visible += 1;
  });
  count.textContent = visible === 1 ? '1 рецепт' : visible + ' рецептов'; empty.hidden = visible > 0;
}

function bindFilter(button) {
  if (button.dataset.bound === 'true') return;
  button.dataset.bound = 'true';
  button.addEventListener('click', function() { selectedType = button.dataset.filter; getButtons().forEach(function(item) { item.classList.toggle('active', item === button); }); render(); });
}
function ensurePotatoFilter() { /* Категории блюд заданы в index.html; фильтр по продуктам больше не используется. */ }
function splitIngredient(value) { const parts = value.split(' — '); return { name: parts.shift() || value, amount: parts.join(' — ') }; }

function buildPotatoCard(recipe) {
  const article = document.createElement('article'); article.className = 'recipe-card'; article.dataset.main = 'potato'; article.dataset.recipeId = 'crispy-roast-potatoes'; article.dataset.approved = 'true';
  article.innerHTML = '<div class="recipe-visual" aria-hidden="true">🥔</div><div class="recipe-content"><div class="recipe-badges"><span>Картофель</span><span>Одобрено</span></div><h3>' + recipe.title + '</h3><p>' + (recipe.description || '') + '</p><div class="recipe-meta"><span>Опубликован: 23.08.2026</span></div></div>';
  return article;
}
async function loadPotatoRecipe() {
  try {
    const response = await fetch('recipes/crispy-roast-potatoes.json', { cache: 'no-store' }); if (!response.ok) return; const recipe = await response.json();
    if (!document.querySelector('[data-recipe-id="crispy-roast-potatoes"]')) recipeList.appendChild(buildPotatoCard(recipe));
    ensurePotatoFilter(); finalizeCatalog();
  } catch (error) { console.error('Не удалось загрузить рецепт картофеля:', error); }
}

function formatRecipeDate(value) { if (!value) return ''; const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/); return match ? match[3] + '.' + match[2] + '.' + match[1] : value; }
function buildTryRecipeCard(recipe, fallbackId) {
  const id = recipe.id || fallbackId; const article = document.createElement('article'); article.className = 'recipe-card'; article.dataset.main = 'dessert'; article.dataset.filterTags = 'dessert'; article.dataset.recipeId = id; article.dataset.try = 'true';
  const published = formatRecipeDate(recipe.publishedAt); const updated = formatRecipeDate(recipe.updatedAt); const meta = [published ? '<span>Опубликован: ' + published + '</span>' : '', updated ? '<span>Обновлён: ' + updated + '</span>' : ''].join('');
  const description = recipe.description || (recipe.notes && recipe.notes[0]) || 'Рецепт, который ещё предстоит попробовать.';
  article.innerHTML = '<div class="recipe-visual" aria-hidden="true">🍰</div><div class="recipe-content"><div class="recipe-badges"><span>Десерт</span><span>Попробовать</span></div><h3>' + recipe.title + '</h3><p>' + description + '</p>' + (meta ? '<div class="recipe-meta">' + meta + '</div>' : '') + '</div>';
  return article;
}
async function loadTryRecipes() {
  const files = [{ path: 'recipes/oat-blueberry-tart.json', id: 'oat-blueberry-tart' }, { path: 'recipes/oatmeal-cookies-gluten-free.json', id: 'oatmeal-cookies-gluten-free' }];
  await Promise.all(files.map(async function(file) {
    try { const response = await fetch(file.path, { cache: 'no-store' }); if (!response.ok) return; const recipe = await response.json(); const isTry = recipe.status === 'to-try' || recipe.status === 'Попробовать'; if (!isTry || document.querySelector('[data-recipe-id="' + file.id + '"]')) return; recipeList.appendChild(buildTryRecipeCard(recipe, file.id)); }
    catch (error) { console.error('Не удалось загрузить рецепт «Попробовать»:', file.path, error); }
  }));
  finalizeCatalog();
}

function addPublicationMetadata(root) {
  root.querySelectorAll('.recipe-card, .recipe-card-static').forEach(function(card) {
    const meta = card.querySelector('.recipe-content > .recipe-meta'); if (!meta || meta.querySelector('.publication-author')) return;
    const published = Array.from(meta.querySelectorAll('span')).find(function(span) { return span.textContent.trim().startsWith('Опубликован:'); }); if (!published) return;
    const authorSpan = document.createElement('span'); authorSpan.className = 'publication-author'; authorSpan.textContent = 'Выложил: ' + (card.dataset.publishedBy || card.dataset.author || 'Our Good Recipes'); meta.appendChild(authorSpan);
  });
}

function finalizeCatalog() {
  ensureRecipeIds(document); normalizeStatuses(document); setupRecipeNavigation(document); addPublicationMetadata(document); refreshRatings(); sortNewestFirst(); render();
}

getButtons().forEach(bindFilter);
ensureFilterPanel();
finalizeCatalog();
searchInput.addEventListener('input', render);
loadPotatoRecipe();
loadTryRecipes();
loadBloggerRecipes();

function bloggerCategoryTags(entry) {
  const text = [entry.title || '', ...(entry.labels || [])].join(' ').toLowerCase().replace(/ё/g, 'е');
  const words = text.match(/[\p{L}]+/gu) || [];
  const categories = [];
  const categoryText = text + ' ' + words.join(' ');
  Object.keys(CATEGORY_PATTERNS).forEach(function(category) {
    if (CATEGORY_PATTERNS[category].test(categoryText)) categories.push(category);
  });
  return categories;
}

async function loadBloggerRecipes() {
  try {
    const response = await fetch('recipes/blogger/_manifest.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const manifest = await response.json();
    const normalized = value => String(value || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\d]+/gu, ' ').trim();
    const existingTitles = new Set(getCards().map(card => normalized(card.querySelector('h3')?.textContent)));
    for (const entry of manifest.recipes || []) {
      if (!/^blogger-\d+$/.test(entry.id) || existingTitles.has(normalized(entry.title))) continue;
      const article = document.createElement('article');
      article.className = 'recipe-card';
      article.dataset.recipeId = entry.id;
      article.dataset.main = 'all';
      article.dataset.filterTags = bloggerCategoryTags(entry).join(' ');
      article.dataset.search = [entry.title, ...(entry.labels || [])].join(' ').toLowerCase();
      const visual = document.createElement('div'); visual.className = 'recipe-visual';
      const imagePath = (entry.images || []).find(path => /^images\/blogger\/[a-zA-Z0-9_./-]+$/.test(path) && !path.includes('..'));
      if (imagePath) {
        const image = document.createElement('img'); image.src = imagePath; image.alt = entry.title; image.loading = 'lazy';
        image.style.cssText = 'width:100%;height:100%;object-fit:cover'; visual.appendChild(image);
      } else { visual.textContent = '🍽️'; }
      const content = document.createElement('div'); content.className = 'recipe-content';
      const badges = document.createElement('div'); badges.className = 'recipe-badges';
      const badge = document.createElement('span'); badge.textContent = 'Из старого блога'; badges.appendChild(badge);
      for (const label of (entry.labels || [])) { const tag = document.createElement('span'); tag.textContent = label; badges.appendChild(tag); }
      const title = document.createElement('h3'); title.textContent = entry.title;
      const meta = document.createElement('div'); meta.className = 'recipe-meta';
      if (entry.publishedAt) { const date = document.createElement('span'); date.textContent = 'Опубликован: ' + formatRecipeDate(entry.publishedAt.slice(0, 10)); meta.appendChild(date); }
      content.append(badges, title, meta); article.append(visual, content); recipeList.appendChild(article);
    }
    finalizeCatalog();
  } catch (error) {
    console.error('Не удалось загрузить рецепты старого блога:', error);
    const message = document.createElement('p'); message.textContent = 'Не удалось загрузить рецепты старого блога. Обновите страницу, чтобы попробовать ещё раз.';
    recipeList.after(message);
  }
}
