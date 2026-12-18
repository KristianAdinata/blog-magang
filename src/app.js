import {copy, getLang, setLang, escapeHtml, dateFor, headlineFor, bodyFor, storyUrl, articleUrl, mediaUrl, mediaThumbUrl, mediaThumbSmallUrl, mediaThumbSrcSet, mediaHref, mediaEntryIds, loadEntries, loadMedia, updateShared, watchScroll} from './common.js?v=20261124-2';
import {attachSwipe} from './swipe.js?v=20261124-2';
import {mountTopology} from './topology.js?v=20261124-2';

const [entries, articles, media] = await Promise.all([
  loadEntries(),
  fetch('/articles.json',{cache:'no-store'}).then(response => {if (!response.ok) throw new Error('Could not load articles'); return response.json();}),
  loadMedia()
]);
entries.sort((a,b) => b.date.localeCompare(a.date) || b.id - a.id);
articles.sort((a,b) => b.date.localeCompare(a.date));
const logged = entries.filter(entry => entry.status === 'logged');
const entryById = new Map(entries.map(entry => [entry.id, entry]));
const state = {lang:getLang(), month:'', query:'', sort:localStorage.getItem('blog-archive-sort') === 'desc' ? 'desc' : 'asc', shown:12};
const mediaById = new Map(media.map(item => [item.id, item]));
const mediaByEntryId = new Map();
for (const item of media) {
  for (const entryId of mediaEntryIds(item)) {
    const items = mediaByEntryId.get(entryId) ?? [];
    items.push(item);
    mediaByEntryId.set(entryId, items);
  }
}
for (const items of mediaByEntryId.values()) {
  items.sort((a,b) => Number(a.relation === 'illustrative') - Number(b.relation === 'illustrative'));
}
const sortedMedia = [...media].sort((a,b) => (b.date ?? '0000').localeCompare(a.date ?? '0000'));
let galleryFilter = 'all';
let galleryVisible = sortedMedia;
let galleryIndex = 0;
let galleryShown = 12;
const byId = id => document.getElementById(id);
const topology = mountTopology({mediaById,entries:logged});
const articleField = (article,field) => article[`${field}_${state.lang}`];
let heroActive = 0;

function mountProjectDashboard() {
  const views = [
    {id:'overview',media:'dashboard-nov07',title:{id:'Satu layar untuk melihat seluruh jaringan.',en:'The whole network on one screen.'},caption:{id:'Topologi, tabel status, dan analisis kestabilan link ditampilkan berdampingan agar kondisi jaringan mudah dipantau.',en:'The topology, link status table, and stability analysis sit together so network conditions are easy to scan.'}},
    {id:'status',media:'qos-link-status',title:{id:'Status kualitas tiap link.',en:'The quality of each link.'},caption:{id:'L1–L5 semuanya tampak Good saat gambar diambil. L5 paling stabil dan L1 paling bermasalah secara relatif; label itu bukan berarti L1 berstatus Poor.',en:'All five links show Good in this screenshot. L5 is the most stable and L1 the most problematic in relative terms; L1 is still marked Good.'}},
    {id:'history',media:'qos-history',title:{id:'Perubahan latency dari waktu ke waktu.',en:'Latency over time.'},caption:{id:'Grafik QoS History membandingkan latency L1–L5 dari data 5 November. Panel baterai belum menampilkan data baru.',en:'QoS History compares latency for L1–L5 using data from 5 November. The battery panel has no new data.'}}
  ];
  const root=byId('project-dashboard');
  const preview=byId('project-preview');
  const image=byId('project-preview-image');
  const tabs=[...root.querySelectorAll('[data-project-view]')];
  let active=0;
  let touchStart=null;
  const render=()=>{
    const view=views[active];
    const item=mediaById.get(view.media);
    tabs.forEach((tab,index)=>{
      tab.setAttribute('aria-selected',String(index===active));
      tab.tabIndex=index===active?0:-1;
    });
    preview.dataset.view=view.id;
    preview.setAttribute('aria-labelledby',tabs[active].id);
    if(image.dataset.media!==view.media){
      image.src=mediaThumbUrl(item);
      image.srcset=mediaThumbSrcSet(item);
      image.dataset.media=view.media;
    }
    image.alt=item[`title_${state.lang}`];
    byId('project-preview-date').textContent=dateFor(item.date,state.lang).toUpperCase();
    byId('project-preview-title').textContent=view.title[state.lang];
    byId('project-preview-caption').textContent=view.caption[state.lang];
    byId('project-preview-full').href=mediaHref(item);
    byId('project-preview-count').textContent=`${String(active+1).padStart(2,'0')} / 03`;
    root.querySelector('[role=tablist]').setAttribute('aria-label',copy[state.lang].projectDemoTabs);
    root.querySelector('.project-dashboard-flow').setAttribute('aria-label',copy[state.lang].projectDemoFlow);
    root.querySelector('.project-dashboard-controls').setAttribute('aria-label',copy[state.lang].projectDemoControls);
    byId('project-preview-prev').setAttribute('aria-label',copy[state.lang].projectDemoPrevious);
    byId('project-preview-next').setAttribute('aria-label',copy[state.lang].projectDemoNext);
  };
  const select=(index,focus=false)=>{
    active=(index+views.length)%views.length;
    render();
    if(focus) tabs[active].focus();
  };
  tabs.forEach((tab,index)=>tab.addEventListener('click',()=>select(index)));
  root.querySelector('[role=tablist]').addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    select(event.key==='Home'?0:event.key==='End'?views.length-1:active+(event.key==='ArrowRight'?1:-1),true);
  });
  byId('project-preview-prev').addEventListener('click',()=>select(active-1));
  byId('project-preview-next').addEventListener('click',()=>select(active+1));
  preview.addEventListener('touchstart',event=>{
    const touch=event.changedTouches[0];
    touchStart={x:touch.clientX,y:touch.clientY};
  },{passive:true});
  preview.addEventListener('touchend',event=>{
    if(!touchStart) return;
    const touch=event.changedTouches[0];
    const dx=touch.clientX-touchStart.x;
    const dy=touch.clientY-touchStart.y;
    touchStart=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3) select(active+(dx<0?1:-1));
  },{passive:true});
  return render;
}
const renderProjectDashboard=mountProjectDashboard();

function updateHeroCards() {
  const cards = [...byId('story-stack').querySelectorAll('.story-card')];
  cards.forEach((card,index) => {
    const distance = (index - heroActive + articles.length) % articles.length;
    card.dataset.position = distance === 0 ? 'active' : distance === 1 ? 'next' : distance === articles.length - 1 ? 'previous' : distance === 2 ? 'far-next' : distance === articles.length - 2 ? 'far-previous' : 'hidden';
    card.tabIndex = card.dataset.position === 'hidden' ? -1 : 0;
    card.setAttribute('aria-hidden', String(card.dataset.position === 'hidden'));
    if (distance === 0) card.setAttribute('aria-current','true');
    else card.removeAttribute('aria-current');
  });
  byId('hero-count').textContent = `${String(heroActive+1).padStart(2,'0')} / ${String(articles.length).padStart(2,'0')}`;
  byId('hero-pagination').querySelectorAll('button').forEach((button,index) => {
    button.setAttribute('aria-current',String(index === heroActive));
  });
  byId('hero-active-title').textContent = articleField(articles[heroActive],'headline');
  byId('hero-active-category').textContent = articleField(articles[heroActive],'category');
}

function slideHero(step) {
  heroActive = (heroActive + step + articles.length) % articles.length;
  updateHeroCards();
}

function renderStack() {
  byId('hero-pagination').innerHTML = articles.map((article,index) => `<button type="button" data-slide="${index}" aria-label="${escapeHtml(articleField(article,'headline'))}"><span>${String(index+1).padStart(2,'0')}</span></button>`).join('');
  byId('story-stack').innerHTML = articles.map((article,index) => {const cover=mediaById.get(article.cover_media_id);return `<a class="story-card tone-${index%3}" data-slide="${index}" href="${articleUrl(article,state.lang)}" aria-label="${escapeHtml(articleField(article,'headline'))}">
    <span class="story-card-top"><span>STORY / ${String(index+1).padStart(2,'0')}</span><span aria-hidden="true">↗</span></span>
    <span class="story-card-art ${cover?'has-photo':''} ${cover?.id==='dashboard-nov07'?'is-dashboard':''} ${cover?.id==='qos-link-status'?'is-status':''}" aria-hidden="true">${cover?`<img src="${mediaThumbUrl(cover)}" srcset="${mediaThumbSrcSet(cover)}" sizes="(max-width:520px) 205px, (max-width:1050px) 265px, 310px" alt="" loading="${index===0?'eager':'lazy'}" decoding="async" fetchpriority="${index===0?'high':'low'}" draggable="false">`:'<span class="art-ring"></span><span class="art-node n1"></span><span class="art-node n2"></span><span class="art-node n3"></span><span class="art-line l1"></span><span class="art-line l2"></span><span class="art-spark">✳</span>'}</span>
    <span class="story-card-bottom"><span class="story-card-date">${escapeHtml(articleField(article,'category'))}</span><strong>${escapeHtml(articleField(article,'headline'))}</strong><small>${copy[state.lang].readStory} <span aria-hidden="true">↗</span></small></span>
  </a>`}).join('');
  updateHeroCards();
}

function renderLatest() {
  byId('latest-grid').innerHTML = articles.map((article,index) => {const cover=mediaById.get(article.cover_media_id);return `<article class="latest-card ${index===0?'latest-feature':''}">
    <a class="latest-card-link" href="${articleUrl(article,state.lang)}" aria-label="${escapeHtml(articleField(article,'headline'))}">
      <div class="latest-art art-${index%3} ${cover?'has-photo':''} ${cover?.id==='dashboard-nov07'?'is-dashboard':''} ${cover?.id==='qos-link-status'?'is-status':''}">${cover?`<img src="${mediaThumbUrl(cover)}" srcset="${mediaThumbSrcSet(cover)}" sizes="(max-width:760px) calc(100vw - 40px), (max-width:1216px) 50vw, 600px" alt="" loading="lazy" decoding="async">`:`<span class="latest-art-symbol">${['⌁','✳','↗'][index%3]}</span>`}<span class="latest-art-index">0${index+1} / 0${articles.length}</span><span class="latest-art-word">${index===0?'LIVING LAB':'FIELD STORIES'}</span></div>
      <div class="latest-content"><div class="card-meta"><span>${escapeHtml(articleField(article,'category'))}</span><span>${escapeHtml(dateFor(article.date,state.lang))}</span></div><h3>${escapeHtml(articleField(article,'headline'))}</h3><p>${escapeHtml(articleField(article,'summary'))}</p><span class="read-link">${copy[state.lang].readStory} <span aria-hidden="true">↗</span></span></div>
    </a></article>`}).join('');
}

const filterOptions = [['all','galleryAll'],['network','galleryNetwork'],['lab','galleryLab'],['people','galleryPeople'],['dashboard','galleryDashboard']];
const galleryBadge = item => item[`badge_${state.lang}`] ?? (item.date ? dateFor(item.date,state.lang,{day:'numeric',month:'short',year:'numeric'}) : 'LIVING LAB');
function renderGallery() {
  galleryVisible = sortedMedia.filter(item => galleryFilter === 'all' || item.topic === galleryFilter);
  byId('gallery-filters').innerHTML = filterOptions.map(([value,key]) => `<button type="button" data-filter="${value}" aria-pressed="${galleryFilter===value}">${copy[state.lang][key]}</button>`).join('');
  byId('gallery-count').textContent = copy[state.lang].galleryCount(Math.min(galleryShown,galleryVisible.length),galleryVisible.length);
  byId('gallery-grid').innerHTML = galleryVisible.slice(0,galleryShown).map((item,index) => `<button class="gallery-card ${item.id==='correct-topology'?'is-diagram':''} ${item.id==='qos-history'?'is-history':''} ${item.id==='qos-link-status'?'is-status':''} ${item.id==='poster-nov20'?'is-poster':''} ${item.id==='dashboard-nov07'?'is-dashboard':''}" type="button" data-index="${index}" aria-label="${copy[state.lang].galleryOpen}: ${escapeHtml(item[`title_${state.lang}`])}"><span class="gallery-image"><img src="${mediaThumbUrl(item)}" srcset="${mediaThumbSrcSet(item)}" sizes="(max-width:600px) calc(100vw - 40px), (max-width:1000px) 45vw, 380px" alt="" loading="lazy" decoding="async"></span><span class="gallery-card-copy"><small>${escapeHtml(galleryBadge(item))}</small><strong>${escapeHtml(item[`title_${state.lang}`])}</strong><span aria-hidden="true">↗</span></span></button>`).join('');
  byId('gallery-more').hidden = galleryShown >= galleryVisible.length;
  byId('gallery-more').textContent = copy[state.lang].galleryMore;
}
function updateGalleryDialog() {
  const item = galleryVisible[galleryIndex];
  byId('media-large').src = mediaUrl(item);
  byId('media-frame').classList.toggle('is-dashboard', item.id === 'dashboard-nov07');
  byId('media-large').alt = item[`title_${state.lang}`];
  byId('media-title').textContent = item[`title_${state.lang}`];
  byId('media-caption').textContent = item[`caption_${state.lang}`];
  byId('media-position').textContent = `${String(galleryIndex+1).padStart(2,'0')} / ${String(galleryVisible.length).padStart(2,'0')} · ${galleryBadge(item)}`;
  byId('media-original').href = mediaHref(item);
  byId('media-original').textContent = copy[state.lang].galleryFull;
}
function slideGallery(step) {
  galleryIndex = (galleryIndex + step + galleryVisible.length) % galleryVisible.length;
  updateGalleryDialog();
}

function selectedEntries() {
  return logged.filter(entry => {
    if (state.month && !entry.date.startsWith(state.month)) return false;
    if (!state.query) return true;
    const photoText = (mediaByEntryId.get(entry.id) ?? []).flatMap(item => [item.title_id,item.title_en,item.caption_id,item.caption_en]).join(' ');
    return [entry.date,entry.headline_id,entry.headline_en,entry.body_id,entry.body_en,entry.title_id,entry.title_en,photoText].join(' ').toLocaleLowerCase().includes(state.query.toLocaleLowerCase());
  }).sort((a,b) => state.sort === 'asc' ? a.date.localeCompare(b.date) || a.id-b.id : b.date.localeCompare(a.date) || b.id-a.id);
}

function renderSearchResults() {
  const sections = byId('search-sections');
  if (!state.query) { sections.hidden = true; return; }
  const query = state.query.toLocaleLowerCase();
  const inMonth = date => !state.month || date?.startsWith(state.month);
  const articleHits = articles.filter(article => {
    if (state.month && !article.entry_ids.some(id => inMonth(entryById.get(id)?.date))) return false;
    const text = [article.date,article.headline_id,article.headline_en,article.summary_id,article.summary_en,article.lead_id,article.lead_en,article.category_id,article.category_en,
      ...article.sections.flatMap(section => [section.heading_id,section.heading_en,...section.paragraphs_id,...section.paragraphs_en])].join(' ');
    return text.toLocaleLowerCase().includes(query);
  }).sort((a,b) => state.sort === 'asc' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  const mediaHits = sortedMedia.filter(item => inMonth(item.date) && [item.date,item.title_id,item.title_en,item.caption_id,item.caption_en,item.topic].join(' ').toLocaleLowerCase().includes(query))
    .sort((a,b) => state.sort === 'asc' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  sections.hidden = !articleHits.length && !mediaHits.length;
  byId('search-article-group').hidden = !articleHits.length;
  byId('search-media-group').hidden = !mediaHits.length;
  byId('search-article-heading').textContent = `${state.lang === 'id' ? 'Artikel' : 'Articles'} (${articleHits.length})`;
  byId('search-media-heading').textContent = `${state.lang === 'id' ? 'Dokumentasi' : 'Documentation'} (${mediaHits.length})`;
  byId('search-article-results').innerHTML = articleHits.map(article => `<a class="search-article-result" href="${articleUrl(article,state.lang)}"><small>${escapeHtml(articleField(article,'category'))} · ${escapeHtml(dateFor(article.date,state.lang))}</small><strong>${escapeHtml(articleField(article,'headline'))}</strong><span>${escapeHtml(articleField(article,'summary'))}</span></a>`).join('');
  byId('search-media-results').innerHTML = mediaHits.map(item => `<button class="search-media-result" type="button" data-search-media="${escapeHtml(item.id)}" aria-label="${copy[state.lang].galleryOpen}: ${escapeHtml(item[`title_${state.lang}`])}"><img src="${mediaThumbSmallUrl(item)}" alt="" loading="lazy" decoding="async"><span><small>${escapeHtml(galleryBadge(item))}</small><strong>${escapeHtml(item[`title_${state.lang}`])}</strong></span></button>`).join('');
}

function renderArchive() {
  const selected = selectedEntries();
  byId('result-count').textContent = copy[state.lang].resultCount(selected.length);
  byId('empty-state').hidden = selected.length !== 0;
  byId('archive-list').innerHTML = selected.slice(0,state.shown).map(entry => {const thumb=mediaByEntryId.get(entry.id)?.[0];return `<article class="archive-item"><a href="${storyUrl(entry,state.lang)}" aria-label="${escapeHtml(headlineFor(entry,state.lang))}">
    <span class="archive-number ${thumb?'has-thumb':''} ${thumb?.id==='dashboard-nov07'?'is-dashboard':''}">${thumb?`<img src="${mediaThumbSmallUrl(thumb)}" alt="" loading="lazy" decoding="async">`:''}<b>${String(entry.id).padStart(2,'0')}</b></span><span class="archive-main"><span class="archive-date">${escapeHtml(dateFor(entry.date,state.lang))} · ${copy[state.lang].day} ${entry.id}</span><strong>${escapeHtml(headlineFor(entry,state.lang))}</strong><span class="archive-excerpt">${escapeHtml(bodyFor(entry,state.lang))}</span></span><span class="archive-badge">${copy[state.lang].recorded}</span><span class="archive-arrow" aria-hidden="true">↗</span>
  </a></article>`}).join('');
  byId('show-more').hidden = selected.length <= state.shown;
}

function renderMonths() {
  const select=byId('month');
  const months=[...new Set(logged.map(entry=>entry.date.slice(0,7)))].sort();
  select.innerHTML=`<option value="">${copy[state.lang].allMonths}</option>`+months.map(month=>`<option value="${month}">${escapeHtml(dateFor(`${month}-01`,state.lang,{month:'long',year:'numeric'}))}</option>`).join('');
  select.value=state.month;
}
function renderSort() {
  const select=byId('sort');
  select.innerHTML=`<option value="asc">${copy[state.lang].sortOldest}</option><option value="desc">${copy[state.lang].sortNewest}</option>`;
  select.value=state.sort;
}
function render() {
  updateShared(state.lang);
  document.title=copy[state.lang].postTitle;
  byId('project-read').href=articleUrl('dari-data-menjadi-dashboard',state.lang);
  renderProjectDashboard();
  byId('search').placeholder=copy[state.lang].searchPlaceholder;
  document.querySelector('.hero-stage').setAttribute('aria-label',copy[state.lang].stageRegion);
  byId('hero-prev').setAttribute('aria-label',copy[state.lang].stagePrevious);
  byId('hero-next').setAttribute('aria-label',copy[state.lang].stageNext);
  renderStack();renderLatest();renderGallery();topology.render(state.lang);renderMonths();renderSort();renderSearchResults();renderArchive();
  byId('media-close').setAttribute('aria-label',copy[state.lang].galleryClose);
  byId('media-prev').setAttribute('aria-label',copy[state.lang].galleryPrevious);
  byId('media-next').setAttribute('aria-label',copy[state.lang].galleryNext);
  byId('media-dialog').setAttribute('aria-label',copy[state.lang].galleryTitle);
  if (byId('media-dialog').open) updateGalleryDialog();
}
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>{state.lang=button.dataset.lang;setLang(state.lang);render()}));
byId('search').addEventListener('input',event=>{state.query=event.target.value.trim();state.shown=12;renderSearchResults();renderArchive()});
byId('month').addEventListener('change',event=>{state.month=event.target.value;state.shown=12;renderSearchResults();renderArchive()});
byId('sort').addEventListener('change',event=>{state.sort=event.target.value;localStorage.setItem('blog-archive-sort',state.sort);state.shown=12;renderSearchResults();renderArchive()});
byId('search-sections').addEventListener('click',event=>{
  const button = event.target.closest('[data-search-media]');
  if (!button) return;
  galleryFilter='all';
  renderGallery();
  galleryIndex=galleryVisible.findIndex(item=>item.id===button.dataset.searchMedia);
  if (galleryIndex < 0) return;
  updateGalleryDialog();
  byId('media-dialog').showModal();
});
byId('show-more').addEventListener('click',()=>{state.shown+=12;renderArchive()});
byId('gallery-filters').addEventListener('click',event=>{
  const button=event.target.closest('[data-filter]');
  if (!button) return;
  galleryFilter=button.dataset.filter;
  galleryShown=12;
  renderGallery();
});
byId('gallery-more').addEventListener('click',()=>{galleryShown+=9;renderGallery()});
byId('gallery-feature').addEventListener('click',()=>{
  galleryFilter='all';
  renderGallery();
  galleryIndex=galleryVisible.findIndex(item=>item.id==='ujian-magang-dago-dec14');
  updateGalleryDialog();
  byId('media-dialog').showModal();
});
byId('gallery-grid').addEventListener('click',event=>{
  const card=event.target.closest('[data-index]');
  if (!card) return;
  galleryIndex=Number(card.dataset.index);
  updateGalleryDialog();
  byId('media-dialog').showModal();
});
byId('media-close').addEventListener('click',()=>byId('media-dialog').close());
byId('media-prev').addEventListener('click',()=>slideGallery(-1));
byId('media-next').addEventListener('click',()=>slideGallery(1));
attachSwipe(byId('media-visual'),byId('media-frame'),slideGallery);
byId('media-dialog').addEventListener('keydown',event=>{
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    slideGallery(event.key === 'ArrowRight' ? 1 : -1);
  }
});
byId('media-dialog').addEventListener('click',event=>{if(event.target===byId('media-dialog')) byId('media-dialog').close()});
const stage=document.querySelector('.hero-stage');
byId('hero-prev').addEventListener('click',()=>slideHero(-1));
byId('hero-next').addEventListener('click',()=>slideHero(1));
byId('hero-pagination').addEventListener('click',event=>{
  const button=event.target.closest('[data-slide]');
  if (button) {heroActive=Number(button.dataset.slide);updateHeroCards()}
});
byId('story-stack').addEventListener('click',event=>{
  const card=event.target.closest('.story-card');
  if (!card) return;
  const index=Number(card.dataset.slide);
  if (index !== heroActive) {event.preventDefault();heroActive=index;updateHeroCards()}
});
stage.addEventListener('keydown',event=>{
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  slideHero(event.key === 'ArrowRight' ? 1 : -1);
});
attachSwipe(byId('story-stack'),byId('story-stack'),slideHero);
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let pointerFrame = 0;
  let pointerPosition;
  stage.addEventListener('pointermove',event=>{
    if (byId('story-stack').classList.contains('is-dragging')) return;
    pointerPosition = {x:event.clientX,y:event.clientY};
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(()=>{
      pointerFrame = 0;
      const rect = stage.getBoundingClientRect();
      stage.style.setProperty('--pointer-x',`${((pointerPosition.x-rect.left)/rect.width-.5)*5}deg`);
      stage.style.setProperty('--pointer-y',`${((pointerPosition.y-rect.top)/rect.height-.5)*-4}deg`);
    });
  });
  stage.addEventListener('pointerleave',()=>{
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    stage.style.setProperty('--pointer-x','0deg');
    stage.style.setProperty('--pointer-y','0deg');
  });
}
render();
watchScroll();
