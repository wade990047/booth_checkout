// Edit a single coupon without replacing its identity or past transactions.
function couponForm(index=-1){
 const current=db.coupons[index];
 openModal(uiTemplate`<div class="row"><h2>${current?ui('編輯優惠碼'):ui('新增優惠碼')}</h2><button id="close" class="icon">×</button></div>
 <p class="sub">每筆使用一組，於商品與訂單優惠後折抵。</p>
 <form id="couponForm"><div class="formgrid">
 <label class="field">優惠碼<input name="code" required maxlength="30" placeholder="例如 BOOTH10" value="${esc(current?.code)}"></label>
 <label class="field">折扣方式<select name="type"><option value="percent">百分比折抵（10 = 九折）</option><option value="fixed" ${current?.type==='fixed'?'selected':''}>固定金額折抵</option></select></label>
 <label class="field">折抵數值<input name="value" type="number" required min="1" step="1" value="${esc(current?.value)}"></label></div>
 <p id="codeError" role="alert"></p><div class="formactions"><button type="submit" class="primary">${current?ui('儲存'):ui('新增優惠碼')}</button></div></form>`);
 $('#close').onclick=closeModal;
 $('#couponForm').onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target);
  const coupon={...current,id:current?.id||uid(),code:String(f.get('code')).trim().toUpperCase(),type:f.get('type'),value:+f.get('value')};
  const fail=text=>$('#codeError').textContent=ui(text);
  if(!coupon.code||!Number.isSafeInteger(coupon.value))return fail('請確認優惠碼與折抵數值');
  if(coupon.type==='percent'&&coupon.value>100)return fail('百分比不可超過 100');
  if(db.coupons.some((x,i)=>i!==index&&x.code.toUpperCase()===coupon.code))return fail('優惠碼已存在');
  const next=structuredClone(db);
  if(current)next.coupons[index]=coupon;else next.coupons.push(coupon);
  if(persist(next)){
   if(current&&code.toUpperCase()===current.code.toUpperCase())code='';
   closeModal();render();
  }
 };
}
function deleteCode(index){
 const current=db.coupons[index];
 confirmDialog(ui('刪除優惠碼？'),esc(current.code),()=>{
  const next=structuredClone(db);next.coupons.splice(index,1);
  if(persist(next)){if(code.toUpperCase()===current.code.toUpperCase())code='';render()}
 });
}
