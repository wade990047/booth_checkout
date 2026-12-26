function eventArtwork(e){
 const key=e.info?.banner;
 return key?`<img class="event-cover" alt="" data-banner="${esc(key)}">`:
  `<span class="event-cover market-print" aria-hidden="true"><span>${esc(e.start.slice(0,7).replace('-',' / '))}</span></span>`;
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
