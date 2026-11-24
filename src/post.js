import {copy, getLang, setLang, titleSuffixFor, headlineFor, bodyFor, storyUrl, loadEntries, loadMedia, updateShared, watchScroll} from './common.js?v=20261124-2';
import {noteSummary, postMarkup} from './post-markup.js?v=20261124-2';

const [allEntries, articles, media] = await Promise.all([
  loadEntries(),
  fetch('/articles.json',{cache:'no-store'}).then(response => response.json()),
  loadMedia()
]);
const entries = allEntries.filter(item => item.status === 'logged').sort((a,b) => a.date.localeCompare(b.date) || a.id-b.id);
const id = Number(document.documentElement.dataset.noteId || new URLSearchParams(location.search).get('id'));
const entry = entries.find(item => item.id === id);
let lang = document.documentElement.dataset.noteLang || getLang();
if (document.documentElement.dataset.noteLang) setLang(lang);
const root = document.getElementById('post-root');

function render() {
  updateShared(lang);
  if (!entry) {
    document.title = copy[lang].postMissing + ' — ' + copy[lang].postTitle;
    root.innerHTML = `<section class="missing-post shell"><span class="section-kicker">404 / BLOG</span><h1>${copy[lang].postMissing}</h1><p>${copy[lang].postMissingDetail}</p><a class="button button-dark" href="/#archive">${copy[lang].postBack} ↗</a></section>`;
    return;
  }
  document.title = `${headlineFor(entry,lang)} — ${titleSuffixFor(lang)}`;
  document.querySelector('meta[name="description"]').content = noteSummary(bodyFor(entry,lang));
  if (!root.querySelector('.post-article')) root.innerHTML = postMarkup(entry, entries, articles, media, lang);
}

document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  lang = button.dataset.lang;
  setLang(lang);
  if (entry) { location.href = storyUrl(entry,lang); return; }
  render();
}));
if (entry && !document.documentElement.dataset.noteId) location.replace(storyUrl(entry,lang));
else render();
watchScroll();
