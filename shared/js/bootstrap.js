// 所有功能載入後才初始化，可直接開啟 HTML，無須建置。
try{storageSnapshot=localStorage.getItem(KEY);db=JSON.parse(storageSnapshot)||fresh()}catch{db=fresh()}
normalizeProducts(db);
installCompositionGuards();
document.addEventListener('focus',e=>{if(e.target.matches?.('input,textarea'))disableInputHistory(e.target)},true);
const allowedPages=['shop','inventory','categories','history','revenue','promotions','design'];
const initialPage=document.body.dataset.initialPage;
page=allowedPages.includes(initialPage)?initialPage:'shop';
function syncOtherTab(){
 if(previewMode)return;
 try{
  const raw=localStorage.getItem(KEY);
  if(raw===storageSnapshot)return;
  if(hasUnsavedPageChanges()||$('#modal').open){
   toast(ui('其他分頁已更新，尚未寫入。請先保留草稿，再關閉編輯或重新整理。'));return;
  }
  const next=raw===null?fresh():JSON.parse(raw);
  if(raw!==null&&!validateData(next))return;
  normalizeProducts(next);const diff=compareQuote(next,true);
  db=normalizeProducts(next);storageSnapshot=raw;designDraft=null;code='';
  applyQuote(diff);render();toast(ui('其他分頁已更新資料'));
 }catch{toast(ui('無法讀取其他分頁的更新'))}
}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)syncOtherTab()});
$('#modal').addEventListener('close',syncOtherTab);
window.addEventListener('focus',syncOtherTab);
matchMedia('(max-width:800px)').addEventListener('change',()=>applyDesign());
render();

window.addEventListener('beforeunload',e=>{if(hasUnsavedPageChanges()||(!previewMode&&(reviewCart||Object.keys(manualCart).length))){e.preventDefault();e.returnValue=''}});

if(new URLSearchParams(location.search).get('trial')==='1'){db=fresh();demo()}else startFirstVisitTour();
