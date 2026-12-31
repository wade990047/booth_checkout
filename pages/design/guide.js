const guideImage=new URL('../home/assets/art-shop.svg',document.currentScript.src).href;
function bindPracticeGuide(){
 const root=$('.practice-guide');
 if(!root)return;
 const find=s=>root.querySelector(s);
 const lang=currentLanguage(),pick=(zh,en,ja)=>lang==='ja'?ja:lang==='en'?en:zh;
 const topics=['商品與庫存','優惠活動','交易與報表','活動歷程','資料與備份'];
 const lessons=[
  [ui('開攤前'),pick('備妥商品與庫存','Prepare products and stock','商品と在庫を準備'),pick('確認活動場次與裝置時間|設定商品分類、價格和起始庫存|檢查優惠條件，匯出開攤前備份','Check the event and device clock|Set categories, prices and opening stock|Review offers and export a backup','イベントと端末時刻を確認|カテゴリ、価格、初期在庫を設定|特典を確認しバックアップを保存')],
  [ui('現場收款'),pick('核對應收再結帳','Check the total before checkout','金額を確認して会計'),pick('點選商品，核對購物袋數量|確認折扣、贈品與應收金額|收款後按「結帳」，確認交易已記錄','Select products and check quantities|Check offers, gifts and total due|Collect payment, check out and verify the sale','商品を選び数量を確認|割引、特典と請求額を確認|入金後に会計し、取引を確認')],
  [ui('收攤後'),pick('對帳與備份','Review and back up','精算とバックアップ'),pick('到交易紀錄核對訂單和營收|清點庫存，補齊整批印製成本|匯出所有活動，確認下載完成','Verify sales against receipts|Count stock and enter print costs|Export all events and verify the download','伝票と売上を照合|在庫を数え、印刷費の総額を入力|全イベントを書き出し保存を確認')]
 ];
 const button=(attr,label)=>`<button type="button" ${attr}>${label}</button>`;
 root.innerHTML=`<div class="guide-top"><h2>${pick('跟著做一次','Try a practice sale','操作を練習')}</h2><div>${lessons.map(([name],i)=>button('data-lesson="'+i+'"',name)).join('')}</div></div>
 <div class="lesson"><div class="instructions"></div><div class="desk"><div class="practice-card"></div><small>${pick('練習用範例，不會建立交易或修改庫存。','Practice only. No sales or stock changes are saved.','練習用です。取引や在庫には影響しません。')}</small></div></div>
 <section class="questionBank"><div class="guide-top"><h2>${ui('常見問題')} <small role="status"></small></h2><input type="search" autocomplete="off" aria-label="${ui('常見問題')}" placeholder="${pick('搜尋展示品、折扣、備份…','Search stock, discounts, backups…','展示品、割引、バックアップを検索…')}"></div>
 <div class="filters">${['所有',...topics].map((g,i)=>button('data-topic="'+i+'"',i?ui(g):pick('全部','All','すべて'))).join('')}</div><div class="answers"></div>${button('class="more"','')}</section>
 <p class="guide-reminder">${ui('資料只保存在目前的瀏覽器，不會跨裝置同步。清除網站資料前，請先匯出備份。')}</p>
 <a href="https://github.com/wade990047/booth_checkout#readme" target="_blank" rel="noopener">${ui('完整使用說明')}</a>`;
 // Exercises never read or mutate a real cart.
 let ix=0,stock=3,qty=0,sold=0;
 function view(){
  root.querySelectorAll('[data-lesson]').forEach((b,i)=>b.setAttribute('aria-pressed',i===ix));
  const [,title,list]=lessons[ix];
  find('.instructions').innerHTML=`<small>${ix+1} / 3</small><h2>${title}</h2><ol>${list.split('|').map(s=>'<li>'+s+'</li>').join('')}</ol>
  <div>${button('data-prev '+(ix?'':'disabled'),ui('上一步'))}${button('data-next class="primary"',ix===2?pick('重新練習','Restart','もう一度'):ui('下一步'))}</div>`;
  const amount=ix?qty:stock;
  const unit=pick(' 件','', ' 点');
  find('.practice-card').innerHTML=`<strong>${[pick('試著設定庫存','Set stock','在庫を設定'),pick('試著調整購買數量','Set quantity','購入数を設定'),pick('核對練習結果','Review results','結果を確認')][ix]}</strong>
  <div class="practice-item"><img src="${guideImage}" alt=""><div>${pick('小攤帆布袋','Canvas bag','トートバッグ')}<h3>NT$ 180</h3><small>${pick('剩餘','Remaining','残り')} ${stock-sold}${unit}</small></div></div>
  ${ix===2?`<p>${pick('售出','Sold','販売')} ${sold}${unit}　${pick('營收','Sales','売上')} NT$ ${sold*180}</p>${button('data-go',pick('回到收款練習','Practice again','会計に戻る'))}`:
  `<div class="practice-count">${ix?pick('購買數量','Quantity','購入数'):ui('起始庫存')}<div>${button('data-d="-1" aria-label="'+pick('減少','Decrease','減らす')+'" '+(amount<=(ix?0:Math.max(1,sold+qty))?'disabled':''),'−')}<b aria-live="polite">${amount}</b>${button('data-d="1" aria-label="'+pick('增加','Increase','増やす')+'" '+(amount>=(ix?stock-sold:99)?'disabled':''),'＋')}</div></div>
  ${ix?button('class="primary" data-pay '+(qty?'':'disabled'),pick('模擬結帳','Practice checkout','会計練習')+'　NT$ '+qty*180):button('class="primary" data-go',pick('套用並試算','Try checkout','会計へ'))}`}`;
 }
 const questions=guideQuestions.map(([topic,q,a,en,ea,ja,jp])=>[topic,pick(q,en,ja),pick(a,ea,jp)]);
 const input=find('input'),more=find('.more'),list=find('.answers');
 let group=0,full=false;
 function refresh(){
  const words=input.value.trim().toLowerCase().split(/\s+/);
  const matches=questions.filter(([tag,q,a])=>(!group||group===tag)&&words.every(w=>[ui(topics[tag-1]),q,a].join(' ').toLowerCase().includes(w)));
  const n=matches.length;
  root.querySelectorAll('[data-topic]').forEach((b,i)=>b.setAttribute('aria-pressed',i===group));
  find('[role=status]').textContent=n+pick(' 題',' results',' 件');
  const open=new Set([...list.querySelectorAll('details[open] summary')].map(s=>s.textContent));
  const visible=full||input.value.trim()||group?matches:matches.slice(0,6);
  const mid=Math.ceil(visible.length/2);
  const column=items=>'<div>'+items.map(([,q,a])=>`<details ${open.has(q)?'open':''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')+'</div>';
  list.innerHTML=n?column(visible.slice(0,mid))+column(visible.slice(mid)):pick('找不到相符的問題。','No matching questions. ','該当する質問がありません。')+button('data-clear-help',pick('清除篩選','Clear filters','絞り込みを解除'));
  more.hidden=n<=6||!!input.value.trim();
  more.textContent=full?pick('只顯示前 6 題','Show first 6','最初の6件のみ'):pick('查看全部 '+questions.length+' 題','Show all '+questions.length,'全'+questions.length+'件を表示');
 }
 input.oninput=()=>{full=false;refresh()};
 root.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if('topic' in d||'clearHelp' in d||b===more){
   if(b===more)full=!full;
   else{group=Number(d.topic||0);full=false;if(!group){input.value='';input.focus()}}
   refresh();
   if(b===more&&!full)more.scrollIntoView({block:'nearest'});
   return;
  }
  if('lesson' in d)ix=+d.lesson;
  else if('prev' in d)ix--;
  else if('next' in d){if(ix===2){ix=qty=sold=0;stock=3}else ix++}
  else if('go' in d)ix=1;
  else if('pay' in d){sold+=qty;qty=0;ix=2}
  else if('d' in d){if(ix)qty+=+d.d;else stock+=+d.d}
  else return;
  view();
  const target=d.d?find('[data-d="'+d.d+'"]'):find('[data-lesson][aria-pressed=true]');
  (target.disabled?find('[data-d]:not(:disabled)'):target)?.focus({preventScroll:true});
 };
 view();refresh();
}

// Topic, Chinese, English and Japanese question/answer pairs.
const guideQuestions=[
 [1,"庫存為 0，為什麼還能再賣一件？","新商品預設可販售一件展示品。若要保留展示品，請在「商品與庫存」的商品清單關閉「販售展示品」。","Why can I sell one more item at zero stock?","New products allow one display unit by default. Turn this off in the product list to keep it.","在庫がゼロでも販売できるのはなぜ？","初期設定では展示品を1点販売できます。残したい場合は商品一覧で展示品の販売をオフにします。"],
 [2,"優惠怎麼算？可以再用優惠碼嗎？","點購物袋內的活動名稱查看條件。同一商品採折抵最多的商品活動，再套用折抵最多的一個訂單活動。最後可輸入一組優惠碼並按「套用」。","Can I combine offers and a coupon?","Tap the offer in the bag for details. The best product offer applies per product, then the best order discount, then one coupon.","クーポンと割引を併用できますか？","バッグの特典名で条件を確認できます。各商品の最大割引、注文全体の最大割引の順に適用し、最後にクーポンを1つ使えます。"],
 [2,"為什麼商品分到的折扣金額看起來很奇怪？","訂單折扣會按金額比例分攤，也就是「權重折扣」。先扣掉商品本身的優惠，再看每款商品的小計占活動適用金額的比例。占比越高，分到的折扣越多。例如滿 300 元折 50 元，A 商品 200 元、B 商品 100 元，權重是 2 比 1。先取整元，A 折 33 元、B 折 16 元。剩下 1 元優先分給原單價較低的 B，所以最後分別折 33 元和 17 元，合計正好 50 元。若再使用優惠碼，會按整筆訂單中各商品折抵後的餘額重新分攤。","Why do individual discounts look uneven?","Order discounts are weighted by each eligible product’s subtotal after product offers. For a NT$50 discount on NT$300, items priced at NT$200 and NT$100 have a 2-to-1 split. Rounding down gives NT$33 and NT$16. The remaining NT$1 goes to the item with the lower original unit price, so the discounts are NT$33 and NT$17. A coupon is then split across the order using the remaining subtotals.","商品ごとの値引き額が端数になるのはなぜですか？","注文全体の値引き額は、商品別の割引を適用した後の対象商品の小計に応じて配分します。例えば合計300元で50元引きの場合、200元のAと100元のBの比率は2対1です。小数点以下を切り捨てると33元と16元になり、残りの1元は元の単価が低いBに配分します。最終的な値引き額は33元と17元で、合計50元です。クーポンを併用すると、値引き後の各商品の小計に応じて注文全体に配分します。"],
 [3,"如何對帳和計算利潤？","到「交易紀錄」查看明細與補寫備註。到「商品營收」輸入各商品的整批印製成本並儲存。利潤等於折扣後營收減去總成本。","How do I check profit?","Review orders and notes in Transactions. Enter the full print cost per product in Product revenue. Profit is net sales less total costs.","利益はどう確認しますか？","取引履歴で明細を確認し、商品別売上で印刷費総額を保存します。割引後の売上から総費用を引くと利益になります。"],
 [5,"換裝置時怎麼搬移資料？","先完成結帳、儲存修改，在原裝置匯出 JSON 備份。新裝置如有舊資料也請先備份。核對筆數後再還原，這會取代全部活動並清空購物袋。","How do I move to a new device?","Finish checkout and save. Export JSON from the old device. Back up any data on the new one before importing. Review counts first. Restoring replaces every event and clears the bag.","端末を変更するには？","会計と保存を済ませ、旧端末でJSONを書き出します。新端末のデータも先に保存してください。件数を確認して復元すると全イベントが置き換わり、バッグは空になります。"],
 [4,"查看舊活動會切換記帳場次嗎？","在活動歷程點選其他場次只會預覽報表。按「設為目前場次」後，才會切換到該場的資料。","Does viewing another event change the active one?","Viewing an event only previews its report. Activate it explicitly to record orders there.","過去のイベントを見ると記帳先も変わりますか？","レポートの閲覧だけでは変わりません。記帳先を変えるには対象イベントを有効にします。"],
 [2,"滿額贈需要手動加入贈品嗎？","符合條件時系統會自動加入贈品。請確認贈品庫存及單筆贈送上限，再核對購物袋。","Should I add free gifts manually?","Qualifying gifts are added automatically. Check stock, per-order limits and the bag before checkout.","特典は手動で追加しますか？","条件を満たすと自動で追加されます。在庫、上限とバッグの中身を確認してください。"],
 [1,"一件商品可以加入多個分類嗎？","可以。編輯商品時選擇多個分類，並指定要繼承編號的分類。","Can a product have multiple categories?","Select multiple categories when editing the product and choose which category supplies the ID prefix.","複数のカテゴリに登録できますか？","商品編集で複数のカテゴリを選択し、番号の接頭辞を引き継ぐカテゴリを指定します。"],
 [5,"關閉瀏覽器後，資料會消失嗎？","一般視窗會保留已儲存的資料。請避免使用無痕視窗，清除網站資料或更換裝置前先匯出備份。","Does closing the browser erase data?","Saved data stays in the same browser profile. Avoid private browsing and export before clearing site data or moving devices.","ブラウザを閉じるとデータは消えますか？","通常のブラウザに残ります。プライベートモードを避け、サイトデータの消去や端末変更の前に書き出してください。"],
 [1,"商品消失或無法點選，該怎麼辦？","先確認目前場次和分類，再到商品清單查看可售數量與販售狀態。暫停販售的商品會顯示但無法點選，封存的商品會隱藏。需要重新上架時，切回「販售中」。","Why is a product hidden or unavailable?","Check the event, category and available stock. Paused items cannot be selected and archived ones are hidden. Resume sales in the product list.","商品が表示されない、選べないときは？","イベント、カテゴリ、在庫を確認します。販売停止の商品は選べず、アーカイブ商品は非表示です。商品一覧で販売を再開できます。"],
 [1,"只顯示一個分類，庫存歸零會影響其他商品嗎？","會。「所有商品庫存歸零」會套用到所有分類，並保留交易紀錄與展示品設定。只想調整部分商品時，請逐項修改庫存。","Does resetting stock affect filtered-out products?","Yes. Resetting all stock covers all categories and retains transactions and display settings. Edit individual quantities for partial changes.","在庫リセットは他のカテゴリにも影響しますか？","はい。全カテゴリが対象で取引履歴と展示品設定は残ります。一部だけ変更する場合は個別に調整します。"],
 [2,"第二件優惠買四件，能折幾件？","四件商品都符合活動條件時，可享兩次折扣，優先折抵較低價的商品。例如第二件 30 元，兩件 150 元加兩件 120 元，結帳為 150＋150＋30＋30，共 360 元。","How many discounts apply to four items in a second-item deal?","Two, starting with the cheaper items. At NT$30 per discounted item, two NT$150 and two NT$120 items cost NT$360 in total.","2点目割引で4点買うとどうなりますか？","安い方から2点が対象です。2点目30元で150元と120元を各2点買うと合計360元です。"],
 [2,"滿 500 折 100，買 1,560 元能折多少？","若商品優惠後符合資格的金額為 1,560 元，就能折 3 次，共折 300 元。排除商品不計入門檻，多個訂單活動只採折抵最多的一個。","How much is 100 off every 500 on 1,560?","If the eligible subtotal after item discounts is 1,560, the discount is 300. Exclusions do not count. Only the best order offer applies.","500元ごとに100元引きで1,560元なら？","商品割引後の対象額が1,560元なら300元引きです。除外商品は含まず、注文割引は最大の1つを適用します。"],
 [3,"結錯帳，如何作廢並補回庫存？","到「交易紀錄」選取該筆收據，按「作廢訂單」，填寫原因並確認。系統會回補庫存並扣除該筆營收，原收據可在「作廢紀錄」查看。","How do I void a sale and restore stock?","Open the receipt, select Void order, enter the reason and confirm. Stock returns, revenue is reversed and the original receipt stays in the void log.","取引を取り消して在庫を戻すには？","取引履歴から伝票を選び、無効にする理由を入力して確定します。在庫が戻り売上から差し引かれ、元の伝票は無効履歴に残ります。"],
 [3,"可以補寫付款方式或取貨備註嗎？","在「交易紀錄」選取訂單，按「編輯備註」，輸入內容後按「儲存備註」。需要移除備註時，清空欄位再儲存即可。","Can I add a payment or pickup note?","Choose an order and edit its note. Save an empty note to remove it.","支払い方法や受取メモを追記できますか？","注文を選びメモを編集して保存します。空欄で保存すると削除できます。"],
 [3,"印製成本要填單件還是整批？","請填這項商品的整批印製總成本。例如印 50 份共花 1,000 元，填 1,000 即可。成本留白視為 0，可按 Enter 或 Ctrl＋S 儲存。","Should I enter unit or batch cost?","Use the full print run cost. For 50 copies costing 1,000 enter 1,000. Blank means zero. Save with Enter or Ctrl+S.","印刷費は単価ですか、総額ですか？","印刷費の総額を入力します。50部で1,000元なら1,000、空欄は0です。EnterまたはCtrl+Sで保存します。"],
 [4,"複製活動會帶入哪些資料？","商品、圖片、分類、優惠活動及優惠碼會一起複製，剩餘庫存成為新場次的起始庫存。已售出展示品的商品會從 0 開始，並關閉展示品販售。交易紀錄不複製，印製成本從 0 開始。","What is copied to a new event?","Products, images, categories, offers and coupons are copied with remaining stock. Sold display units start at zero with display sales off. Sales and costs do not carry over.","イベントの複製で何が引き継がれますか？","商品、画像、カテゴリ、特典、クーポンと残数を引き継ぎます。売れた展示品は在庫0で展示品販売オフになります。取引と費用は引き継ぎません。"],
 [4,"換場次需要重新設定語言和配色嗎？","不用。所有活動共用同一份設計，包含介面語言、攤位名稱、配色、按鈕文字、圖示與商品圖片位置。修改後記得儲存設計。","Do I need to set the language and colors again?","All events share the same language, name, colors, labels, icons and image position. Save after editing.","イベントごとに言語や色を設定しますか？","全イベントで言語、店名、色、ボタン名、アイコン、画像位置を共有します。変更後は保存してください。"],
 [5,"如何確認 JSON 備份已經下載？","在「設定」的「資料與備份」按匯出備份，再到瀏覽器下載清單或下載資料夾確認 JSON 檔案。上次啟動匯出的時間只代表開始下載，請確認檔案存在後再清除資料。","How do I confirm my JSON download?","After exporting, check the browser download list or folder for the JSON file. The export time only shows when it started.","JSONのダウンロードを確認するには？","書き出し後にダウンロード履歴またはフォルダでJSONを確認します。表示時刻は開始時刻です。"]
];
