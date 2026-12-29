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

// Only save data editors. Checkout, bulk actions, filters and confirmation dialogs
// must never be activated by a global shortcut.
function installEditorKeys(){
 const forms='#designForm,#productForm,#eventForm,#promotionForm,#couponForm,#transactionNoteForm,#stockAdjustment';
 let lastEdited=null;
 const composing=new WeakSet(),history=new WeakMap();
 const editor=el=>el.matches('input:not([type]),input[type=text],input[type=number],input[type=date],input[type=color],textarea')
  && !el.matches('#requirementSearch,#pastSearch,#promoSearch')
  && el.closest(forms+',#managedCategoryForm,[data-category-row],[data-print-cost],#orderNote');
 const remember=el=>{
  if(!editor(el))return;
  const state=history.get(el);
  if(!state||state.current!==el.value)history.set(el,{current:el.value,previous:[]});
 };
 document.addEventListener('focusin',e=>remember(e.target));
 document.addEventListener('compositionstart',e=>{composing.add(e.target);remember(e.target)},true);
 document.addEventListener('compositionend',e=>composing.delete(e.target),true);
 document.addEventListener('beforeinput',e=>{if(!e.isComposing&&!composing.has(e.target))remember(e.target)},true);
 document.addEventListener('input',e=>{
  const el=e.target,state=history.get(el);
  if(!state||e.isComposing||composing.has(el)||state.current===el.value)return;
  lastEdited=el;
  state.previous.push(state.current);
  if(state.previous.length>100)state.previous.shift();
  state.current=el.value;
 });
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||composing.has(e.target)||e.altKey||e.shiftKey)return;
  const el=e.target,key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&key==='z'){
   const field=el===document.body&&lastEdited?.isConnected&&!$('dialog[open]')?lastEdited:el;
   const state=history.get(field);
   if(!state||state.current!==field.value||!state.previous.length)return;
   e.preventDefault();
   field.value=state.current=state.previous.pop();
   field.dispatchEvent(new Event('input',{bubbles:true}));
   return;
  }
  const enter=!mod&&key==='enter'&&el.tagName==='INPUT'&&editor(el)&&el.type!=='color';
  if(!enter&&!(mod&&key==='s'))return;
  const dialog=$('dialog[open]');
  const form=dialog?dialog.querySelector(forms):$('#designForm');
  const category=!dialog&&page==='categories';
  const note=dialog?.querySelector('#saveBagNote');
  if(!form&&!category&&!note)return;
  e.preventDefault();
  if(e.repeat)return;
  if(note)return note.click();
  if(category){
   if(enter&&el.closest('[data-category-row]'))return $('#saveAllCategories').click();
   if(enter)return $('#managedCategoryForm').requestSubmit();
   captureCategoryDrafts();
   if((categoryDrafts.size||categoryCreateDraft)&&saveCategoryDrafts()){
    render();toast(ui('分類資料已更新'));
   }
   return;
  }
  if(form.id==='productForm'){
   if(el.closest('#categoryCreate'))return $('#saveCategory').click();
   if(el.id==='existingCategoryId')return $('#saveCategoryPrefix').click();
  }
  if(!form.querySelector('[type=submit]:disabled'))form.requestSubmit();
 });
}
installEditorKeys();
