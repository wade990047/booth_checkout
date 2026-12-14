// This preference is device/browser-specific and intentionally outside business backups.
const TOUR_KEY='little-booth-tour-v1';
function startFirstVisitTour(){
 try{if(localStorage.getItem(TOUR_KEY)||sessionStorage.getItem(TOUR_KEY))return}catch{}
 if(document.getElementById('firstVisitTour'))return;
 const language=currentLanguage(),index=language==='en'?1:language==='ja'?2:0;
 const text=values=>values[index];
 const steps=[
  ['.sidefoot', ['資料留在本機，記得備份','Your data stays in this browser','データはこのブラウザに保存'], ['商品、庫存與交易資料不會同步到雲端。請定期匯出備份；更換裝置或清除瀏覽器資料前，務必先備份。接下來快速認識主要功能。','Products, stock and transactions are not synced to the cloud. Export backups regularly, especially before changing devices or clearing browser data. Here is a quick tour.','商品・在庫・取引データはクラウドに同期されません。定期的にバックアップを書き出し、端末変更やブラウザデータ削除の前には必ず保存してください。主な機能をご紹介します。']],
  ['[data-action="new"]',['先建立你的商品','Start with your products','まず商品を登録'],['在這裡新增商品名稱、價格、庫存與圖片，也能選擇多個分類及商品編號。教學結束後就可以開始建立。','Add a name, price, stock and image here. You can choose multiple categories and a product code. Start creating after the tour.','商品名・価格・在庫・画像を登録し、複数のカテゴリと商品番号を設定できます。ガイド終了後に登録を始めましょう。']],
  ['.checkout .row, [data-page="shop"]',['選購與結帳','Shopping and checkout','商品選択と会計'],['點選商品加入購物袋，以加減按鈕或直接輸入調整數量。優惠會自動計算；確認收款後按結帳，才會記錄交易並扣除庫存。','Add products to the bag and adjust quantities with the buttons or number input. Discounts calculate automatically. After collecting payment, check out to record the sale and update stock.','商品を選び、ボタンまたは直接入力で数量を調整します。割引は自動計算されます。代金を受け取ってから会計を確定すると、取引が記録され在庫が更新されます。']],
  ['[data-page="inventory"]',['管理庫存與分類','Stock and categories','在庫とカテゴリの管理'],['商品與庫存可查看剩餘數量、批量管理商品及開關展示品販售。分類管理可編輯分類名稱、編號、商品歸屬與選購頁分頁顯示。','Inventory shows remaining stock, bulk product tools and display-item sale settings. Category management edits names, codes, product membership and shop tab visibility.','在庫一覧では残数・商品一括管理・展示品販売を設定できます。カテゴリ管理では名称・番号・商品の所属・選択ページへの表示を編集できます。']],
  ['[data-page="promotions"]',['設定優惠活動','Set up promotions','特典を設定'],['管理優惠碼、優惠套組、分類滿額贈、滿額折抵及第 n 件優惠。滿足條件時自動套用，符合滿額贈條件的贈品會自動加入購物袋。','Manage coupons, bundles, category gifts, spending discounts and every-nth-item deals. Eligible offers apply automatically, and qualifying gifts are added to the bag.','クーポン・セット割引・カテゴリ購入特典・購入額割引・n点ごとの割引を管理します。条件を満たすと自動適用され、プレゼントは自動で追加されます。']],
  ['[data-page="history"]',['查閱交易紀錄','Review transactions','取引を確認'],['查看每筆交易的時間、商品明細與金額，也能填寫備註。刪除交易會返還該筆商品庫存，操作前請確認。','Review each sale’s time, items and total, and add notes. Deleting a transaction restores its stock, so check carefully before deleting.','取引日時・商品明細・金額を確認し、メモを追加できます。取引を削除すると在庫が戻るため、削除前に確認してください。']],
  ['[data-page="history"]',['掌握營收與利潤','Track revenue and profit','売上と利益を把握'],['依商品或分類查詢營收、折扣與售出數量。輸入並儲存商品的整批印製成本，就能查看成本與利潤；也可匯出 CSV。','Search or filter by category to review revenue, discounts and units sold. Save each product’s total batch printing cost to see costs and profit. CSV export is also available.','商品検索やカテゴリ絞り込みで売上・割引・販売数を確認できます。商品の印刷費用総額を入力して保存すると費用と利益が表示されます。CSV出力もできます。']],
  ['[data-page="design"]',['打造你的攤位風格','Make it your own','自分らしいデザインに'],['在頁面設計調整語言、名稱、配色與圖示，修改後記得儲存。準備好了！完成或跳過後，這份導覽不會再自動出現。','Change the language, names, colors and icons in Page design, then save your changes. You are ready! After finishing or skipping, this tour will not appear automatically again.','ページデザインで言語・名称・配色・アイコンを変更し、保存してください。これで準備完了です。完了またはスキップすると、このガイドは自動表示されなくなります。']]
 ];
 const labels={skip:text(['跳過教學','Skip tour','スキップ']),back:text(['上一步','Back','戻る']),next:text(['下一步','Next','次へ']),done:text(['開始使用','Get started','利用を開始']),name:text(['首次使用導覽','Quick start tour','はじめてのガイド'])};
 let step=0,frame=0;
 const focusBefore=document.activeElement,scrollBefore={x:window.scrollX,y:window.scrollY};
 const dialog=document.createElement('dialog');dialog.id='firstVisitTour';dialog.setAttribute('aria-labelledby','tourTitle');
 dialog.innerHTML=`<div class="tour-focus" aria-hidden="true"></div><section class="tour-card"><div class="tour-heading"><span>${esc(labels.name)}</span><button type="button" data-tour="skip">${esc(labels.skip)}</button></div><div class="tour-progress" aria-hidden="true"></div><div class="tour-copy" aria-live="polite" aria-atomic="true"><small id="tourCount"></small><h2 id="tourTitle"></h2><p id="tourDescription"></p></div><div class="tour-actions"><button type="button" data-tour="back">${esc(labels.back)}</button><button type="button" class="primary" data-tour="next"></button></div></section>`;
 document.body.append(dialog);
 const card=dialog.querySelector('.tour-card'),spot=dialog.querySelector('.tour-focus');
 function target(){if(step===1&&innerWidth<=800&&document.querySelector('.mobile-create'))return document.querySelector('.mobile-create');const selector=steps[step][0];return step===2?(document.querySelector('.checkout .row')||document.querySelector('[data-page="shop"]')):document.querySelector(selector)}
 function position(){
  const node=target(),r=node?.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;
  const visible=r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<vh;
  spot.hidden=!visible;
  if(visible)Object.assign(spot.style,{left:Math.max(4,r.left-6)+'px',top:Math.max(4,r.top-6)+'px',width:Math.max(0,Math.min(vw-8,r.right+6)-Math.max(4,r.left-6))+'px',height:Math.max(0,Math.min(vh-8,r.bottom+6)-Math.max(4,r.top-6))+'px'});
  card.style.width=Math.min(400,vw-32)+'px';
  const w=card.offsetWidth,h=card.offsetHeight;
  let left=(vw-w)/2,top=(vh-h)/2;
  if(visible){if(r.right+w+32<vw){left=r.right+22;top=r.top}else if(r.left>w+32){left=r.left-w-22;top=r.top}else if(vh-r.bottom>=h+24){top=r.bottom+18}else if(r.top>=h+24){top=r.top-h-18}else{top=r.top<vh/2?vh-h-16:16}}
  card.style.left=Math.max(16,Math.min(left,vw-w-16))+'px';card.style.top=Math.max(16,Math.min(top,vh-h-16))+'px';
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(position)}
 function show(){
  dialog.querySelector('#tourCount').textContent=`${step+1} / ${steps.length}`;
  dialog.querySelector('#tourTitle').textContent=text(steps[step][1]);
  dialog.querySelector('#tourDescription').textContent=text(steps[step][2]);
  dialog.querySelector('.tour-progress').innerHTML=steps.map((_,i)=>`<span class="${i<=step?'filled':''}"></span>`).join('');
  dialog.querySelector('[data-tour="back"]').disabled=step===0;
  dialog.querySelector('[data-tour="next"]').textContent=step===steps.length-1?labels.done:labels.next;
  target()?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});position();
 }
 function finish(){
  try{localStorage.setItem(TOUR_KEY,'done')}catch{try{sessionStorage.setItem(TOUR_KEY,'done')}catch{}}
  cancelAnimationFrame(frame);window.removeEventListener('resize',schedule);document.removeEventListener('scroll',schedule,true);
  dialog.close();dialog.remove();window.scrollTo(scrollBefore.x,scrollBefore.y);if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});
 dialog.querySelector('[data-tour="skip"]').onclick=finish;
 dialog.querySelector('[data-tour="back"]').onclick=()=>{if(step>0){step--;show()}};
 dialog.querySelector('[data-tour="next"]').onclick=()=>{if(step===steps.length-1)finish();else{step++;show()}};
 window.addEventListener('resize',schedule);document.addEventListener('scroll',schedule,true);
 dialog.showModal();show();dialog.querySelector('[data-tour="next"]').focus();
}
