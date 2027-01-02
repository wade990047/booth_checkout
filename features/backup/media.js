// Immutable image keys keep checkout writes small. Only portable backups contain image bytes.
const exportStampKey='little-booth-last-export';
function bannerKeys(book){
 return new Set(book.events.map(e=>e.info?.banner).filter(Boolean));
}
function mediaTransaction(mode,work){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('little-booth-media',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('banners');
  req.onerror=req.onblocked=()=>reject(Error('Cannot open banner storage'));
  req.onsuccess=()=>{
   const db=req.result;
   const tx=db.transaction('banners',mode);
   tx.oncomplete=()=>{db.close();resolve(result?.result)};
   tx.onabort=()=>{db.close();reject(tx.error)};
   const result=work(tx.objectStore('banners'));
  };
 });
}
function getBanner(key){return mediaTransaction('readonly',store=>store.get(key))}
async function removeBanners(keys){
 if(!keys.length)return;
 try{await mediaTransaction('readwrite',store=>keys.forEach(key=>store.delete(key)))}
 catch{toast(ui('舊橫幅未能清理'))}
}
async function loadBannerPreviews(root){
 const cache=new Map();
 for(const img of root.querySelectorAll('img[data-banner]')){
  const key=img.dataset.banner;
  if(!cache.has(key))cache.set(key,getBanner(key).catch(()=>null));
  cache.get(key).then(src=>{
   if(!img.isConnected)return;
   if(src)img.src=src;
   else img.alt=ui('無法讀取橫幅');
  });
 }
}
// Commit references only after the asset transaction succeeds. A stale tab never wins.
async function commitMediaBook(book,assets,snapshot,stillValid=()=>true){
 const old=bannerKeys(eventBook),current=bannerKeys(book);
 try{
  if(assets.size)await mediaTransaction('readwrite',store=>assets.forEach((src,key)=>store.add(src,key)));
 }catch{toast(ui('橫幅儲存失敗，原資料已保留'));return false}
 const stale=snapshot!==storageSnapshot||!stillValid();
 if(stale||!saveBook(book)){
  if(stale)toast(ui('資料已變動，請重新確認'));
  await removeBanners([...assets.keys()]);
  return false;
 }
 void removeBanners([...old].filter(key=>!current.has(key)));
 return true;
}
async function portableBook(book){
 const ledger=packSharedBook(book);
 const keys=[...bannerKeys(book)];
 if(!keys.length)return ledger;
 const assets=await Promise.all(keys.map(async key=>{
  const src=await getBanner(key);
  if(!src)throw Error('Missing banner');
  return [key,src];
 }));
 return {format:'little-booth-backup-'+ledger[0],ledger,assets};
}
async function readPortableBook(value){
 const wrapped=['little-booth-backup-4','little-booth-backup-5'].includes(value?.format);
 if(wrapped&&value.format!=='little-booth-backup-'+value.ledger?.[0])throw Error('Invalid backup version');
 const book=readBook(wrapped?value.ledger:value);
 const keys=bannerKeys(book),assets=new Map(),refs=new Map();
 const rows=wrapped?value.assets:[];
 if(!Array.isArray(rows)||rows.length!==keys.size)throw Error('Missing images');
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==2)throw Error('Invalid banner');
  const [key,src]=row;
  if(!keys.delete(key)||typeof src!=='string'||src.length>300000||
   !/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(src))throw Error('Invalid banner');
  const image=new Image();
  image.src=src;
  await image.decode();
  if(image.naturalWidth!==1500||image.naturalHeight!==500)throw Error('Invalid image size');
  const id=uid();refs.set(key,id);assets.set(id,src);
 }
 for(const e of book.events)if(e.info?.banner)e.info.banner=refs.get(e.info.banner);
 return {book,assets};
}
const gzipLimit=64*1024*1024;
async function encodeBackupFile(payload,gzip){
 const raw=new Blob([JSON.stringify(payload)],{type:'application/json'});
 if(!gzip)return raw;
 if(raw.size>gzipLimit)throw new RangeError('gzip limit');
 const stream=raw.stream().pipeThrough(new CompressionStream('gzip'));
 return new Blob([await new Response(stream).blob()],{type:'application/gzip'});
}
async function decodeBackupFile(file){
 const header=new Uint8Array(await file.slice(0,2).arrayBuffer());
 if(header[0]!==31||header[1]!==139)return JSON.parse(await file.text());
 let bytes=0;
 const stream=file.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TransformStream({
  transform(chunk,controller){
   bytes+=chunk.byteLength;
   if(bytes>gzipLimit)throw new RangeError('gzip limit');
   controller.enqueue(chunk);
  }
 }));
 return JSON.parse(await new Response(stream).text());
}
function compressedExportButton(){
 if(typeof CompressionStream!=='function'||typeof DecompressionStream!=='function')return '';
 return '<button data-action="exportGzip">'+ui('匯出壓縮備份')+' (.json.gz)</button>';
}
async function exportData(gzip=false){
 if(bookReadFailed)return;
 const trial=previewMode,book=trial?initialBook(db):eventBook;
 try{
  const payload=await portableBook(book);
  const file=await encodeBackupFile(payload,gzip);
  if(trial!==previewMode||(!trial&&book!==eventBook))throw Error('Event changed');
  const a=document.createElement('a'),now=new Date();
  const url=URL.createObjectURL(file);
  a.href=url;
  a.download=ui('小攤日常備份-')+localDay(now)+(gzip?'.json.gz':'.json');
  a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  if(!previewMode){
   try{localStorage.setItem(exportStampKey,now.toISOString())}catch{}
   const stamp=$('#exportStamp');
   if(stamp)stamp.textContent=dateText(now);
  }
 }catch{toast(ui(gzip?'壓縮失敗或原始檔超過 64 MiB，請改匯出 JSON':'匯出失敗，請檢查橫幅與儲存空間'))}
}
function backupCount(book,key){
 return book.events.reduce((sum,e)=>sum+e.data[key].length,0);
}
function backupStatus(){
 const book=previewMode?initialBook(db):eventBook;
 let last;
 if(!previewMode)try{last=localStorage.getItem(exportStampKey)}catch{}
 const size=((previewMode?JSON.stringify(packSharedBook(book)).length:storageSnapshot?.length||0)*2/1048576).toFixed(2);
 const warning=Number(size)>=4?ui('<p class="notice">帳本較大，請先備份並留意瀏覽器儲存空間。</p>'):'';
 const facts=[['全部活動',book.events.length],['商品總數',backupCount(book,'products')],['交易總數',backupCount(book,'transactions')],['活動橫幅',bannerKeys(book).size]];
 const name=previewMode?ui('試用範例'):eventName(selectedEvent(book));
 return uiTemplate`<section class="view backup-view"><div class="backup-inner">
 <article><div class="backup-row"><h2>資料總覽</h2>
 ${previewMode?'':uiTemplate`<span>上次啟動匯出　<b id="exportStamp">${last&&Number.isFinite(Date.parse(last))?dateText(last):ui('尚無紀錄')}</b></span>`}</div>
 <div class="backup-facts">${facts.map(([label,n])=>`<div>${ui(label)}<strong>${n}</strong></div>`).join('')}</div>
 <div class="backup-row"><span>目前場次 · <b>${esc(name)}</b> · ${db.products.length} 件商品 · ${db.transactions.length} 筆交易</span><span>帳本估計用量（不含橫幅） · ${size} MiB</span></div>${warning}</article>
 <div class="backup-pair"><article class="backup-send"><h2>匯出備份</h2>
 <p>${ui(previewMode?'試用資料僅暫存於此頁，離開試用即清除。匯出僅包含範例資料。':'備份包含所有場次、圖片與共用設計。')}</p>
 <div class="backup-file"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 2h9l5 5v15H5zM14 2v6h5M9 13h6m-6 4h4"/></svg><b>${ui('小攤日常備份-')+localDay(new Date())}.json</b></div>
 <button data-action="export">匯出備份</button>${compressedExportButton()}</article>
 <article><h2>匯入備份</h2><ol class="backup-steps"><li>選擇檔案</li><li>核對內容</li><li>確認還原</li></ol>
 <div class="backup-drop"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5"/></svg>
 <button data-action="import" ${previewMode?'disabled':''}>匯入備份</button>
 <span>${ui(previewMode?'請先結束試用':'或拖放 .json 或 .json.gz 備份檔')}</span></div>
 <p>${ui('將取代全部活動並清空購物袋，請先匯出備份。')}</p></article></div>
 <p class="backup-tip">收攤後請匯出全部活動，並確認檔案已下載。</p></div></section>`;
}
function bindBackupDrop(){
 const zone=$('.backup-drop');
 if(!zone)return;
 zone.ondragover=e=>{e.preventDefault();if(!previewMode)zone.classList.add('drag')};
 zone.ondragleave=e=>{if(!zone.contains(e.relatedTarget))zone.classList.remove('drag')};
 zone.ondrop=e=>{
  e.preventDefault();zone.classList.remove('drag');
  const files=e.dataTransfer.files;
  if(files.length!==1)return toast(ui('備份格式或資料不正確，未變更目前資料'));
  importData(files[0]);
 };
}
