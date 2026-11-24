import {escapeHtml, mediaThumbUrl, mediaThumbSrcSet} from './common.js?v=20261124-2';
import {attachSwipe} from './swipe.js?v=20261124-2';

export function mountStoryScene(container, sections, lang, labels, theme, initialIndex, onActive, covers = []) {
  const total = sections.length;
  let active = Math.min(initialIndex, total - 1);
  const excerpt = section => {
    const text = section[`paragraphs_${lang}`]?.[0] ?? '';
    return text.length > 116 ? text.slice(0,116).replace(/\s+\S*$/, '') + '…' : text;
  };
  container.className = `chapter-scene theme-${theme % 5}`;
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', labels.chapterRegion);
  container.innerHTML = `
    <div class="chapter-scene-label"><span>✳</span><span>${labels.chapterLabel}</span></div>
    <div class="chapter-stage"><div class="chapter-deck">
      ${sections.map((section,index) => { const cover = covers[index]; return `<a class="chapter-card" data-chapter="${index}" href="#section-${index+1}" aria-label="${escapeHtml(section[`heading_${lang}`])} — ${labels.chapterRead}">
        <span class="chapter-card-edge" aria-hidden="true"></span>
        <span class="chapter-card-top"><span>${labels.chapterNoun} / 0${index+1}</span><span aria-hidden="true">↗</span></span>
        <span class="chapter-card-art ${cover?'has-photo':''} ${cover?.id==='correct-topology'?'is-diagram':''} ${cover?.id==='qos-link-status'?'is-status':''}" aria-hidden="true">${cover?`<img src="${mediaThumbUrl(cover)}" srcset="${mediaThumbSrcSet(cover)}" sizes="265px" alt="" loading="lazy" decoding="async" draggable="false"><span class="chapter-photo-number">0${index+1}</span>`:`<span>0${index+1}</span><i>✳</i>`}</span>
        <span class="chapter-card-bottom"><small>LIVING LAB / 2026</small><strong>${escapeHtml(section[`heading_${lang}`])}</strong><span class="chapter-excerpt">${escapeHtml(excerpt(section))}</span><span class="chapter-card-action">${labels.chapterRead} <span aria-hidden="true">↗</span></span></span>
      </a>` }).join('')}
    </div></div>
    <div class="chapter-controls"><button type="button" data-step="-1" aria-label="${labels.chapterPrevious}">←</button><span class="chapter-counter" aria-live="polite"></span><button type="button" data-step="1" aria-label="${labels.chapterNext}">→</button></div>
    <div class="chapter-pagination" role="group" aria-label="${labels.chapterRegion}">${sections.map((section,index)=>`<button type="button" data-index="${index}" aria-label="${escapeHtml(section[`heading_${lang}`])}">${String(index+1).padStart(2,'0')}</button>`).join('')}</div>
    <p class="chapter-hint">${labels.chapterHint}</p>`;
  const cards = [...container.querySelectorAll('.chapter-card')];
  const counter = container.querySelector('.chapter-counter');
  const deck = container.querySelector('.chapter-deck');
  const stage = container.querySelector('.chapter-stage');
  function activate(index) {
    active = (index + total) % total;
    cards.forEach((card,cardIndex) => {
      const distance = (cardIndex - active + total) % total;
      card.dataset.position = distance === 0 ? 'active' : distance === 1 ? 'next' : distance === total - 1 ? 'previous' : distance === 2 ? 'far-next' : distance === total - 2 ? 'far-previous' : 'hidden';
      if (distance === 0) card.setAttribute('aria-current','step');
      else card.removeAttribute('aria-current');
      card.tabIndex = card.dataset.position === 'hidden' ? -1 : 0;
      card.setAttribute('aria-hidden', String(card.dataset.position === 'hidden'));
    });
    counter.textContent = `${String(active+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}`;
    container.querySelectorAll('.chapter-pagination button').forEach((button,index)=>button.setAttribute('aria-current',String(index===active)));
    onActive(active);
  }
  cards.forEach((card,index) => card.addEventListener('click',event => {
    if (index !== active) {event.preventDefault();activate(index)}
  }));
  container.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click',() => activate(active + Number(button.dataset.step))));
  container.querySelectorAll('.chapter-pagination button').forEach(button=>button.addEventListener('click',()=>activate(Number(button.dataset.index))));
  activate(active);
  const stopSwipe = attachSwipe(stage, deck, step => activate(active + step));
  const keyDown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    activate(active + (event.key === 'ArrowRight' ? 1 : -1));
  };
  container.addEventListener('keydown',keyDown);

  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(items => {
      const visible = items.filter(item => item.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) activate(Number(visible[0].target.id.split('-')[1]) - 1);
    }, {rootMargin:'-12% 0px -58% 0px',threshold:0});
    sections.forEach((_,index) => observer.observe(document.getElementById(`section-${index+1}`)));
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerMove = event => {
    if (reduced.matches || event.pointerType === 'touch' || stage.classList.contains('is-dragging')) return;
    const rect = container.getBoundingClientRect();
    deck.style.setProperty('--deck-y', `${((event.clientX - rect.left) / rect.width - .5) * 9}deg`);
    deck.style.setProperty('--deck-x', `${((event.clientY - rect.top) / rect.height - .5) * -7}deg`);
  };
  const pointerLeave = () => {deck.style.setProperty('--deck-x','0deg');deck.style.setProperty('--deck-y','0deg')};
  container.addEventListener('pointermove', pointerMove);
  container.addEventListener('pointerleave', pointerLeave);
  return () => {
    observer?.disconnect();
    stopSwipe();
    container.removeEventListener('keydown',keyDown);
    container.removeEventListener('pointermove', pointerMove);
    container.removeEventListener('pointerleave', pointerLeave);
  };
}
