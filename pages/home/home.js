'use strict';
// Presentation only. No access to the POS database or storage.
const features = {
 shop: ['商品選購','選商品、確認應收，一起完成。','用圖片、分類與搜尋找到商品，加入購物袋後調整數量，符合條件的優惠自動計算。',['即時顯示商品、優惠與應收金額','結帳後記錄交易並更新庫存'],'請自行完成收款，再按結帳。此工具不會代為扣款，也沒有串接金流與發票。'],
 inventory: ['庫存總覽','剩下多少，一眼掌握。','集中查看商品編號、價格、起始庫存、目前庫存與售出數量，用分類與欄位選項整理自己的庫存表。',['批量管理商品與展示品販售設定','匯出所選商品 CSV，方便整理對帳'],'展示品預設可販售，庫存 0 時可再賣 1 件，最低 −1；關閉後在 0 停售。可將所有商品庫存歸零。已有交易紀錄的商品不可直接刪除；刪除其他商品會同步清理相關優惠活動，請先備份。'],
 promotions: ['優惠活動','設定活動條件，結帳自動計算。','集中管理優惠碼、套組、滿額贈、訂單折抵與第 n 件優惠，同一商品也能參加不同組合。',['滿額贈符合條件時自動加入免費贈品','購物袋顯示已觸發與尚未達標的活動'],'套組每次折扣都需足夠的搭配數量；滿額贈依門檻倍數及單筆上限計算，第 n 件優惠也會重複計算。訂單活動擇一最優惠方案，再套用優惠碼，並非所有優惠無限制疊加。'],
 categories: ['分類管理','把作品分類，選購更好找。','商品可同時屬於多個分類，並選擇繼承哪個分類編號；直接修改分類名稱與編號後儲存。',['查詢、調整或移動商品分類','設定哪些分類顯示在商品選購上方'],'隱藏分類不會刪除商品，仍可從「所有」或搜尋找到。刪除分類會移除商品的該分類；沒有其他分類時變成無分類。修改後未儲存就離開，會出現提醒。'],
 history: ['交易紀錄','每筆交易，都能回頭核對。','記錄編號、時間、商品明細、折扣與金額，商品依編號排序；也可補上訂單備註。',['逐筆查看交易明細與優惠','加上備註，留下對帳需要的資訊'],'刪除交易會返還庫存並影響營收，刪除全部紀錄需雙重確認。下一筆交易接續現存最後一筆編號。請先備份，再刪除不需要的紀錄。'],
 revenue: ['營收統計','收攤後，算清營收與利潤。','總營收、總折扣、總成本與利潤集中呈現；搜尋商品或指定分類，上方統計會隨之更新。',['查看各商品售出數量、折扣與營收','輸入整批印製成本，並可匯出 CSV'],'成本填整批印製總成本，不是單件成本。訂單折抵依適用商品金額比例分配，餘數分配至低價品項；多分類商品不重複計算。此頁不是完整會計報表。'],
 design: ['頁面設計','讓工具，帶著你的攤位風格。','調整網站與功能名稱、按鈕文字、配色、Logo 與圖示，也能設定商品圖片背景與位置。',['操作介面支援繁中／English／日本語','修改時預覽，儲存後保留設計'],'文字可留白，離開前未儲存會提醒。圖示可上傳與裁切，最大 1000 × 1000 px。介紹首頁目前為繁體中文，語言選項適用於 POS 操作介面。']
};
const tabs = [...document.querySelectorAll('[data-feature]')];
const tablist = document.querySelector('.feature-tabs');
const selectWrap = document.querySelector('.feature-select');
const select = document.querySelector('#feature-select');
const panel = document.querySelector('#feature-panel');
const mobile = matchMedia('(max-width:760px)');
let selected = 'shop';
function syncControls() {
  tablist.hidden = mobile.matches;
  selectWrap.hidden = !mobile.matches;
  panel.setAttribute('role', mobile.matches ? 'region' : 'tabpanel');
  panel.setAttribute('aria-labelledby', mobile.matches ? 'feature-title' : 'tab-' + selected);
}
function selectFeature(key) {
  selected = Object.hasOwnProperty.call(features, key) ? key : 'shop';
  const data = features[selected];
  tabs.forEach(tab => { const active = tab.dataset.feature === selected; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; });
  select.value = selected;
  document.querySelector('#feature-label').textContent = data[0];
  document.querySelector('#feature-title').replaceChildren(...data[1].split(/(?<=，)/).map(text => {const span = document.createElement('span'); span.className = 'reading-unit'; span.textContent = text; return span;}));
  document.querySelector('#feature-copy').textContent = data[2];
  document.querySelector('#feature-list').replaceChildren(...data[3].map(text => { const li = document.createElement('li'); li.textContent = text; return li; }));
  document.querySelector('#feature-rules').textContent = data[4];
  const image = document.querySelector('#feature-image');
  clearMediaError(image);
  image.src = 'assets/' + (selected === 'shop' ? 'shop-products' : selected) + '.webp';
  image.alt = data[0] + (selected === 'shop' ? '商品區局部畫面，範例資料' : '實際介面，範例資料');
  if(selected === 'shop') {image.width = 880; image.height = 700;} else {image.width = 1440; image.height = 1000;}
  const zoom = document.querySelector('#feature-zoom');
  zoom.dataset.image = selected; zoom.dataset.caption = data[0]; zoom.href = 'assets/' + selected + '.webp';
  syncControls();
}
tabs.forEach((tab,index) => {
  tab.addEventListener('click', () => selectFeature(tab.dataset.feature));
  tab.addEventListener('keydown', event => {
    let next;
    if(event.key === 'ArrowDown') next = (index + 1) % tabs.length;
    else if(event.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
    else if(event.key === 'Home') next = 0;
    else if(event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault(); selectFeature(tabs[next].dataset.feature); tabs[next].focus({preventScroll:true});
  });
});
select.addEventListener('change', () => selectFeature(select.value));
mobile.addEventListener('change', () => {
  const active = document.activeElement;
  syncControls();
  if(mobile.matches && tabs.includes(active)) select.focus({preventScroll:true});
  else if(!mobile.matches && active === select) document.querySelector('#tab-' + selected).focus({preventScroll:true});
});

function clearMediaError(image) {
  image.hidden = false;
  const error = image.parentElement.querySelector('.media-error');
  if(error) error.remove();
}
function mediaError(image) {
  const wrapper = image.parentElement;
  if(wrapper.querySelector('.media-error')) return;
  image.hidden = true;
  const error = document.createElement('div'); error.className = 'media-error'; error.setAttribute('role','status');
  const text = document.createElement('p'); text.textContent = '這張操作畫面未能載入。請確認連線後重試，或先閱讀旁邊的功能說明。';
  const button = document.createElement('button'); button.textContent = '重新載入圖片';
  button.addEventListener('click', () => {const src=image.src; clearMediaError(image); image.src=src;});
  error.append(text,button); wrapper.append(error);
}
document.querySelectorAll('[data-media] > img').forEach(image => {
  image.addEventListener('error', () => mediaError(image));
  image.addEventListener('load', () => clearMediaError(image));
  if(image.complete && !image.naturalWidth) mediaError(image);
});
selectFeature('shop'); panel.hidden = false;
document.querySelector('.feature-fallback').hidden = true;

const dialog = document.querySelector('#image-dialog');
const dialogImage = document.querySelector('#dialog-image');
const dialogError = document.querySelector('#dialog-error');
const sizeButton = document.querySelector('#image-size');
const closeButton = document.querySelector('#close-image');
const scrollArea = document.querySelector('.dialog-scroll');
let trigger, imageSource, originalSize = false;
function imageMode(original) {
  originalSize = original;
  dialog.classList.toggle('original-size', original);
  sizeButton.textContent = original ? '適應視窗' : '原尺寸';
  sizeButton.setAttribute('aria-pressed', String(original));
  document.querySelector('#image-mode-note').textContent = original ? '原尺寸模式：可水平與垂直捲動。聚焦圖片區後，也可使用方向鍵。' : '圖片已適應視窗，完整畫面可一次看完。';
  scrollArea.scrollTop = 0; scrollArea.scrollLeft = 0;
}
function loadDialogImage() {dialogError.hidden=true;dialogImage.hidden=false;dialogImage.src=imageSource;}
dialogImage.addEventListener('error', () => {dialogImage.hidden=true;dialogError.hidden=false;});
dialogImage.addEventListener('load', () => {dialogError.hidden=true;dialogImage.hidden=false;});
document.querySelectorAll('[data-image]').forEach(link => link.addEventListener('click', event => {
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); trigger=link;
  imageSource='assets/'+link.dataset.image+'.webp';
  dialogImage.alt=link.dataset.caption+'完整實際截圖，範例資料';
  document.querySelector('#image-title').textContent=link.dataset.caption+' · 範例資料';
  const demo=link.dataset.demo==='true';
  document.querySelector('#demo-steps').hidden=!demo;document.querySelector('#demo-note').hidden=!demo;
  imageMode(false);loadDialogImage();dialog.showModal();closeButton.focus();
}));
sizeButton.addEventListener('click',()=>imageMode(!originalSize));
document.querySelector('#retry-image').addEventListener('click',loadDialogImage);
closeButton.addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const focusable=[...dialog.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')].filter(el=>!el.closest('[hidden]'));
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
});
