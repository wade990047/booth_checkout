// 所有功能載入後才初始化，可直接開啟 HTML，無須建置。
try{
 storageSnapshot=localStorage.getItem(KEY);
 eventBook=storageSnapshot===null?initialBook():readBook(JSON.parse(storageSnapshot));
}catch{
 bookReadFailed=true;
 eventBook=initialBook();
}
db=selectedEvent(eventBook).data;
installCompositionGuards();
document.addEventListener('focus',e=>{if(e.target.matches?.('input,textarea'))disableInputHistory(e.target)},true);
const allowedPages=['shop','inventory','categories','history','revenue','promotions','events','design'];
const initialPage=document.body.dataset.initialPage;
page=allowedPages.includes(initialPage)?initialPage:'shop';
if(page==='history')section='overview';
function syncOtherTab(){
 if(previewMode||bookReadFailed||document.getElementById('firstVisitTour')||document.getElementById('starterChoice'))return;
 try{
  const raw=localStorage.getItem(KEY);
  if(raw===storageSnapshot)return;
  if(hasUnsavedPageChanges()||$('#modal').open){
   toast(ui('其他分頁已更新，尚未寫入。請先保留草稿，再關閉編輯或重新整理。'));return;
  }
  const book=raw===null?initialBook():readBook(JSON.parse(raw));
  const switching=book.active!==eventBook.active||raw===null;
  if(switching&&hasEventCart()){
   toast(ui('其他分頁已更新，尚未寫入。請先保留草稿，再關閉編輯或重新整理。'));return;
  }
  const next=selectedEvent(book).data;
  const diff=switching?null:compareQuote(next,true);
  eventBook=book;db=next;storageSnapshot=raw;designDraft=null;code='';
  if(switching)resetEventView();else applyQuote(diff);
  render();toast(ui('其他分頁已更新資料'));
 }catch{toast(ui('無法讀取其他分頁的更新'))}
}
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)syncOtherTab()});
$('#modal').addEventListener('close',syncOtherTab);
window.addEventListener('focus',syncOtherTab);
matchMedia('(max-width:800px)').addEventListener('change',()=>applyDesign());
try{
 const value=localStorage.getItem('little-booth-low');
 if(value!==null&&/^\d{1,5}$/.test(value))lowLimit=Number(value);
}catch{}
window.addEventListener('beforeunload',e=>{if(hasUnsavedPageChanges()||(!previewMode&&(reviewCart||Object.keys(manualCart).length))){e.preventDefault();e.returnValue=''}});

if(bookReadFailed){
 render();
 openModal('<p>無法讀取原存檔，已停止寫入。請保留網站資料並檢查備份。 / Cannot read saved data. Writes disabled.</p>');
}else if(new URLSearchParams(location.search).get('trial')==='1'){
 db=fresh();
 demo();
}else{
 render();
 startFirstVisitTour();
}
