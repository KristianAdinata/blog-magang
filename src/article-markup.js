import {copy, escapeHtml, dateFor, storyUrl, articleUrl, mediaThumbUrl, mediaThumbSrcSet, mediaHref} from './common.js?v=20261124-2';

export function articleMarkup(article, articles, entries, media, lang) {
  const field = (item, name) => item[`${name}_${lang}`];
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const ordered = [...articles].sort((a,b) => b.date.localeCompare(a.date));
  const related = ordered.filter(item => item.slug !== article.slug).slice(0,3);
  const sourceEntries = article.entry_ids.map(id => byId.get(id)).filter(Boolean).sort((a,b) => a.date.localeCompare(b.date));
  const articleMedia = media.filter(item => item.article === article.slug);
  const galleryMedia = articleMedia.filter(item => !item.inline_section);
  const tocLinks = article.sections.map((section,i) => `<a href="#section-${i+1}"><span>0${i+1}</span>${escapeHtml(field(section,'heading'))}</a>`).join('');
  const inlineMediaHtml = item => `<figure class="article-inline-media"><a href="${mediaHref(item)}" target="_blank" rel="noopener" aria-label="${escapeHtml(field(item,'title'))}"><img src="${mediaThumbUrl(item)}" srcset="${mediaThumbSrcSet(item)}" sizes="(max-width:700px) calc(100vw - 40px), 680px" alt="${escapeHtml(field(item,'title'))}" loading="lazy" decoding="async"></a><figcaption><strong>${escapeHtml(field(item,'title'))}</strong><span>${escapeHtml(field(item,'caption'))}</span></figcaption></figure>`;
  const thresholdTableHtml = section => {
    const table = section.threshold_table;
    if (!table) return '';
    const columns = table[`columns_${lang}`];
    const rows = table.rows.map(row => `<tr class="threshold-row-${row.status}"><th scope="row"><span class="threshold-status"><i aria-hidden="true"></i>${escapeHtml(row.label)}</span></th>${row[`values_${lang}`].map(value => `<td>${escapeHtml(value)}</td>`).join('')}</tr>`).join('');
    return `<figure class="article-threshold"><figcaption><span>TIPHON / QoS</span><strong>${escapeHtml(table[`title_${lang}`])}</strong></figcaption><div class="article-threshold-scroll" tabindex="0" role="region" aria-label="${escapeHtml(table[`title_${lang}`])}"><table><thead><tr>${columns.map((column,index) => `<th scope="col"${index === 0 ? ' class="threshold-category"' : ''}>${escapeHtml(column)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="article-threshold-note"><span aria-hidden="true">✳</span>${escapeHtml(table[`note_${lang}`])}</p></figure>`;
  };
  const proseSections = article.sections.map((section,i) => {
    const inline = articleMedia.filter(item => item.inline_section === i+1).map(inlineMediaHtml).join('');
    const threshold = thresholdTableHtml(section);
    const paragraphs = section[`paragraphs_${lang}`].map((paragraph,index) => `<p>${escapeHtml(paragraph)}</p>${index === 0 ? inline + threshold : ''}`).join('');
    return `<section id="section-${i+1}"><span class="article-section-number">0${i+1} / 0${article.sections.length}</span><h2>${escapeHtml(field(section,'heading'))}</h2>${paragraphs}</section>`;
  }).join('');
  const firstDate = sourceEntries[0]?.date ?? article.date;
  return `
    <article class="post-article editorial-article">
      <div class="post-top shell"><a class="post-back" href="/#latest"><span aria-hidden="true">←</span> ${copy[lang].articleBack}</a><span class="post-top-index">${escapeHtml(field(article,'category')).toUpperCase()} / 2026</span></div>
      <header class="post-hero shell"><div class="post-headline"><div class="post-kicker"><span class="eyebrow-line"></span><span>${copy[lang].articleKicker}</span></div><h1>${escapeHtml(field(article,'headline'))}</h1><p class="article-summary">${escapeHtml(field(article,'summary'))}</p><div class="post-meta"><span>${escapeHtml(dateFor(firstDate,lang))} — ${escapeHtml(dateFor(article.date,lang))}</span><span class="post-status">${escapeHtml(field(article,'category'))}</span></div></div><div id="chapter-scene" class="chapter-scene"></div></header>
      <div class="post-content shell"><aside class="post-aside"><div class="post-author"><span class="post-avatar"><img src="/assets/profile-avatar.jpg" alt="" width="160" height="240" loading="lazy" decoding="async"></span><div><span>${copy[lang].articleBy}</span><strong>I Made Kristian Adinata</strong><small>Ilmu Komputer · Undiksha</small></div></div><div class="post-aside-rule"></div><span class="post-aside-label">${copy[lang].articleInThis}</span><nav class="article-toc" aria-label="${copy[lang].articleInThis}">${tocLinks}</nav></aside>
      <div class="post-prose article-prose"><details class="article-mobile-toc"><summary>${lang === 'id' ? 'Lompat ke bagian' : 'Jump to a section'}</summary><nav aria-label="${copy[lang].articleInThis}">${tocLinks}</nav></details><p class="article-lead">${escapeHtml(field(article,'lead'))}</p>${proseSections}</div></div>
      ${galleryMedia.length ? `<section class="article-media shell"><div class="article-media-head"><span class="section-kicker">${copy[lang].galleryKicker}</span><h2>${copy[lang].articleMediaTitle}</h2><p>${copy[lang].articleMediaIntro}</p></div><div class="article-media-grid">${galleryMedia.map(item => `<a href="${mediaHref(item)}" target="_blank" rel="noopener" class="article-media-card ${item.id==='dashboard-nov07'?'is-dashboard':''} ${item.id==='correct-topology'?'is-diagram':''} ${item.id==='qos-history'?'is-history':''} ${item.id==='qos-link-status'?'is-status':''}"><figure><span class="article-media-image"><img src="${mediaThumbUrl(item)}" srcset="${mediaThumbSrcSet(item)}" sizes="(max-width:600px) calc(100vw - 40px), 380px" alt="${escapeHtml(item[`title_${lang}`])}" loading="lazy" decoding="async"></span><figcaption><small>${escapeHtml(item[`badge_${lang}`] ?? (item.date ? dateFor(item.date,lang,{day:'numeric',month:'short',year:'numeric'}) : 'LIVING LAB'))}</small><strong>${escapeHtml(item[`title_${lang}`])}</strong><span>${escapeHtml(item[`caption_${lang}`])}</span></figcaption></figure></a>`).join('')}</div></section>` : ''}
      <section class="article-sources shell"><div><span class="section-kicker">${copy[lang].articleNotes}</span><p>${copy[lang].articleNotesIntro}</p></div><div class="source-list">${sourceEntries.map(entry => `<a href="${storyUrl(entry,lang)}"><span>${String(entry.id).padStart(2,'0')}</span><strong>${escapeHtml(entry[`headline_${lang}`])}</strong><small>${escapeHtml(dateFor(entry.date,lang))}</small><span aria-hidden="true">↗</span></a>`).join('')}</div></section>
      <div class="post-navigation shell"><div class="post-navigation-head"><span class="section-kicker">${copy[lang].articleMore}</span><a href="/#latest">${copy[lang].articleBack} ↗</a></div><div class="related-grid">${related.map(item => `<a class="related-card" href="${articleUrl(item,lang)}"><span>${escapeHtml(field(item,'category'))} · ${escapeHtml(dateFor(item.date,lang))}</span><strong>${escapeHtml(field(item,'headline'))}</strong><span class="related-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></div>
    </article>`;
}
