(() => {
'use strict';
const D=window.PORTFOLIO, P=D.projects, G=window.CLOUD_GEOMETRY;
const $=s=>document.querySelector(s), main=$('#main'), clouds=$('#clouds'), shell=$('#site');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=esc, reduced=matchMedia('(prefers-reduced-motion: reduce)');
const themes={
 home:{base:'#fafbfb',tint:'#e8f3f8',ink:'#24596a',accent:'#8c77a2',secondary:'#88b5c7',fg:'#26353b',muted:'#566b75'},
 commercial:{base:'#fafafb',tint:'#efe9f8',ink:'#58446c',accent:'#927ca8',secondary:'#9aafc9',fg:'#36313f',muted:'#655b70'},
 personal:{base:'#fbfafa',tint:'#f9eaf0',ink:'#75465d',accent:'#b1849c',secondary:'#a19ab9',fg:'#40323a',muted:'#6c5863'},
 about:{base:'#f9fbf9',tint:'#e7f2e9',ink:'#4a6858',accent:'#8caa97',secondary:'#9db8a6',fg:'#2d3d34',muted:'#536a5b'},
 contact:{base:'#fcfaf9',tint:'#fae6da',ink:'#735649',accent:'#b99a89',secondary:'#c2ab9d',fg:'#3b342f',muted:'#6b5b52'}
};
const detailThemes={'crimson-dream':'personal','beyond-the-dark':'home','the-trees-dream':'about','nomad-light':'contact','the-wanderer':'home','the-white-guide':'contact','observation':'about','dancing-orbit':'home','floating-in-nothing':'personal','goro':'contact','saffrooni':'commercial','nima-mina':'home','roamerzi':'home'};


const inline=window.PREVIEW_MEDIA || null;
const thumbnails=window.PORTFOLIO_THUMBNAILS||{},galleryReady=new Set();
let slowUntil=0;
function noteSlow(){slowUntil=Date.now()+60000;}
function tinyFor(url){return thumbnails[url]?.src||'';}
function retryURL(url){const u=new URL(url,document.baseURI);u.searchParams.set('retry',Date.now().toString(36));return u.href;}
/* categories07 */const groupKeys=D.studioGroups||{commercial:['characters','storytelling','identity','music-videos'],personal:['illustrations','moving-illustrations','earlier-works']};
const groupShort={characters:'Characters',storytelling:'Storytelling',identity:'Identity', 'music-videos':'Music Videos', illustrations:'Illustrations','moving-illustrations':'Moving Illustrations','earlier-works':'Earlier Works'};
let galleryContext=null;
const galleryScroll=new Map();
function isGallery(key){return ['home','personal','commercial'].includes(key)||!!archiveRoute(key)}
for(const [cat,keys] of Object.entries(groupKeys))keys.forEach((k,i)=>{
 const group=D[cat][i];if(!groupShort[k]||group.renamed)groupShort[k]=group.title;
});
function archiveRoute(key){const [cat,group,...extra]=key.split('/');return !extra.length&&groupKeys[cat]?.includes(group)&&D.archives[group]?{cat,group}:null}
function routeHash(key){return key==='home'?'#/':'#/'+key}
function galleryLabel(key){return key==='home'?'Selected Work':archiveRoute(key)?groupShort[key.split('/')[1]]:key==='personal'?'Personal':'Commercial'}
function galleryCards(key,group){
 if(key==='home')return D.home;
 if(archiveRoute(key))return D.archives[key.split('/')[1]]||[];
 const index=groupKeys[key]?.indexOf(group);
 return index>=0?D[key][index].cards:D[key]?.flatMap(g=>g.cards)||[];
}
function groupFor(slug,preferred=''){
 const p=P[slug]; if(!p)return '';
 const keys=groupKeys[p.category]||[];
 if(keys.includes(preferred)&&D.archives[preferred]?.some(c=>c.slug===slug))return preferred;
 if(p.back==='Visual Identity & Logo Motion'&&D.archives.identity.some(c=>c.slug===slug))return 'identity';
 if(p.back==='Illustration & Character Design'&&D.archives.characters.some(c=>c.slug===slug))return 'characters';
 return keys.find(k=>D.archives[k]?.some(c=>c.slug===slug))||'';
}
function workHref(slug,group='',extra=null){
 return '#/work/'+slug+(extra!==null?'/video/'+extra:'')+(group?'?collection='+encodeURIComponent(group):'');
}
function getContext(card){
 const group=groupFor(card.dataset.card,card.closest('[data-group]')?.dataset.group||'');
 return {key:active,group,scroll:window.scrollY,slug:card.dataset.card,order:(D.archives[group]||[]).map(c=>c.slug)};
}
function videoEntries(slug,group){
 const p=P[slug];if(!p)return [];
 const all=p.kind==='video'?[{slug,extra:null,title:p.title,media:p}]:[];
 if(group!=='characters')p.extras?.forEach((e,i)=>{if(e.video)all.push({slug,extra:i,title:p.title+' — '+e.title,media:e})});
 return all;
}
function workOrder(group){
 return (D.archives[group]||[]).flatMap(c=>{
 const p=P[c.slug];return [{slug:c.slug,extra:null,title:p.title},...videoEntries(c.slug,group).filter(e=>e.extra!==null)];
 });
}
function asset(url){return window.INLINE_ASSETS?.[url] || url;}
function mediaAvailable(url){return !inline || inline.includes(url);}
function imageMarkup(image,alt,opts=''){
 return '<img src="'+attr(asset(image.src))+'" width="'+image.width+'" height="'+image.height+'" alt="'+attr(alt)+'" decoding="async" '+opts+'>';
}
// Responsive gallery renders use an economical derivative; the full
// source-derived image is still used for large screens and the zoom viewer.
function responsiveImage(image,alt,opts,sizes,progressive=false){
 const g=image.gallery||image, tiny=tinyFor(g.src);
 if(window.INLINE_ASSETS)return imageMarkup(image,alt,opts);
 const fallback=tiny?' data-economy="'+attr(tiny)+'"':'';
 if(progressive&&tiny&&!galleryReady.has(g.src)){
  return '<img src="'+attr(tiny)+'" width="'+image.width+'" height="'+image.height+'" alt="'+attr(alt)+'" decoding="async" '+opts+fallback+' data-gallery="'+attr(g.src)+'" data-gallery-width="'+g.width+'" data-full="'+attr(image.src)+'" data-full-width="'+image.width+'">';
 }
 if(!image.gallery||g.width>=image.width||slowConnection())return imageMarkup(g,alt,opts+fallback);
 const srcset=g.src+' '+g.width+'w, '+image.src+' '+image.width+'w';
 return '<img src="'+attr(g.src)+'" srcset="'+attr(srcset)+'" sizes="'+attr(sizes)+'" width="'+image.width+'" height="'+image.height+'" alt="'+attr(alt)+'" decoding="async" '+opts+fallback+'>';
}
function cardImage(image,alt,opts,c,home){
 const desktop=Number.isFinite(c.w)?Math.round(c.w*1600/1440):380;
 const vw=Number.isFinite(c.w)?(c.w/14.4).toFixed(1):26;
 const sizes='(max-width: 359px) 88vw, (max-width: 580px) '+(home||P[c.slug].kind==='video'?'88vw':'43vw')+', (max-width: 1050px) '+(Number.isFinite(c.w)?'43vw':'30vw')+', (min-width: 1600px) '+desktop+'px, '+vw+'vw';
 return responsiveImage(image,alt,opts,sizes,true);
}
// Load small gallery previews first, then improve visible ones without blanking them.
// Weak connections keep the preview until a normal-size gallery file can arrive.
let galleryObserver=null,galleryGeneration=0,galleryJobs=[],galleryActive=new Set();
function resetGalleryLoads(){
 galleryGeneration++;galleryObserver?.disconnect();galleryJobs=[];
 for(const job of galleryActive)job.cancel();galleryActive.clear();
}
function pumpGallery(){
 while(galleryActive.size<2&&galleryJobs.length){
  const img=galleryJobs.shift();
  if(!img.isConnected||!img.complete||!img.naturalWidth)continue;
  const width=img.getBoundingClientRect().width*(window.devicePixelRatio||1);
  const tiny=Object.values(thumbnails).find(t=>t.src===img.dataset.economy);
  if(tiny&&width<=tiny.width*1.05)continue;
  if(navigator.connection?.saveData)continue;
  const generation=galleryGeneration;
  const useFull=!slowConnection()&&width>Number(img.dataset.galleryWidth)*1.2;
  const target=useFull?img.dataset.full:img.dataset.gallery;
  if(!target)continue;
  const loader=new Image();loader.decoding='async';loader.fetchPriority='low';
  let timer=0,done=false;
  const job={cancel(){if(done)return;done=true;clearTimeout(timer);loader.onload=loader.onerror=null;loader.removeAttribute('src');galleryActive.delete(job)}};
  galleryActive.add(job);
  function finish(ok){if(done)return;job.cancel();if(ok&&generation===galleryGeneration&&img.isConnected){galleryReady.add(img.dataset.gallery);img.src=target;}else if(!ok){noteSlow();}pumpGallery();}
  loader.onload=()=>finish(true);loader.onerror=()=>finish(false);
  timer=setTimeout(()=>finish(false),12000);loader.src=target;
 }
}
function observeGallery(){
 const schedule=img=>{
  const enqueue=()=>{if(!img.isConnected)return;galleryJobs.push(img);pumpGallery();};
  if(img.complete){if(img.naturalWidth)enqueue();}else img.addEventListener('load',enqueue,{once:true});
 };
 const images=main.querySelectorAll('img[data-gallery]');
 if(!window.IntersectionObserver){images.forEach(schedule);return;}
 galleryObserver=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting){galleryObserver.unobserve(e.target);schedule(e.target);}});
 },{rootMargin:'100px'});
 images.forEach(img=>galleryObserver.observe(img));
}
main.addEventListener('error',e=>{
 const img=e.target;if(!(img instanceof HTMLImageElement)||!img.getAttribute('src'))return;
 noteSlow();if(img.dataset.fallback==='done')return;
 img.dataset.fallback='done';img.removeAttribute('srcset');img.removeAttribute('sizes');
 const source=img.getAttribute('src'),tiny=img.dataset.economy;
 img.src=tiny&&source!==tiny?tiny:retryURL(source);
},true);
function footer(y){
 return '<footer class="footer"'+(y?' style="--footer:'+y+'"':'')+'><span>© Pouya Mehrzi</span><span>Commercial Work &nbsp;/&nbsp; Personal Art</span></footer>';
}
function cardMarkup(c,i,home=false,group=''){
 const p=P[c.slug],im=c.image||p.image;
 const play=p.kind==='video' || c.play===true;
 const meta=c.meta??p.meta;
 const style=Number.isFinite(c.x)?' style="--x:'+c.x+';--y:'+c.y+';--w:'+c.w+'"':'';
 return '<a class="project-card" href="'+workHref(p.slug,groupFor(p.slug,group))+'"'+style+' data-card="'+attr(p.slug)+'" data-kind="'+attr(p.kind)+'" aria-label="'+attr([p.title,meta,play?'Video':''].filter(Boolean).join(' · '))+'"><figure><div class="media">'+cardImage(im,p.title,i<3?'fetchpriority="high"':'loading="lazy"',c,home)+'<span class="corner" data-pref="'+attr(c.corner)+'" data-pos="'+attr(c.corner)+'" aria-hidden="true"></span>'+(play?'<span class="play-mark" aria-hidden="true"></span>':'')+'</div><figcaption class="caption"><span class="caption-title">'+esc(p.title)+'</span>'+(meta?'<span class="caption-meta">'+esc(meta)+'</span>':'')+'</figcaption></figure></a>';
}
function landing(route){
 if(route==='home')return '<div class="page editorial home-page" style="--height:2151"><h1 class="sr-only">Selected Work</h1><div class="card-grid home-grid">'+D.home.map((c,i)=>cardMarkup(c,i,true)).join('')+'</div>'+footer(2081)+'</div>';
 const h=route==='commercial'?2270:2700,keys=groupKeys[route];
 const jumps='<nav class="section-jumps" aria-label="Collections">'+keys.filter(k=>D.archives[k].length).map(k=>'<button type="button" data-jump="'+k+'">'+esc(groupShort[k])+'</button>').join('')+'</nav>';
 return '<div class="page editorial '+route+'-page" style="--height:'+h+'"><h1 class="page-title">'+(route==='commercial'?'Commercial':'Personal')+'</h1>'+jumps+D[route].map((g,n)=>{
  const k=keys[n];if(!D.archives[k].length)return '';const more=D.archives[k]?.length>g.cards.length?'<a class="collection-link" href="#/'+route+'/'+k+'">View All '+D.archives[k].length+' <span aria-hidden="true">→</span></a>':'';
  return '<section class="gallery-group" data-group="'+k+'" aria-labelledby="group-'+k+'"><div class="gallery-heading" style="--y:'+g.y+'"><h2 id="group-'+k+'" class="section-heading">'+esc(g.title)+'</h2>'+more+'</div><div class="card-grid">'+g.cards.map((c,i)=>cardMarkup(c,i+n*100,false,k)).join('')+'</div></section>';
 }).join('')+footer(route==='commercial'?2210:2615)+'</div>';
}
function archivePage(cat,key){
 const cards=D.archives[key],title=D[cat][groupKeys[cat].indexOf(key)].title,label=cat==='commercial'?'Commercial':'Personal';
 return '<div class="page simple-page archive-page"><a class="breadcrumb" href="#/'+cat+'" data-gallery-return>← &nbsp; '+label+'</a><div class="archive-heading"><h1>'+esc(title)+'</h1><span class="archive-count">'+cards.length+' Works</span></div><div class="archive-grid" data-group="'+key+'">'+cards.map((c,i)=>cardMarkup(c,i,false,key)).join('')+'</div><a class="archive-return" href="#/'+cat+'" data-gallery-return>← &nbsp; '+label+'</a>'+footer()+'</div>';
}
function about(){
 const item=(role,detail,date)=>'<div class="resume-item"><h3>'+esc(role)+'</h3><span class="resume-date">'+esc(date)+'</span><p>'+esc(detail)+'</p></div>';
 return '<div class="page simple-page" style="--height:1000"><div class="about-intro"><div><h1>About</h1><p class="intro-copy">I create images, identities and visual narratives<br class="desktop-break"> across commissioned and personal projects.</p></div><div class="portrait"><img src="'+attr(asset('assets/images/portrait-sharp.png'))+'" alt="Self-portrait of Pouya Mehrzi" width="1000" height="1000"></div></div><section class="resume-block"><h2 class="section-heading" style="display:flex;align-items:center;gap:24px">Professional Experience</h2>'+item('Independent Practice','Illustration · Art Direction · Graphic Design · Motion Design','2009 – Present')+item('Senior Illustrator & Art Director','Final Target Advertising Agency · Tehran','2015 – 2020')+item('Illustrator & Storyboard Artist','360 Degrees Advertising Agency · Tehran','2014 – 2015')+'</section><section class="resume-block"><h2 class="section-heading" style="display:flex;align-items:center;gap:24px">Education</h2>'+item('B.A. in Graphic Design','Soore University · Tehran','2006 – 2011')+'</section>'+footer()+'</div>';
}
function contact(){
 const link=(name,user,url)=>'<a href="'+attr(url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(name)+'<span class="external" aria-hidden="true">↗</span></span><small>'+esc(user)+'</small></a>';
 return '<div class="page simple-page contact-page" style="--height:900"><h1>Contact</h1><div class="email"><p>Email</p><a href="mailto:pouyamehrzi@gmail.com">pouyamehrzi@gmail.com</a></div><section><h2 class="section-heading" style="display:flex;align-items:center;gap:24px">Social</h2><div class="socials">'+link('Instagram','@pouyazie','https://www.instagram.com/pouyazie/')+link('Telegram','@pouyamrzi','https://t.me/pouyamrzi')+link('LinkedIn','Pouya Mehrzi','https://www.linkedin.com/in/pouya-mehrzi-48466a413/')+'</div></section>'+footer()+'</div>';
}
function zoom(image,title,mode='main'){
 return '<button class="image-zoom" data-zoom="'+attr(image.src)+'" data-alt="'+attr(title)+'" aria-label="View full image: '+attr(title)+'">'+responsiveImage(image,title,mode==='secondary'?'loading="lazy"':'fetchpriority="high"',mode==='still'?'(max-width: 580px) 88vw, (max-width: 1050px) 70vw, (min-width: 1600px) 720px, 47vw':'(max-width: 1050px) 88vw, (min-width: 1600px) 1170px, 74vw')+'<span class="view-full">View Full Image <span aria-hidden="true">↗</span></span></button>';
}
function videoMarkup(v,title,group){
 if(!mediaAvailable(v.video)) return '<div class="video-unavailable">'+imageMarkup(v.image,title)+'<span>Full video is available in the local site bundle.</span></div>';
 const vertical=v.image.height>v.image.width, loop=group==='moving-illustrations';
 const q=D.videoQualities?.[v.video.split('/').pop()];
 const economy=q&&slowConnection(), playback=economy?q.src:v.video;
 const select=q?'<label class="player-select"><span>Quality</span><select data-quality aria-label="Playback quality"><option value="'+attr(v.video)+'">High quality · '+q.original+'p</option><option value="'+attr(q.src)+'"'+(economy?' selected':'')+'>Data saver · '+q.low+'p</option></select></label>':'';
 return '<div class="video-player"><video controls playsinline preload="none" poster="'+attr(asset(v.image.gallery?.src||v.image.src))+'" '+(vertical?'data-vertical ':'')+(loop?'loop ':'')+'aria-label="'+attr(title)+'"><source src="'+attr(asset(playback))+'" type="video/mp4"></video><div class="player-options"><button type="button" class="loop-button" data-loop aria-pressed="'+loop+'" title="Toggle repeat"><span aria-hidden="true">↻</span> Loop</button>'+select+'<label class="player-select"><span>Speed</span><select data-speed aria-label="Playback speed">'+[.5,1,1.25,1.5,2].map(n=>'<option value="'+n+'"'+(n===1?' selected':'')+'>'+n+'×</option>').join('')+'</select></label></div><p class="video-network-note" role="status" hidden></p></div>';
}
function relatedVideos(slug,group,extra){
 const entries=videoEntries(slug,group);if(group==='characters')return '';
 const reels=['visual-storytelling','characters-and-worlds','graphic-thinking'];
 const family=reels.includes(slug)?reels:group==='storytelling'?[]:(D.archives[group]||[]).map(c=>c.slug);
 const own=entries.filter(e=>e.extra!==extra);
 /* identity-link */
 if(group==='identity'&&extra===null&&P[slug].kind!=='video'){
  for(const c of D.archives.identity){
   const v=P[c.slug];
   if(v.identityParent===slug&&v.kind==='video'&&!own.some(e=>e.media.video===v.video))
    own.push({slug:c.slug,extra:null,title:v.copy==='Logo Motion'?'Logo Motion':v.title,media:v});
  }
 }
 const others=family.filter(k=>k!==slug).flatMap(k=>videoEntries(k,group));
 const items=(extra===null&&P[slug].kind!=='video'?own:own.length?own:[...others]).filter(e=>e.slug!==slug||e.extra!==extra);
 if(!items.length)return '';
 const orientation=e=>{
  const {width,height}=e.media.image,ratio=width/height;
  return ratio<.93?'portrait':ratio<1.25?'square':'landscape';
 };
 const mixed=items.some(e=>orientation(e)!=='landscape');
 return '<section class="related-videos"><h2>Related videos</h2><div class="related-grid'+(mixed?' is-mixed':'')+'">'+items.map(e=>{
  const o=orientation(e), sizes=o==='portrait'?'(max-width:580px) 31vw, 15vw':o==='square'?'(max-width:580px) 44vw, 21vw':'(max-width:580px) 44vw, 28vw';
  return '<a class="related-card" data-orientation="'+o+'" href="'+workHref(e.slug,group,e.extra)+'"><div class="related-media">'+responsiveImage(e.media.image,e.title,'loading="lazy"',sizes)+'<span class="play-mark" aria-hidden="true"></span></div><span>'+esc(e.slug===slug&&e.extra!==null?e.media.title:e.title)+'</span></a>';
 }).join('')+'</div></section>';
}
// Keep the image viewer and the project page in the same discipline and order.
function projectForGroup(slug,group){
 const p=P[slug];
 if(slug==='goro'&&group==='characters'&&p.extras?.[0]){
  const character=p.extras[0];
  return {...p,meta:'Character Design',image:character.image,copy:character.copy,credits:'',extras:[{title:'Visual Identity',image:p.image,copy:p.copy+' · '+p.credits},...p.extras.slice(1).filter(e=>!e.video)]};
 }
 return p;
}
function collectionImages(group){
 return (D.archives[group]||[]).flatMap(({slug})=>{
  const p=projectForGroup(slug,group),list=[];
  if(!p)return list;
  const add=(image,title)=>{if(image?.src)list.push({slug,src:image.src,preview:image.gallery?.src||image.src,title});};
  if(p.kind==='still'){add(p.image,p.title);return list;}
  if(p.kind!=='video')add(p.detailImage||p.image,p.title);
  p.boards?.forEach((b,i)=>add(b.image,p.title+(b.year?' — '+b.year:'')+' · '+(i+2)));
  p.extras?.filter(e=>!e.video).forEach(e=>add(e.image,p.title+' — '+e.title));
  return list;
 });
}
function detailImageSelection(group,slug,src,title){
 const entries=collectionImages(group);
 const match=entries.findIndex(e=>e.slug===slug&&e.src===src&&e.title===title);
 if(match>=0)return {entries,index:match};
 // A future bespoke project image can still open safely without changing collections.
 return {entries:[{slug,src,title}],index:0};
}
function details(slug,requestedGroup='',extra=null){
 let p=P[slug]; if(!p)return null;
 const group=groupFor(slug,requestedGroup||galleryContext?.group), backKey=p.category+'/'+group;
 const order=workOrder(group),i=order.findIndex(w=>w.slug===slug&&w.extra===extra);
 const selected=extra!==null?p.extras?.[extra]:null;
 if(!selected)p=projectForGroup(slug,group);
 const galleryLink='<a class="detail-gallery-link" href="'+routeHash(backKey)+'">Explore '+esc(groupShort[group]||'collection')+' <span aria-hidden="true">→</span></a>';
 const meta=[p.detailYearLabel??selected?.year??p.year,p.meta&&p.meta!==String(p.year)?p.meta:null,p.detailSubtitle??p.subtitle].filter(Boolean);
 const identityLabel=p.client?'Client':p.contextLabel;
 const intro=(identityLabel?'<p class="detail-context">'+esc(identityLabel)+'</p>':'')+'<h1>'+esc(selected?p.title+' — '+selected.title:p.detailTitle||p.title)+'</h1>'+(meta.length?'<p class="detail-meta">'+meta.map(esc).join(' · ')+'</p>':'');
 const copy='<p class="detail-copy">'+esc(selected?.copy||p.copy)+'</p>'+(p.agency?'<p class="detail-credits">Agency: '+esc(p.agency)+'</p>':'')+(p.credits?'<p class="detail-credits">'+esc(p.credits)+'</p>':'');
 const contribution=(p.copy||selected?.copy?'<section class="contribution"><h2 class="contribution-title">'+(p.category==='personal'?'Process':'My Contribution')+'</h2>'+copy+'</section>':p.credits?'<p class="detail-credits">'+esc(p.credits)+'</p>':'')+galleryLink;
 const fullImage=p.detailImage||p.image;
 const variedYears=p.boards?.some(b=>b.year&&b.year!==p.primaryBoardYear);
 const boardLabel=y=>variedYears&&y?'<h2 class="board-year">'+esc(y)+'</h2>':'';
 const boardGallery=p.boards?.length?'<div class="project-boards">'+p.boards.map((b,i)=>'<section>'+boardLabel(b.year&&b.year!==(i?p.boards[i-1].year:p.primaryBoardYear)?b.year:null)+'<div class="detail-hero">'+zoom(b.image,p.title+(b.year?' — '+b.year:'')+' · '+(i+2),'secondary')+'</div></section>').join('')+'</div>':'';
 const stillExtras=p.extras?.filter(e=>!e.video)||[];
 const track=selected?'<div class="detail-intro">'+intro+'<a class="detail-parent" href="'+workHref(slug,group)+'">← '+esc(p.title)+'</a></div><div class="detail-hero">'+videoMarkup(selected,selected.title,group)+'</div>'+contribution:
 p.kind==='still'?'<div class="detail-still"><div class="still-intro">'+intro+'</div><div class="artwork">'+zoom(p.image,p.title,'still')+'</div><div class="still-copy">'+contribution+'</div></div>':'<div class="detail-intro">'+intro+'</div>'+
  boardLabel(p.primaryBoardYear)+'<div class="detail-hero">'+(p.kind==='video'?videoMarkup(p,p.title,group):zoom(fullImage,p.title))+'</div>'+contribution+boardGallery+
  (stillExtras.length?'<div class="detail-more">'+stillExtras.map(e=>'<section><h2>'+esc(e.title)+(e.year&&String(e.year)!==String(p.year)?' · '+esc(e.year):'')+'</h2><div class="detail-hero">'+zoom(e.image,p.title+' — '+e.title,'secondary')+'</div>'+(e.copy?'<p class="detail-copy">'+esc(e.copy)+'</p>':'')+'</section>').join('')+'</div>':'');
 const link=(j,dir)=>order[j]?'<a class="work-step '+dir+'" href="'+workHref(order[j].slug,group,order[j].extra)+'" aria-label="'+(dir==='prev'?'Previous':'Next')+' work: '+attr(order[j].title)+'"><span class="step-label">'+(dir==='prev'?'← Previous':'Next →')+'</span><span class="step-title">'+esc(order[j].title)+'</span></a>':'<span></span>';
 return '<div class="page simple-page detail-page" data-work-slug="'+attr(slug)+'" data-collection="'+attr(group)+'"><a class="breadcrumb" href="'+routeHash(backKey)+'" data-gallery-return>← &nbsp; '+esc(groupShort[group]||p.category)+'</a>'+track+(group==='identity'&&p.identityParent&&P[p.identityParent]?'<a class="detail-parent" href="'+workHref(p.identityParent,group)+'">← '+esc(P[p.identityParent].title)+' · Visual Identity</a>':'')+relatedVideos(slug,group,extra)+'<nav class="detail-nav" aria-label="Project navigation">'+link(i-1,'prev')+'<a class="detail-back" href="'+routeHash(backKey)+'" data-gallery-return>Back to gallery</a>'+link(i+1,'next')+'</nav>'+footer()+'</div>';
}
// One persistent audio hook for subsequent optional soundtrack; no audible autoplay.
const emit=(name,detail={})=>window.dispatchEvent(new CustomEvent('portfolio:'+name,{detail}));
const NS='http://www.w3.org/2000/svg';
function node(n,attrs){const e=document.createElementNS(NS,n);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e}
function pathD(points,t,i,amp=1){
 const phase=1.3+i*2.371,pr=points.length-1;
 const p=points.map(([x,y],j)=>{
  const q=j/pr,taper=Math.pow(Math.max(0,Math.sin(Math.PI*q)),.45);
  const angle=t*(i%4===3?1.15:.8+i*.06);
  return [x+(9*Math.sin(angle+phase+q*5.3)+4*Math.sin(2*angle+q*11+phase))*taper*amp,
   y+(15*Math.sin(angle+phase*1.7+q*4.1)+4*Math.sin(2*angle+q*10+phase))*taper*amp];
 });
 let res='M'+p[0].map(n=>n.toFixed(1)).join(' ');
 for(let j=0;j<p.length-1;j++){
  const a=p[j],b=p[j+1],prev=p[j-1]||[2*a[0]-b[0],2*a[1]-b[1]],next=p[j+2]||[2*b[0]-a[0],2*b[1]-a[1]];
  const va=[b[0]-prev[0],b[1]-prev[1]],vb=[next[0]-a[0],next[1]-a[1]],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const sa=.34*Math.min(len,Math.hypot(a[0]-prev[0],a[1]-prev[1]))/(Math.max(1,Math.hypot(...va))*.82),sb=.34*Math.min(len,Math.hypot(next[0]-b[0],next[1]-b[1]))/(Math.max(1,Math.hypot(...vb))*.82);
  res+=' C'+[a[0]+va[0]*sa,a[1]+va[1]*sa,b[0]-vb[0]*sb,b[1]-vb[1]*sb,b[0],b[1]].map(n=>n.toFixed(1)).join(' ');
 }
 return res;
}
// Narrow layouts get their own contours in viewport-width units. Scaling the
// desktop SVG to a tall document would otherwise turn horizontal waves upright.
const mobileCloudProfiles=[
 [[-28,-18],[38,-32],[93,-24],[137,4],[164,24],[196,16],[228,-10],[264,-14],[301,13],[352,22],[428,4]],
 [[-28,34],[45,9],[93,-10],[131,-7],[163,11],[157,35],[190,47],[234,32],[277,-7],[331,-26],[428,-9]],
 [[-28,-24],[22,-12],[62,17],[101,31],[135,18],[168,-19],[206,-31],[247,-12],[285,16],[334,20],[428,-14]],
 [[-28,19],[48,39],[100,25],[141,-2],[170,-21],[215,-18],[243,2],[263,27],[294,34],[349,7],[428,-17]],
 [[-28,-6],[44,-23],[92,-16],[129,11],[166,29],[199,27],[219,8],[211,-18],[243,-32],[294,-15],[352,14],[428,31]],
 [[-28,30],[30,14],[81,-14],[122,-29],[159,-17],[198,9],[240,26],[281,17],[322,-9],[368,-22],[428,-13]],
 [[-28,-52],[53,-37],[121,-22],[185,-25],[243,-46],[291,-35],[302,-9],[270,19],[221,33],[150,24],[82,46],[12,58],[-28,53]],
 [[-28,19],[42,-12],[111,-29],[156,-15],[176,17],[159,41],[124,44],[133,55],[196,49],[266,13],[329,-5],[428,-21]]
];
let currentCloud=null,cloudFrames=[],lastT=0,cloudLayout=null;
function mobileCloudGeometry(src,route,slug,width,docHeight){
 const height=Math.max(640,docHeight*400/Math.max(1,width));
 const count=Math.max(3,Math.min(14,Math.round(height/460)+1));
 const seed=[...(route+(slug||''))].reduce((n,c)=>n+c.charCodeAt(0),0);
 const paths=Array.from({length:count},(_,i)=>{
  const profile=mobileCloudProfiles[(seed+i*5)%mobileCloudProfiles.length];
  const center=height*(i+.38+((seed+i*3)%5)*.055)/count;
  const reflect=(seed+i)%3===0;
  const vertical=(seed+i)%4===0?-1:1;
  const waveScale=.8+((seed+i*7)%4)*.14;
  return {points:profile.map(([x,y])=>[reflect?400-x:x,center+y*vertical*waveScale]),
   width:Math.min(1.05,src.paths[i%src.paths.length].width),alpha:Math.min(.32,src.paths[i%src.paths.length].alpha*.88),amp:.66,gaps:[]};
 });
 return {height,paths};
}
function cloudFor(route,slug,theme){
 let src=G[route]||G[P[slug]?.category]||G.home;
 if(slug){
  // Every project has a stable but slightly different composition; keep the contours open and off-canvas.
  const n=[...slug].reduce((a,c)=>a+c.charCodeAt(0),0);
  src={height:src.height,paths:src.paths.map((p,i)=>({...p,points:p.points.map(([x,y])=>[(n+i)%3===0?1440-x:x,(n+i)%4===1?src.height-y:y])}))};
 }
 const bounds=shell.getBoundingClientRect(),width=bounds.width,docHeight=Math.max(bounds.height||0,window.innerHeight||0);
 const mobile=width<=760;
 if(mobile)src=mobileCloudGeometry(src,route,slug,width,docHeight);
 cloudLayout={route,slug,theme,width,docHeight,mobile};
 const svg=node('svg',{viewBox:'0 0 '+(mobile?400:1440)+' '+src.height,preserveAspectRatio:'none',fill:'none','aria-hidden':'true'});
 if(!mobile&&main.querySelector('.archive-page')){svg.style.maxHeight='2400px';svg.style.maskImage='linear-gradient(#000 88%,transparent)';}
 const refs=src.paths.map((p,i)=>{
  const a={d:pathD(p.points,0,i,reduced.matches?0:(p.amp??1)),stroke:i%2?theme.accent:theme.secondary,'stroke-width':p.width,'stroke-opacity':p.alpha,'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'};
  if(p.gaps?.length){let last=0, ds=[];for(const [x,y] of p.gaps){ds.push((x-last)*1000,(y-x)*1000);last=y}ds.push((1-last)*1000,1000);a.pathLength=1000;a['stroke-dasharray']=ds.join(' ')}
  const el=node('path',a);svg.append(el);return {el,p,i};
 });
 clouds.append(svg);
 if(currentCloud){const old=currentCloud;old.classList.remove('visible');setTimeout(()=>old.remove(),850)}
 currentCloud=svg;cloudFrames=refs;
 requestAnimationFrame(()=>svg.classList.add('visible'));
}
function animate(ms){
 requestAnimationFrame(animate);
 if(reduced.matches||document.hidden||dlg.open||ms-lastT<50)return;
 lastT=ms;const t=ms*.00036;
 for(const {el,p,i} of cloudFrames){el.setAttribute('d',pathD(p.points,t,i,p.amp??1));el.setAttribute('stroke-opacity',(p.alpha+.035*Math.sin(t+i*1.9)).toFixed(3))}
}
requestAnimationFrame(animate);
function setTheme(name){
 const theme=themes[name]||themes.home;
 for(const [k,v] of Object.entries(theme))document.body.style.setProperty('--'+k,v);
 const meta=document.querySelector('meta[name=theme-color]');meta?.setAttribute('content',theme.base);
 return theme;
}
function resolveCorners(){
 const cards=[...main.querySelectorAll('.project-card')];
 if(!cards.length||main.querySelector('.archive-grid'))return;
 const bound=shell.getBoundingClientRect(),obs=cards.map(c=>c.getBoundingClientRect()),marks=[];
 const overlaps=(a,b,p=4)=>a.left<b.right+p&&a.right>b.left-p&&a.top<b.bottom+p&&a.bottom>b.top-p;
 for(const c of cards){
  const m=c.querySelector('.corner'),pref=m.dataset.pref;
  let selected=null;
  for(const pos of [pref,...['tl','tr','bl','br'].filter(x=>x!==pref)]){
   m.dataset.pos=pos;let a=m.getBoundingClientRect();
   if(a.left>=bound.left+8&&a.right<=bound.right-8&&!obs.some(b=>overlaps(a,b,3))&&!marks.some(b=>overlaps(a,b,18))){selected=pos;marks.push(a);break}
  }
  m.dataset.pos=selected||pref;
 }
}
let active='',navTimer=0,pendingRestore=false,internalNavigation=false;
const navTapTimers=new WeakMap();
if('scrollRestoration' in history)history.scrollRestoration='manual';
/* studio05-start */
var stopStudio;
function studioLayout(){
 if(stopStudio)stopStudio();
 const page=main.querySelector('.page');
 if(!page)return;
 const home=page.querySelector('.home-grid'), archive=page.querySelector('.archive-grid'), grid=home||archive;
 const cards=Array.from(page.querySelectorAll('.project-card')),foot=page.querySelector('.footer');
 const clean=()=>{if(grid)grid.style.removeProperty('height');
 for(const c of cards)for(const key of ['grid-area','top','left','width','justify-self'])c.style.removeProperty(key);
 if(foot)foot.style.removeProperty('top');page.style.removeProperty('height')};
 function place(){
  if(!page.isConnected)return;
  clean();
  const desktop=!matchMedia("(max-width:1050px)").matches;
  const jumps=page.querySelector('.section-jumps');
  if(jumps){
   const u=page.getBoundingClientRect().width/1440;
   jumps.style.maxWidth=desktop?(777*u)+'px':'100%';
   for(const btn of jumps.children)btn.style.cssText='white-space:normal;overflow-wrap:anywhere;max-width:100%';
   let y=Math.max(160*u,jumps.offsetTop+jumps.offsetHeight+32*u);
   for(const section of page.querySelectorAll('.gallery-group')){
    const head=section.querySelector('.gallery-heading'),title=head.querySelector('h2');
    title.style.cssText='white-space:normal;overflow-wrap:anywhere';
    const k=section.dataset.group,cat=page.classList.contains('personal-page')?'personal':'commercial';
    const r=D[cat][groupKeys[cat].indexOf(k)];
    head.style.top=desktop?y+'px':'';
    const list=[...section.querySelectorAll('.project-card')];
    if(!desktop){
     const wrap=section.querySelector('.card-grid');wrap.style.height='';
     if(r.flex&&list.length===1){
      list[0].style.gridArea='1 / 1 / 2 / -1';
      list[0].style.width='min(100%, 530px)';list[0].style.justifySelf='center';
     }else if(r.flex&&getComputedStyle(wrap).gridTemplateColumns.split(' ').length===2&&k!=='storytelling'&&k!=='music-videos'){
      const ends=[0,0],gap=parseFloat(getComputedStyle(wrap).rowGap)||36;
      list.forEach(c=>{let col=ends[0]<=ends[1]?0:1;c.style.gridArea='1 / '+(col+1)+' / 2 / '+(col+2);c.style.top=ends[col]+'px';ends[col]+=c.offsetHeight+gap});
      if(list.length)wrap.style.height=(Math.max(...ends)-gap)+'px';
     }
     continue;
    }
    const start=y+head.offsetHeight+34*u,boxes=[];
    let bottom=start;
    const n=Math.min(3,list.length),w=Math.min(480,(1032-32*(n-1))/n)*u;
    const ends=Array(n).fill(start);
    list.forEach((c,i)=>{
     let top;
     if(r.flex){
      const col=ends.indexOf(Math.min(...ends));
      top=ends[col];c.style.width=w+'px';c.style.left=(330*u+col*(w+32*u))+'px';
      ends[col]=top+c.offsetHeight+44*u;
     }else{
      top=Math.max(start,y+(r.cards[i].y-r.y)*u);
      for(const b of boxes)if(c.offsetLeft<b.right&&c.offsetLeft+c.offsetWidth>b.left)top=Math.max(top,b.end+23*u);
     }
     c.style.top=top+'px';bottom=Math.max(bottom,top+c.offsetHeight);
     boxes.push({left:c.offsetLeft,right:c.offsetLeft+c.offsetWidth,end:top+c.offsetHeight});
    });
    y=bottom+70*u;
   }
   if(desktop&&foot){foot.style.top=y+'px';page.style.height=(y+foot.offsetHeight+36*u)+'px'}
   return;
  }
  if(home&&desktop){
   const u=page.getBoundingClientRect().width/1440, placed=[];
   const boxes=cards.map(c=>[c.offsetLeft,c.offsetTop,c.offsetWidth,c.offsetHeight]);
   let floor=0;
   boxes.forEach(([l,t,w,h],i)=>{
    const prev=placed.filter(b=>b.l<l+w+18*u&&b.r>l-18*u);
    if(prev.length){
     const y=Math.max(...prev.map(b=>b.y));
     t=Math.max(y+39*u,Math.min(t,y+125*u));
    }
    cards[i].style.top=t+'px';placed.push({l,r:l+w,y:t+h});floor=Math.max(floor,t+h);
   });
   if(foot&&floor){
    const y=floor+85*u;foot.style.top=y+'px';page.style.height=(y+foot.offsetHeight+32*u)+'px';
   }
  }else if(grid&&cards.length){
   const css=getComputedStyle(grid),cols=css.gridTemplateColumns.split(' ').length;
   if(home){
    for(const c of cards){
     const img=c.querySelector('img'),r=Number(img.getAttribute('height'))/Number(img.getAttribute('width'));
     if(r>1.75){
      c.style.width='min(100%, '+Math.round(Math.max(520,Math.min(760,innerHeight*.85))/r)+'px)';
      c.style.justifySelf='center';
     }
    }
   }
   if(cols<2)return;
   const gap=parseFloat(css.rowGap)||36,ends=Array(cols).fill(0);
   const heights=cards.map(c=>c.getBoundingClientRect().height);
   cards.forEach((c,i)=>{
    let k=i%cols;
    if(i>=cols&&(archive||ends[k]-Math.min(...ends)>150))k=ends.indexOf(Math.min(...ends));
    c.style.gridArea='1 / '+(k+1)+' / 2 / '+(k+2);
    c.style.top=ends[k]+'px';ends[k]+=heights[i]+gap;
   });
   grid.style.height=Math.max(0,Math.max(...ends)-gap)+'px';
  }
 }
 window.studioMeasure=place;const watcher=new ResizeObserver(place);
 cards.forEach(c=>watcher.observe(c));window.addEventListener('resize',place);
 stopStudio=()=>{watcher.disconnect();window.removeEventListener('resize',place)};
 place();
}
/* studio05-end */
function render(){
 clearTimeout(navTimer);navTimer=0;
 let path;
 try{path=decodeURIComponent(location.hash.replace(/^#\/?/,'')).split('?')[0].replace(/\/$/,'')}catch{path=''}
 const parts=path.split('/'),slug=parts[0]==='work'?parts[1]:null;
 const extra=parts[2]==='video'&&/^\d+$/.test(parts[3])&&P[slug]?.extras?.[Number(parts[3])]?.video?Number(parts[3]):null;
 const requestedGroup=new URLSearchParams(location.hash.split('?')[1]||'').get('collection')||'';
 const detailGroup=slug&&P[slug]?groupFor(slug,extra!==null?'identity':requestedGroup):'';
 const archive=archiveRoute(path),archiveKey=archive?.group||'';
 let route=slug&&P[slug]?'work':archive?'archive':['commercial','personal','about','contact'].includes(path)?path:'home';
 const key=route==='work'?path+'?collection='+detailGroup:route==='archive'?path:route;
 if(active===key){main.querySelector('.page')?.classList.remove('is-leaving');main.querySelector('.is-selecting')?.classList.remove('is-selecting');pendingRestore=false;return;}
 const prev=active;
 // The one-shot overlay is coordinated with real layout, after rendering.
 if(prev||route!=='home')finishOpening();
 if(route==='work'&&galleryContext&&!galleryContext.order.includes(slug))galleryContext=null;
 if(isGallery(prev))galleryScroll.set(prev,window.scrollY);
 const returnTo=galleryContext?.key===key, restore=pendingRestore||returnTo;
 const restoreY=restore?(returnTo?galleryContext.scroll:galleryScroll.get(key)||0):0;
 const focusSlug=returnTo?galleryContext.slug:'';
 pendingRestore=false;
 if(dlg.open)dlg.close();
 active=key;
 main.querySelectorAll('video').forEach(v=>v.pause());
 const page=route==='work'?details(slug,detailGroup,extra):route==='archive'?archivePage(archive.cat,archiveKey):route==='about'?about():route==='contact'?contact():landing(route);
 resetGalleryLoads();main.innerHTML=page;studioLayout();observeGallery();
 const themeName=route==='work'?(detailThemes[slug]||P[slug].category):route==='archive'?archive.cat:route;
 const theme=setTheme(themeName);
 cloudFor(route==='archive'?archive.cat:route,slug|| (route==='archive'?archiveKey:null),theme);
 const nav=route==='work'?P[slug].category:route==='archive'?archive.cat:route;
 document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===nav)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=(route==='home'?'':route==='work'?P[slug].title+(extra!==null?' — '+P[slug].extras[extra].title:'')+' — ':route==='archive'?groupShort[archiveKey]+' — ':route[0].toUpperCase()+route.slice(1)+' — ')+'Pouya Mehrzi';
 if(prev){
  window.scrollTo(0,restoreY);
  if(focusSlug){const a=main.querySelector('[data-card="'+CSS.escape(focusSlug)+'"]');(a||main).focus({preventScroll:true})}else main.focus({preventScroll:true});
 }
 if(route!=='work')galleryContext=null;
 emit('navigate',{route,slug,theme:themeName});
 if(!prev&&route==='home')startOpening();
 requestAnimationFrame(()=>{resolveCorners();requestAnimationFrame(resolveCorners)});
}
// Shared-element opening: clone the exact laid-out identity, centre it, then
// travel to the real on-page position. No change to the normal sidebar layout.
let openingActive=false,openingStarted=false,openingSettling=false,openingViewport=null;
// Safari macOS desktop only: retain the already-rendered final intro layer
// while the actual sticky sidebar is in the same position. No transform reset,
// double opacity fade, or replacement of the shaped text at animationend.
function useSafariStableOpening(){
 const ua=navigator.userAgent;
 return /Macintosh/.test(ua)&&/Version\/[\d.]+.*Safari\//.test(ua)&&!/(Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS)/.test(ua)&&matchMedia('(min-width:1051px)').matches;
}
function finishOpening(){
 openingActive=false;openingSettling=false;openingViewport=null;
 document.documentElement?.classList.remove('initial-home','opening-owned','opening-running','opening-settling','opening-safari-stable','opening-safari-layer');
 const overlay=$('#opening');if(overlay){overlay.classList.remove('is-running','is-settling');overlay.replaceChildren?.();}
}
// Freeze the travel at its exact final transform, reveal the real identity
// beneath it, and crossfade for a few frames before destroying the clone.
// This avoids Safari's compositor snapping at animationend / layer removal.
function settleOpening(){
 if(!openingActive||openingSettling)return;
 openingSettling=true;
 const root=document.documentElement,overlay=$('#opening');
 const brand=overlay?.querySelector('.opening-brand');
 if(!brand||reduced.matches){finishOpening();return}
 if(root.classList.contains('opening-safari-layer')){
  // Retain the exact last frame; the real sidebar remains the interactive
  // and accessible target. The retained layer is discarded on navigation,
  // resizing or name focus, never on the last animation frame.
  root.classList.add('opening-safari-stable');
  root.classList.remove('initial-home','opening-owned','opening-running');
  openingActive=false;openingSettling=false;openingViewport=null;
  return;
 }
 brand.style.transform='none';
 brand.style.animation='none';
 // Keep the final glyphs and sidebar layout in place through the handoff.
 root.classList.add('opening-settling');
 overlay.classList.add('is-settling');
 setTimeout(()=>{if(openingActive&&openingSettling)finishOpening()},200);
}
function startOpening(){
 if(openingStarted)return;
 openingStarted=true;
 const root=document.documentElement,overlay=$('#opening');
 if(!root||!overlay||reduced.matches){finishOpening();return}
 openingActive=true;root.classList.add('initial-home','opening-owned');
 if(useSafariStableOpening())root.classList.add('opening-safari-layer');
 const show=()=>{
  if(!openingActive||active!=='home')return;
  try{
   nameFit();
   const name=$('.sidebar-inner .name'),discipline=$('.sidebar-inner .discipline'),corner=$('.sidebar-inner .name-corner');
   const a=name.getBoundingClientRect(),b=discipline.getBoundingClientRect(),c=corner.getBoundingClientRect();
   const x=Math.min(a.left,b.left,c.left),y=Math.min(a.top,b.top,c.top);
   const width=Math.max(a.right,b.right,c.right)-x,height=Math.max(a.bottom,b.bottom,c.bottom)-y;
   if(width<=0||height<=0)throw Error('Opening layout unavailable');
   const vw=document.documentElement.clientWidth,vh=window.innerHeight;
   openingViewport={width:vw,height:vh};
   const scale=Math.min(vw>760?1.5:1.12,(vw-48)/width,(vh-48)/height);
   const unit=matchMedia('(max-width:1050px)').matches?1:shell.getBoundingClientRect().width/1440;
   overlay.style.setProperty('--u',unit+'px');
   const brand=document.createElement('div');brand.className='opening-brand';
   Object.assign(brand.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
   brand.style.setProperty('--opening-x',((vw-width*scale)/2-x)+'px');
   brand.style.setProperty('--opening-y',((vh-height*scale)/2-y)+'px');
   brand.style.setProperty('--opening-scale',String(scale));
   const clone=(element,rect)=>{
    const node=element.cloneNode(true);node.removeAttribute('href');node.removeAttribute('aria-label');node.tabIndex=-1;
    Object.assign(node.style,{position:'absolute',left:(rect.left-x)+'px',top:(rect.top-y)+'px',margin:'0',width:rect.width+'px'});
    brand.append(node);return node;
   };
   const nameClone=clone(name,a);clone(discipline,b);
   // Interleave the two rows: letters gather from different directions, using
   // the original text's actual glyph positions (including fitted spacing).
   const sequences=[[.24,.45,.65,.34,.57],[.39,.19,.55,.75,.30,.49]];
   const vectors=[[.36,.13,-3],[-.25,-.17,2],[-.46,.10,-2],[.25,-.22,3],[.40,.18,-3],[-.32,.23,2],[.35,-.18,-2],[-.22,-.22,3],[.45,.08,-3],[-.38,.13,2],[.22,.21,-2]];
   ['.name-first','.name-last'].forEach((selector,row)=>{
    const original=name.querySelector(selector),line=nameClone.querySelector(selector);
    const source=original.firstChild,lineRect=original.getBoundingClientRect(),range=document.createRange();
    const text=source.textContent;
    // WebKit shaped a standalone letter slightly differently from the same
    // letter in its word. Slice identical, fully shaped words instead of
    // changing their typography at the moment the letters finish gathering.
    const sliced=root.classList.contains('opening-safari-layer');
    const bounds=Array.from(text,(_,i)=>{
     range.setStart(source,i);range.setEnd(source,i+1);
     const rect=range.getBoundingClientRect();
     return {left:rect.left-lineRect.left,right:rect.right-lineRect.left};
    });
    const solid=document.createElement('span');solid.className='opening-original';solid.textContent=text;
    line.replaceChildren(solid);line.classList.add('opening-word');
    if(sliced){line.classList.add('opening-sliced');line.style.width=lineRect.width+'px'}
    Array.from(text).forEach((ch,i)=>{
     range.setStart(source,i);range.setEnd(source,i+1);
     const glyph=document.createElement('span'),v=vectors[(row?5:0)+i];
     glyph.className='opening-glyph';glyph.textContent=ch;
     glyph.style.left=(range.getBoundingClientRect().left-lineRect.left)+'px';
     if(sliced){
      // Contiguous non-overlapping slices cover the word, including outer
      // overhang. Each slice has identical shaping, size, baseline and
      // letter spacing. Only the clipped fragment is independently animated.
      const left=i===0?-4:(bounds[i-1].right+bounds[i].left)/2;
      const right=i===bounds.length-1?lineRect.width+4:(bounds[i].right+bounds[i+1].left)/2;
      glyph.classList.add('opening-slice');
      glyph.textContent=text;
      Object.assign(glyph.style,{
       left:'0px',width:lineRect.width+'px',height:lineRect.height+'px',
       clipPath:'inset(-0.5em '+(lineRect.width-right)+'px -0.5em '+left+'px)',
       transformOrigin:((left+right)/2)+'px 50%'
      });
     }
     glyph.style.setProperty('--glyph-x',v[0]+'em');glyph.style.setProperty('--glyph-y',v[1]+'em');
     glyph.style.setProperty('--glyph-r',v[2]+'deg');glyph.style.setProperty('--glyph-delay',sequences[row][i]+'s');
     line.append(glyph);
    });
   });
   overlay.replaceChildren(brand);
   brand.addEventListener('animationend',e=>{if(e.target===brand&&e.animationName==='opening-travel')settleOpening()});
   // Wait for an actual paint before starting the clock (avoids the preview jump).
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(openingActive){overlay.classList.add('is-running');root.classList.add('opening-running');setTimeout(()=>{if(openingActive)settleOpening()},4700)}
   }));
  }catch(err){console.warn('Opening skipped:',err);finishOpening()}
 };
 Promise.race([document.fonts?.ready||Promise.resolve(),new Promise(resolve=>setTimeout(resolve,850))]).then(show);
}
$('#opening')?.addEventListener('click',()=>{if(openingActive)finishOpening()});
window.addEventListener('resize',()=>{
 if(document.documentElement.classList.contains('opening-safari-stable'))finishOpening();
 // Mobile browser chrome and Safari may emit small viewport changes during
 // an animation; ignore those instead of abruptly ending the intro.
 if(openingActive&&openingViewport&&(Math.abs(document.documentElement.clientWidth-openingViewport.width)>6||Math.abs(window.innerHeight-openingViewport.height)>120))finishOpening();
});
window.addEventListener('wheel',()=>{if(openingActive)finishOpening()},{passive:true});
document.addEventListener('focusin',e=>{if(document.documentElement.classList.contains('opening-safari-stable')&&e.target.closest?.('.sidebar-inner .name'))finishOpening()});
document.addEventListener('keydown',e=>{if(openingActive&&(e.key==='Escape'||e.key==='Tab'))finishOpening()});
reduced.addEventListener?.('change',e=>{if(e.matches)finishOpening()});
function nameFit(){
 const a=$('.sidebar-inner .name-first'),b=a?.nextElementSibling;if(!a||!b)return;
 a.style.letterSpacing='0px';a.style.letterSpacing=((b.getBoundingClientRect().width-a.getBoundingClientRect().width)/5)+'px';
}
document.fonts?.ready.then(()=>{nameFit();resolveCorners()});
let cloudResizeFrame=0;
window.addEventListener('resize',()=>{
 nameFit();resolveCorners();
 if(cloudResizeFrame)return;
 cloudResizeFrame=requestAnimationFrame(()=>{
  cloudResizeFrame=0;
  if(!cloudLayout)return;
  const b=shell.getBoundingClientRect(),h=Math.max(b.height||0,window.innerHeight||0);
  if((b.width<=760||cloudLayout.mobile)&&(Math.abs(b.width-cloudLayout.width)>5||Math.abs(h-cloudLayout.docHeight)>100)){
   const {route,slug,theme}=cloudLayout;cloudFor(route,slug,theme);
  }
 });
});
window.addEventListener('hashchange',()=>{render();internalNavigation=false});
window.addEventListener('popstate',()=>{if(!internalNavigation)pendingRestore=true;render()});
document.addEventListener('click',e=>{
 const loopButton=e.target.closest('[data-loop]');
 if(loopButton){const v=loopButton.closest('.video-player').querySelector('video');v.loop=!v.loop;loopButton.setAttribute('aria-pressed',String(v.loop));return;}
 const trigger=e.target.closest('[data-zoom]');
 if(trigger){
  openImageViewer(trigger);return;
 }
 if(e.target.closest('.skip-link')){e.preventDefault();main.focus();main.scrollIntoView();return}
 const jump=e.target.closest('[data-jump]');
 if(jump){const target=document.getElementById('group-'+jump.dataset.jump);target?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});return}
 const control=e.target.closest('a,button'),href=control?.getAttribute('href');
 // Touch has no hover state. Reuse the approved restrained tremor on taps;
 // native navigation remains intact and the persistent sidebar keeps animating.
 if(control?.matches('.primary-nav a')&&matchMedia('(hover: none), (pointer: coarse)').matches&&!reduced.matches){
  control.classList.remove('nav-tapped');
  void control.offsetWidth;
  control.classList.add('nav-tapped');
  clearTimeout(navTapTimers.get(control));
  navTapTimers.set(control,setTimeout(()=>{control.classList.remove('nav-tapped');navTapTimers.delete(control)},420));
 }

 if(control)emit('interaction',{target:href||''});
 if(!href?.startsWith('#/')||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(href===location.hash||(href==='#/'&&active==='home')){
  e.preventDefault();window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});return;
 }
 if(control.classList.contains('project-card')&&isGallery(active))galleryContext=getContext(control);
 else if(control.hasAttribute('data-gallery-return'))pendingRestore=true;
 else if(!control.classList.contains('work-step'))galleryContext=null;
 internalNavigation=true;
 if(reduced.matches)return;
 e.preventDefault();
 if(navTimer)clearTimeout(navTimer);
 main.querySelector('.is-selecting')?.classList.remove('is-selecting');
 if(control.classList.contains('project-card'))control.classList.add('is-selecting');
 main.querySelector('.page')?.classList.add('is-leaving');
 navTimer=setTimeout(()=>{navTimer=0;location.hash=href},150);
});
const qualitySwaps=new WeakMap(), videoWatch=new WeakMap();
function switchQuality(v,select){
 const previous=qualitySwaps.get(v);
 const state=previous?.state||{time:v.currentTime,playing:!v.paused,rate:v.playbackRate};
 if(previous)v.removeEventListener('loadedmetadata',previous.restore);
 const restore=()=>{
  qualitySwaps.delete(v);v.playbackRate=Number(v.closest('.video-player').querySelector('[data-speed]').value);
  try{v.currentTime=Math.min(state.time,v.duration||state.time)}catch{}
  if(state.playing)v.play().catch(()=>{});
 };
 qualitySwaps.set(v,{state,restore});
 v.addEventListener('loadedmetadata',restore,{once:true});v.src=asset(select.value);v.load();
}
function videoNote(v,msg){
 const p=v.closest('.video-player')?.querySelector('.video-network-note');
 if(p){p.textContent=msg;p.hidden=!msg;}
}
function stopVideoWatch(v){clearTimeout(videoWatch.get(v));videoWatch.delete(v);}
function watchVideo(v){
 if(v.paused||videoWatch.has(v))return;
 const time=v.currentTime;
 const timer=setTimeout(()=>{
  videoWatch.delete(v);
  if(!v.isConnected||v.paused||v.currentTime>time+.2)return;
  noteSlow();
  const select=v.closest('.video-player')?.querySelector('[data-quality]');
  if(select&&!select.dataset.manual&&select.selectedIndex===0){
   select.selectedIndex=1;videoNote(v,'Slow connection — switched to Data saver.');
   switchQuality(v,select);
  }else videoNote(v,'Slow connection — try again or choose Data saver.');
 },10000);
 videoWatch.set(v,timer);
}
main.addEventListener('change',e=>{
 const select=e.target;if(!select.matches('[data-quality],[data-speed]'))return;
 const v=select.closest('.video-player').querySelector('video');
 if(select.matches('[data-speed]')){v.playbackRate=Number(select.value);return;}
 stopVideoWatch(v);select.dataset.manual='true';videoNote(v,'');switchQuality(v,select);
});
for(const event of ['play','waiting','stalled'])main.addEventListener(event,e=>{if(e.target instanceof HTMLVideoElement)watchVideo(e.target)},true);
for(const event of ['playing','pause','ended','timeupdate'])main.addEventListener(event,e=>{
 const v=e.target;if(!(v instanceof HTMLVideoElement))return;
 if(event==='timeupdate'&&v.readyState<3)return;
 stopVideoWatch(v);
 if(event==='playing')videoNote(v,'');
},true);
main.addEventListener('error',e=>{
 const v=e.target;if(!(v instanceof HTMLVideoElement))return;
 stopVideoWatch(v);noteSlow();videoNote(v,'Video could not load. Try Data saver or reload this page.');
},true);
const dlg=$('#lightbox'),viewerStage=dlg.querySelector('.lightbox-stage'),viewerImage=viewerStage.querySelector('img');
const viewerPrev=dlg.querySelector('.lightbox-prev'),viewerNext=dlg.querySelector('.lightbox-next'),viewerZoom=dlg.querySelector('.zoom-toggle');
let viewerEntries=[],viewerIndex=0,swipeStart=null,suppressViewerClickUntil=0;
const viewerStatus=viewerStage.querySelector('.lightbox-status'),viewerMessage=viewerStatus.querySelector('span'),viewerRetry=viewerStatus.querySelector('button');
let viewerLoad=null,viewerSmall=null,viewerTimer=0,viewerFallbackTimer=0,viewerCurrent='';
let viewerRequest=0,prefetchTimer=0,prefetchImage=null,prefetchURL='',upgradeTimer=0,upgradeImage=null;
const prefetchSeen=new Set();
function slowConnection(){
 const c=navigator.connection;
 return navigator.onLine===false||Date.now()<slowUntil||!!(c?.saveData||['slow-2g','2g','3g'].includes(c?.effectiveType));
}
function viewerPreview(entry){return asset(entry.preview||entry.src);}
function cancelViewerPrefetch(){
 clearTimeout(prefetchTimer);prefetchTimer=0;
 if(prefetchImage){prefetchImage.onload=prefetchImage.onerror=null;prefetchImage.removeAttribute('src');prefetchImage=null;}
 prefetchURL='';
}
function queueViewerPrefetch(){
 if(!dlg.open||slowConnection()||dlg.classList.contains('natural'))return;
 const next=viewerEntries[viewerIndex+1];if(!next)return;
 const url=viewerPreview(next);
 if(prefetchSeen.has(url)||prefetchURL===url)return;
 cancelViewerPrefetch();
 prefetchTimer=setTimeout(()=>{
  if(!dlg.open||slowConnection()||viewerStage.classList.contains('is-loading'))return;
  const img=new Image();prefetchImage=img;prefetchURL=url;
  img.fetchPriority='low';img.decoding='async';
  img.onload=()=>{prefetchSeen.add(url);if(prefetchImage===img){prefetchImage=null;prefetchURL='';}};
  img.onerror=()=>{if(prefetchImage===img){prefetchImage=null;prefetchURL='';}};
  img.src=url;
 },180);
}
function cancelViewerUpgrade(){
 clearTimeout(upgradeTimer);upgradeTimer=0;
 if(upgradeImage){upgradeImage.onload=upgradeImage.onerror=null;upgradeImage.removeAttribute('src');upgradeImage=null;}
}
function queueViewerUpgrade(request){
 const entry=viewerEntries[viewerIndex];
 if(!entry||!dlg.open||slowConnection()||dlg.classList.contains('natural')||entry.preview===entry.src||!entry.preview)return;
 const full=asset(entry.src), rect=viewerImage.getBoundingClientRect();
 if(viewerImage.src===new URL(full,document.baseURI).href)return;
 const dpr=window.devicePixelRatio||1;
 if(rect.width*dpr<=viewerImage.naturalWidth*1.2&&rect.height*dpr<=viewerImage.naturalHeight*1.2)return;
 clearTimeout(upgradeTimer);
 upgradeTimer=setTimeout(()=>{
  if(request!==viewerRequest||!dlg.open||document.hidden||slowConnection())return;
  const img=new Image();upgradeImage=img;img.fetchPriority='low';img.decoding='async';
  img.onload=()=>{
   if(request!==viewerRequest||!dlg.open||upgradeImage!==img)return;
   upgradeImage=null;viewerImage.onload=viewerImage.onerror=null;
   viewerImage.src=full; // the already downloaded file replaces the preview without an interruption
  };
  img.onerror=()=>{if(upgradeImage===img)upgradeImage=null;};
  img.src=full;
 },1500);
}
function cancelViewerLoad(){
 clearTimeout(viewerTimer);clearTimeout(viewerFallbackTimer);
 for(const img of [viewerLoad,viewerSmall])if(img){img.onload=img.onerror=null;img.removeAttribute('src');}
 viewerLoad=viewerSmall=null;
}
function viewerNotice(message,retry=false){
 viewerMessage.textContent=message;viewerRetry.hidden=!retry;viewerStatus.hidden=!message;
}
function setViewerSource(url,retry=false){
 cancelViewerUpgrade();cancelViewerLoad();
 const request=++viewerRequest,entry=viewerEntries[viewerIndex];
 const resolved=new URL(url,document.baseURI).href;
 const identity=entry?.src||url, same=viewerCurrent===identity;
 const visible=same&&viewerImage.complete&&viewerImage.naturalWidth>0;
 viewerCurrent=identity;
 if(viewerImage.src===resolved&&visible&&!retry){
  viewerStage.classList.remove('is-loading');viewerNotice('');queueViewerPrefetch();queueViewerUpgrade(request);return;
 }
 if(!visible){viewerImage.removeAttribute('src');viewerStage.classList.add('is-loading');}
 viewerNotice('Loading image…');
 const alive=()=>request===viewerRequest&&dlg.open;
 let settled=false, fallbackShown=visible;
 const small=tinyFor(entry?.preview||entry?.src);
 function display(src){
  viewerImage.src=src;viewerStage.classList.remove('is-loading');
 }
 function showSmall(){
  if(!alive()||settled||fallbackShown||!small||viewerSmall)return;
  const img=new Image();viewerSmall=img;img.decoding='async';img.fetchPriority='high';
  img.onload=()=>{if(!alive()||settled)return;fallbackShown=true;display(img.src);viewerNotice('Loading higher resolution…');};
  img.onerror=()=>{};img.src=small;
 }
 function loaded(){
  if(!alive()||settled)return;settled=true;
  const src=viewerLoad.src;cancelViewerLoad();display(src);viewerNotice('');
  queueViewerPrefetch();if(!retry)queueViewerUpgrade(request);
 }
 function failed(){
  if(!alive()||settled)return;
  noteSlow();clearTimeout(viewerTimer);clearTimeout(viewerFallbackTimer);
  if(viewerLoad){viewerLoad.onload=viewerLoad.onerror=null;viewerLoad.removeAttribute('src');viewerLoad=null;}
  if(!fallbackShown)showSmall();
  viewerNotice(navigator.onLine===false?'You are offline.':'Connection interrupted. Try again.',true);
  // A bounded fallback request may still complete; keep Retry available.
  if(viewerSmall){
   const img=viewerSmall;img.onload=()=>{if(!alive())return;fallbackShown=true;display(img.src);viewerNotice('Preview shown. Retry for higher resolution.',true);};
  }
 }
 const begin=()=>{
  if(!alive())return;
  const img=new Image();viewerLoad=img;img.decoding='async';img.fetchPriority='high';
  img.onload=loaded;img.onerror=failed;img.src=retry?retryURL(url):url;
  viewerTimer=setTimeout(failed,12000);
 };
 if(small&&!visible){if(slowConnection())showSmall();else viewerFallbackTimer=setTimeout(()=>{noteSlow();showSmall();},1500);}
 begin();
}
viewerRetry.addEventListener('click',()=>{
 const entry=viewerEntries[viewerIndex];if(!entry||!dlg.open)return;
 setViewerSource(dlg.classList.contains('natural')?asset(entry.src):viewerPreview(entry),true);
});
function setViewerZoom(natural,load=true){
 dlg.classList.toggle('natural',natural);
 viewerZoom.textContent=natural?'Fit':'100%';
 viewerZoom.setAttribute('aria-pressed',String(natural));
 if(!natural){dlg.scrollTop=0;dlg.scrollLeft=0;}
 const entry=viewerEntries[viewerIndex];
 if(load&&dlg.open&&entry){
  cancelViewerPrefetch();
  const full=asset(entry.src), alreadyFull=viewerImage.src===new URL(full,document.baseURI).href&&viewerImage.complete&&viewerImage.naturalWidth;
  setViewerSource(natural||alreadyFull?full:viewerPreview(entry));
 }
}
function showViewerImage(preferred=null){
 const entry=viewerEntries[viewerIndex];if(!entry)return;
 setViewerZoom(false,false);
 viewerImage.alt=entry.title;
 const target=preferred||viewerPreview(entry);
 if(prefetchURL!==target)cancelViewerPrefetch();
 setViewerSource(target);
 dlg.querySelector('.lightbox-title').textContent=entry.title;
 const hasNav=viewerEntries.length>1;
 dlg.classList.toggle('has-image-nav',hasNav);
 viewerPrev.hidden=viewerNext.hidden=!hasNav;
 viewerPrev.setAttribute('aria-disabled',String(viewerIndex===0));
 viewerNext.setAttribute('aria-disabled',String(viewerIndex===viewerEntries.length-1));
}
function openImageViewer(trigger){
 const detail=trigger.closest('.detail-page'),slug=detail?.dataset.workSlug||'',group=detail?.dataset.collection||'';
 ({entries:viewerEntries,index:viewerIndex}=detailImageSelection(group,slug,trigger.dataset.zoom,trigger.dataset.alt));
 swipeStart=null;suppressViewerClickUntil=0;
 const source=trigger.querySelector('img'),entry=viewerEntries[viewerIndex];
 const full=entry?asset(entry.src):'';
 const ready=source?.complete&&source.naturalWidth&&full&&source.currentSrc===new URL(full,document.baseURI).href;
 dlg.showModal();showViewerImage(ready?full:null);
 dlg.querySelector('.close').focus({preventScroll:true});
}
function stepViewer(dir){
 if(!dlg.open)return false;
 const next=viewerIndex+dir;
 if(next<0||next>=viewerEntries.length)return false;
 viewerIndex=next;showViewerImage();return true;
}
viewerPrev.addEventListener('click',()=>stepViewer(-1));
viewerNext.addEventListener('click',()=>stepViewer(1));
dlg.querySelector('.close').addEventListener('click',()=>dlg.close());
viewerZoom.addEventListener('click',()=>setViewerZoom(!dlg.classList.contains('natural')));
dlg.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||dlg.classList.contains('natural'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepViewer(e.key==='ArrowLeft'?-1:1);}
});
viewerStage.addEventListener('touchstart',e=>{
 swipeStart=e.touches.length===1&&!dlg.classList.contains('natural')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;
},{passive:true});
viewerStage.addEventListener('touchmove',e=>{if(e.touches.length!==1)swipeStart=null;},{passive:true});
viewerStage.addEventListener('touchend',e=>{
 const start=swipeStart;swipeStart=null;
 if(!start||e.touches.length||e.changedTouches.length!==1||dlg.classList.contains('natural'))return;
 const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
 if(Math.abs(dx)>=55&&Math.abs(dx)>Math.abs(dy)*1.4&&stepViewer(dx<0?1:-1))suppressViewerClickUntil=performance.now()+450;
},{passive:true});
viewerStage.addEventListener('touchcancel',()=>{swipeStart=null;},{passive:true});
dlg.addEventListener('click',e=>{
 if(performance.now()<suppressViewerClickUntil)return;
 if(e.target===dlg||e.target===viewerStage)dlg.close();
});
dlg.addEventListener('close',()=>{
 if(dlg.open)return;
 setViewerZoom(false,false);dlg.classList.remove('has-image-nav');
 cancelViewerPrefetch();cancelViewerUpgrade();cancelViewerLoad();++viewerRequest;viewerCurrent='';viewerImage.onload=viewerImage.onerror=null;viewerNotice('');viewerStage.classList.remove('is-loading');
 viewerImage.removeAttribute('src');viewerEntries=[];viewerIndex=0;swipeStart=null;
 viewerPrev.hidden=viewerNext.hidden=true;
});
main.addEventListener('play',e=>{if(e.target instanceof HTMLVideoElement){main.querySelectorAll('video').forEach(v=>{if(v!==e.target)v.pause()});emit('video-play')}},true);
main.addEventListener('pause',e=>{if(e.target instanceof HTMLVideoElement)emit('video-pause')},true);
main.addEventListener('ended',()=>emit('video-pause'),true);
render();
})();
