import {copy, escapeHtml, dateFor, headlineFor, bodyFor, storyUrl, articleUrl, mediaThumbUrl, mediaThumbSrcSet, mediaHref, mediaEntryIds} from './common.js?v=20261124-2';

export const noteSentence = value => {
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toLocaleUpperCase() + trimmed.slice(1) + (/[.!?]$/.test(trimmed) ? '' : '.');
};
export const noteSummary = value => {
  const full = noteSentence(value);
  return full.length > 190 ? `${full.slice(0,190).replace(/\s+\S*$/, '').trimEnd()}…` : full;
};

export function postMarkup(entry, entries, articles, media, lang) {
  const index = entries.findIndex(item => item.id === entry.id);
  const previous = entries[index-1];
  const next = entries[index+1];
  const suggested = [previous,next,entries.at(-1)].filter((item,idx,array) => item && item.id !== entry.id && array.findIndex(other => other?.id === item.id) === idx).slice(0,3);
  const relatedCard = item => `<a class="related-card" href="${storyUrl(item,lang)}"><span>${escapeHtml(dateFor(item.date,lang))} · ${copy[lang].story} ${String(item.id).padStart(2,'0')}</span><strong>${escapeHtml(headlineFor(item,lang))}</strong><span class="related-arrow" aria-hidden="true">↗</span></a>`;
  const relatedArticles = articles.filter(article => article.entry_ids.includes(entry.id));
  const relatedArticlesHtml = relatedArticles.length ? '<div class="note-article-links"><span class="section-kicker">'+copy[lang].relatedArticle+'</span>'+relatedArticles.map(article => '<a href="'+articleUrl(article,lang)+'">'+escapeHtml(article['headline_'+lang])+'<span aria-hidden="true">↗</span></a>').join('')+'</div>' : '';
  const noteMedia = media.filter(item => mediaEntryIds(item).includes(entry.id)).sort((a,b) => Number(a.relation === 'illustrative') - Number(b.relation === 'illustrative'));
  const noteMediaHtml = noteMedia.length ? `<div class="post-media"><span class="section-kicker">${copy[lang].postMediaTitle}</span><div class="post-media-grid">${noteMedia.map(item => `<a class="${item.id==='dashboard-nov07'?'is-dashboard':''} ${item.id==='poster-nov20'?'is-poster':''} ${item.id==='correct-topology'?'is-diagram':''} ${item.id==='qos-history'?'is-history':''} ${item.id==='qos-link-status'?'is-status':''}" href="${mediaHref(item)}" target="_blank" rel="noopener"><span class="post-media-image"><img src="${mediaThumbUrl(item)}" srcset="${mediaThumbSrcSet(item)}" sizes="(max-width:600px) calc(100vw - 40px), 360px" alt="${escapeHtml(item[`title_${lang}`])}" loading="lazy" decoding="async"></span><strong>${escapeHtml(item[`title_${lang}`])}</strong><small>${escapeHtml(item[`caption_${lang}`])}</small></a>`).join('')}</div></div>` : '';
  return `
  <article class="post-article">
    <div class="post-top shell"><a class="post-back" href="/#archive"><span aria-hidden="true">←</span> ${copy[lang].postBack}</a><span class="post-top-index">FIELD NOTES / ${String(entry.id).padStart(2,'0')}</span></div>
    <header class="post-hero shell"><div class="post-headline"><div class="post-kicker"><span class="eyebrow-line"></span><span>${copy[lang].postLabel}</span></div><h1>${escapeHtml(headlineFor(entry,lang))}</h1><div class="post-meta"><span>${escapeHtml(dateFor(entry.date,lang))}</span><span>·</span><span>${copy[lang].day} ${entry.id}</span><span class="post-status">${copy[lang].recorded}</span></div></div>
      <div class="post-cover cover-${entry.id%3}" aria-hidden="true"><span class="post-cover-ring"></span><span class="post-cover-spark">✳</span><span class="post-cover-label">LIVING LAB / 2026</span><span class="post-cover-number">${String(entry.id).padStart(2,'0')}</span></div>
    </header>
    <div class="post-content shell"><aside class="post-aside"><div class="post-author"><span class="post-avatar"><img src="/assets/profile-avatar.jpg" alt="" width="160" height="240" loading="lazy" decoding="async"></span><div><span>${copy[lang].postAuthor}</span><strong>I Made Kristian Adinata</strong><small>Ilmu Komputer · Undiksha</small></div></div><div class="post-aside-rule"></div><span class="post-aside-label">LIVING LAB FTK UNDIKSHA<br>× PT. DAGO ENGINEERING</span></aside>
      <div class="post-prose"><span class="post-prose-label">${copy[lang].postActivity}</span><p class="post-body">${escapeHtml(noteSentence(bodyFor(entry,lang)))}</p><div class="post-source"><span aria-hidden="true">✳</span><p>${copy[lang].postSource}</p></div>${noteMediaHtml}${relatedArticlesHtml}</div>
    </div>
    <div class="post-navigation shell"><div class="post-navigation-head"><span class="section-kicker">${copy[lang].postMore}</span><a href="/#archive">${copy[lang].postBack} ↗</a></div><div class="related-grid">${suggested.map(relatedCard).join('')}</div></div>
  </article>`;
}
