import {copy, dateFor, escapeHtml, headlineFor, articleUrl, mediaHref, mediaThumbSmallUrl, storyUrl} from './common.js?v=20261124-2';

// Positions follow the author's original 1446 × 972 topology image.
const nodes = [
  {id:'gw',name:'Gateway',x:'11.2%',y:'24.0%',links:['L5','MQTT'],media:'node-hardware',notes:[7,18],role_id:'Gateway terhubung ke Repeater 2 melalui L5 dengan ESP-NOW, lalu mengirim data ke Raspberry Pi melalui MQTT.',role_en:'The Gateway connects to Repeater 2 over ESP-NOW on L5, then sends data to the Raspberry Pi through MQTT.'},
  {id:'r2',name:'Repeater 2',x:'33.9%',y:'24.0%',links:['L5','L4','L3'],media:'node-hardware',notes:[7,9],role_id:'Titik percabangan dari Gateway menuju Repeater 1 dan Sensor Node 3.',role_en:'A branching point between the Gateway, Repeater 1, and Sensor Node 3.'},
  {id:'r1',name:'Repeater 1',x:'64.4%',y:'55.0%',links:['L4','L2','L1'],media:'node-hardware',notes:[7,9],role_id:'Repeater yang terhubung ke Repeater 2 serta Sensor Node 1 dan 2.',role_en:'A repeater connected to Repeater 2 and Sensor Nodes 1 and 2.'},
  {id:'sn3',name:'Sensor Node 3',x:'74.5%',y:'6.4%',links:['L3'],media:'node-hardware',notes:[7,9],role_id:'Sensor Node 3 berada pada cabang L3 dari Repeater 2.',role_en:'Sensor Node 3 sits on the L3 branch from Repeater 2.'},
  {id:'sn2',name:'Sensor Node 2',x:'96.0%',y:'36.0%',links:['L2'],media:'node-hardware',notes:[7,9],role_id:'Sensor Node 2 terhubung ke Repeater 1 melalui L2.',role_en:'Sensor Node 2 connects to Repeater 1 through L2.'},
  {id:'sn1',name:'Sensor Node 1',x:'96.0%',y:'72.0%',links:['L1'],media:'node-hardware',notes:[7,9],role_id:'Sensor Node 1 terhubung ke Repeater 1 melalui L1.',role_en:'Sensor Node 1 connects to Repeater 1 through L1.'},
  {id:'pi',name:'Raspberry Pi',x:'17.0%',y:'70.0%',links:['MQTT'],media:'qos-test',notes:[18],role_id:'Menerima data dari Gateway melalui MQTT dan menyimpan data QoS yang dibaca dashboard. Aplikasi dashboard berjalan di perangkat terpisah agar Raspberry Pi tidak terbebani.',role_en:'Receives data from the Gateway through MQTT and stores the QoS data read by the dashboard. The dashboard app runs on a separate device so the Raspberry Pi is not overloaded.'}
];
const nodeById = new Map(nodes.map(node => [node.id,node]));
const links = [
  {id:'L1',from:'r1',to:'sn1',x:'73.2%',y:'69.1%',media:'node-hardware',notes:[7,52]},
  {id:'L2',from:'r1',to:'sn2',x:'73.6%',y:'48.1%',media:'node-hardware',notes:[7,52]},
  {id:'L3',from:'r2',to:'sn3',x:'46.2%',y:'22.8%',media:'node-hardware',notes:[7,52]},
  {id:'L4',from:'r2',to:'r1',x:'43.8%',y:'51.6%',media:'node-hardware',notes:[7,52]},
  {id:'L5',from:'gw',to:'r2',x:'20.5%',y:'35.3%',media:'node-hardware',notes:[7,52]}
];
const linkById = new Map(links.map(link => [link.id,link]));
const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

export function mountTopology({mediaById,entries}) {
  const section = document.getElementById('topology');
  const map = document.getElementById('topology-map');
  const canvas = document.getElementById('topology-canvas');
  const detail = document.getElementById('topology-detail');
  const entryById = new Map(entries.map(entry => [entry.id,entry]));
  const pointers = new Map();
  const view = {scale:1,x:0,y:0};
  const mapSize = {width:map.clientWidth,height:map.clientHeight};
  let viewFrame = 0;
  let lang = 'id';
  let active = {type:'link',id:'L1'};
  let suppressClick = false;
  const el = id => document.getElementById(id);

  function applyView() {
    canvas.style.transform = `translate3d(${view.x}px,${view.y}px,0) scale(${view.scale})`;
    map.classList.toggle('is-zoomed',view.scale>1.01);
    el('topology-zoom-value').textContent = `${Math.round(view.scale*100)}%`;
    el('topology-zoom-in').disabled = view.scale>=3.49;
    el('topology-zoom-out').disabled = view.scale<=1.01;
    el('topology-zoom-reset').disabled = view.scale<=1.01;
  }
  function scheduleView() {
    if (viewFrame) return;
    viewFrame = requestAnimationFrame(() => {viewFrame=0;applyView()});
  }
  function constrain() {
    const limitX=mapSize.width*(view.scale-1)/2;
    const limitY=mapSize.height*(view.scale-1)/2;
    view.x=clamp(view.x,-limitX,limitX);
    view.y=clamp(view.y,-limitY,limitY);
  }
  function zoomTo(nextScale,clientX,clientY) {
    const scale=clamp(nextScale,1,3.5);
    const box=map.getBoundingClientRect();
    const dx=clientX-box.left-box.width/2;
    const dy=clientY-box.top-box.height/2;
    view.x=dx-(dx-view.x)*scale/view.scale;
    view.y=dy-(dy-view.y)*scale/view.scale;
    view.scale=scale;
    constrain();
    scheduleView();
  }
  function zoomCenter(factor) {
    const box=map.getBoundingClientRect();
    zoomTo(view.scale*factor,box.left+box.width/2,box.top+box.height/2);
  }
  function resetView() { view.scale=1;view.x=0;view.y=0;applyView() }
  function evidence(mediaId) {
    const item=mediaById.get(mediaId);
    if (!item) return '';
    return `<a class="topology-evidence" href="${mediaHref(item)}" target="_blank" rel="noopener"><img src="${mediaThumbSmallUrl(item)}" alt="" loading="lazy" decoding="async"><span><small>${copy[lang].topologyPhotoLabel}</small><strong>${escapeHtml(item[`title_${lang}`])}</strong><em>${copy[lang].topologyPhotoNote}</em></span><span aria-hidden="true">↗</span></a>`;
  }
  function noteLinks(ids) {
    const items=ids.map(id=>entryById.get(id)).filter(Boolean);
    return `<div class="topology-notes"><small>${copy[lang].topologyNotesLabel}</small>${items.map(entry=>`<a href="${storyUrl(entry,lang)}"><span>${escapeHtml(dateFor(entry.date,lang,{day:'numeric',month:'short',year:'numeric'}))}</span><strong>${escapeHtml(headlineFor(entry,lang))}</strong><span aria-hidden="true">↗</span></a>`).join('')}</div>`;
  }
  function update() {
    const labels=copy[lang];
    section.querySelectorAll('[data-topology-link]').forEach(button=>button.setAttribute('aria-pressed',String(active.type==='link' && button.dataset.topologyLink===active.id)));
    section.querySelectorAll('[data-topology-node]').forEach(button=>button.setAttribute('aria-pressed',String(active.type==='node' && button.dataset.topologyNode===active.id)));
    const highlighted=active.type==='link' ? [active.id] : nodeById.get(active.id).links;
    section.querySelectorAll('[data-link-path]').forEach(path=>path.classList.toggle('is-active',highlighted.includes(path.dataset.linkPath)));
    if (active.type==='node') {
      const node=nodeById.get(active.id);
      const connected=node.links.map(id=>id==='MQTT' ? `<span class="is-mqtt">MQTT</span>` : `<button type="button" data-topology-link="${id}">${id} ↗</button>`).join('');
      detail.innerHTML=`<small>${labels.topologyNodeLabel}</small><strong class="topology-link-number topology-node-title">${escapeHtml(node.name)}</strong><p class="topology-node-role">${escapeHtml(node[`role_${lang}`])}</p><div class="topology-connected"><span>${labels.topologyConnected}</span><div>${connected}</div></div>${evidence(node.media)}${noteLinks(node.notes)}<p class="topology-caveat">${node.id==='pi'?labels.topologyTestPhotoCaveat:labels.topologySharedHardwareCaveat}</p>`;
      return;
    }
    const link=linkById.get(active.id);
    const from=nodeById.get(link.from);
    const to=nodeById.get(link.to);
    const summary=active.id==='L1' ? labels.topologyProblematic : active.id==='L5' ? labels.topologyStable : labels.topologyOrdinary;
    detail.innerHTML=`<small>${labels.topologySnapshot}</small><strong class="topology-link-number">${link.id}</strong><strong class="topology-route">${escapeHtml(from.name)} ↔ ${escapeHtml(to.name)}</strong><div class="topology-protocol"><span>${labels.topologyProtocol}</span><b>ESP-NOW</b></div><div class="topology-status"><span>${labels.topologyStatus}</span><b>Good</b></div><p>${escapeHtml(summary)}</p><div class="topology-connected"><span>${labels.topologyExploreNodes}</span><div><button type="button" data-topology-node="${from.id}">${escapeHtml(from.name)} ↗</button><button type="button" data-topology-node="${to.id}">${escapeHtml(to.name)} ↗</button></div></div>${evidence(link.media)}${noteLinks(link.notes)}<p class="topology-caveat">${labels.topologyNote} ${labels.topologySharedHardwareCaveat}</p><div class="topology-legend"><span><i></i>${labels.topologyGood}</span><span class="fair"><i></i>${labels.topologyFair}</span><span class="poor"><i></i>${labels.topologyPoor}</span></div><div class="topology-source-links"><a href="${mediaHref(mediaById.get('qos-link-status'))}" target="_blank" rel="noopener">${labels.topologySource}</a><a href="${articleUrl('dari-data-menjadi-dashboard',lang)}">${labels.topologyArticle}</a></div>`;
  }
  function render(nextLang) {
    lang=nextLang;
    const labels=copy[lang];
    el('topology-image').alt=labels.topologyAlt;
    map.setAttribute('aria-label',labels.topologyMapLabel);
    el('topology-selectors').setAttribute('aria-label',labels.topologySelect);
    el('topology-node-selectors').setAttribute('aria-label',labels.topologyNodeSelect);
    for (const [button,key] of [['topology-zoom-in','topologyZoomIn'],['topology-zoom-out','topologyZoomOut'],['topology-zoom-reset','topologyZoomReset']]) el(button).setAttribute('aria-label',labels[key]);
    el('topology-hotspots').innerHTML=links.map(link=>`<button type="button" data-topology-link="${link.id}" style="--x:${link.x};--y:${link.y}" aria-label="${escapeHtml(`${link.id}: ${nodeById.get(link.from).name} ↔ ${nodeById.get(link.to).name}`)}">${link.id}</button>`).join('');
    el('topology-node-hotspots').innerHTML=nodes.map(node=>`<button type="button" data-topology-node="${node.id}" style="--x:${node.x};--y:${node.y}" aria-label="${escapeHtml(`${labels.topologyNodeLabel}: ${node.name}`)}"><span class="sr-only">${escapeHtml(node.name)}</span></button>`).join('');
    el('topology-selectors').innerHTML=links.map(link=>`<button type="button" data-topology-link="${link.id}" aria-label="${escapeHtml(`${link.id}: ${nodeById.get(link.from).name} ↔ ${nodeById.get(link.to).name}`)}">${link.id}</button>`).join('');
    el('topology-node-selectors').innerHTML=nodes.map(node=>`<button type="button" data-topology-node="${node.id}">${escapeHtml(node.name)}</button>`).join('');
    update();
    applyView();
  }

  section.addEventListener('click',event=>{
    const link=event.target.closest('[data-topology-link]');
    const node=event.target.closest('[data-topology-node]');
    if (link) active={type:'link',id:link.dataset.topologyLink};
    else if (node) active={type:'node',id:node.dataset.topologyNode};
    else return;
    update();
  });
  map.addEventListener('click',event=>{
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick=false;
  },true);
  el('topology-zoom-in').addEventListener('click',()=>zoomCenter(1.45));
  el('topology-zoom-out').addEventListener('click',()=>zoomCenter(1/1.45));
  el('topology-zoom-reset').addEventListener('click',resetView);
  map.addEventListener('keydown',event=>{
    if (event.target!==map) return;
    if (event.key==='+' || event.key==='=') {event.preventDefault();zoomCenter(1.45);return}
    if (event.key==='-') {event.preventDefault();zoomCenter(1/1.45);return}
    if (event.key==='0' || event.key==='Home' || (event.key==='Escape' && view.scale>1)) {event.preventDefault();resetView();return}
    if (view.scale<=1) return;
    const delta={ArrowLeft:[48,0],ArrowRight:[-48,0],ArrowUp:[0,48],ArrowDown:[0,-48]}[event.key];
    if (!delta) return;
    event.preventDefault();
    view.x+=delta[0];view.y+=delta[1];constrain();applyView();
  });
  map.addEventListener('wheel',event=>{
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoomTo(view.scale*(event.deltaY<0?1.12:1/1.12),event.clientX,event.clientY);
  },{passive:false});
  map.addEventListener('dblclick',event=>{
    if (event.target.closest('button')) return;
    event.preventDefault();
    zoomTo(view.scale*1.45,event.clientX,event.clientY);
  });
  map.addEventListener('pointerdown',event=>{
    if (event.pointerType==='mouse' && event.button!==0) return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY});
    if (!event.target.closest('button')) map.setPointerCapture(event.pointerId);
  });
  map.addEventListener('pointermove',event=>{
    if (!pointers.has(event.pointerId)) return;
    const previous=pointers.get(event.pointerId);
    const dx=event.clientX-previous.x;
    const dy=event.clientY-previous.y;
    if (Math.hypot(event.clientX-previous.startX,event.clientY-previous.startY)>5) suppressClick=true;
    if (pointers.size===2) {
      const pair=[...pointers.entries()];
      const other=pair.find(([id])=>id!==event.pointerId)?.[1];
      if (other) {
        const oldDistance=Math.hypot(previous.x-other.x,previous.y-other.y);
        const newDistance=Math.hypot(event.clientX-other.x,event.clientY-other.y);
        const oldMidX=(previous.x+other.x)/2;
        const oldMidY=(previous.y+other.y)/2;
        if (oldDistance>10) zoomTo(view.scale*newDistance/oldDistance,oldMidX,oldMidY);
        view.x+=dx/2;view.y+=dy/2;constrain();scheduleView();
      }
    } else if (view.scale>1) {
      view.x+=dx;view.y+=dy;constrain();scheduleView();
    }
    pointers.set(event.pointerId,{...previous,x:event.clientX,y:event.clientY});
  });
  const finishPointer=event=>{pointers.delete(event.pointerId);setTimeout(()=>{suppressClick=false},120)};
  window.addEventListener('pointerup',finishPointer);
  window.addEventListener('pointercancel',finishPointer);
  new ResizeObserver(()=>{
    mapSize.width=map.clientWidth;
    mapSize.height=map.clientHeight;
    constrain();scheduleView();
  }).observe(map);
  return {render};
}
