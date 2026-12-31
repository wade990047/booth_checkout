'use strict';
// Presentation only. No access to the POS database or storage.
const features = {
  "shop": [
    "現場結帳",
    "選好商品，核對應收。",
    "用分類或搜尋找到作品，點商品圖加入購物袋。收據會列出數量、優惠和應收金額。",
    [
      "輸入件數或用加減鍵調整",
      "用到展示品時，購物袋會特別提醒"
    ],
    "請自行完成收款，再按結帳。小攤日常不會扣款或開立發票。"
  ],
  "inventory": [
    "商品與庫存",
    "哪些作品快賣完了？",
    "篩選庫存狀態，再點一件商品查看一般剩餘與合計可售。暫停販售會保留商品卡，封存後則從結帳頁隱藏。",
    [
      "批次切換展示品販售",
      "替同一件作品設定多個分類"
    ],
    "新商品預設可販售一件展示品。若要保留樣品，請關閉「販售展示品」。同一件商品可屬於多個分類。"
  ],
  "promotions": [
    "優惠管理",
    "先試算，再開賣。",
    "在看板上查看套組、滿額贈與訂單折抵。用試算挑選商品、數量和優惠碼，先核對折扣結果。",
    [
      "設定每組搭配需要的件數",
      "試算不會扣庫存或新增交易"
    ],
    "系統先計算商品優惠，再選擇適用的訂單優惠，最後折抵一組優惠碼。試算使用已儲存的規則。"
  ],
  "history": [
    "交易與報表",
    "看銷量，也能逐筆對帳。",
    "從概覽比較各時段營收和商品銷量。需要對帳時，打開交易紀錄核對收據、折扣與備註。",
    [
      "作廢會保留原因並回補庫存",
      "批量編輯整批成本，篩選已回本或未回本的商品"
    ],
    "商品營收只計入篩選商品。交易紀錄顯示符合條件的完整訂單。整批成本不按日期分攤。"
  ],
  "events": [
    "活動歷程",
    "換場出攤，舊帳照樣留著。",
    "按年份回看每一場的營收、成本與利潤。勾選幾場活動，就能比較銷量與收益。",
    [
      "複製剩餘庫存與優惠，不帶入舊交易",
      "預覽其他場次不會切換記帳對象"
    ],
    "按「設為目前場次」才會切換記帳。建立場次會直接進入新場次。試用模式不讀取正式活動。"
  ],
  "design": [
    "設定",
    "讓小攤換上你的配色。",
    "從五款風格開始，分別微調棚架、選單、收據與圖表。各場次共用外觀，不必每次重新設定。",
    [
      "切換操作語言、自訂圖示與按鈕文字",
      "匯入前核對資料筆數，或先到使用說明練習結帳"
    ],
    "各場次共用外觀。資料保存在目前瀏覽器，匯入備份會取代所有活動，請先匯出備份。"
  ]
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
  image.src = selected==='events'?'assets/market.svg':'assets/art-' + selected + '.svg';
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
const screens = [
  ['shop','現場結帳','點商品圖加入購物袋。調整件數後，應收金額會跟著更新。'],
  ['bag','購物袋','展開購物袋，核對優惠與應收。自行收款後才按結帳。'],
  ['inventory','商品清單','依分類或庫存狀態篩選，再查看單品庫存與展示品設定。'],
  ['stock','販售狀態','暫停販售會保留商品卡，封存則會隱藏商品卡。兩者都會保留庫存與交易。'],
  ['categories','分類管理','修改分類名稱、編號和顯示設定，確認後一起儲存。'],
  ['promotions','自動優惠','選擇一張活動卡，查看適用商品、門檻與折扣。'],
  ['codes','優惠碼','設定折抵金額或百分比，結帳時輸入代碼套用。'],
  ['test','優惠試算','輸入三張明信片，先看看折扣後的應收金額。試算不會產生交易。'],
  ['history','交易概覽','選擇期間查看每小時的營收，再比較不同商品的銷量。'],
  ['sales','商品銷量','選「所有分類」看銷量佔比，不含整理用分類。點選圓環色塊或分類名稱，就能比較該分類的商品。'],
  ['orders','交易紀錄','選擇一筆訂單核對收據。若需作廢，填入原因後再確認。'],
  ['revenue','商品營收','填入每款商品的整批印製成本，再看單品利潤與回本進度。'],
  ['events','活動歷程','選擇場次預覽成績。按「設為目前場次」才會切換記帳對象。'],
  ['compare','歷史場次比較','勾選想比較的場次，並排核對營收、成本和利潤。'],
  ['design','基本設定','切換介面語言，修改攤位名稱和副標。設定會套用到所有場次。'],
  ['look','外觀設計','先挑一款風格，再微調攤棚、按鈕、收據與圖表的顏色。'],
  ['labels','圖示與文字','自訂選單名稱與按鈕文字，也能上傳自己的圖示。'],
  ['backup','資料與備份','匯出完整備份。匯入會取代所有場次，請先核對資料。'],
  ['help','使用說明','跟著練習熟悉結帳流程，或用關鍵字搜尋常見問題。']
];
const choice = document.querySelector('#screen-choice');
const device = document.querySelector('#screen-device');
function showScreen(key) {
  const phone = device.value === 'mobile';
  const list = screens.filter(([id]) => phone || id !== 'bag');
  const index = Math.max(0,list.findIndex(([id]) => id === key));
  const [id,title,tip] = list[index];
  choice.replaceChildren(...list.map(([value,name]) => new Option(name,value)));
  choice.value = id;
  document.querySelector('#image-title').textContent = '實際畫面 · 範例資料';
  document.querySelector('#screen-tip').textContent = tip;
  document.querySelector('#screen-count').textContent = (index+1)+' / '+list.length;
  imageSource = 'assets/'+id+(phone?'-mobile':'')+'.webp';
  dialogImage.alt = title+' · '+device.selectedOptions[0].text+'實際操作畫面，範例資料';
  dialogImage.width = phone?390:1440;
  dialogImage.height = phone?844:940;
  imageMode(false);
  loadDialogImage();
}
function stepScreen(delta) {
  const n = choice.length;
  showScreen(choice.options[(choice.selectedIndex+delta+n)%n].value);
}
document.querySelector('#prev-screen').onclick = () => stepScreen(-1);
document.querySelector('#next-screen').onclick = () => stepScreen(1);
choice.onchange = device.onchange = () => showScreen(choice.value);
dialog.addEventListener('keydown',event => {
  if(event.target.matches('select,.dialog-scroll') || event.altKey || event.ctrlKey || event.metaKey) return;
  if(event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepScreen(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
document.querySelector('#feature-zoom').addEventListener('click', event => {
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  trigger = event.currentTarget;
  device.value = mobile.matches ? 'mobile' : 'desktop';
  showScreen(selected);
  dialog.showModal();
  closeButton.focus();
});
sizeButton.addEventListener('click',()=>imageMode(!originalSize));
document.querySelector('#retry-image').addEventListener('click',loadDialogImage);
closeButton.addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const focusable=[...dialog.querySelectorAll('a[href],select,button:not([disabled]),[tabindex="0"]')].filter(el=>!el.closest('[hidden]'));
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
});
