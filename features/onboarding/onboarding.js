// This preference is device/browser-specific and intentionally outside business backups.
const TOUR_KEY='little-booth-tour-v1';
const starterURL=new URL('../../data/examples/booth-example.json',document.currentScript.src);

function canLoadStarter(){
 if(previewMode||bookReadFailed||eventBook.events.length!==1||Object.keys(manualCart).length)return false;
 if(['products','categories','transactions','coupons','promotions','hiddenCategories','categoryIds','printCosts'].some(k=>Object.keys(db[k]||{}).length))return false;
 try{
  const raw=localStorage.getItem(KEY);
  return raw===storageSnapshot&&(raw===null||!!readBook(JSON.parse(raw)));
 }catch{return false}
}

async function loadStarter(signal){
 const response=await fetch(starterURL,{signal});
 if(!response.ok)throw Error();
 const sample=await response.json();
 if(!validateData(sample)||sample.transactions.length)throw Error();
 const {products,categories,categoryIds,coupons,promotions}=sample;
 return {products,categories,categoryIds,coupons,promotions};
}

function offerStarter(text,sample){
 if(!canLoadStarter()){if(sample)render();return}
 const title=text(['要匯入初次使用範例嗎？','Import starter data?','サンプルを読み込みますか？']);
 const description=text([
  '10 件商品（含圖片）與 6 個分類\n6 種優惠活動與 2 組優惠碼\n\n範例會儲存在這個瀏覽器，不含交易紀錄。',
  'Save 10 products with images, 6 categories, 6 promotions and 2 coupons in this browser. No transactions are included.',
  '画像付き商品10点、カテゴリ6件、特典6件、クーポン2件をこのブラウザに保存します。取引履歴は含まれません。'
 ]);
 const skip=text(['從空白開始','Start empty','空の状態で開始']);
 const load=text(['匯入範例','Import sample','読み込む']);
 const popup=document.createElement('dialog');
 popup.id='starterChoice';
 popup.setAttribute('aria-labelledby','starterTitle');
 popup.setAttribute('aria-describedby','starterDescription');
 popup.innerHTML=`<h2 id="starterTitle">${title}</h2><p id="starterDescription">${description}</p>
  <p role="alert"></p><div><button type="button" autofocus>${skip}</button><button type="button" class="primary">${load}</button></div>`;
 document.body.append(popup);
 const [empty,confirm]=popup.querySelectorAll('button');
 const error=popup.querySelector('[role="alert"]');
 const controller=new AbortController();
 popup.onclose=()=>{controller.abort();popup.remove()};
 function dismiss(){
  if(sample)render();
  popup.close();
 }
 empty.onclick=dismiss;
 popup.oncancel=e=>{e.preventDefault();dismiss()};
 confirm.onclick=async()=>{
  confirm.disabled=true;
  confirm.textContent=text(['匯入中…','Importing…','読み込み中…']);
  error.textContent='';
  try{
   sample??=await loadStarter(controller.signal);
   if(!popup.open)return;
   if(!canLoadStarter()){
    dismiss();
    toast(text(['資料已變更，未匯入範例。','Data changed. Sample not imported.','データが変更されたため読み込みませんでした。']));
    return;
   }
   if(!persist({...db,...sample},'import')){
    error.textContent=text(['無法儲存，請確認瀏覽器儲存空間。','Check available browser storage.','ブラウザの空き容量を確認してください。']);
    return;
   }
  }catch{
   error.textContent=text(['無法載入範例，請重試或從空白開始。','Could not load the sample. Retry or start empty.','読み込みに失敗しました。再試行するか、空の状態で開始してください。']);
   return;
  }finally{
   confirm.disabled=false;
   confirm.textContent=load;
  }
  popup.close();
  render();
  toast(text(['已匯入範例，可直接編輯商品與優惠。','Sample imported. You can edit products and offers.','サンプルを読み込みました。商品と特典を編集できます。']));
 };
 popup.showModal();
}
function startFirstVisitTour(){
 try{if(localStorage.getItem(TOUR_KEY)||sessionStorage.getItem(TOUR_KEY))return}catch{}
 if(document.getElementById('firstVisitTour'))return;
 const language=currentLanguage(),index=language==='en'?1:language==='ja'?2:0;
 const text=values=>values[index];
 const steps=[
  ['shop','','.shop-create [data-action="new"], .mobile-create',['先建立你的商品','Start with your products','まず商品を登録'],['在這裡新增商品名稱、價格、庫存與圖片，也能選擇多個分類及商品編號。教學結束後就可以開始建立。','Add a name, price, stock and image here. You can choose multiple categories and a product code. Start creating after the tour.','商品名・価格・在庫・画像を登録し、複数のカテゴリと商品番号を設定できます。ガイド終了後に登録を始めましょう。']],
  ['shop','','.checkout .row, .bagbar',['選購與結帳','Shopping and checkout','商品選択と会計'],['點選商品加入購物袋，以加減按鈕或直接輸入調整數量。優惠會自動計算；確認收款後按結帳，才會記錄交易並扣除庫存。','Add products to the bag and adjust quantities with the buttons or number input. Discounts calculate automatically. After collecting payment, check out to record the sale and update stock.','商品を選び、ボタンまたは直接入力で数量を調整します。割引は自動計算されます。代金を受け取ってから会計を確定すると、取引が記録され在庫が更新されます。']],
  ['inventory','','.inventory-view .stats',['管理庫存','Manage inventory','在庫を管理'],['查看剩餘庫存與售出數量，也能批量管理商品及開關展示品販售。','Check remaining stock and units sold, manage products in bulk and choose whether to sell display items.','在庫数と販売数を確認し、商品の一括管理や展示品の販売設定ができます。']],
  ['categories','','#managedCategoryForm',['整理商品分類','Organize categories','カテゴリを整理'],['在這裡新增分類，並在下方調整分類名稱、編號、所屬商品，以及是否顯示在商品選購上方。','Create categories here. Below, edit names, codes, product assignments and which tabs appear in the shop.','ここでカテゴリを追加し、下の一覧で名称・番号・所属商品・商品選択画面への表示を変更できます。']],
  ['promotions','','[data-action="newPromotion"]',['設定優惠活動','Set up promotions','特典を設定'],['設定優惠套組、分類滿額贈、滿額折抵及第 n 件優惠。滿足條件時自動套用，符合滿額贈條件的贈品會自動加入購物袋。','Manage bundles, category gifts, spending discounts and every-nth-item deals. Eligible offers apply automatically, and qualifying gifts are added to the bag.','セット割引・カテゴリ購入特典・購入額割引・n点ごとの割引を管理します。条件を満たすと自動適用され、プレゼントは自動で追加されます。']],
  ['promotions','codes','[data-action="newCode"]',['建立優惠碼','Create a coupon','クーポンを作成'],['設定優惠碼與折扣，結帳時在購物袋輸入代碼並按「套用」。','Set a code and discount. At checkout, enter the code in the bag and select Apply.','コードと割引を設定し、会計時にバッグでコードを入力して適用します。']],
  ['history','','.view .transaction .row, .view .stats',['查閱交易紀錄','Review transactions','取引を確認'],['查看每筆交易的時間、商品明細與金額，也能填寫備註。刪除交易會返還該筆商品庫存，操作前請確認。','Review each sale’s time, items and total, and add notes. Deleting a transaction restores its stock, so check carefully before deleting.','取引日時・商品明細・金額を確認し、メモを追加できます。取引を削除すると在庫が戻るため、削除前に確認してください。']],
  ['revenue','','.revenue-stats',['掌握營收與利潤','Track revenue and profit','売上と利益を把握'],['依商品或分類查詢營收、折扣與售出數量。輸入並儲存商品的整批印製成本，就能查看成本與利潤；也可匯出 CSV。','Search or filter by category to review revenue, discounts and units sold. Save each product’s total batch printing cost to see costs and profit. CSV export is also available.','商品検索やカテゴリ絞り込みで売上・割引・販売数を確認できます。商品の印刷費用総額を入力して保存すると費用と利益が表示されます。CSV出力もできます。']],
  ['design','backup','.view .actions',['資料留在本機，記得備份','Your data stays in this browser','データはこのブラウザに保存'], ['商品、庫存與交易資料不會同步到雲端。請定期匯出備份；更換裝置或清除瀏覽器資料前，務必先備份。','Products, stock and transactions are not synced to the cloud. Export backups regularly, especially before changing devices or clearing browser data.','商品・在庫・取引データはクラウドに同期されません。定期的にバックアップを書き出し、端末変更やブラウザデータ削除の前には必ず保存してください。']],
  ['design','','#designLanguage',['打造你的攤位風格','Make it your own','自分らしいデザインに'],['在頁面設計調整語言、名稱、配色與圖示，修改後記得儲存。準備好了！完成或跳過後，這份導覽不會再自動出現。','Change the language, names, colors and icons in Page design, then save your changes. You are ready! After finishing or skipping, this tour will not appear automatically again.','ページデザインで言語・名称・配色・アイコンを変更し、保存してください。これで準備完了です。完了またはスキップすると、このガイドは自動表示されなくなります。']]
 ];
 const labels={skip:text(['跳過教學','Skip tour','スキップ']),back:text(['上一步','Back','戻る']),next:text(['下一步','Next','次へ']),done:text(['開始使用','Get started','利用を開始']),name:text(['首次使用導覽','Quick start tour','はじめてのガイド'])};
 let step=0,frame=0,starter=null;
 const previewRequest=new AbortController();
 const focusBefore=document.activeElement;
 const dialog=document.createElement('dialog');dialog.id='firstVisitTour';dialog.setAttribute('aria-labelledby','tourTitle');
 dialog.innerHTML=`<div class="tour-focus" aria-hidden="true"></div><section class="tour-card"><div class="tour-heading"><span>${esc(labels.name)}</span><button type="button" data-tour="skip">${esc(labels.skip)}</button></div><div class="tour-progress" aria-hidden="true"></div><div class="tour-copy" aria-live="polite" aria-atomic="true"><small id="tourCount"></small><h2 id="tourTitle"></h2><p id="tourDescription"></p></div><div class="tour-actions"><button type="button" data-tour="back">${esc(labels.back)}</button><button type="button" class="primary" data-tour="next"></button></div></section>`;
 document.body.append(dialog);
 const card=dialog.querySelector('.tour-card'),spot=dialog.querySelector('.tour-focus');

 function target(){
  return Array.from(document.querySelectorAll(steps[step][2])).find(el=>el.getClientRects().length);
 }
 function paint(nextPage,nextSection,preview){
  page=nextPage;
  section=nextSection;
  const original=db;
  try{
   if(preview){
    db={...original,...starter};
    // This illustrative sale belongs only to the rendered report, never to the import.
    if(page==='history'||page==='revenue'){
     const sale=priceCart(db,{[starter.products[0].id]:1});
     db.transactions=[{...sale,id:'tour-only',date:new Date().toISOString(),number:1,note:text(['教學示範','Tour example','ガイド用の例'])}];
    }
   }
   render();
  }finally{db=original}
 }
 function position(){
  const node=target(),r=node?.getBoundingClientRect(),vw=dialog.clientWidth,vh=dialog.clientHeight;
  const visible=r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<vh;
  spot.hidden=!visible;
  if(visible)Object.assign(spot.style,{left:Math.max(4,r.left-6)+'px',top:Math.max(4,r.top-6)+'px',width:Math.max(0,Math.min(vw-8,r.right+6)-Math.max(4,r.left-6))+'px',height:Math.max(0,Math.min(vh-8,r.bottom+6)-Math.max(4,r.top-6))+'px'});
  card.style.width=Math.min(400,vw-32)+'px';
  const w=card.offsetWidth;
  const needsStack=visible&&r.right+w+32>=vw&&r.left<=w+32;
  const room=needsStack?Math.max(r.top,vh-r.bottom)-34:vh-32;
  card.style.maxHeight=Math.min(vh-32,Math.max(132,room))+'px';
  const h=card.offsetHeight;
  let left=(vw-w)/2,top=(vh-h)/2;
  if(visible){if(r.right+w+32<vw){left=r.right+22;top=r.top}else if(r.left>w+32){left=r.left-w-22;top=r.top}else if(vh-r.bottom>=h+34){top=r.bottom+18}else if(r.top>=h+34){top=r.top-h-18}else{top=r.top<vh/2?vh-h-16:16}}
  card.style.left=Math.max(16,Math.min(left,vw-w-16))+'px';card.style.top=Math.max(16,Math.min(top,vh-h-16))+'px';
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(position)}
 function show(){
  const [nextPage,nextSection,,title,description]=steps[step];
  const preview=starter&&canLoadStarter();
  paint(nextPage,nextSection,preview);
  window.scrollTo({top:0,behavior:'instant'});
  dialog.querySelector('#tourCount').textContent=`${step+1} / ${steps.length}`+(preview?text(['　·　範例預覽，尚未匯入',' · Sample preview',' · サンプルプレビュー']):'');
  dialog.querySelector('#tourTitle').textContent=text(title);
  dialog.querySelector('#tourDescription').textContent=text(description);
  dialog.querySelector('.tour-progress').innerHTML=steps.map((_,i)=>`<span class="${i<=step?'filled':''}"></span>`).join('');
  dialog.querySelector('[data-tour="back"]').disabled=step===0;
  dialog.querySelector('[data-tour="next"]').textContent=step===steps.length-1?labels.done:labels.next;
  slidePanel(dialog.querySelector('.tour-copy'),'X',10);
  card.scrollTop=0;
  target()?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});position();
 }
 function finish(){
  try{localStorage.setItem(TOUR_KEY,'done')}catch{try{sessionStorage.setItem(TOUR_KEY,'done')}catch{}}
  cancelAnimationFrame(frame);window.removeEventListener('resize',schedule);document.removeEventListener('scroll',schedule,true);
  paint('shop','',starter&&canLoadStarter());
  dialog.close();dialog.remove();window.scrollTo({top:0,left:0,behavior:"instant"});if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
  previewRequest.abort();
  offerStarter(text,starter);
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});
 dialog.querySelector('[data-tour="skip"]').onclick=finish;
 dialog.querySelector('[data-tour="back"]').onclick=()=>{if(step>0){step--;show()}};
 dialog.querySelector('[data-tour="next"]').onclick=()=>{if(step===steps.length-1)finish();else{step++;show()}};
 window.addEventListener('resize',schedule);document.addEventListener('scroll',schedule,true);
 dialog.showModal();show();dialog.querySelector('[data-tour="next"]').focus();
 if(canLoadStarter()){
  loadStarter(previewRequest.signal).then(sample=>{
   if(!dialog.open||!canLoadStarter())return;
   starter=sample;
   show();
  }).catch(error=>{
   if(error.name!=='AbortError')console.warn('Starter preview unavailable',error);
  });
 }
}
