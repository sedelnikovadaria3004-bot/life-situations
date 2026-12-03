'use strict';
const assets = new URL('./', document.currentScript.src);
const site = new URL('../', assets);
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
const cityRegions = {'Казань':'Республика Татарстан','Ульяновск':'Ульяновская область'};
for (const city of Object.keys(cityRegions)) regionSlugs[city] = cities[city];
const names=Object.keys(regionSlugs).sort((a,b)=>a.localeCompare(b,'ru'));
function regionFrom(v){return names.find(n=>n===v||regionSlugs[n]===v)||''}
let region='';try{region=regionFrom(localStorage.getItem('situations-region'))}catch{}
if(params().has('region'))region=regionFrom(params().get('region'));
function persistRegion(value){region=value;try{localStorage.setItem('situations-region',regionSlugs[value]||'all')}catch{}}
function applicable(c){return !region||!c.regions?.length||c.regions.includes(cityRegions[region] || region)}
function localOffer(card){
 const variant = card?.cityOffers?.[regionSlugs[region]];
 return variant ? {...card, ...variant} : card;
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
function partnerLogos(){return '<div class="partners"><a href="https://www.avito.ru/avito-care" target="_blank" rel="noopener noreferrer" aria-label="Авито — Я помогаю"><img class="avito" alt="Авито" src="'+media('avito')+'"></a><span class="partner-divider" aria-hidden="true"></span><a href="https://национальныепроекты.рф/" target="_blank" rel="noopener noreferrer" aria-label="Национальные проекты России"><img class="national" alt="Национальные проекты России" src="'+media('projects')+'"></a></div>'}
function navigation(){return '<div class="nav-group">'+(page!=='hub'?link('На главную проекта',url(),'navlink'):'')+((page!=='hub'&&page!=='catalog'&&page!=='search')?link('Все возможности',url('catalog'),'navlink'):'')+(area||page==='catalog'?btn(region||'Выбрать регион','region','id="region-top"','navlink'):'')+'</div>'}
function hero(data) {
  const cta = page === 'hub' ? '<div class="hero-bottom">'+link('Все возможности',url('catalog'),'button white')+'</div>' : '';
  return '<header class="hero"><div class="heromedia" aria-hidden="true"><img src="'+media(page)+'" alt=""><video id="film" playsinline muted loop preload="none" poster="'+media(page)+'"></video></div><div class="veil"></div><div class="hero-top container">'+partnerLogos()+navigation()+'</div><div class="hero-text container"><h1>'+esc(data.title)+'</h1><p>'+esc(data.intro)+'</p>'+cta+'</div></header>';
}
function startVideo() {
  const video = document.querySelector('#film');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true;
  function refresh() {
    if (motion.matches || navigator.connection?.saveData || document.hidden || !inView) {
      video.pause();
      return;
    }
    if (!video.src) video.src = assetURL((area || LIFE.hub).video);
    video.play().catch(()=>video.classList.remove('playing'));
  }
  video.addEventListener('playing',()=>video.classList.add('playing'));
  video.addEventListener('error',()=>video.classList.remove('playing'));
  motion.addEventListener('change',()=>{video.classList.remove('playing');refresh()});
  document.addEventListener('visibilitychange',refresh);
  const observer = new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;refresh()});
  observer.observe(video);
}
function home(){
 const topics=entries.map(([key,a])=>'<a class="topic" href="'+url(key)+'"><h3>'+esc(a.label)+'</h3><img src="'+media(key+'-tile')+'" width="120" height="120" alt=""></a>').join('');
 const guides=LIFE.hub.guides.map((g,i)=>'<article class="guide"><h3>'+esc(g.title)+'</h3><p>'+esc(g.summary)+'</p><div class="actions">'+link(g.action,url('catalog',{source:g.source}),'button primary')+btn(g.help,'guide','data-i="'+i+'"')+'</div></article>').join('');
 main.innerHTML=hero(LIFE.hub)+'<div class="content container"><section class="section" id="topics"><div class="heading-row"><h2>Выберите жизненную ситуацию</h2></div><div class="topics">'+topics+'</div></section><section class="section"><div class="heading-row"><div><h2>Виды помощи</h2></div>'+link('Открыть весь каталог',url('catalog'))+'</div><div class="guide-grid">'+guides+'</div></section></div>';startVideo();
}
let opener=null;
function show(title,html,from){
 if(!dialog.open)opener=from||document.activeElement;
 modalBody.innerHTML='<h2 id="modal-heading">'+esc(title)+'</h2>'+html;dialog.scrollTop=0;
 if(!dialog.open)dialog.showModal();document.querySelector('#close').focus({preventScroll:true});
}
document.querySelector('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',ev=>{if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true})});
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
 const navigation=c.kind==='promo'?'<nav class="modal-nav">'+btn('Назад к акции','promo','data-id="'+esc(c.id)+'"','modal-nav-link')+'</nav>':'';
 const steps=w.lines.map((s,index)=>'<li>'+stepText(s,w.stepLinks?.[index])+'</li>').join('');
 const footer=w.links.length?'<div class="actions">'+w.links.map(l=>ext(l.label,l.url,'button primary')).join('')+'</div>':'';
 show(c.title,'<h3>'+esc(w.title)+'</h3>'+navigation+'<ul>'+steps+'</ul>'+footer,from);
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
 const note = c.note ? '<p>'+esc(c.note)+'</p>' : '';
 const buttons=actions(c);
 show(c.title, paragraphs.map((text,i)=>'<p>'+stepText(text,c.detailLinks?.[i])+'</p>').join('')+note+(buttons?'<div class="actions">'+buttons+'</div>':''), from);
}
function offer(c){
 if(c.kind==='promo')return '<article class="offer offer--promo" id="card-'+esc(c.id)+'" data-card="'+esc(c.id)+'"><h3>'+esc(c.title)+'</h3><p>'+esc(c.summary)+'</p><div class="actions">'+promoButton(c)+'</div></article>';
 return '<article class="offer" id="card-'+c.id+'" data-card="'+c.id+'"><h3>'+esc(c.title)+'</h3><p>'+esc(c.summary)+'</p>'+c.details.map(s=>'<p>'+esc(s)+'</p>').join('')+(c.note?'<details class="note"><summary>Что учесть</summary><p>'+esc(c.note)+'</p></details>':'')+'<div class="actions">'+actions(c)+'</div></article>'}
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
function taskBanner(task) {
 return '<header class="task-banner"><h2 class="task-desc ds-text-h25">'+esc(task.description)+'</h2><img src="'+media(page+'-tile')+'" alt=""></header>';
}
function railMarkup(kind,cards) {
  const id='rail-'+kind, name=kinds[kind];
  return '<section class="offer-group" data-kind="'+kind+'"><h2 id="'+id+'-heading">'+groupHeading(kind,cards.length)+'</h2><div class="rail-shell"><div class="offer-rail" id="'+id+'" tabindex="0" role="region" aria-labelledby="'+id+'-heading">'+cards.map(offer).join('')+'</div>'+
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
  const cards=unique(tasks.flatMap(t=>t.cards).filter(applicable).map(localOffer)).sort((a,b)=>Number(!!a.regions?.length)-Number(!!b.regions?.length));
  const groups=Object.keys(kinds).map(kind=>{
    const group=cards.filter(c=>c.kind===kind);
    if(!group.length)return '';
    if(!task)return railMarkup(kind,group);
    return '<section class="offer-group" data-kind="'+kind+'"><h2>'+groupHeading(kind,group.length)+'</h2><div class="offer-grid">'+group.map(offer).join('')+'</div></section>';
  }).join('');
  const localMissing = task && region && !cards.some(c=>c.regions?.includes(cityRegions[region] || region));
  const federal = localMissing ? cards.filter(c=>c.kind==='state' && c.federal) : [];
  const regionalNote = localMissing ? '<aside class="regional-note"><p>Для выбранного региона в этой задаче пока нет отдельных карточек.</p><div class="actions">'+btn('Сменить регион','region')+(federal.length?btn('Посмотреть федеральные меры','federal'):'')+'</div><div id="federal-result" tabindex="-1" hidden></div></aside>' : '';
  const extra=[...new Map(tasks.flatMap(t=>t.extra).map(x=>[x.text,x])).values()].map(x=>'<p class="extra">'+esc(x.text.slice(0,x.text.indexOf(x.links[0].label)).trim())+' '+x.links.map(l=>ext(l.label,l.url,'')).join(' ')+'</p>').join('');
  document.querySelector('#tasks').innerHTML=[{key:'',title:'Все задачи'},...area.tasks].map(t=>'<a class="chip" href="'+url(page,{tab:t.key})+'" data-task="'+t.key+'"'+((task?.key||'')===t.key?' aria-current="page"':'')+'>'+esc(t.title)+'</a>').join('');
  document.querySelector('#screen').innerHTML=(task?taskBanner(task):'')+regionalNote+'<div class="screen">'+groups+extra+'</div>';
  if(!task)disposeRails=wireRails();
}
function section(){
 main.innerHTML=hero(area)+'<div class="content container">'+(page==='health'?'<aside class="health-note">При угрозе жизни звоните сразу. <a href="tel:103">Позвонить 103</a><a href="tel:112">Позвонить 112</a></aside>':'')+'<section class="section"><h2>Выберите задачу</h2><nav id="tasks" class="task-nav" aria-label="Задачи"></nav><div id="screen"></div></section></div>';
 taskView();startVideo();
}
function updateBar(){
 const bar=document.querySelector('#region-top');if(bar)bar.textContent=region||'Выбрать регион';
 if(area)taskView();else if(page==='catalog'||page==='search')catalogPage(false);
}
function setRegion(name){
 persistRegion(name);const u=new URL(location.href);
 if(page==='catalog'||page==='search'||u.searchParams.has('region')){u.searchParams.set('region',regionSlugs[region]||'all');history.replaceState(null,'',u)}
 updateBar();
}
function regionDialog(from,jobCard){
 const jobs=!!jobCard;
 const opts=options([['','Все регионы'],...names.map(n=>[n,n])],region);
 show('Ваш регион','<form id="region-form"><label class="field">Регион<select name="region">'+opts+'</select></label><div class="actions">'+(jobs?'<a id="open-vacancies" class="button primary" href="https://www.avito.ru/all/vakansii" target="_blank" rel="noopener noreferrer">'+esc(jobCard?.links[0]?.label || 'Смотреть вакансии')+'</a>':'<button class="action primary">Применить</button>')+'</div></form>',from);
 const f=modalBody.querySelector('form');
 if(jobs){const a=f.querySelector('a');const upd=()=>{a.hidden=!f.region.value;a.href=regionalURL(jobCard.links[0].url,regionSlugs[f.region.value])};upd();f.onchange=upd;a.onclick=()=>{setRegion(f.region.value);dialog.close()};f.onsubmit=ev=>ev.preventDefault()}
 else f.onsubmit=ev=>{ev.preventDefault();setRegion(f.region.value);dialog.close()};
}
function citySearch(c,from){
 const jobs = c.gate === 'job-search';
 const list = Object.keys(cities).sort((a,b)=>a.localeCompare(b,'ru'));
 const salary = jobs ? '<label class="field">Зарплата от, ₽ в месяц<input name="salary" type="number" min="0" step="1" inputmode="numeric" placeholder="По желанию"></label>' : '';
 show(c.title,'<form><label class="field">Город<select name="city">'+options([['','Выберите город'],...list.map(n=>[n,n])],cities[region]?region:'')+'</select></label>'+salary+'<div class="actions">'+ext(c.action,c.links[0].url,'button primary')+'</div></form>',from);
 const form=modalBody.querySelector('form'), action=form.querySelector('a');
 function update(){
   const city=form.elements.city.value;
   const dest=new URL(regionalURL(c.links[0].url,cities[city]));
   const salary=form.elements.salary;
   if(salary?.value && salary.validity.valid) dest.searchParams.set('pmin',salary.value);
   action.href=dest.href; action.hidden=!city || (salary && !salary.validity.valid);
 }
 form.addEventListener('input',update);form.onsubmit=e=>e.preventDefault();update();
}
function rentDialog(c,from){
 const list=Object.keys(cities).sort((a,b)=>a.localeCompare(b,'ru'));const terms=c.term==='short'?[['short','Посуточно']]:c.term==='long'?[['long','На длительный срок']]:[['long','На длительный срок'],['short','Посуточно']];
 show(c.title,'<form id="rental-form"><label class="field">Город назначения<select name="city">'+options([['','Выберите город'],...list.map(n=>[n,n])],cities[region]?region:'')+'</select></label><label class="field">Срок аренды<select name="term">'+options(terms,terms[0][0])+'</select></label><div class="actions"><a id="flats" class="button primary" target="_blank" rel="noopener noreferrer">Посмотреть квартиры</a></div></form>',from);
 const f=modalBody.querySelector('form'),a=f.querySelector('a');
 if(c.locationQuery){
   const label=document.createElement('label');label.className='field';
   label.textContent='Район, метро или улица клиники';
   const field=document.createElement('input');field.name='district';field.placeholder='По желанию';label.append(field);
   f.querySelector('.actions').before(label);
 }
 const upd=()=>{a.hidden=!f.city.value;const path=f.term.value==='short'?'kvartiry/sdam/posutochno/-ASgBAgICAkSSA8gQ8AeSUg?segment=travel':'kvartiry/sdam/na_dlitelnyy_srok';const dest=new URL('https://www.avito.ru/'+cities[f.city.value]+'/'+path);const district=f.elements.district?.value.trim();if(district)dest.searchParams.set('q',district);a.href=dest.href};upd();f.oninput=upd;f.onchange=upd;f.onsubmit=e=>e.preventDefault();
}
const aliases=[
 ['материнский капитал','маткапитал'],['гто','норматив'],['коляск','коляска'],
 ['егэ','экзамен'],['эвм','компьютер'],['ипотек','жилье'],['стажиров','первый опыт']
];
function words(s){let q=clean(s);for(const [a,b] of aliases){if(q.includes(a))q+=' '+b;if(q.includes(b))q+=' '+a}return q.split(' ').filter(x=>x.length>2).map(x=>x.length>5?x.slice(0,-2):x)}
function findMatches(c,q){const raw=clean(q);if(!raw)return true;const text=clean([c.title,c.summary,...c.details,...c.windows.flatMap(w=>w.lines)].join(' '));const alt=aliases.find(([a,b])=>raw.includes(a)||raw.includes(b));if(alt&&alt.some(x=>text.includes(x))&&raw.split(' ').length<=2)return true;return raw.split(' ').filter(Boolean).every(w=>text.includes(w.length>5?w.slice(0,-2):w))}
function filterResults(){
 const form=document.querySelector('#catalog-form');const section=form.elements.theme.value,kind=form.elements.source.value,q=form.elements.q.value.trim();
 const cards=[];for(const variants of catalog.values()){
   const c=variants.map(localOffer).find(c=>(!section||c.where.area===section)&&(!kind||c.kind===kind)&&applicable(c)&&findMatches(c,q));if(c)cards.push(c);
 }
 const result=document.querySelector('#results');result.innerHTML='<div class="results-info"><span role="status">'+(cards.length?'Найдено: '+cards.length:'По этим условиям пока ничего не нашли')+'</span>'+
 ((q||section||kind||region)?btn('Сбросить фильтры','reset'):'')+'</div><div class="catalog-cards">'+cards.map(offer).join('')+'</div>';
}
function catalogPage(first=true){
 if(first)main.innerHTML='<header class="catalog-top container">'+partnerLogos()+navigation()+'</header><section class="content container"><h1>Все возможности</h1><form id="catalog-form" class="catalog-form"><label class="field">Поиск по названию<input name="q" type="search" placeholder="Например, материнский капитал"></label><label class="field">Жизненная ситуация<select name="theme"></select></label><label class="field">Источник<select name="source"></select></label><label class="field">Регион<select name="region"></select></label></form><div id="results"></div></section>';
 const f=document.querySelector('#catalog-form'),p=params();f.elements.q.value=p.get('q')||'';
 f.theme.innerHTML=options([['','Все ситуации'],...entries.map(([key,v])=>[key,v.label])],p.get('theme')||'');
 f.source.innerHTML=options([['','Все источники'],['state','Помощь от государства'],['avito','Товары и услуги на Авито'],['promo','Акции и конкурсы']],p.get('source')||'');
 f.region.innerHTML=options([['','Все регионы'],...names.map(n=>[n,n])],region);
 function apply(){const u=new URL(location.href);for(const k of ['q','theme','source']){const v=f.elements[k].value;if(v)u.searchParams.set(k,v);else u.searchParams.delete(k)}
 persistRegion(f.region.value);u.searchParams.set('region',regionSlugs[region]||'all');history.replaceState(null,'',u);document.querySelector('#region-top')?.replaceChildren(region||'Выбрать регион');filterResults()}
 f.oninput=apply;f.onsubmit=ev=>{ev.preventDefault();apply()};filterResults();
}
function resetFilters(){const u=new URL(location.href);u.search='';history.replaceState(null,'',u);persistRegion('');updateBar()}
const businessStart=/(?:старт|откры|нач[аи]|запус|созда|регистр)\S*.*(?:дело|дела|бизнес|предприяти|ип\b)|бизнес с нуля/;
const intents=[
 [/беремен|жду ребен|родить|родам|роддом/,'family','pregnancy'],[/выплат.*дет|пособ|маткапитал|материнск/,'family','benefits'],
 [/подработ|по вечер|на выходн|несколько часов|найти смен/,'work','part-time'],[/переез.*работ|работ.*переез/,'work','relocation'],
 [/передать вещ|отдать вещ|волонтер|помогать люд/,'community','help-people'],[/вторсыр|макулатур|переработ/,'community','recycling'],
 [/поступ|экзамен|выбрать професси/,'education','admission'],[/стажиров|ищу работ|найти работу|ваканс/,'work','job-search'],
 [/спорт.*ребен|секци.*ребен|ребен.*спорт/,'sport','kids-activities'],[/диспансер|обследован/,'health','checkups'],
 [businessStart,'business','start'],[/оборудован|лизинг/,'business','equipment'],[/уход.*близк|организовать уход/,'older-age','care']
];
let dialogTasks=[];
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
function assistant(from){
 show('Не знаете, с чего начать?','<form id="assistant-form"><label class="field">Что вы хотите сделать?<input name="request" required maxlength="250" placeholder="Например, ищу подработку по вечерам"></label><div class="actions"><button class="action primary">Подобрать задачу</button></div></form><div id="answer" aria-live="polite"></div>',from);
 const f=modalBody.querySelector('form');f.request.focus();const target=modalBody.querySelector('#answer');
 f.onsubmit=ev=>{ev.preventDefault();if(!f.request.value.trim())return;dialogTasks=suggestions(f.request.value,area?page:'');if(!dialogTasks.length&&area)dialogTasks=suggestions(f.request.value,'');
 if(dialogTasks.length){target.innerHTML='<p>Что ближе к вашей задаче?</p><div class="suggestions">'+dialogTasks.map((x,i)=>btn(x.t.title,'suggest','data-i="'+i+'"')).join('')+'</div>'}
 else{target.innerHTML='<p>Уточните, в какой сфере нужна помощь.</p><div class="suggestions">'+entries.map(([key,a])=>btn(a.label,'assistant-area','data-area="'+key+'"')).join('')+'</div>'}};
}
function act(ev){
 const n=ev.target.closest('[data-do]');if(!n)return;
 const key=n.dataset.do,c=localOffer(index.get(n.dataset.id)),i=Number(n.dataset.i);
 switch(key){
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
  case 'jobs':regionDialog(n,c);break;
  case 'city-search':citySearch(c,n);break;
  case 'rent':rentDialog(c,n);break;
  case 'reset':resetFilters();break;
  case 'suggest':{const x=dialogTasks[i];const node=document.querySelector('#answer');node.innerHTML='<h3>'+esc(x.t.title)+'</h3><p>'+esc(x.t.description)+'</p>'+link('Перейти к задаче',url(x.k,{tab:x.t.key}),'button primary');break}
  case 'assistant-area':{const k=n.dataset.area;dialogTasks=LIFE.areas[k].tasks.map(t=>({k,t}));document.querySelector('#answer').innerHTML='<p>Что вы хотите сделать?</p><div class="suggestions">'+dialogTasks.map((x,j)=>btn(x.t.title,'suggest','data-i="'+j+'"')).join('')+'</div>';break}
 }
}
document.addEventListener('click',act);
document.querySelector('#ask-assistant').onclick=e=>assistant(e.currentTarget);
document.addEventListener('click',ev=>{
 const a=ev.target.closest('[data-task]');if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button!==0)return;
 ev.preventDefault();const u=new URL(a.href);if(params().has('region'))u.searchParams.set('region',regionSlugs[region]||'all');if(u.href!==location.href)history.pushState(null,'',u);taskView();document.querySelector('#tasks [aria-current="page"]').focus({preventScroll:true});
});
window.addEventListener('popstate',()=>{if(dialog.open)dialog.close();if(params().has('region'))region=regionFrom(params().get('region'));updateBar()});
window.addEventListener('pageshow',ev=>{if(ev.persisted){try{region=regionFrom(localStorage.getItem('situations-region'))}catch{}if(params().has('region'))region=regionFrom(params().get('region'));updateBar()}});
if(area){
 section();
 const chosen=index.get(params().get('offer'));
 if(chosen?.where.area===page && chosen.where.task===params().get('tab') && chosen.kind==='promo')
   showPromo(chosen,document.getElementById('card-'+chosen.id)?.querySelector('button'));
}else if(page==='hub')home();else catalogPage();
