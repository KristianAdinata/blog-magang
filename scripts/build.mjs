import { readFile, mkdir, copyFile, writeFile, access, rm } from 'node:fs/promises';
import path from 'node:path';
import { articleMarkup } from '../src/article-markup.js';
import { noteSummary, postMarkup } from '../src/post-markup.js';
import { titleSuffixFor, mediaEntryIds } from '../src/common.js';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const entries = JSON.parse(await readFile(path.join(root, 'data/entries.json'), 'utf8'));
const translations = (await readFile(path.join(root, 'data/entries-en.txt'), 'utf8')).trimEnd().split('\n');
const headlines = (await readFile(path.join(root, 'data/headlines.txt'), 'utf8')).trimEnd().split('\n');

if (entries.length !== translations.length || entries.length !== headlines.length) {
  throw new Error(`Jumlah entri (${entries.length}), terjemahan (${translations.length}), dan judul blog (${headlines.length}) berbeda.`);
}
if (new Set(entries.map(e => e.id)).size !== entries.length) {
  throw new Error('ID entri jurnal harus unik.');
}

const titleMap = {
  'Analisis Kebutuhan Dashboard': 'Dashboard Requirements Analysis',
  'Analisis dan Persiapan Data QoS': 'QoS Data Analysis and Preparation',
  'Perancangan Struktur dan Arsitektur Dashboard': 'Dashboard Structure and Architecture Design',
  'Perancangan Antarmuka Pengguna': 'User Interface Design',
  'Implementasi Data dan Real-Time QoS Status': 'Data and Real-Time QoS Status Implementation',
  'Implementasi Threshold-Based Classification': 'Threshold-Based Classification Implementation',
  'Implementasi QoS History': 'QoS History Implementation',
  'Implementasi Link Stability Analysis': 'Link Stability Analysis Implementation',
  'Pengujian dan Penyempurnaan Dashboard': 'Dashboard Testing and Refinement',
  'Finalisasi dan Dokumentasi Dashboard': 'Dashboard Finalization and Documentation',
  'Persiapan Open House QoS Monitoring': 'QoS Monitoring Open House Preparation',
  'Open House Living Lab': 'Living Lab Open House',
  'Penyusunan Laporan Akhir Magang': 'Final Internship Reports',
  'Pembuatan Blog Magang': 'Internship Blog Development',
  'Penyusunan Business Plan Dago': 'Business Plan Preparation for Dago',
  'Piket Rutin Living Lab': 'Regular Living Lab Duty',
  'Memvalidasi Data Dashboard QoS': 'Validating QoS Dashboard Data',
  'Menguji Klasifikasi dan Menyempurnakan Tampilan': 'Testing Classification and Refining the Interface',
  'Menguji Ulang Seluruh Komponen Dashboard': 'Retesting All Dashboard Components',
  'Memeriksa Fitur Akhir Dashboard': 'Reviewing Final Dashboard Features',
  'Merapikan Source Code Dashboard': 'Cleaning Up Dashboard Source Code',
  'Menyusun Dokumentasi Penggunaan Dashboard': 'Writing Dashboard User Documentation',
  'Mensimulasikan Alur Monitoring Jaringan': 'Simulating the Network Monitoring Workflow',
  'Menyelesaikan Dashboard QoS Monitoring': 'Completing the QoS Monitoring Dashboard',
  'Menulis Bagian Pelaksanaan Magang': 'Writing the Internship Implementation Section',
  'Ujian Magang di PT. Dago Engineering': 'Internship Examination at PT. Dago Engineering',
  'Ujian Magang di Dago Engineering': 'Internship Examination at Dago Engineering',
  'Ujian Magang dengan Dosen Pembimbing': 'Internship Examination with My Academic Supervisor',
  'Menata Arsip Harian Blog': 'Organizing the Blog Daily Archive',
  'Menulis Bagian Pelaksanaan Business Plan': 'Writing the Business Plan Implementation Section',
  'Mendampingi Open House Juli': "Supporting Juli's Open House",
  'Mendampingi Open House Ayuk': "Supporting Ayuk's Open House",
  'Finalisasi Laporan dan Open House Dian': "Finalizing Reports and Supporting Dian's Open House",
  'Menyempurnakan Blog dan Mendampingi Bayu': "Refining the Blog and Supporting Bayu's Open House",
  'Menyusun Kerangka Laporan Akhir': 'Outlining the Final Reports',
  'Menulis Hasil Proyek QoS Monitoring': 'Writing the QoS Monitoring Project Results',
  'Menyelaraskan Laporan Kampus dan Dago': 'Aligning the University and Dago Reports',
  'Menyusun Struktur Blog Magang': 'Structuring the Internship Blog',
  'Menempatkan Dokumentasi pada Catatan Harian': 'Adding Documentation to Daily Notes',
  'Menyempurnakan Tampilan dan Navigasi Blog': 'Refining the Blog Layout and Navigation',
  'Menyusun Kerangka Business Plan Dago': 'Outlining the Dago Business Plan',
  'Menulis Latar Belakang dan Tujuan Business Plan': 'Writing the Business Plan Background and Objectives',
  'Menyusun Program dan Kebutuhan Pendukung': 'Writing the Program and Supporting Requirements',
  'Menyunting Business Plan Dago': 'Editing the Dago Business Plan',
  'Finalisasi Business Plan dan Penutupan Magang': 'Finalizing the Business Plan and Closing the Internship'
};

const compiled = entries.map((entry, i) => {
  const [headline_id, headline_en, ...extra] = headlines[i].split('|');
  if (!headline_id || !headline_en || extra.length) throw new Error(`Judul blog pada baris ${i + 1} tidak valid.`);
  const title_en = /^MAGANG DAY (\d+)$/.test(entry.title_id)
    ? `Internship Day ${entry.id}`
    : titleMap[entry.title_id];
  if (!title_en) throw new Error(`Terjemahan judul belum ada: ${entry.title_id}`);
  if (!/^2026-\d{2}-\d{2}$/.test(entry.date)) throw new Error(`Tanggal tidak valid: ${entry.date}`);
  return {
    ...entry,
    headline_id,
    headline_en,
    title_en,
    body_en: translations[i],
    status: 'logged'
  };
});

const articles = JSON.parse(await readFile(path.join(root, 'data/articles.json'), 'utf8'));
const media = JSON.parse(await readFile(path.join(root, 'data/media.json'), 'utf8'));
const indexTemplate = await readFile(path.join(root, 'src/index.html'), 'utf8');
const articleTemplate = await readFile(path.join(root, 'src/article.html'), 'utf8');
const postTemplate = await readFile(path.join(root, 'src/post.html'), 'utf8');
if (!articleTemplate.includes('<div id="article-root"></div>')) throw new Error('Template artikel tidak memiliki wadah isi.');
if (!postTemplate.includes('<div id="post-root"></div>')) throw new Error('Template catatan tidak memiliki wadah isi.');
const siteHost = process.env.SITE_ORIGIN || process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteOrigin = siteHost ? new URL(/^https?:\/\//i.test(siteHost) ? siteHost : `https://${siteHost}`).origin : '';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const absoluteUrl = pathname => siteOrigin ? new URL(pathname, siteOrigin).href : pathname;
const articlePath = (article, lang) => `${lang === 'en' ? '/en' : ''}/stories/${article.slug}.html`;
const notePath = (entry, lang) => `${lang === 'en' ? '/en' : ''}/notes/${entry.id}.html`;
function homePage() {
  const title = 'Blog Magang — I Made Kristian Adinata';
  const summary = 'Cerita magang di Living Lab FTK Undiksha bersama PT. Dago Engineering: jaringan ESP32 multi-hop dan QoS Monitoring.';
  const image = absoluteUrl('/assets/thumbs/lab-opening.jpg');
  const metas = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Blog Magang Kristian">`,
    `<meta property="og:locale" content="id_ID">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(summary)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta property="og:image:alt" content="Foto bersama pada pembukaan Living Lab FTK Undiksha">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(summary)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
    siteOrigin ? `<link rel="canonical" href="${siteOrigin}/"><meta property="og:url" content="${siteOrigin}/">` : ''
  ].filter(Boolean).join('');
  return indexTemplate.replace('</head>', `${metas}</head>`);
}
function articlePage(article, lang) {
  const siteName = titleSuffixFor(lang);
  const title = `${article[`headline_${lang}`]} — ${siteName}`;
  const summary = article[`summary_${lang}`];
  const cover = media.find(item => item.id === article.cover_media_id);
  const image = absoluteUrl(`/assets/thumbs/${cover.id}.jpg`);
  const url = absoluteUrl(articlePath(article, lang));
  const otherLang = lang === 'id' ? 'en' : 'id';
  const metas = [
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="${siteName}">`,
    `<meta property="og:locale" content="${lang === 'id' ? 'id_ID' : 'en_US'}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(summary)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(cover[`title_${lang}`])}">`,
    `<meta property="article:published_time" content="${escapeHtml(article.date)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(summary)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
    `<link rel="alternate" hreflang="${otherLang}" href="${escapeHtml(absoluteUrl(articlePath(article, otherLang)))}">`,
    siteOrigin ? `<link rel="canonical" href="${escapeHtml(url)}"><meta property="og:url" content="${escapeHtml(url)}">` : ''
  ].filter(Boolean).join('');
  return articleTemplate
    .replace('<html lang="id">', `<html lang="${lang}" data-article-slug="${article.slug}" data-article-lang="${lang}">`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(summary)}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace('</head>', `${metas}</head>`)
    .replace('<div id="article-root"></div>', `<div id="article-root">${articleMarkup(article, articles, compiled, media, lang)}</div>`);
}
const sortedNotes = [...compiled].sort((a,b) => a.date.localeCompare(b.date) || a.id-b.id);
function notePage(entry, lang) {
  const siteName = titleSuffixFor(lang);
  const title = `${entry[`headline_${lang}`]} — ${siteName}`;
  const summary = noteSummary(entry[`body_${lang}`]);
  const cover = media.find(item => mediaEntryIds(item).includes(entry.id) && item.date === entry.date);
  const image = absoluteUrl(cover ? `/assets/thumbs/${cover.id}.jpg` : '/assets/livinglab.png');
  const imageAlt = cover?.[`title_${lang}`] ?? 'Living Lab FTK Undiksha × Dago Engineering';
  const url = absoluteUrl(notePath(entry,lang));
  const otherLang = lang === 'id' ? 'en' : 'id';
  const metas = [
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="${siteName}">`,
    `<meta property="og:locale" content="${lang === 'id' ? 'id_ID' : 'en_US'}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(summary)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}">`,
    `<meta property="article:published_time" content="${escapeHtml(entry.date)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(summary)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
    `<link rel="alternate" hreflang="${otherLang}" href="${escapeHtml(absoluteUrl(notePath(entry,otherLang)))}">`,
    siteOrigin ? `<link rel="canonical" href="${escapeHtml(url)}"><meta property="og:url" content="${escapeHtml(url)}">` : ''
  ].filter(Boolean).join('');
  return postTemplate
    .replace('<html lang="id">', `<html lang="${lang}" data-note-id="${entry.id}" data-note-lang="${lang}">`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(summary)}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace('</head>', `${metas}</head>`)
    .replace('<div id="post-root"></div>', `<div id="post-root">${postMarkup(entry, sortedNotes, articles, media, lang)}</div>`);
}
const entryById = new Map(compiled.map(entry => [entry.id, entry]));
if (new Set(articles.map(article => article.slug)).size !== articles.length) throw new Error('Slug artikel harus unik.');
for (const article of articles) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) throw new Error(`Slug artikel tidak valid: ${article.slug}`);
  if (!/^2026-\d{2}-\d{2}$/.test(article.date)) throw new Error(`Tanggal artikel tidak valid: ${article.slug}`);
  if (!article.slug || !article.headline_id || !article.headline_en || !article.summary_id || !article.summary_en || !article.lead_id || !article.lead_en || !article.sections?.length) throw new Error(`Artikel belum lengkap: ${article.slug}`);
  for (const section of article.sections) {
    if (!section.heading_id || !section.heading_en || !section.paragraphs_id?.length || section.paragraphs_id.length !== section.paragraphs_en?.length) throw new Error(`Bagian artikel belum lengkap: ${article.slug}`);
  }
  for (const id of article.entry_ids) {
    if (entryById.get(id)?.status !== 'logged') throw new Error(`Artikel ${article.slug} merujuk catatan yang belum terlaksana: ${id}`);
  }
}
if (new Set(media.map(item => item.id)).size !== media.length) throw new Error('ID dokumentasi harus unik.');
for (const item of media) {
  if (!/^[a-z0-9-]+\.(jpg|png|svg)$/.test(item.file)) throw new Error(`Nama berkas dokumentasi tidak valid: ${item.file}`);
  if (!item.title_id || !item.title_en || !item.caption_id || !item.caption_en) throw new Error(`Keterangan dokumentasi belum lengkap: ${item.id}`);
  if (item.article && !articles.some(article => article.slug === item.article)) throw new Error(`Artikel dokumentasi tidak ditemukan: ${item.id}`);
  if (item.inline_section && (!item.article || !Number.isInteger(item.inline_section) || item.inline_section < 1 || item.inline_section > articles.find(article => article.slug === item.article).sections.length)) throw new Error(`Bagian artikel dokumentasi tidak valid: ${item.id}`);
  if (item.entry_ids && (!Array.isArray(item.entry_ids) || !item.entry_ids.length || item.entry_id)) throw new Error(`Daftar catatan dokumentasi tidak valid: ${item.id}`);
  if (mediaEntryIds(item).some(id => !Number.isInteger(id) || entryById.get(id)?.status !== 'logged')) throw new Error(`Catatan dokumentasi tidak ditemukan: ${item.id}`);
  if (item.date && mediaEntryIds(item).some(id => entryById.get(id).date !== item.date) && item.relation !== 'illustrative') throw new Error(`Tanggal foto berbeda dari catatan: ${item.id}`);
  if (Boolean(item.badge_id) !== Boolean(item.badge_en)) throw new Error(`Label dokumentasi belum lengkap: ${item.id}`);
  if (item.status === 'before' && item.date >= '2026-08-26') throw new Error(`Foto sebelum magang bertanggal keliru: ${item.id}`);
  await access(path.join(root, 'public/assets/photos', item.file));
  await access(path.join(root, 'public/assets/thumbs', `${item.id}.jpg`));
  await access(path.join(root, 'public/assets/thumbs', `${item.id}-400.jpg`));
}
for (const article of articles) {
  if (!media.some(item => item.id === article.cover_media_id)) throw new Error(`Foto sampul artikel tidak ditemukan: ${article.slug}`);
}

await rm(dist, {recursive:true,force:true});
await mkdir(path.join(dist, 'assets'), { recursive: true });
await mkdir(path.join(dist, 'assets/photos'), {recursive:true});
await mkdir(path.join(dist, 'assets/thumbs'), {recursive:true});
await mkdir(path.join(dist, 'stories'), {recursive:true});
await mkdir(path.join(dist, 'en/stories'), {recursive:true});
await mkdir(path.join(dist, 'notes'), {recursive:true});
await mkdir(path.join(dist, 'en/notes'), {recursive:true});
await Promise.all([
  writeFile(path.join(dist, 'index.html'), homePage()),
  writeFile(path.join(dist, 'post.html'), postTemplate.replace('</head>', '<meta name="robots" content="noindex"></head>')),
  writeFile(path.join(dist, 'article.html'), articleTemplate.replace('</head>', '<meta name="robots" content="noindex"></head>')),
  copyFile(path.join(root, 'src/dashboard-image.html'), path.join(dist, 'dashboard-image.html')),
  copyFile(path.join(root, 'src/styles.css'), path.join(dist, 'styles.css')),
  copyFile(path.join(root, 'src/slider.css'), path.join(dist, 'slider.css')),
  copyFile(path.join(root, 'src/project.css'), path.join(dist, 'project.css')),
  copyFile(path.join(root, 'src/topology.css'), path.join(dist, 'topology.css')),
  copyFile(path.join(root, 'src/app.js'), path.join(dist, 'app.js')),
  copyFile(path.join(root, 'src/topology.js'), path.join(dist, 'topology.js')),
  copyFile(path.join(root, 'src/post.js'), path.join(dist, 'post.js')),
  copyFile(path.join(root, 'src/post-markup.js'), path.join(dist, 'post-markup.js')),
  copyFile(path.join(root, 'src/article.js'), path.join(dist, 'article.js')),
  copyFile(path.join(root, 'src/article-markup.js'), path.join(dist, 'article-markup.js')),
  copyFile(path.join(root, 'src/story-scene.js'), path.join(dist, 'story-scene.js')),
  copyFile(path.join(root, 'src/swipe.js'), path.join(dist, 'swipe.js')),
  copyFile(path.join(root, 'src/common.js'), path.join(dist, 'common.js')),
  copyFile(path.join(root, 'public/assets/livinglab.png'), path.join(dist, 'assets/livinglab.png')),
  copyFile(path.join(root, 'public/assets/favicon.png'), path.join(dist, 'assets/favicon.png')),
  copyFile(path.join(root, 'public/assets/profile-portrait.jpg'), path.join(dist, 'assets/profile-portrait.jpg')),
  copyFile(path.join(root, 'public/assets/profile-avatar.jpg'), path.join(dist, 'assets/profile-avatar.jpg')),
  ...[...new Set(media.map(item => item.file))].map(file => copyFile(path.join(root, 'public/assets/photos', file), path.join(dist, 'assets/photos', file))),
  ...media.flatMap(item => [
    copyFile(path.join(root, 'public/assets/thumbs', `${item.id}.jpg`), path.join(dist, 'assets/thumbs', `${item.id}.jpg`)),
    copyFile(path.join(root, 'public/assets/thumbs', `${item.id}-400.jpg`), path.join(dist, 'assets/thumbs', `${item.id}-400.jpg`))
  ]),
  writeFile(path.join(dist, 'entries.json'), JSON.stringify(compiled)),
  writeFile(path.join(dist, 'articles.json'), JSON.stringify(articles)),
  writeFile(path.join(dist, 'media.json'), JSON.stringify(media)),
  ...articles.flatMap(article => ['id','en'].map(lang => writeFile(path.join(dist, articlePath(article,lang).slice(1)), articlePage(article,lang)))),
  ...sortedNotes.flatMap(entry => ['id','en'].map(lang => writeFile(path.join(dist, notePath(entry,lang).slice(1)), notePage(entry,lang))))
]);
console.log(`Built ${articles.length} bilingual articles, ${compiled.length} bilingual daily notes, and ${media.length} media items into ${dist}`);
