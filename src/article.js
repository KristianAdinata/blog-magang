import {copy, getLang, setLang, titleSuffixFor, articleUrl, loadEntries, loadMedia, updateShared, watchScroll} from './common.js?v=20261124-2';
import {articleMarkup} from './article-markup.js?v=20261124-2';
import {mountStoryScene} from './story-scene.js?v=20261124-2';

const [articles, entries, media] = await Promise.all([
  fetch('/articles.json',{cache:'no-store'}).then(response => response.json()),
  loadEntries(),
  loadMedia()
]);
const slug = document.documentElement.dataset.articleSlug || new URLSearchParams(location.search).get('slug');
const article = articles.find(item => item.slug === slug);
const mediaById = new Map(media.map(item => [item.id, item]));
const chapterCovers = {
  'enam-node-satu-monitor':['correct-topology','node-hardware','lab-workspace'],
  'membenahi-angka-qos':['qos-test','mentor-lab','lab-workspace'],
  'living-lab-lebih-dari-kode':['water-quality','lettuce-visit','open-house-oct'],
  'merancang-dashboard-qos':['proposal','correct-topology','qos-test'],
  'tiga-bagian-dashboard':['dashboard-nov07','qos-link-status','qos-history'],
  'dari-data-menjadi-dashboard':['dashboard-nov07','qos-link-status','qos-history','dashboard-nov07','qos-test'],
  'dua-ujian-magang':['ujian-magang-dago-dec14']
};
let lang = document.documentElement.dataset.articleLang || getLang();
if (document.documentElement.dataset.articleLang) setLang(lang);
const root = document.getElementById('article-root');
let activeChapter = 0;
let cleanupScene = () => {};

function render() {
  cleanupScene();
  updateShared(lang);
  if (!article) {
    document.title = copy[lang].postMissing + ' — ' + copy[lang].postTitle;
    root.innerHTML = `<section class="missing-post shell"><span class="section-kicker">404 / BLOG</span><h1>${copy[lang].postMissing}</h1><p>${copy[lang].postMissingDetail}</p><a class="button button-dark" href="/#latest">${copy[lang].articleBack} ↗</a></section>`;
    return;
  }
  document.title = `${article[`headline_${lang}`]} — ${titleSuffixFor(lang)}`;
  document.querySelector('meta[name="description"]').content = article[`summary_${lang}`];
  if (!root.querySelector('.editorial-article')) root.innerHTML = articleMarkup(article, articles, entries, media, lang);
  const ordered = [...articles].sort((a,b) => b.date.localeCompare(a.date));
  const articleIndex = ordered.findIndex(item => item.slug === article.slug);
  const covers = (chapterCovers[article.slug] ?? []).map(id => mediaById.get(id));
  cleanupScene = mountStoryScene(document.getElementById('chapter-scene'), article.sections, lang, copy[lang], articleIndex, activeChapter, index => {activeChapter=index}, covers);
}

document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
  lang = button.dataset.lang;
  setLang(lang);
  if (article) { location.href = articleUrl(article,lang); return; }
  render();
}));
if (article && !document.documentElement.dataset.articleSlug) location.replace(articleUrl(article,lang));
else render();
watchScroll();
