'use strict';
// Presentation only. No access to the POS database or storage.
const features = {
  "shop": [
    "現場結帳",
    "點選作品，核對應收。",
    "從分類索引或搜尋找到作品，點圖片加入購物袋。商品名稱下方顯示定價，購物袋列出折扣與應收金額。",
    [
      "一般庫存不足時提醒拿展示品",
      "完成結帳後保留上一筆交易入口"
    ],
    "請自行完成收款，再按結帳。小攤日常不會扣款或開立發票。"
  ],
  "inventory": [
    "商品與庫存",
    "找出快賣完的作品。",
    "用分類索引整理作品，依庫存狀態篩選商品，快速找到只剩展示品的款式。",
    [
      "分開顯示一般剩餘與合計可售",
      "調整低庫存提醒門檻，批次管理展示品"
    ],
    "新商品預設可販售一件展示品。若要保留樣品，請關閉「販售展示品」。同一件商品可屬於多個分類。"
  ],
  "promotions": [
    "優惠管理",
    "開攤前，先試算一次。",
    "用票券查看優惠條件，選擇商品、數量與優惠碼，預先核對客人實際要付的金額。",
    [
      "支援組合價、滿額贈與第 n 件優惠",
      "試算不影響購物袋、庫存或交易"
    ],
    "系統先計算商品優惠，再選擇適用的訂單優惠，最後折抵一組優惠碼。試算使用已儲存的規則。"
  ],
  "history": [
    "交易與報表",
    "查一筆收據，看整場成果。",
    "用圖表比較作品銷量與營收，從訂單清單打開收據，查看商品、折扣與備註。",
    [
      "分開查看付費商品件數與贈送數量",
      "查看營收排行、整批成本與回收率"
    ],
    "商品營收只計入篩選商品。交易紀錄顯示符合條件的完整訂單。整批成本不按日期分攤。"
  ],
  "events": [
    "活動歷程",
    "每一場市集，都有自己的紀錄。",
    "替場次加上橫幅、地點和攤位編號。預覽過去的成績，回到結帳時仍然記在原本場次。",
    [
      "各場商品、優惠、交易與成本分開保存",
      "複製剩餘庫存和優惠，準備下一場"
    ],
    "按「設為目前場次」才會切換記帳。建立場次會直接進入新場次。試用模式不讀取正式活動。"
  ],
  "design": [
    "設定",
    "留住你的攤位風格。",
    "調整品牌名稱、色彩與圖示。從「資料與備份」匯出全部場次，帶到另一部裝置。",
    [
      "支援繁中、English、日本語",
      "匯出包含活動橫幅與共用外觀"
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
