'use strict';
const assets = new URL('./', document.currentScript.src);
const site = new URL(document.currentScript.dataset.site, document.baseURI);
const page = document.body.dataset.page;
const area = LIFE.areas[page];
const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const modalBody = document.querySelector('#modal-content');
const params = () => new URL(location.href).searchParams;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = s => String(s || '').toLocaleLowerCase('ru').replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const bundleVersion = new URL(document.currentScript.src).searchParams.get('v');
function assetURL(path) {
  const resource = new URL(path, assets);
  if (bundleVersion) resource.searchParams.set('v', bundleVersion);
  return resource.href;
}
const media = name => assetURL('media/'+name+'.webp');
function url(section='', values={}, hash='') {
  const path = (section && section!=='hub' ? section+'/' : '')+(location.protocol==='file:'?'index.html':'');
  const u=new URL(path,site);
  for(const [k,v] of Object.entries(values)) if(v)u.searchParams.set(k,v);
  u.hash=hash;return u.href;
}
const ext = (label,href,cls='button') => '<a class="'+esc(cls)+'" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
const link = (label,href,cls='button') => '<a class="'+esc(cls)+'" href="'+esc(href)+'">'+esc(label)+'</a>';
const btn = (label,action,attrs='',cls='action')=>'<button type="button" class="'+cls+'" data-do="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const entries=Object.entries(LIFE.areas);
const kinds={state:'Меры от государства',avito:'Товары и услуги на Авито',promo:'Акции и конкурсы'};
const cities={'Москва':'moskva','Санкт-Петербург':'sankt-peterburg','Красноярск':'krasnoyarsk','Казань':'kazan','Иваново':'ivanovo','Екатеринбург':'ekaterinburg','Новосибирск':'novosibirsk','Саратов':'saratov','Пермь':'perm','Омск':'omsk','Самара':'samara','Краснодар':'krasnodar','Тюмень':'tyumen','Уфа':'ufa','Владивосток':'vladivostok','Нижний Новгород':'nizhniy_novgorod','Ростов-на-Дону':'rostov-na-donu','Воронеж':'voronezh','Мурманск':'murmansk','Тула':'tula'};
Object.assign(cities, {'Ульяновск':'ulyanovsk'});
const cityRegions = {
 'Красноярск':'Красноярский край', 'Казань':'Республика Татарстан', 'Иваново':'Ивановская область',
 'Екатеринбург':'Свердловская область', 'Новосибирск':'Новосибирская область', 'Саратов':'Саратовская область',
 'Пермь':'Пермский край', 'Омск':'Омская область', 'Самара':'Самарская область', 'Краснодар':'Краснодарский край',
 'Тюмень':'Тюменская область', 'Уфа':'Республика Башкортостан', 'Владивосток':'Приморский край',
 'Нижний Новгород':'Нижегородская область', 'Ростов-на-Дону':'Ростовская область', 'Воронеж':'Воронежская область',
 'Мурманск':'Мурманская область', 'Тула':'Тульская область', 'Ульяновск':'Ульяновская область'
};

const names=Object.keys(regionSlugs).sort((a,b)=>a.localeCompare(b,'ru'));
function regionFrom(value) {
 const subject = names.find(name=>name===value || regionSlugs[name]===value);
 if (subject) return subject;
 const legacyCity = Object.keys(cityRegions).find(city=>city===value || cities[city]===value);
 return cityRegions[legacyCity] || '';
}
let region = '';
try {
 const stored = localStorage.getItem('situations-region');
 region = regionFrom(stored);
 if (region && stored!==regionSlugs[region]) localStorage.setItem('situations-region',regionSlugs[region]);
} catch {}
if (params().has('region')) {
 const current = new URL(location.href);
 region = regionFrom(current.searchParams.get('region'));
 if (region && current.searchParams.get('region')!==regionSlugs[region]) {
   current.searchParams.set('region',regionSlugs[region]);
   history.replaceState(null,'',current);
 }
}
function persistRegion(value){region=value;try{localStorage.setItem('situations-region',regionSlugs[value]||'all')}catch{}}
function availableIn(card, place) {
 return !place || !card.regions?.length || card.regions.includes(place);
}
const applicable = card => availableIn(card, region);
function localOffer(card, place = region){
 if (!place || !card?.cityOffers) return card;
 const variant = card.cityOffers[regionSlugs[place]];
 if (variant) return {...card, ...variant, hasLocalOffer:true};
 const cityLinks = [];
 for (const [city, subject] of Object.entries(cityRegions)) {
   if (subject!==place) continue;
   const offer = card.cityOffers[cities[city]];
   for (const link of offer?.links || []) {
     cityLinks.push({label:offer.title+' · '+city, url:regionalURL(link.url,cities[city])});
   }
 }
 return cityLinks.length ? {...card, links:[...card.links,...cityLinks], hasLocalOffer:true} : card;
}
const options=(items,selected)=>items.map(([v,n])=>'<option value="'+esc(v)+'"'+(selected===v?' selected':'')+'>'+esc(n)+'</option>').join('');
const index=new Map(),catalog=new Map();
for(const [k,a] of entries)for(const t of a.tasks)for(const c of t.cards){
  c.canonicalId=c.id;
  c.id=c.id+'-'+t.key;
  const where={area:k,task:t.key};
  index.set(c.id,{...c,where});
  const signature=clean(c.title)+'|'+(c.catalogSource||c.windows[0]?.links[0]?.url||c.links[0]?.url||'');
  if(!catalog.has(signature))catalog.set(signature,[]);
  catalog.get(signature).push({...c,where});
}
function partnerLogos(){return '<div class="partners"><a href="https://www.avito.ru/avito-care" target="_blank" rel="noopener noreferrer" aria-label="Авито — Я помогаю"><img class="avito" width="300" height="66" alt="Авито" src="'+media('avito')+'"></a><span class="partner-divider" aria-hidden="true"></span><a href="https://национальныепроекты.рф/" target="_blank" rel="noopener noreferrer" aria-label="Национальные проекты России"><img class="national" width="496" height="344" alt="Национальные проекты России" src="'+media('projects')+'"></a></div>'}
function navigation(){return '<div class="nav-group">'+(page!=='hub'?link('На главную проекта',url(),'navlink'):'')+((page!=='hub'&&page!=='catalog'&&page!=='search')?link('Все возможности',url('catalog'),'navlink'):'')+(area?btn(region||'Выбрать регион','region','id="hero-region"','navlink'):'')+'</div>'}
const inCatalog = page === 'catalog' || page === 'search';
function toolbarIcon(key, label) {
 return '<img class="toolbar-icon icon-'+key+'" width="16" height="16" alt="" aria-hidden="true" data-icon="'+label+'" src="'+esc(assetURL('art/'+key+'.png'))+'">';
}
function searchToolbar() {
 return '<div class="search-band"><div class="container search-tools"><div class="query-shell">'+
   '<form class="project-search" role="search" action="'+esc(url('catalog'))+'">'+
   '<label for="project-query" class="sr">Поиск по возможностям</label><div class="query-entry">'+
   toolbarIcon('search','Лупа')+'<input id="project-query" name="q" type="search" role="combobox" aria-controls="query-list" aria-autocomplete="list" aria-expanded="false" placeholder="Поиск по возможностям" autocomplete="off"></div>'+
   '<button class="blue-action" type="submit">Найти</button></form>'+
   '<div id="query-list" role="listbox" aria-label="Подсказки поиска" hidden></div></div>'+
   '<div class="place-tools"><button type="button" class="place-trigger" data-do="catalog-place" id="region-top" aria-label="'+esc('Регион: '+(region||'Все регионы'))+'">'+toolbarIcon('place','Указатель региона')+'<span class="place-name">'+esc(region||'Все регионы')+'</span></button>'+
   '<div class="place-prompt" hidden><p>Это ваш регион?</p><div class="actions">'+btn('Да','place-yes','','action primary')+btn('Изменить','place-edit')+'</div></div></div></div></div>';
}
function wireSearch(){
 const shell=main.querySelector('.query-shell'), form=shell.querySelector('form'), field=form.elements.q;
 const list=shell.querySelector('#query-list'), shade=document.createElement('div');
 shade.className='query-shade';shade.hidden=true;document.body.append(shade);
 let values=[], active=-1, recent=[];
 try { const saved=JSON.parse(sessionStorage.getItem('scenario-searches') || '[]');
   if(Array.isArray(saved))recent=saved.filter(v=>typeof v==='string').slice(0,6);
 } catch {}
 function close(){
   list.hidden=true;shade.hidden=true;field.setAttribute('aria-expanded','false');
   field.removeAttribute('aria-activedescendant');active=-1;
 }
 function open(){
   main.querySelector('.place-prompt').hidden=true;
   const term=clean(field.value);
   const matches=catalogCards({...catalogFilters(),q:term});
   const byTitle=matches.filter(c=>clean(c.title).includes(term)).map(c=>c.title);
   const history=recent.filter(q=>clean(q).includes(term) && matches.some(c=>findMatches(c,q)));
   values=[...new Set([...history,...byTitle,...matches.map(c=>c.title)])].slice(0,6);
   active=-1;field.removeAttribute('aria-activedescendant');
   if(!values.length){close();return;}
   list.innerHTML=values.map((v,i)=>'<div id="query-option-'+i+'" role="option" aria-selected="false" data-option="'+i+'"><i class="'+(history.includes(v)?'clock':'glass')+'" aria-hidden="true"></i>'+esc(v)+'</div>').join('');
   list.hidden=false;shade.hidden=false;field.setAttribute('aria-expanded','true');
 }
 function submit(value){
   field.value=value.trim();
   if(field.value){recent=[...new Set([field.value,...recent])].slice(0,6);
     try{sessionStorage.setItem('scenario-searches',JSON.stringify(recent))}catch{}}
   close();setCatalogFilter('q',field.value);
   showCatalogResults();
 }
 field.onfocus=open;
 field.onclick=()=>{if(list.hidden)open()};
 field.oninput=()=>{setCatalogFilter('q',field.value.trim());open()};
 field.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();close();return;}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     if(list.hidden)open();if(list.hidden)return;e.preventDefault();
     active=(active<0 ? (e.key==='ArrowDown'?0:values.length-1) : (active+(e.key==='ArrowDown'?1:-1)+values.length)%values.length);
     Array.from(list.children).forEach((el,i)=>el.setAttribute('aria-selected',String(i===active)));
     field.setAttribute('aria-activedescendant',list.children[active].id);
     list.children[active].scrollIntoView({block:'nearest'});
   }
 };
 list.onmousedown=e=>e.preventDefault();
 list.onclick=e=>{const el=e.target.closest('[data-option]');if(el)submit(values[Number(el.dataset.option)])};
 form.onsubmit=e=>{e.preventDefault();submit(active>=0?values[active]:field.value)};
 shell.onfocusout=e=>{if(!shell.contains(e.relatedTarget))close()};
 shade.onpointerdown=e=>{e.preventDefault();close();field.blur()};
 document.addEventListener('pointerdown',e=>{if(!shell.contains(e.target))close();
   if(!e.target.closest('.place-tools'))main.querySelector('.place-prompt').hidden=true;});
 const placeBox=main.querySelector('.place-tools');
 placeBox.addEventListener('keydown',e=>{if(e.key==='Escape'){
   placeBox.querySelector('.place-prompt').hidden=true;placeBox.querySelector('#region-top').focus();}});
 placeBox.addEventListener('focusout',e=>{if(!placeBox.contains(e.relatedTarget))placeBox.querySelector('.place-prompt').hidden=true;});
}
function catalogPlace(from){
 const prompt=main.querySelector('.place-prompt');
 let confirmed='';try{confirmed=sessionStorage.getItem('scenario-confirmed-place')}catch{}
 if (!region || confirmed===region){prompt.hidden=true;regionDialog(from,false);return;}
 prompt.hidden=!prompt.hidden;
 if(!prompt.hidden)prompt.querySelector('button').focus();
}
function confirmPlace(){
 main.querySelector('.place-prompt').hidden=true;
 try{sessionStorage.setItem('scenario-confirmed-place',region)}catch{}
 main.querySelector('#region-top').focus();
}
function themeHref(key) {
  return url(page, {tab:key, region:params().get('region')});
}
function themeNavigation() {
  const links = [{key:'', title:'Все темы'}, ...area.tasks].map(theme =>
    '<a class="chip" href="'+esc(themeHref(theme.key))+'" data-task="'+esc(theme.key)+'" aria-controls="screen">'+esc(theme.title)+'</a>');
  return '<div class="theme-dock container"><nav id="tasks" class="theme-links" aria-label="Темы сценария">'+links.join('')+'</nav></div>';
}
function setupPinnedTopics() {
  const topics = main.querySelector('#tasks');
  const bar = document.createElement('div');
  bar.className = 'pinned-topics';
  const container = document.createElement('div');
  container.className = 'container';
  const choices = topics.cloneNode(true);
  choices.id = 'pinned-choices';
  container.append(choices);
  bar.append(container);
  topics.closest('header').after(bar);
  function position() {
    bar.classList.toggle('is-visible', topics.getBoundingClientRect().bottom <= bar.offsetHeight);
  }
  window.addEventListener('scroll', position, {passive:true});
  window.addEventListener('resize', position);
  position();
}
function hero(data) {
  const plainTitle = esc(data.title);
  const title = page === 'hub' ? plainTitle.replace(/сценарии$/u, '<span class="hero-accent">$&</span>') : plainTitle;
  const cta = page === 'hub' ? '<div class="hero-bottom">'+link('Все возможности',url('catalog'),'button white')+'</div>' : '';
  const poster = media(page === 'hub' && matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? 'hub-mobile' : page);
  return '<header class="hero'+(area?' scenario-hero':'')+'"><div class="heromedia" aria-hidden="true"><img src="'+poster+'" alt="" fetchpriority="high"><video id="film" playsinline muted loop preload="none" poster="'+poster+'"></video></div><div class="veil"></div><div class="hero-top container">'+partnerLogos()+navigation()+'</div><div class="hero-text container"><h1>'+title+'</h1><p>'+esc(data.intro)+'</p>'+cta+'</div>'+(area?themeNavigation():'')+'</header>';
}
function startVideo() {
  const video = document.querySelector('#film');
  const header = video.closest('.hero');
  const portrait = matchMedia('(max-width: 760px) and (orientation: portrait)');
  const filmPath = () => page === 'hub' && portrait.matches ? 'media/hub-mobile.mp4' : (area || LIFE.hub).video;
  function changeFormat() {
    if (page !== 'hub') return;
    video.classList.remove('playing');
    video.pause();
    const poster = media(portrait.matches ? 'hub-mobile' : 'hub');
    header.querySelector('.heromedia img').src = poster;
    video.poster = poster;
    video.removeAttribute('src');
    video.load();
    refresh();
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  function canPlay() {
    return !header.dataset.covered && inView && !document.hidden && !motion.matches && !navigator.connection?.saveData;
  }
  function refresh() {
    if (!canPlay()) {
      video.pause();
      video.classList.remove('playing');
      return;
    }
    if (!video.getAttribute('src')) video.src = assetURL(filmPath());
    video.play().catch(()=>{if(video.paused) video.classList.remove('playing')});
  }
  video.addEventListener('playing',()=>{if(canPlay()) video.classList.add('playing'); else refresh()});
  video.addEventListener('error',()=>video.classList.remove('playing'));
  header.addEventListener('themechange', refresh);
  motion.addEventListener('change',refresh);
  portrait.addEventListener('change',changeFormat);
  navigator.connection?.addEventListener?.('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  const observer = new IntersectionObserver(([entry])=>{
    inView = entry.isIntersecting;
    refresh();
  });
  observer.observe(header);
}
// Keep the last painted frame until its replacement has decoded and finished fading in.
const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve));
let mediaRevision = 0;
async function switchHeroMedia(header, task) {
  const revision = ++mediaRevision;
  const panel = header.querySelector('.heromedia');
  const current = () => revision === mediaRevision && header.isConnected;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const previous = [...panel.querySelectorAll('.theme-photo')];
  let layer;
  if (task) {
    layer = new Image();
    layer.className = 'theme-photo';
    layer.alt = '';
    layer.dataset.key = task.key;
    layer.style.objectPosition = task.photoPosition || '50% 50%';
    layer.src = media('topics/' + page + '/' + task.key);
    try {
      await layer.decode();
    } catch {
      if (current()) delete header.dataset.topic;
      return;
    }
    if (!current()) return;
    panel.append(layer);
    layer.getBoundingClientRect();
    await nextPaint();
    if (!current()) { layer.remove(); return; }
    layer.classList.add('visible');
  } else {
    delete header.dataset.covered;
    header.dispatchEvent(new Event('themechange'));
    if (!previous.length) return;
    const poster = panel.querySelector('img');
    try { await poster.decode(); } catch { return; }
    if (!current()) return;
    previous.forEach(photo => photo.classList.remove('visible'));
  }
  if (!reduced) await new Promise(resolve => setTimeout(resolve, 420));
  if (!current()) return;
  previous.forEach(photo => photo.remove());
  if (layer) {
    header.dataset.covered = '1';
    header.dispatchEvent(new Event('themechange'));
  }
}
function displayTheme(task) {
  const key = task?.key || '';
  const nav = document.getElementById('tasks');
  const hero = nav.closest('.hero');
  const pinned = main.querySelector('.pinned-topics');
  for (const chip of main.querySelectorAll('[data-task]')) {
    chip.href = themeHref(chip.dataset.task);
    if (chip.dataset.task === key) chip.setAttribute('aria-current','page');
    else chip.removeAttribute('aria-current');
  }
  const row = pinned.querySelector('nav');
  const current = row.querySelector('[aria-current]');
  row.scrollLeft += current.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - current.offsetWidth) / 2;
  if (hero.dataset.topic === key) return;
  hero.dataset.topic = key;
  switchHeroMedia(hero, task);
  const chip = nav.querySelector('[aria-current]');
  const frame = nav.getBoundingClientRect(), selected = chip.getBoundingClientRect();
  if (selected.left < frame.left || selected.right > frame.right)
    nav.scrollLeft += selected.left - frame.left - (nav.clientWidth - selected.width)/2;
}
function scenarioPicture(key){
 return '<img src="'+media(key+'-tile')+'" width="400" height="216" alt="">';
}
function helpPicture(source){
 return '<span class="help-picture picture-'+source+'"><img src="'+media('help-'+source)+'" width="400" height="216" alt=""></span>';
}
function home(){
 const topics=entries.map(([key,a])=>'<a class="topic" href="'+url(key)+'"><h3>'+esc(a.label)+'</h3>'+scenarioPicture(key)+'</a>').join('');
 const guides=LIFE.hub.guides.map((g,i)=>'<article class="guide help-card">'+helpPicture(g.source)+'<h3>'+esc(g.title)+'</h3><p>'+esc(g.summary)+'</p><div class="actions">'+link(g.action,url('catalog',{source:g.source}),'button primary')+btn(g.help,'guide','data-i="'+i+'"')+'</div></article>').join('');
 main.innerHTML=hero(LIFE.hub)+'<div class="content container"><section class="section" id="topics"><div class="heading-row"><h2>Выберите жизненный сценарий</h2></div><div class="topics">'+topics+'</div></section><section class="section"><div class="heading-row"><div><h2>Виды помощи</h2></div>'+link('Открыть весь каталог',url('catalog'))+'</div><div class="guide-grid">'+guides+'</div></section></div>';startVideo();
}
let opener = null;
const modalTrail = [];
function show(title, html, from, type = '') {
 const chat = document.getElementById('assistant-panel');
 if (chat?.open) chat.close();
 const nested = dialog.open && from && dialog.contains(from);
 if (nested) {
   const content = document.createDocumentFragment();
   content.append(...modalBody.childNodes);
   modalTrail.push({content, focus: from, scroll: dialog.scrollTop, type: dialog.dataset.view});
 } else if (!dialog.open) {
   opener = from || document.activeElement;
   modalTrail.length = 0;
 }
 const parent = modalTrail.at(-1);
 const backLabel = parent?.type === 'list' ? 'К списку' : 'Назад';
 dialog.dataset.view = type;
 modalBody.innerHTML = '<h2 id="modal-heading">'+esc(title)+'</h2>'+html+
   (parent ? '<div class="modal-return">'+btn(backLabel,'modal-back')+'</div>' : '');
 if (!dialog.open) dialog.showModal();
 dialog.scrollTop = 0;
 document.querySelector('#close').focus({preventScroll:true});
}
function backInDialog() {
 const previous = modalTrail.pop();
 if (!previous) return;
 modalBody.replaceChildren(previous.content);
 dialog.dataset.view = previous.type;
 dialog.scrollTop = previous.scroll;
 previous.focus.focus({preventScroll:true});
}
document.querySelector('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{
 modalTrail.length=0;
 delete dialog.dataset.view;
 if(opener?.isConnected) opener.focus({preventScroll:true});
});
function showGuide(i,from){const g=LIFE.hub.guides[i];show(g.help,'<p>'+esc(g.flow)+'</p><ol>'+g.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><div class="actions">'+link(g.action,url('catalog',{source:g.source}),'button primary')+'</div>',from)}
function stepText(text, refs = []) {
 let result = '', offset = 0;
 for (const ref of refs) {
   const start = text.indexOf(ref.label, offset);
   if (start < 0) continue;
   result += esc(text.slice(offset, start)) + ext(ref.label, ref.url, 'inline-link');
   offset = start + ref.label.length;
 }
 return result + esc(text.slice(offset));
}
function showWindow(c,i,from){
 const w=c?.windows[i];if(!w)return;
 const steps=w.lines.map((s,index)=>'<li>'+stepText(s,w.stepLinks?.[index])+'</li>').join('');
 const footer=w.links.length?'<div class="actions">'+w.links.map(l=>ext(l.label,l.url,'button primary')).join('')+'</div>':'';
 const list = w.title==='Как получить' ? 'ol' : 'ul';
 const context = w.heading ? '' : '<p class="measure-context">'+esc(c.title)+'</p>';
 show(w.heading || w.title, context+'<'+list+'>'+steps+'</'+list+'>'+footer,from);
}
function regionalURL(href,slug=regionSlugs[region]){const u=new URL(href);if(slug&&/(^|\.)avito\.ru$/.test(u.hostname))u.pathname=u.pathname.replace(/^\/all(?=\/|$)/,'/'+slug);return u.href}
function actions(c){
 if(c.gate==='job-search'||c.gate==='market')return btn(c.action,'city-search','data-id="'+esc(c.id)+'"');
 if(c.gate==='jobs'&&!region)return btn('Выбрать регион','jobs','data-id="'+c.id+'"');
 if(c.gate==='rent')return btn(c.action||'Посмотреть жильё','rent','data-id="'+c.id+'"');
 return c.windows.map((w,i)=>btn(w.title,'window','data-id="'+c.id+'" data-n="'+i+'"')).join('')+c.links.map(l=>ext(l.label,c.kind==='avito'?regionalURL(l.url):l.url)).join('');
}
function promoButton(c, label = 'Подробнее') {
 return btn(label, 'promo', 'data-id="'+esc(c.id)+'" aria-haspopup="dialog" aria-label="'+esc(label+' — '+c.title)+'"');
}
function showPromo(c, from) {
 if(!c || c.kind !== 'promo') return;
 const paragraphs = c.details.length ? c.details : [c.summary];
 const buttons = actions(c) + noteButton(c);
 show(c.title, paragraphs.map((text,i)=>'<p>'+stepText(text,c.detailLinks?.[i])+'</p>').join('')+(buttons?'<div class="actions">'+buttons+'</div>':''), from);
}
function noteButton(c) {
 return c.note ? btn('Что учесть', 'note', 'data-id="'+esc(c.id)+'" aria-haspopup="dialog"') : '';
}
function offer(c, inList = false) {
 const cardId = (inList === true ? 'list-card-' : 'card-') + esc(c.id);
 const promo = c.kind === 'promo';
 const details = promo ? '' : c.details.map(s=>'<p>'+esc(s)+'</p>').join('');
 const buttons = promo ? promoButton(c) : actions(c) + noteButton(c);
 return '<article class="offer'+(promo?' offer--promo':'')+'" id="'+cardId+'" data-card="'+esc(c.id)+'"><h3>'+
   esc(c.title)+'</h3><p>'+esc(c.summary)+'</p>'+details+'<div class="actions">'+buttons+'</div></article>';
}
function unique(arr){const seen=new Set();return arr.filter(c=>{const key=c.canonicalId;if(seen.has(key))return false;seen.add(key);return true})}
const reducedScroll=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
let disposeRails=()=>{};
const plural = new Intl.PluralRules('ru');
const groupNames = {
 state: {one:'мера от государства',few:'меры от государства',many:'мер от государства'},
 avito: {one:'предложение на Авито',few:'предложения на Авито',many:'предложений на Авито'},
 promo: {one:'акция или конкурс',few:'акции или конкурса',many:'акций и конкурсов'}
};
function groupHeading(kind, count) {
 return '<span class="group-count">'+count+'</span> '+groupNames[kind][plural.select(count)];
}
const listLabels = {state:'Все меры', avito:'Все предложения Авито', promo:'Все акции и конкурсы'};
function sectionCards(tasks) {
 return unique(tasks.flatMap(t=>t.cards).filter(applicable).map(card=>localOffer(card)))
   .sort((a,b)=>Number(!!a.regions?.length)-Number(!!b.regions?.length));
}
function groupHeader(kind, count, listButton = '') {
 const id='rail-'+kind+'-heading';
 return '<div class="collection-heading"><h2 class="ds-text-h10" id="'+id+'">'+groupHeading(kind,count)+'</h2>'+listButton+'</div>';
}
function showCollection(kind, from) {
 const selected = area.tasks.find(t=>t.key === params().get('tab'))?.key || '';
 const themes = [{key:'',title:'Все темы'}, ...area.tasks];
 const tabs = themes.map(t=>'<button class="chip" type="button" data-filter="'+esc(t.key)+
   '" aria-pressed="'+(t.key === selected)+'">'+esc(t.title)+'</button>').join('');
 show(listLabels[kind], '<div class="list-filters" role="group" aria-label="Фильтр по темам">'+tabs+
   '</div><p class="list-count" role="status"></p><div class="list-cards"></div>', from, 'list');
 const filters=modalBody.querySelector('.list-filters');
 function selectTheme(key) {
   const tasks = key ? area.tasks.filter(t=>t.key === key) : area.tasks;
   const cards = sectionCards(tasks).filter(c=>c.kind === kind);
   for(const tab of filters.children) tab.setAttribute('aria-pressed',String(tab.dataset.filter === key));
   modalBody.querySelector('.list-count').textContent = cards.length ? 'Найдено: '+cards.length : 'По этой теме в выбранном регионе пока ничего нет';
   modalBody.querySelector('.list-cards').innerHTML = cards.map(c=>offer(c,true)).join('');
 }
 filters.onclick = event => {
   const tab=event.target.closest('button[data-filter]');
   if(tab) selectTheme(tab.dataset.filter);
 };
 selectTheme(selected);
}
function railMarkup(kind,cards) {
  const id='rail-'+kind, name=kinds[kind];
  const listButton=btn(listLabels[kind], 'open-list', 'data-kind="'+kind+'" aria-haspopup="dialog"', 'action primary');
  return '<section class="offer-group" data-kind="'+kind+'">'+groupHeader(kind,cards.length,listButton)+'<div class="rail-shell"><div class="offer-rail" id="'+id+'" tabindex="0" role="region" aria-labelledby="'+id+'-heading">'+cards.map(offer).join('')+'</div>'+
    ['prev','next'].map((dir,i)=>'<button type="button" class="rail-step '+dir+'" data-dir="'+(i?1:-1)+'" aria-label="'+(i?'Следующие карточки':'Предыдущие карточки')+' — '+name+'" aria-controls="'+id+'"><span aria-hidden="true"></span></button>').join('')+'</div><div class="rail-progress"></div></section>';
}
function wireRails() {
  const cleanups=[];
  for(const rail of document.querySelectorAll('.offer-rail')){
    const section=rail.closest('.offer-group'), arrows=[...section.querySelectorAll('.rail-step')], dots=section.querySelector('.rail-progress');
    let stops=[], current=0, frame;
    function go(i){rail.scrollTo({left:stops[Math.min(stops.length-1,Math.max(0,i))],behavior:reducedScroll()})}
    function sync(){
      current=stops.reduce((best,left,i)=>Math.abs(left-rail.scrollLeft)<Math.abs(stops[best]-rail.scrollLeft)?i:best,0);
      arrows.forEach((b,i)=>{b.hidden=false;b.disabled=i===0?current===0:current===stops.length-1});
      dots.hidden=stops.length===1;
      for(const [i,dot] of [...dots.children].entries()) {dot.setAttribute('aria-current',String(i===current));dot.dataset.near=String(Math.abs(i-current)<=2||i===0||i===stops.length-1);}
    }
    function measure(){
      const cards=[...rail.children], end=rail.scrollWidth-rail.clientWidth, left=cards[0].offsetLeft;
 
      stops=[0];
      for(let i=1;i<cards.length;i++){
        const next=Math.min(end,cards[i].offsetLeft-left);
        if(next-stops.at(-1)>2) stops.push(next);
      }
      if(end-stops.at(-1)>2)stops.push(end);
      if(dots.children.length!==stops.length){
        dots.replaceChildren(...stops.map((_,i)=>{
          const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-controls',rail.id);
          dot.setAttribute('aria-label','Страница '+(i+1)+' из '+stops.length+' — '+section.querySelector('h2').textContent);
          dot.onclick=()=>go(i);return dot;
        }));
      }
      sync();
    }
    arrows.forEach(b=>b.onclick=()=>go(current+Number(b.dataset.dir)));
    rail.onkeydown=e=>{
      if(e.target!==rail)return;
      const dest={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:stops.length-1}[e.key];
      if(dest!==undefined){e.preventDefault();go(dest)}
    };
    rail.onscroll=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(sync)};
    const observer=new ResizeObserver(measure);observer.observe(rail);measure();
    cleanups.push(()=>{observer.disconnect();cancelAnimationFrame(frame)});
  }
  return ()=>cleanups.forEach(fn=>fn());
}
function taskView(){
  disposeRails();
  const task=area.tasks.find(t=>t.key===params().get('tab')), tasks=task?[task]:area.tasks;
  const cards=sectionCards(tasks);
  const groups=Object.keys(kinds).map(kind=>{
    const group=cards.filter(c=>c.kind===kind);
    if(!group.length)return '';
    if(!task)return railMarkup(kind,group);
    return '<section class="offer-group" data-kind="'+kind+'">'+groupHeader(kind,group.length)+'<div class="offer-grid">'+group.map(offer).join('')+'</div></section>';
  }).join('');
  const localMissing = task && region && cards.some(c=>c.kind==='state') && !cards.some(c=>c.regions?.includes(region));
  const federal = localMissing ? cards.filter(c=>c.kind==='state' && c.federal) : [];
  const regionalNote = localMissing ? '<aside class="regional-note"><p>Для выбранного региона по этой теме пока нет отдельных карточек.</p><div class="actions">'+btn('Сменить регион','region')+(federal.length?btn('Посмотреть федеральные меры','federal'):'')+'</div><div id="federal-result" tabindex="-1" hidden></div></aside>' : '';
  displayTheme(task);
  document.querySelector('#screen').innerHTML=regionalNote+'<div class="screen">'+groups+'</div>';
  if(!task)disposeRails=wireRails();
}
function section(){
 main.innerHTML=hero(area)+'<div class="content container">'+(page==='health'?'<aside class="health-note">При угрозе жизни звоните сразу. <a href="tel:103">Позвонить 103</a><a href="tel:112">Позвонить 112</a></aside>':'')+'<section class="section" id="screen" aria-label="Возможности сценария"></section></div>';
 setupPinnedTopics();taskView();startVideo();
}
function updateBar(){
 const bar=document.querySelector('#region-top');
 if (bar) {
   bar.querySelector('.place-name').textContent=region || 'Все регионы';
   bar.setAttribute('aria-label','Регион: '+bar.textContent);
 }
 const heroRegion=document.querySelector('#hero-region');
 if(heroRegion) heroRegion.textContent=region || 'Выбрать регион';
 if(area)taskView();else if(inCatalog)catalogPage(false);
}
function setRegion(name){
 persistRegion(name);
 const u=new URL(location.href);
 u.searchParams.set('region',regionSlugs[region]||'all');
 history.replaceState(null,'',u);
 updateBar();
}
function countLabel(n) {
 const ending = {one:'возможность',few:'возможности',many:'возможностей'};
 return n+' '+ending[plural.select(n)];
}
function regionDialog(from, jobCard) {
 const empty='Все регионы';
 let draft=region, choosing=!region;
 show('Выберите регион',
   '<form class="place-form"><div class="place-entry">'+
   '<label for="place-query" class="sr">Название региона</label>'+
   '<input id="place-query" type="text" autocomplete="off" placeholder="Название региона" aria-controls="place-list">'+
   '<button type="button" class="clear-place" aria-label="Очистить поле">×</button></div>'+
   '<div id="place-list" role="group" aria-label="Регионы"></div>'+
   '<p class="place-empty" hidden>Такого региона пока нет в списке</p>'+
   '<label class="local-first" hidden><input type="checkbox">Сначала в выбранном регионе</label>'+
   '<div class="place-map" hidden></div>'+
   '<div class="place-footer">'+(jobCard?ext(jobCard.links[0].label || 'Смотреть вакансии',jobCard.links[0].url,'blue-action'):'<button type="submit" class="blue-action">Применить</button>')+'</div></form>',
   from,'place');
 const form=modalBody.querySelector('form'),field=form.querySelector('#place-query');
 const list=form.querySelector('#place-list'),confirm=form.querySelector('.place-footer > *');
 const clear=form.querySelector('.clear-place'), map=form.querySelector('.place-map');
 const localLabel=form.querySelector('.local-first'),localFirst=localLabel.firstElementChild;
 localFirst.checked=params().get('localFirst')==='1';
 const preferred=['Москва','Московская область','Санкт-Петербург','Красноярский край','Республика Татарстан','Ульяновская область'];
 const places=[...new Set(['',...(region?[region]:[]),...preferred,...names])];
 function drawMap(){
   const centre=placeCentres[draft];map.hidden=choosing||!centre;
   if(map.hidden || map.dataset.place===draft)return;
   const [city,lat,lon]=centre;
   const mapURL=new URL(assetURL('map/index.html'));mapURL.searchParams.set('lat',lat);mapURL.searchParams.set('lon',lon);
   const href='https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=13/'+lat+'/'+lon;
   map.innerHTML='<div class="map-heading"><strong>'+esc(draft)+'</strong>'+ext('Открыть карту',href,'inline-link')+'</div>'+
    '<iframe title="'+esc('Центр региона на карте — '+city)+'" loading="lazy" referrerpolicy="no-referrer" src="'+esc(mapURL.href)+'"></iframe>';
   map.dataset.place=draft;
 }
 function render(search=''){
   const term=clean(search);
   const matches=places.filter(p=>!term || clean(p||empty).includes(term) || clean(placeCentres[p]?.[0]).includes(term));
   list.hidden=!choosing || !matches.length;
   list.innerHTML=choosing?matches.map(p=>'<button type="button" class="place-choice" aria-pressed="'+(draft===p)+'" data-place="'+esc(p)+'"><span>'+esc(p||empty)+'</span></button>').join(''):'';
   form.querySelector('.place-empty').hidden=!choosing||!!matches.length;
   clear.hidden=!field.value;
   localLabel.hidden=choosing||!draft||!inCatalog||!!jobCard;
   drawMap();
   if(jobCard){
     if(draft){confirm.href=regionalURL(jobCard.links[0].url,regionSlugs[draft]);confirm.removeAttribute('aria-disabled');}
     else{confirm.removeAttribute('href');confirm.setAttribute('aria-disabled','true');}
   }else{
     confirm.disabled=draft===null;
     confirm.textContent=inCatalog && draft!==null?'Показать '+countLabel(catalogCards(catalogFilters(),draft).length):'Применить';
   }
 }
 function choose(place){draft=place;choosing=false;field.value=place||empty;render();confirm.focus({preventScroll:true});}
 function edit(){choosing=true;render(draft!==null?'':field.value);field.select();}
 list.onclick=e=>{const b=e.target.closest('[data-place]');if(b)choose(b.dataset.place)};
 clear.onclick=()=>{draft=null;choosing=true;field.value='';field.focus();render()};
 field.value=region;field.onfocus=edit;field.onclick=()=>{if(!choosing)edit()};
 field.oninput=()=>{draft=null;choosing=true;render(field.value);list.scrollTop=0;};
 form.onkeydown=e=>{
   const buttons=Array.from(list.querySelectorAll('button')),i=buttons.indexOf(document.activeElement);
   if((e.target===field||i>=0) && (e.key==='ArrowDown'||e.key==='ArrowUp') && buttons.length){
     e.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus();
   }else if(e.key==='Enter'&& e.target===field && buttons.length){e.preventDefault();choose(buttons[0].dataset.place);}
 };
 function apply(){
   if(inCatalog && !jobCard){
     const u=new URL(location.href);
     if(draft && localFirst.checked)u.searchParams.set('localFirst','1');else u.searchParams.delete('localFirst');
     history.replaceState(null,'',u);
   }
   setRegion(draft);
   try{sessionStorage.setItem('scenario-confirmed-place',draft)}catch{}
   dialog.close();
 }
 form.onsubmit=e=>{e.preventDefault();if(!jobCard && draft!==null)apply()};
 if(jobCard)confirm.onclick=e=>{if(!draft){e.preventDefault();return;}apply()};
 render();if(choosing)field.focus({preventScroll:true});
}
function regionOptions(){
 return options([['','Выберите регион'],...names.map(name=>[name,name])],region);
}
function marketSearch(c,from){
 const jobs = c.gate === 'job-search';
 const salary = jobs ? '<label class="field">Зарплата от, ₽ в месяц<input name="salary" type="number" min="0" step="1" inputmode="numeric" placeholder="По желанию"></label>' : '';
 show(c.title,'<form><label class="field">Регион<select name="region">'+regionOptions()+'</select></label>'+salary+'<div class="actions">'+ext(c.action,c.links[0].url,'button primary')+'</div></form>',from);
 const form=modalBody.querySelector('form'), action=form.querySelector('a');
 function update(){
   const place=form.elements.region.value;
   const dest=new URL(regionalURL(c.links[0].url,regionSlugs[place]));
   const salary=form.elements.salary;
   if(salary?.value && salary.validity.valid) dest.searchParams.set('pmin',salary.value);
   action.href=dest.href; action.hidden=!place || (salary && !salary.validity.valid);
 }
 form.addEventListener('input',update);form.onsubmit=e=>e.preventDefault();update();
}
function rentDialog(c,from){
 const fixedTerm = c.term === 'short' || c.term === 'long';
 const termControl = fixedTerm
   ? '<p class="rent-period">'+(c.term === 'short' ? 'Посуточная аренда' : 'Аренда на длительный срок')+'</p>'
   : '<label class="field">Срок аренды<select name="term">'+options([['long','На длительный срок'],['short','Посуточно']],'long')+'</select></label>';
 show(c.title,'<form id="rental-form"><label class="field">Регион назначения<select name="region">'+regionOptions()+'</select></label>'+termControl+'<div class="actions"><a id="flats" class="button primary" target="_blank" rel="noopener noreferrer">Посмотреть квартиры</a></div></form>',from);
 const f=modalBody.querySelector('form'),a=f.querySelector('a');
 if(c.locationQuery){
   const label=document.createElement('label');label.className='field';
   label.textContent='Район, метро или улица клиники';
   const field=document.createElement('input');field.name='district';field.placeholder='По желанию';label.append(field);
   f.querySelector('.actions').before(label);
 }
 function updateRentalLink() {
   const selected = f.elements.region.value;
   a.hidden = !selected;
   if (!selected) {
     a.removeAttribute('href');
     return;
   }
   const term = fixedTerm ? c.term : f.elements.term.value;
   const dest = new URL(c.links[0].url);
   const path = term === 'short'
     ? 'kvartiry/sdam/posutochno/-ASgBAgICAkSSA8gQ8AeSUg?segment=travel'
     : 'kvartiry/sdam/na_dlitelnyy_srok';
   const target = new URL('/'+regionSlugs[selected]+'/'+path, dest.origin);
   const district = f.elements.district?.value.trim();
   if (district) target.searchParams.set('q',district);
   a.href = target.href;
 }
 updateRentalLink();
 f.oninput = f.onchange = updateRentalLink;
 f.onsubmit = e=>e.preventDefault();
}
const aliases=[
 ['материнский капитал','маткапитал'],['гто','норматив'],['коляск','коляска'],
 ['егэ','экзамен'],['эвм','компьютер'],['ипотек','жилье'],['стажиров','первый опыт']
];
function words(s){let q=clean(s);for(const [a,b] of aliases){if(q.includes(a))q+=' '+b;if(q.includes(b))q+=' '+a}return q.split(' ').filter(x=>x.length>2).map(x=>x.length>5?x.slice(0,-2):x)}
function findMatches(c,q){const raw=clean(q);if(!raw)return true;const text=clean([c.title,c.summary,...c.links.map(link=>link.label),...c.details,...c.windows.flatMap(w=>w.lines)].join(' '));const alt=aliases.find(([a,b])=>raw.includes(a)||raw.includes(b));if(alt&&alt.some(x=>text.includes(x))&&raw.split(' ').length<=2)return true;return raw.split(' ').filter(Boolean).every(w=>text.includes(w.length>5?w.slice(0,-2):w))}
function catalogFilters() {
 const p=params(), theme=p.get('theme'), source=p.get('source');
 return {theme:Object.hasOwn(LIFE.areas,theme)?theme:'', source:Object.hasOwn(kinds,source)?source:'', q:p.get('q') || ''};
}
function catalogCards({theme, source, q}, place=region) {
 const cards=[];
 for(const variants of catalog.values()) {
   for(const c of variants) {
     if ((theme && c.where.area!==theme) || (source && c.kind!==source) || !availableIn(c,place)) continue;
     const local=localOffer(c,place);
     if(!findMatches(local,q)) continue;
     cards.push(local);
     break;
   }
 }
 if(place && params().get('localFirst')==='1'){
   const isLocal=c=>Boolean(c.regions?.length || c.hasLocalOffer);
   cards.sort((a,b)=>Number(isLocal(b))-Number(isLocal(a)));
 }
 return cards;
}
function catalogPicker(key, label, all, options) {
 const id='catalog-menu-'+key;
 const choices=[['', all], ...options].map(([value,name],i)=>
   '<li role="option" aria-selected="false" id="'+id+'-'+i+'" data-value="'+esc(value)+'">'+esc(name)+'</li>').join('');
 return '<div class="catalog-picker"><button type="button" class="catalog-picker-trigger" role="combobox" data-picker="'+key+
   '" data-label="'+esc(label)+'" aria-haspopup="listbox" aria-expanded="false" aria-controls="'+id+'"><span class="picker-value">'+esc(all)+'</span></button>'+
   '<ul class="catalog-menu" role="listbox" aria-label="'+esc(label)+'" id="'+id+'" popover="manual" hidden>'+choices+'</ul></div>';
}
function catalogPickerBar() {
 return '<div class="catalog-pickers" role="group" aria-label="Фильтры возможностей">'+
   catalogPicker('theme','Жизненный сценарий','Все сценарии',entries.map(([key, area])=>[key,area.label]))+
   catalogPicker('source','Вид помощи','Все виды помощи',Object.entries(kinds))+'</div>';
}
function showCatalogResults() {
 const count = main.querySelector('#results-count');
 measureCatalogBars();
 count.focus({preventScroll:true});
 count.scrollIntoView({block:'start',behavior:reducedScroll()});
}
function measureCatalogBars() {
 const body = main.querySelector('.catalog-body');
 body.style.setProperty('--search-height', main.querySelector('.search-band').offsetHeight+'px');
 body.style.setProperty('--pickers-height', body.querySelector('.catalog-pickers').offsetHeight+'px');
}
function wireCatalogPickers() {
 const bar = main.querySelector('.catalog-pickers');
 const search = main.querySelector('.search-band');
 let trigger = null;
 let menu = null;
 let current = null;
 let prefix = '';
 let lastKeyTime = 0;

 function close() {
   if (!trigger) return;
   trigger.setAttribute('aria-expanded','false');
   trigger.removeAttribute('aria-activedescendant');
   if (menu.hidePopover) menu.hidePopover();
   menu.hidden = true;
   current?.classList.remove('is-current');
   trigger = menu = current = null;
   prefix = '';
 }
 function position() {
   if (!trigger) return;
   const box = trigger.getBoundingClientRect();
   const edge = 8, gap = 6;
   const viewport = document.documentElement.clientWidth;
   const height = window.innerHeight;
   const below = height - box.bottom - gap - edge;
   const above = box.top - gap - edge;
   const upward = below < Math.min(menu.scrollHeight, 240) && above > below;
   menu.style.maxHeight = Math.max(44, upward ? above : below)+'px';
   menu.style.minWidth = Math.min(box.width,viewport-2*edge)+'px';
   menu.style.left = Math.max(edge,Math.min(box.left,viewport-menu.offsetWidth-edge))+'px';
   menu.style.top = (upward ? box.top-gap-menu.offsetHeight : box.bottom+gap)+'px';
 }
 function highlight(option) {
   current?.classList.remove('is-current');
   current = option;
   current.classList.add('is-current');
   trigger.setAttribute('aria-activedescendant',current.id);
   const r=current.getBoundingClientRect(), bounds=menu.getBoundingClientRect();
   if (r.top<bounds.top) menu.scrollTop+=r.top-bounds.top;
   if (r.bottom>bounds.bottom) menu.scrollTop+=r.bottom-bounds.bottom;
 }
 function open(button) {
   close();
   trigger=button;
   menu=document.getElementById(button.getAttribute('aria-controls'));
   menu.hidden=false;
   menu.showPopover?.();
   trigger.setAttribute('aria-expanded','true');
   position();
   highlight(menu.querySelector('[aria-selected="true"]'));
 }
 function choose(option) {
   const key=trigger.dataset.picker;
   close();
   setCatalogFilter(key,option.dataset.value);
   showCatalogResults();
 }
 // Keep focus on the combobox until the option's click commits the selection.
 bar.addEventListener('mousedown', event => {
   if (event.button===0 && menu?.contains(event.target)) event.preventDefault();
 });
 bar.addEventListener('click', event => {
   const option=event.target.closest('[role=option]');
   const button=event.target.closest('[data-picker]');
   if (option && menu?.contains(option)) choose(option);
   else if (button) { if (button===trigger) close(); else open(button); }
 });
 bar.addEventListener('keydown', event => {
   const button=event.target.closest('[data-picker]');
   if (!button || event.altKey || event.ctrlKey || event.metaKey) return;
   const key=event.key;
   if (key==='Tab') { close(); return; }
   if (key==='Escape') { if(trigger){event.preventDefault();close();} return; }
   if (key==='Enter' || key===' ') {
     event.preventDefault();
     if (trigger===button) choose(current); else open(button);
     return;
   }
   const navigation=['ArrowDown','ArrowUp','Home','End'].includes(key);
   if (!navigation && key.length!==1) return;
   event.preventDefault();
   const wasOpen=trigger===button;
   if (!wasOpen) open(button);
   const opts=[...menu.children];
   if (!navigation) {
     const now=Date.now();
     prefix=(now-lastKeyTime<700?prefix:'')+key.toLocaleLowerCase('ru');
     lastKeyTime=now;
     const found=opts.find(o=>o.textContent.toLocaleLowerCase('ru').startsWith(prefix));
     if(found)highlight(found);
   } else if (key==='Home') highlight(opts[0]);
   else if (key==='End') highlight(opts.at(-1));
   else if (wasOpen) highlight(opts[Math.max(0,Math.min(opts.length-1,opts.indexOf(current)+(key==='ArrowDown'?1:-1)))]);
 });
 document.addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target) && !trigger.contains(e.target)) close(); });
 document.addEventListener('focusin', e => { if (trigger && e.target!==trigger && !menu.contains(e.target)) close(); });
 window.addEventListener('scroll',position,{passive:true});
 window.addEventListener('resize',position);
 const observer = new ResizeObserver(()=>{measureCatalogBars();position();});
 observer.observe(search);
 observer.observe(bar);
 measureCatalogBars();
}
function setCatalogFilter(key,value) {
 const u=new URL(location.href);
 if(value)u.searchParams.set(key,value);else u.searchParams.delete(key);
 u.searchParams.set('region',regionSlugs[region] || 'all');
 history.replaceState(null,'',u);
 filterResults();
}
const catalogActions={state:'Показать программы',avito:'Показать предложения',promo:'Показать акции и конкурсы'};
function filterResults(){
 const filters=catalogFilters(), cards=catalogCards(filters);
 for(const tile of main.querySelectorAll('[data-facet]')){
   const selected=filters[tile.dataset.facet]===tile.dataset.value;
   tile.setAttribute('aria-pressed',String(selected));
   if(tile.dataset.facet==='source'){
     const action=selected?'Снять фильтр':catalogActions[tile.dataset.value];
     tile.querySelector('.help-cta').textContent=action;
     tile.setAttribute('aria-label',kinds[tile.dataset.value]+'. '+action);
   }
 }
 for (const picker of main.querySelectorAll('button[data-picker]')) {
   const list=document.getElementById(picker.getAttribute('aria-controls'));
   for(const option of list.children){
     const chosen=option.dataset.value===filters[picker.dataset.picker];
     option.setAttribute('aria-selected',String(chosen));
     if(chosen){
       picker.firstElementChild.textContent=option.textContent;
       picker.setAttribute('aria-label',picker.dataset.label+' — '+option.textContent);
     }
   }
 }
 const result=document.querySelector('#results');
 result.innerHTML='<div class="results-info"><span id="results-count" role="status" tabindex="-1">'+
   (cards.length?'Найдено: '+cards.length:'По этим условиям пока ничего не нашли')+'</span>'+
   ((filters.q||filters.theme||filters.source||region)?btn('Сбросить фильтры','reset'):'')+
   '</div><div class="catalog-cards">'+cards.map(c=>offer(c)).join('')+'</div>';
}
function catalogFacet(key,title){
 const attrs=(value)=>'type="button" data-facet="'+key+'" data-value="'+esc(value)+'" aria-pressed="false"';
 let tiles;
 if(key==='source'){
   tiles=LIFE.hub.guides.map(g=>'<button class="filter-tile help-card" '+attrs(g.source)+' aria-label="'+esc(kinds[g.source])+'">'+
     helpPicture(g.source)+'<strong>'+esc(kinds[g.source])+'</strong><span class="help-copy">'+esc(g.summary)+'</span>'+
     '<span class="help-cta">'+esc(catalogActions[g.source])+'</span></button>').join('');
 }else tiles=entries.map(([value,area])=>'<button class="filter-tile" '+attrs(value)+'><span>'+esc(area.label)+'</span>'+
   scenarioPicture(value)+'</button>').join('');
 return '<section class="facet facet-'+key+'" aria-labelledby="facet-'+key+'"><div class="facet-heading">'+
   '<h2 id="facet-'+key+'">'+esc(title)+'</h2></div>'+
   '<div class="tile-grid">'+tiles+'</div></section>';
}
function catalogPage(first=true){
 if(first){
   if(region && !params().has('region')){
     const current=new URL(location.href);
     current.searchParams.set('region',regionSlugs[region]);
     history.replaceState(null,'',current);
   }
   main.innerHTML='<header class="catalog-top container">'+partnerLogos()+navigation()+'</header>'+searchToolbar()+
     '<div class="content container catalog-body"><h1>Все возможности</h1><div class="catalog-facets">'+
     catalogFacet('theme','Выберите жизненный сценарий')+
     catalogFacet('source','Виды помощи')+'</div>'+catalogPickerBar()+'<div id="results"></div></div>';
   wireSearch();
   wireCatalogPickers();
   main.querySelector('.catalog-facets').onclick=e=>{
     const tile=e.target.closest('[data-facet]');
     if(tile){
       const value=tile.getAttribute('aria-pressed')==='true' ? '' : tile.dataset.value;
       setCatalogFilter(tile.dataset.facet,value);
       showCatalogResults();
     }
   };
 }
 main.querySelector('#project-query').value=catalogFilters().q;
 filterResults();
}
function resetFilters(){
 const u=new URL(location.href);
 for(const name of ['q','theme','source','region','localFirst'])u.searchParams.delete(name);
 history.replaceState(null,'',u);persistRegion('');updateBar();
 main.querySelector('#project-query').focus({preventScroll:true});
}
const businessStart=/(?:старт|откры|нач[аи]|запус|созда|регистр)\S*.*(?:дело|дела|бизнес|предприяти|ип\b)|бизнес с нуля/;
const intents=[
 [/беремен|жду ребен|родить|родам|роддом/,'family','pregnancy'],[/выплат.*дет|пособ|маткапитал|материнск/,'family','benefits'],
 [/подработ|по вечер|на выходн|несколько часов|найти смен/,'work','part-time'],[/переез.*работ|работ.*переез/,'work','relocation'],
 [/передать вещ|отдать вещ|волонтер|помогать люд/,'community','help-people'],[/вторсыр|макулатур|переработ/,'community','recycling'],
 [/поступ|экзамен|выбрать професси/,'education','admission'],[/стажиров|ищу работ|найти работу|ваканс/,'work','job-search'],
 [/спорт.*ребен|секци.*ребен|ребен.*спорт/,'sport','kids-activities'],[/диспансер|обследован/,'health','checkups'],
 [businessStart,'business','start'],[/оборудован|лизинг/,'business','equipment'],[/уход.*близк|организовать уход/,'older-age','care']
];
function suggestions(query,scope){
 const q=clean(query);
 if(businessStart.test(q))return [{k:'business',t:LIFE.areas.business.tasks.find(t=>t.key==='start'),score:24}];
 let tasks=[];for(const [k,a] of entries){if(scope&&k!==scope)continue;
 for(const t of a.tasks){let score=0;const description=clean(t.title+' '+t.description);for(const w of words(q)){if(clean(t.title).includes(w))score+=4;else if(description.includes(w))score+=2;else if(t.cards.some(c=>clean(c.title).includes(w)))score++}
 for(const [rx,key,task] of intents)if(k===key&&task===t.key&&rx.test(q))score+=24;
 tasks.push({k,t,score});
 }}
 return tasks.filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,4)
}
function initializeAssistant() {
 const launcher = document.getElementById('ask-assistant');
 const panel = document.getElementById('assistant-panel');
 const conversation = panel.querySelector('.assistant-history');
 const form = panel.querySelector('form');
 const field = form.elements.request;
 const close = panel.querySelector('.assistant-close');
 const choices = area ? area.tasks.slice(0, 4).map(t => ({k: page, t})) :
   [['work','part-time'], ['community','recycling'], ['family','benefits'], ['business','start']]
     .map(([k, key]) => ({k, t: LIFE.areas[k].tasks.find(t => t.key === key)})).filter(x => x.t);

 function themeChoices(matches) {
   return '<div class="assistant-choices">' + matches.map(({k,t}) =>
     '<button type="button" class="action" data-assistant-area="'+esc(k)+'" data-assistant-topic="'+esc(t.key)+'">'+esc(t.title)+'</button>'
   ).join('') + '</div>';
 }
 function reply(request, html) {
   conversation.insertAdjacentHTML('beforeend', '<div class="assistant-question">'+esc(request)+'</div><div class="assistant-response">'+html+'</div>');
   conversation.lastElementChild.scrollIntoView({block:'nearest'});
 }
 function updateViewport() {
   const v = window.visualViewport;
   if (!v || !panel.open) return;
   panel.style.setProperty('--assistant-view-height', v.height+'px');
   panel.style.setProperty('--assistant-bottom-gap', Math.max(0, window.innerHeight - v.offsetTop - v.height)+'px');
 }
 conversation.insertAdjacentHTML('beforeend', themeChoices(choices));
 launcher.onclick = () => {
   if (panel.open) return;
   panel.show();
   launcher.hidden = true;
   launcher.setAttribute('aria-expanded','true');
   updateViewport();
   close.focus({preventScroll:true});
 };
 panel.addEventListener('close', () => {
   launcher.hidden = false;
   launcher.setAttribute('aria-expanded','false');
 });
 close.onclick = () => {
   panel.close();
   launcher.hidden = false;
   launcher.focus({preventScroll:true});
 };
 document.addEventListener('keydown', e => {
   if (e.key === 'Escape' && panel.open && !dialog.open) {
     e.preventDefault();
     close.click();
   }
 });
 window.visualViewport?.addEventListener('resize', updateViewport);
 window.visualViewport?.addEventListener('scroll', updateViewport);
 conversation.addEventListener('click', e => {
   const chip = e.target.closest('[data-assistant-area]');
   if (!chip) return;
   const k = chip.dataset.assistantArea;
   const selected = LIFE.areas[k];
   const topic = selected.tasks.find(t => t.key === chip.dataset.assistantTopic);
   if (topic) {
     reply(topic.title, '<p>'+esc(topic.description)+'</p>'+link('Открыть тему', url(k, {tab:topic.key, region:params().get('region')}), 'button primary'));
   } else {
     reply(selected.label, '<p>Какая тема вам ближе?</p>'+themeChoices(selected.tasks.map(t => ({k,t}))));
   }
 });
 form.onsubmit = e => {
   e.preventDefault();
   const query = field.value.trim();
   if (!query) { field.focus(); return; }
   let matches = suggestions(query, area ? page : '');
   if (!matches.length && area) matches = suggestions(query, '');
   const result = matches.length ? '<p>Какая тема вам ближе?</p>'+themeChoices(matches) :
     '<p>Выберите сценарий, чтобы уточнить тему.</p><div class="assistant-choices">'+entries.map(([k,a]) =>
       '<button type="button" class="action" data-assistant-area="'+esc(k)+'">'+esc(a.label)+'</button>').join('')+'</div>';
   field.value = '';
   reply(query, result);
 };
 field.onkeydown = e => {
   if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
     e.preventDefault();
     form.requestSubmit();
   }
 };
}

function act(ev){
 const n=ev.target.closest('[data-do]');if(!n)return;
 const key=n.dataset.do,c=localOffer(index.get(n.dataset.id)),i=Number(n.dataset.i);
 switch(key){
  case 'open-list':showCollection(n.dataset.kind,n);break;
  case 'modal-back':backInDialog();break;
  case 'note':
    if(c?.note) show('Что учесть','<h3>'+esc(c.title)+'</h3><p>'+esc(c.note)+'</p>', n);
    break;
  case 'federal':{
    const task=area.tasks.find(t=>t.key===params().get('tab'));
    const result=document.querySelector('#federal-result');
    const cards=task.cards.filter(c=>c.kind==='state'&&c.federal&&applicable(c));
    result.innerHTML='<h3>Федеральные меры</h3><ul>'+cards.map(c=>'<li><a href="#card-'+esc(c.id)+'">'+esc(c.title)+'</a></li>').join('')+'</ul>';
    result.hidden=false;result.focus();break;
  }
  case 'promo':showPromo(c,n);break;
  case 'window':showWindow(c,Number(n.dataset.n),n);break;
  case 'guide':showGuide(i,n);break;
  case 'region':regionDialog(n,false);break;
  case 'catalog-place':catalogPlace(n);break;
  case 'place-yes':confirmPlace();break;
  case 'place-edit':main.querySelector('.place-prompt').hidden=true;regionDialog(main.querySelector('#region-top'),false);break;
  case 'jobs':regionDialog(n,c);break;
  case 'city-search':marketSearch(c,n);break;
  case 'rent':rentDialog(c,n);break;
  case 'reset':resetFilters();break;

 }
}
document.addEventListener('click',act);
dialog.insertAdjacentHTML('beforebegin', `<button class="assistant-launch" id="ask-assistant" type="button" aria-label="Спросить помощника" aria-haspopup="dialog" aria-controls="assistant-panel" aria-expanded="false" title="Спросить помощника">
  <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <path d="M7.3 23.2c-2.4-2-3.8-4.9-3.8-8.1C3.5 9.1 8.9 4.5 16 4.5s12.5 4.6 12.5 10.6S23.2 25.8 16 25.8h-1.6l-6.1 3.4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
</button>
<dialog id="assistant-panel" class="assistant-panel" aria-labelledby="assistant-title">
  <header class="assistant-head"><h2 id="assistant-title">Помощник по сценариям</h2><button class="assistant-close" type="button" autofocus aria-label="Закрыть помощник">×</button></header>
  <div class="assistant-history" role="log" aria-label="Переписка" aria-live="polite">
    <div class="assistant-day">Сегодня</div><h3>С чем вам помочь?</h3>
    <p>Напишите свой вопрос или выберите тему.</p>
  </div>
  <form class="assistant-compose"><label class="sr" for="assistant-request">Ваш вопрос</label>
    <textarea id="assistant-request" name="request" required maxlength="250" placeholder="Например, ищу подработку по вечерам"></textarea>
    <button class="action primary" type="submit">Отправить</button>
  </form>
</dialog>`);
initializeAssistant();
document.addEventListener('click',ev=>{
 const a=ev.target.closest('[data-task]');if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button!==0)return;
 ev.preventDefault();const u=new URL(a.href);if(params().has('region'))u.searchParams.set('region',regionSlugs[region]||'all');if(u.href!==location.href)history.pushState(null,'',u);taskView();
 const bar = main.querySelector('.pinned-topics');
 const results = document.getElementById('screen');
 results.tabIndex = -1;
 results.focus({preventScroll:true});
 window.scrollTo({top:window.scrollY + results.getBoundingClientRect().top - bar.offsetHeight - 12, behavior:reducedScroll()});
});
window.addEventListener('popstate',()=>{if(dialog.open)dialog.close();if(params().has('region'))region=regionFrom(params().get('region'));updateBar()});
window.addEventListener('pageshow',ev=>{if(ev.persisted){try{region=regionFrom(localStorage.getItem('situations-region'))}catch{}if(params().has('region'))region=regionFrom(params().get('region'));updateBar()}});
if(area){
 section();
 const chosen=index.get(params().get('offer'));
 if(chosen?.where.area===page && chosen.where.task===params().get('tab') && chosen.kind==='promo')
   showPromo(chosen,document.getElementById('card-'+chosen.id)?.querySelector('button'));
}else if(page==='hub')home();else catalogPage();
