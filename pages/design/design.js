const designDefaults={language:'zh-Hant',brand:'小攤日常',tagline:'LITTLE BOOTH',shopName:'商品選購',inventoryName:'庫存總覽',categoriesName:'分類管理',historyName:'交易紀錄',revenueName:'營收統計',promotionsName:'優惠活動',eventsName:'活動歷程',designName:'頁面設計',footer:'讓每一次出攤，都井然有序。',photoBackground:'#eeeeee',photoOffset:0,background:'#f6f7f3',surface:'#ffffff',text:'#253c35',muted:'#52675d',accent:'#285b4d',button:'#285b4d',buttonText:'#ffffff',secondary:'#ffffff',secondaryText:'#253c35',danger:'#fff5f2',dangerText:'#b75343'};
const buttonDefaults={'new':'新增商品','coupons':'優惠碼','checkout':'結帳','cancel':'取消','apply':'套用','export':'匯出備份','import':'匯入備份','edit':'編輯','deleteTx':'刪除並返還庫存','demo':'試用範例商品','saveProduct':'儲存商品','back':'取消','deleteProduct':'刪除商品','saveCategory':'新增分類','cropCancel':'取消裁切','cropDone':'套用圖片','yes':'確認','no':'返回','addCoupon':'新增優惠碼','deleteCoupon':'刪除'};
// The saved design contains plain hex colors. Derive missing roles for older backups.
const designColorGroups=[
 ['導覽與攤棚',[
  ['awning','棚架條紋'],['awningLight','棚架淺色條紋'],['logo','攤棚圖示背景'],['logoText','攤棚圖示線條'],
  ['sidebar','功能列底色'],['navButton','選單按鈕'],['navText','選單文字與圖示'],['navActive','目前頁面按鈕'],['navActiveText','目前頁面文字']
 ]],
 ['購物袋與明細',[['receipt','收據底色'],['receiptText','收據文字'],['receiptLine','收據分隔線']]],
 ['管理頁與活動歷程',[
  ['panel','資訊區底色'],['panelText','資訊區文字'],['selected','選取列底色'],['selectedText','選取列文字'],
  ['eventBadge','場次日期與標籤'],['eventBadgeText','日期與標籤文字'],['eventSummary','場次統計底色'],
  ['deal','優惠活動選取色'],['dealText','優惠活動選取文字']
 ]],
 ['統計與報表',[
  ['report','統計區底色'],['reportText','統計區文字'],['highlight','重點數字與尖峰時段'],['hour','時段長條'],
  ['chart1','圖表色 1'],['chart2','圖表色 2'],['chart3','圖表色 3'],['chart4','圖表色 4'],['chart5','圖表色 5'],['chart6','圖表色 6']
 ]]
];
const designRoles=designColorGroups.flatMap(([,fields])=>fields.map(([k])=>k));
function blendDesign(a,b,weight){
 return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-weight)+parseInt(b.slice(i,i+2),16)*weight).toString(16).padStart(2,'0')).join('');
}
const styleAccents={
 '#285b4d':['#ffdf92','#689181','#e7f0e9','#fff5d9','#fcf3df','#214f43','#286556','#d29132','#8181bd','#c76b56','#5793b2','#879c44'],
 '#875317':['#ffdc88','#bc873f','#f6e8cf','#fff1bd','#fff6dd','#70431b','#875317','#dd9d35','#567d78','#ba5b41','#8b728d','#8a963a'],
 '#91395d':['#ffcbdb','#ba6884','#f9e4eb','#ffe2ec','#fff0f4','#7b3051','#973e64','#db8791','#916db4','#ce7537','#4a8780','#6178aa'],
 '#205f80':['#aee4fc','#4e91ac','#ddecf6','#d9f2ff','#eff9ff','#194b69','#205f80','#51a4ab','#7970b0','#d38838','#bc6373','#64935a'],
 '#674132':['#efc5a0','#986951','#ecdfd3','#ffe4ca','#fff2e6','#533328','#674132','#c28248','#5d8578','#ae5061','#7371aa','#8e993d']
};
function designPalette(d){
 const {accent:a,surface:s,text:t}=d,mix=w=>blendDesign(s,a,w);
 const [navActive,awning,sidebar,selected,receipt,report,...chart]=styleAccents[a.toLowerCase()]||[mix(.24),mix(.72),mix(.1),mix(.13),mix(.06),a,a,...styleAccents['#285b4d'].slice(7)];
 const classic=a.toLowerCase()==='#285b4d';
 const panel=classic?'#e7f1ea':mix(.09);
 const on=color=>contrastRatio(color,'#ffffff')>=4.5?'#ffffff':'#101711';
 return {
  awning,awningLight:classic?'#fffaf0':s,logo:a,logoText:on(a),sidebar,navButton:s,navText:t,navActive,navActiveText:t,
  receipt,receiptText:classic?'#44372b':t,receiptLine:blendDesign(receipt,t,.45),
  panel,panelText:t,selected,selectedText:t,eventBadge:a,eventBadgeText:on(a),eventSummary:panel,deal:a,dealText:on(a),
  report,reportText:on(report),highlight:navActive,hour:blendDesign(report,s,.68),
  ...Object.fromEntries(chart.map((c,i)=>['chart'+(i+1),c]))
 };
}
function themeValues([,background,surface,text,accent,muted,photoBackground]){
 const base={background,surface,text,accent,muted,photoBackground,button:accent,buttonText:'#ffffff',secondary:surface,secondaryText:text,danger:blendDesign(surface,'#ce3926',.07),dangerText:'#96352b'};
 return {...base,...designPalette(base)};
}
function designColorInputs(fields,d){
 return fields.map(([k,label])=>`<label class="color-field"><input type="color" name="${k}" value="${d[k]}" aria-label="${ui(label)}"><span>${ui(label)}<small data-color-value="${k}">${d[k]}</small></span></label>`).join('');
}
function extraColorInputs(d){
 return designColorGroups.map(([title,fields])=>`<h4>${ui(title)}</h4><div class="color-grid">${designColorInputs(fields,d)}</div>`).join('');
}
function designSettings(source=designDraft||sharedDesign()){const d={...designDefaults,buttons:{...buttonDefaults},icons:cleanIcons(source?.icons)};if(source&&typeof source==='object'){for(const k of Object.keys(designDefaults)){if(k==='photoOffset'){const n=Number(source[k]);if(Number.isFinite(n))d[k]=Math.max(-100,Math.min(100,Math.round(n)));continue}if(typeof source[k]!=='string')continue;if(String(designDefaults[k]).startsWith('#')){if(/^#[0-9a-f]{6}$/i.test(source[k]))d[k]=source[k]}else d[k]=source[k].slice(0,k==='footer'?200:80)}for(const k of Object.keys(buttonDefaults)){if(typeof source.buttons?.[k]==='string')d.buttons[k]=source.buttons[k].slice(0,24)}}const palette=designPalette(d);
 for(const k of designRoles)d[k]=typeof source?.[k]==='string'&&/^#[0-9a-f]{6}$/i.test(source[k])?source[k]:palette[k];
 d.language=normalizeLanguage(source?.language);for(const k of ['brand','tagline','shopName','inventoryName','categoriesName','historyName','revenueName','promotionsName','eventsName','designName','footer'])d[k]=localizedDefault(d[k],designDefaults[k],d.language);for(const k of Object.keys(buttonDefaults))d.buttons[k]=localizedDefault(d.buttons[k],buttonDefaults[k],d.language);return d}
function applyButtonDesign(root=document,d=designSettings()){root.querySelectorAll('button').forEach(b=>{let key=b.dataset.action||b.id;if(b.matches('#productForm button[type=submit]'))key='saveProduct';if(b.matches('#couponForm button:not([type])'))key='addCoupon';if(b.hasAttribute('data-delete-coupon'))key='deleteCoupon';if(!Object.prototype.hasOwnProperty.call(d.buttons,key))return;if(key==='edit'&&b.classList.contains('edit'))return;b.setAttribute('aria-label',d.buttons[key].trim()||ui(buttonDefaults[key]));b.title=d.buttons[key].trim()?'':buttonDefaults[key];if(key==='edit'&&b.classList.contains('edit'))return;const amount=key==='checkout'?b.textContent.match(/NT\$[\s\S]*/)?.[0]:'';b.textContent=(key==='new'?'＋ ':key==='coupons'?'♧ ':'')+d.buttons[key]+(amount?'　'+amount:'')});applyIcons(root,d)}
function applyDesign(d=designSettings()){document.documentElement.lang=d.language;for(const k of ['background','surface','text','muted','accent','button','buttonText','secondary','secondaryText','danger','dangerText','photoBackground',...designRoles])document.documentElement.style.setProperty('--design-'+k,d[k]);document.documentElement.style.setProperty('--photo-offset',d.photoOffset+'px');document.documentElement.style.setProperty('--photo-white-top',Math.max(0,d.photoOffset)+'px');document.documentElement.style.setProperty('--green',d.accent);document.documentElement.style.setProperty('--muted',d.muted);document.title=[d.brand,d[page+'Name']].filter(x=>x.trim()).join(' · ');const brand=document.querySelector('.brand strong');if(brand){brand.textContent=d.brand;brand.title=d.brand;}const tag=document.querySelector('.eyebrow');if(tag){tag.textContent=d.tagline;tag.title=d.tagline;}for(const p of ['shop','inventory','categories','history','revenue','promotions','events','design']){const nav=document.querySelector(`[data-page="${p}"]`);if(nav){const displayName=groupLabel(p,d);const icon=nav.querySelector('span');nav.setAttribute('aria-label',displayName.trim()||ui(designDefaults[p+'Name']));nav.title=d[p+'Name'].trim()?'':designDefaults[p+'Name'];const short={shop:'結帳',inventory:'商品',promotions:'優惠',history:'交易',events:'場次',design:'設定'};
 const compact=innerWidth<=800&&short[p]&&displayName===ui(groups[p],d.language);
 nav.replaceChildren(icon,document.createTextNode(compact?(d.language==='en'&&innerWidth<390?({shop:'Sale',inventory:'Stock',promotions:'Deals',history:'Stats',events:'Events',design:'Setup'})[p]:ui(short[p],d.language)):displayName))}}const title=document.querySelector('.topbar h1');if(title)title.textContent=groupLabel(groupKey(),d);const footer=document.querySelector('#customFooter');if(footer)footer.textContent=d.footer;applyButtonDesign(document,d)}
function designHTML(){const d=designSettings();iconDraft={...d.icons};const field=(k,label,large=false)=>`<label class="field">${ui(label)}${large?`<textarea name="${k}" rows="3" maxlength="200">${esc(d[k])}</textarea>`:`<input name="${k}" value="${esc(d[k])}" maxlength="80">`}</label>`;const colors=[['photoBackground',ui('商品圖片後方背景')],['background',ui('頁面背景')],['surface',ui('卡片與選單背景')],['text',ui('主要文字')],['muted',ui('輔助文字')],['accent',ui('主題色／選中分類')],['button',ui('主要按鈕背景')],['buttonText',ui('主要按鈕文字')],['secondary',ui('一般按鈕背景')],['secondaryText',ui('一般按鈕文字')],['danger',ui('刪除按鈕背景')],['dangerText',ui('刪除按鈕文字')]];return uiTemplate`<section class="view design-view"><form id="designForm"><p class="notice">所有活動共用這份設計。儲存後，現有與新建活動都會套用。</p><div class="design-section"><h3>介面語言</h3><label class="field">預設使用語言<select name="language" id="designLanguage"><option value="zh-Hant" ${d.language==='zh-Hant'?'selected':''}>繁體中文</option><option value="en" ${d.language==='en'?'selected':''}>English</option><option value="ja" ${d.language==='ja'?'selected':''}>日本語</option></select></label><p class="sub">語言會隨設計保存，重新開啟仍套用。商品、分類、活動名稱及自訂文字保留原文；金額維持 NT$。</p></div><div class="design-intro"><div><h2>把小攤，變成你的樣子。</h2><p class="sub">所有文字欄位皆可留白。修改時即時預覽，按下儲存後保留設定，並隨資料備份保存。</p></div><span class="design-tag">外觀設定</span></div><div class="design-section"><h3>攤位名稱</h3><div class="formgrid">${field('brand',ui('網站名稱（左上角與瀏覽器標題）'))}${field('tagline',ui('左上角副標'))}${['shop','inventory','categories','history','revenue','promotions','events','design'].map(p=>field(p+'Name',({shop:ui('商品選購'),inventory:ui('庫存總覽'),categories:ui('分類管理'),history:ui('交易紀錄'),revenue:ui('營收統計'),promotions:ui('優惠活動'),events:ui('活動歷程'),design:ui('頁面設計')})[p]+ui('・選單與頁面名稱'))).join('')}</div></div><div class="design-section"><h3>02　頁面與按鈕配色</h3><div class="color-grid">${designColorInputs(colors,d)}</div>${extraColorInputs(d)}<div class="design-samples"><button type="button" class="primary" id="primarySample">主要按鈕</button><button type="button">一般按鈕</button><button type="button" class="danger">刪除按鈕</button><span class="sub">按鈕樣式預覽</span></div><p id="contrastNote" class="sub" role="status"></p></div><div class="design-section"><h3>03　按鈕文字</h3><div class="formgrid">${Object.entries(buttonDefaults).map(([k,label])=>`<label class="field">${ui(label)}${({new:ui('（新增商品）'),back:ui('（商品視窗）'),cancel:ui('（清空購物袋）'),deleteCoupon:ui('（優惠碼）')}[k]||'')}<input name="btn_${k}" value="${esc(d.buttons[k])}" maxlength="24"></label>`).join('')}</div><p class="sub">只調整顯示文字，原本的按鈕功能與金額顯示保持不變。</p></div><div class="design-section"><h3>04　左下角自訂文字</h3>${field('footer',ui('自訂小文字（可換行、可留白）'),true)}<p class="sub">上方的資料儲存狀態會保留顯示。</p></div>${productImageDesignHTML(d)}${iconsHTML()}<div class="design-savebar"><span id="designState" class="sub" role="status">設定已儲存</span><div class="actions"><button type="button" id="designReset">恢復預設</button><button type="button" id="designDiscard">放棄變更</button><button type="submit" class="primary">儲存設計</button></div></div></form></section>`}
function readDesignForm(){const f=new FormData(document.querySelector('#designForm'));return designSettings({icons:iconDraft,...Object.fromEntries([...Object.keys(designDefaults),...designRoles].map(k=>[k,String(f.get(k)??'')])),buttons:Object.fromEntries(Object.keys(buttonDefaults).map(k=>[k,String(f.get('btn_'+k)??'')]))})}
function contrastRatio(a,b){const lum=h=>{const v=h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function bindDesign(){const form=document.querySelector('#designForm');if(!form)return;const preview=()=>{const d=readDesignForm();designDraft=d;applyDesign(d);form.querySelectorAll('[data-color-value]').forEach(e=>e.textContent=d[e.dataset.colorValue]);document.querySelector('#primarySample').textContent=d.buttons.checkout;document.querySelector('#designState').textContent=ui('有尚未儲存的變更');const low=[[ui('主要按鈕'),d.button,d.buttonText],[ui('一般按鈕'),d.secondary,d.secondaryText],[ui('刪除按鈕'),d.danger,d.dangerText],[ui('頁面文字'),d.background,d.text],[ui('卡片文字'),d.surface,d.text],...[
 ['攤棚圖示線條','logo','logoText'],['選單文字與圖示','navButton','navText'],['目前頁面文字','navActive','navActiveText'],
 ['收據文字','receipt','receiptText'],['資訊區文字','panel','panelText'],['選取列文字','selected','selectedText'],
 ['日期與標籤文字','eventBadge','eventBadgeText'],['優惠活動選取文字','deal','dealText'],['統計區文字','report','reportText'],
 ['重點數字與尖峰時段','report','highlight'],['場次統計底色','eventSummary','panelText']
 ].map(([label,bg,fg])=>[ui(label),d[bg],d[fg]])].filter(([,a,b])=>contrastRatio(a,b)<4.5).map(([label])=>label);document.querySelector('#contrastNote').textContent=low.length?ui('提醒：')+low.join('、')+ui('對比偏低，建議調整以方便閱讀。'):ui('✓ 配色對比清楚')};bindIcons(preview);form.oninput=e=>{if(e.target.name!=='language')preview()};form.elements.language.onchange=()=>{designDraft=readDesignForm();render();document.querySelector('#designState').textContent=ui('有尚未儲存的變更');document.querySelector('#designLanguage').focus()};form.onsubmit=e=>{e.preventDefault();if(saveSharedDesign(readDesignForm())){designDraft=null;render();toast(ui('頁面設計已儲存並套用'))}};document.querySelector('#designDiscard').onclick=()=>{designDraft=null;render();toast(ui('已回復儲存的設計'))};document.querySelector('#designReset').onclick=()=>{const d=designSettings({});iconDraft={};Object.keys(iconLabels).forEach(refreshIconSetting);for(const k of [...Object.keys(designDefaults),...designRoles])form.elements[k].value=d[k];for(const k of Object.keys(buttonDefaults))form.elements['btn_'+k].value=d.buttons[k];preview();render();document.querySelector('#designState').textContent=ui('有尚未儲存的變更');toast(ui('已預覽預設設計；按儲存後生效'))}}





function productImageDesignHTML(d){const p=db.products[0];return ui('<div class="design-section"><h3>05　商品圖片位置</h3><p class="sub">圖片完整置中顯示，不再放大裁掉上下邊緣。負數向上，正數向下；向下後上方空間固定填白。</p><div class="image-design-row"><label class="field">上下位移（−100 至 100 px）<input type="number" name="photoOffset" min="-100" max="100" step="1" value="')+d.photoOffset+ui('"><small class="sub">套用到所有商品圖片，0 為原位。</small></label><div class="photo image-design-preview"><img src="')+esc(p?.image||illustration(0))+ui('" alt="商品位置即時預覽"></div></div></div>')}
