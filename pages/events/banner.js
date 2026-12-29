function eventArtwork(e){
 const key=e.info?.banner;
 return key?`<img class="event-cover" alt="" data-banner="${esc(key)}">`:
  `<span class="event-cover market-print" aria-hidden="true">${defaultMarketArtwork()}<span>${esc(e.start.slice(0,7).replace('-',' / '))}</span></span>`;
}
function eventFieldsHTML(info={}){
 return uiTemplate`<div class="event-dates">
  <label>活動地點<input name="venue" maxlength="100" value="${esc(info.venue)}"></label>
  <label>攤位編號<input name="booth" maxlength="40" value="${esc(info.booth)}"></label>
 </div>
 <label>活動備註<textarea name="note" rows="2" maxlength="600">${esc(info.note)}</textarea></label>
 <fieldset class="banner-editor"><legend>活動橫幅</legend>
 <label>選擇圖片或拖曳至此<input name="coverFile" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <p class="sub">JPG / PNG / WebP · 1500 × 500 px</p>
 <canvas width="600" height="200" hidden></canvas>
 <div class="banner-sliders" hidden>
 <label>縮放<input name="scale" type="range" min="1" max="4" value="1" step=".01"></label>
 <label>水平位置<input name="posX" type="range" value="50"></label>
 <label>垂直位置<input name="posY" type="range" value="50"></label>
 <button type="button" id="removeCover">移除橫幅</button></div>
 <p role="alert" id="coverError"></p></fieldset>`;
}
function setupBanner(form,initialKey){
 const {coverFile,scale,posX,posY}=form.elements;
 const canvas=form.querySelector('canvas'),zone=form.querySelector('.banner-editor');
 const error=form.querySelector('#coverError'),sliders=form.querySelector('.banner-sliders');
 let key=initialKey,image,changed=false,revision=0,busy=false;
 function draw(target){
  const w=Math.min(image.width,image.height*3)/Number(scale.value),h=w/3;
  const ctx=target.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,target.width,target.height);
  ctx.drawImage(image,(image.width-w)*posX.value/100,(image.height-h)*posY.value/100,w,h,0,0,target.width,target.height);
 }
 async function load(file){
  const ticket=++revision;
  let url;
  busy=true;error.textContent='';
  try{
   if(file&&!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
   const incoming=new Image();
   const src=file?(url=URL.createObjectURL(file)):await getBanner(key);
   if(!src)throw Error();
   incoming.src=src;await incoming.decode();
   if(ticket!==revision)return;
   image=incoming;changed=!!file;
   scale.value=1;posX.value=posY.value=50;
   draw(canvas);canvas.hidden=sliders.hidden=false;
  }catch{
   if(ticket===revision){
    error.textContent=ui('圖片無法讀取');
    if(key&&!image){sliders.hidden=false;sliders.querySelectorAll('label').forEach(l=>l.hidden=true)}
   }
  }finally{
   if(url)URL.revokeObjectURL(url);
   if(ticket===revision){busy=false;if(image)sliders.querySelectorAll('label').forEach(l=>l.hidden=false)}
  }
 }
 if(key)load();
 coverFile.onchange=()=>{if(coverFile.files.length)load(coverFile.files[0])};
 zone.ondragover=e=>e.preventDefault();
 zone.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files.length)load(e.dataTransfer.files[0])};
 for(const control of [scale,posX,posY])control.oninput=()=>{changed=true;draw(canvas)};
 form.querySelector('#removeCover').onclick=()=>{
  revision++;busy=false;key=image=null;changed=false;
  canvas.hidden=sliders.hidden=true;coverFile.value='';error.textContent='';
 };
 return (info,assets)=>{
  if(busy)throw Error('圖片處理中，請稍候');
  if(!changed){if(key)info.banner=key;return}
  const result=document.createElement('canvas');
  result.width=1500;result.height=500;draw(result);
  for(const quality of [.86,.75,.6,.46,.32,.2]){
   const src=result.toDataURL('image/webp',quality);
   if(src.startsWith('data:image/webp;base64,')&&src.length<=270000){
    info.banner=uid();assets.set(info.banner,src);return;
   }
  }
  throw Error('圖片過大，請更換圖片');
 };
}

// Inline artwork inherits the current palette. Uploaded covers keep their colors.
function defaultMarketArtwork(){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 470" fill="var(--design-awningLight)" stroke="var(--design-text)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <g id="event-star" fill="var(--design-highlight)" stroke-width="2.5"><path d="M0-17Q2-2 14 0Q2 2 0 17Q-2 2-14 0Q-2-2 0-17Z"/></g>
    <path id="event-stripe" d="M0 0H48L54 66V77a27 27 0 0 1-54 0V66Z"/>
    <g id="event-coin" fill="var(--design-highlight)" stroke-width="3"><rect width="46" height="13" rx="6"/><path d="M9 5v4m7-4v4"/></g>
  </defs>
  <ellipse cx="309" cy="426" rx="274" ry="19" fill="var(--design-panel)" stroke="none"/>
  <path fill="var(--design-surface)" stroke="none" d="M92 359V121H527V359Z"/>
  <g fill="#eac49b"><rect x="83" y="105" width="17" height="290" rx="4"/><rect x="520" y="105" width="17" height="290" rx="4"/></g>
  <path d="M100 131Q280 239 520 132" fill="none" stroke-width="3"/>
  <path fill="var(--design-highlight)" d="M133 149l39 14-29 26Z M418 163l40-10-10 39Z"/>
  <path fill="#f3a88b" d="M192 169l43 8-27 31Z M355 177l41-8-13 38Z"/>
  <!-- Scalloped cotton canopy -->
  <g transform="translate(40 35)">
    <path d="M30 0H510L540 66v11a27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0 27 27 0 0 1-54 0V66Z"/>
    <path fill="var(--design-awning)" d="M30 0h48L54 66v11a27 27 0 0 1-54 0V66ZM126 0h48l-12 66v11a27 27 0 0 1-54 0V66ZM222 0h48v77a27 27 0 0 1-54 0V66ZM318 0h48l12 66v11a27 27 0 0 1-54 0V66ZM414 0h48l24 66v11a27 27 0 0 1-54 0V66Z"/>
    <path d="M0 66h540"/>
  </g>
  <!-- Shopkeeper -->
  <path d="M246 348Q238 276 301 274Q368 270 370 348" fill="#fff8ea"/>
  <path d="M258 344l8-58 18 3 1 19h39l2-21 17-1 9 58" fill="var(--design-awning)"/>
  <path fill="#fff8ea" d="M235 223L241 164Q243 153 254 162L286 187Q304 183 325 187L357 161Q367 154 368 169L372 224C399 320 210 320 235 223Z"/>
  <path fill="#f3a88b" stroke="none" d="M247 202l3-30 23 19ZM359 201l-2-29-22 19Z"/>
  <path stroke-width="6" d="M275 232v6m59-6v6"/>
  <path fill="none" d="M291 248q6 11 13 0 7 11 13 0m-16-8h6l-3 4Z"/>
  <path d="M295 188l2 13m14-14-1 11M220 238l25 5m-24 12 23-3m141-14-23 5m22 12-21-3"/>
  <g fill="#f7bba2" stroke="none"><ellipse cx="265" cy="252" rx="10" ry="6"/><ellipse cx="343" cy="252" rx="10" ry="6"/></g>
  <rect x="81" y="353" width="458" height="72" rx="9" fill="var(--design-navActive)"/>
  <rect x="63" y="336" width="494" height="24" rx="8" fill="#efcc9f"/>
  <path d="M100 375v34m420-34v34" stroke="var(--design-awning)"/>
  <g transform="translate(112 249) rotate(-10 45 45)">
    <rect width="91" height="82" rx="4"/><path fill="var(--design-navActive)" d="M10 63V52l25-25 16 18 10-8 20 19v7Z"/><circle cx="65" cy="19" r="9" fill="var(--design-highlight)"/>
  </g>
  <path fill="#f3a88b" d="M108 313h115l-5 23H112Z"/>
  <g transform="translate(394 245)"><rect x="7" width="100" height="72" rx="10" fill="var(--design-accent)"/><rect x="19" y="12" width="76" height="36" rx="5" fill="#fff8ea"/><text x="57" y="39" font-family="monospace" font-size="25" font-weight="bold" text-anchor="middle" fill="var(--design-text)" stroke="none">$520</text><rect y="65" width="115" height="26" rx="6" fill="var(--design-navActive)"/><path d="M44 77h28"/></g>
  <use href="#event-coin" x="336" y="323"/><use href="#event-coin" x="340" y="310"/>
  <path d="M237 329c0-28 43-28 43 0 0 16-43 16-43 0Z"/>
  <g transform="translate(310 392)" fill="#fff8ea"><path d="M0 14C-52-11-10-31 0-13 10-31 52-11 0 14Z"/></g>
  <use href="#event-star" x="44" y="234"/><use href="#event-star" x="574" y="183"/><use href="#event-star" x="586" y="305"/>
  <path fill="none" d="M121 224l-13-12m30 6-3-18m344 21 9-18m8 25 15-10"/>
</svg>`;
}
