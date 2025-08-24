
const APP_KEY = "micropos_v2";
const DB = {products: [], customers: [], suppliers: [], sales: [], purchases: [], cash: [], expenses: [], settings: { storeName:"متجر افتراضي", currency:"₪", tax:0 }};
function uid(){ return Math.random().toString(36).slice(2,9) + Date.now().toString(36).slice(-4) }
function fmt(n){ try{ const cur = getSettings().currency || "₪"; return new Intl.NumberFormat('ar-EG',{minimumFractionDigits:2}).format(+n) + " " + cur }catch{ return n + " ₪"} }
function loadDB(){ const raw = localStorage.getItem(APP_KEY); if(!raw){ localStorage.setItem(APP_KEY, JSON.stringify(DB)); return structuredClone(DB); } try{ const data = JSON.parse(raw); return Object.assign(structuredClone(DB), data); }catch(e){ console.warn(e); return structuredClone(DB); } }
function saveDB(data){ localStorage.setItem(APP_KEY, JSON.stringify(data)); }
function getSettings(){ return loadDB().settings || DB.settings }
function setSettings(s){ const d=loadDB(); d.settings = s; saveDB(d); toast("تم حفظ الإعدادات"); }
function requireAuth(){ const logged = sessionStorage.getItem("auth"); if(!logged){ location.href = "login.html"; } }
function logout(){ sessionStorage.removeItem("auth"); location.href = "login.html" }
function toast(msg){ const t=document.querySelector('.toast'); if(!t) return; t.textContent = msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'), 2200); }
function confirmDialog(message, onYes){ if(confirm(message)) onYes?.(); }
function seedIfEmpty(){ const d = loadDB(); if((d.products||[]).length) return; d.products = [
  {id:uid(), name:"سكر أبيض 1ك", category:"مواد غذائية", sku:"S-1001", costPrice:5, salePrice:6.5, qty:50, minQty:10},
  {id:uid(), name:"زيت دوار 1ل", category:"زيوت", sku:"O-2001", costPrice:12, salePrice:15, qty:30, minQty:8},
]; d.customers = [{id:uid(), name:"زبون نقدي", phone:"", balance:0},{id:uid(), name:"المؤسسة العربية", phone:"0599-000000", balance:0},];
d.suppliers = [{id:uid(), name:"شركة التوريد الحديثة", phone:"0599-111111", balance:0},];
d.settings = {storeName:"متجر النور", currency:"₪", tax:0}; saveDB(d); }

function sidebar(active){
  const s = document.querySelector('#storeName');
  if(s){ s.textContent = (loadDB().settings?.storeName || 'متجر'); }
  const links = [
    ['index.html','🏠','اللوحة','home'],
    ['inventory.html','📦','المخزون','inventory'],
    ['customers.html','👥','العملاء','customers'],
    ['suppliers.html','🚚','الموردون','suppliers'],
    ['sales.html','🧾','فواتير البيع','sales'],
    ['purchases.html','📦','فواتير الشراء','purchases'],
    ['cash.html','💰','الصندوق والدفعات','cash'],
    ['expenses.html','💳','المصروفات','expenses'],
    ['reports.html','📊','التقارير','reports'],
    ['settings.html','⚙️','الإعدادات','settings'],
  ];
  const nav = document.querySelector('.nav');
  if(nav){ nav.innerHTML = links.map(([href,ico,txt,id]) => `<a href="${href}" class="${active===id?'active':''}"><span class="ico">${ico}</span><span>${txt}</span></a>`).join(''); }
  const tgl = document.querySelector('.toggle'); const sb = document.querySelector('.sidebar'); tgl?.addEventListener('click', ()=> sb.classList.toggle('open'));
  document.querySelector('#btnExport')?.addEventListener('click', exportBackup);
  const imp = document.querySelector('#fileImport'); imp?.addEventListener('change', e=> importBackup(e.target.files[0]));
  document.querySelector('#btnLogout')?.addEventListener('click', logout);
}

/* Inventory */
function findById(arr,id){ return (arr||[]).find(x=>x.id===id) }
function refreshInventory(){ const d = loadDB(); const tbody = document.querySelector('#invBody'); if(!tbody) return;
  tbody.innerHTML = (d.products||[]).map(p=>`
    <tr><td>${p.name}</td><td>${p.category||'-'}</td><td>${p.sku||'-'}</td><td>${p.qty}</td>
      <td>${fmt(p.costPrice)}</td><td>${fmt(p.salePrice)}</td><td>${p.minQty||0}</td>
      <td><button class="btn btn-warning" onclick="editProduct('${p.id}')">تعديل</button>
          <button class="btn btn-danger" onclick="deleteProduct('${p.id}')">حذف</button></td></tr>`).join("");
  const low = (d.products||[]).filter(p=> +p.qty <= +p.minQty); const warn = document.querySelector('#lowStock'); if(warn){ warn.innerHTML = low.length ? `تنبيه: ${low.length} صنف منخفض` : ''; } }
function addProductFromForm(e){ e.preventDefault(); const d = loadDB(); const f = e.target; const item = {
  id: uid(), name: f.name.value.trim(), category: f.category.value.trim(), sku: f.sku.value.trim(), costPrice: +f.costPrice.value||0, salePrice: +f.salePrice.value||0, qty: +f.qty.value||0, minQty: +f.minQty.value||0,
}; d.products.push(item); saveDB(d); f.reset(); refreshInventory(); toast("تمت إضافة المنتج"); }
function editProduct(id){ const d = loadDB(); const p = findById(d.products,id); if(!p) return; const m = document.querySelector('#productModal'); m.classList.add('open');
  m.querySelector('[name=id]').value = p.id; m.querySelector('[name=name]').value = p.name; m.querySelector('[name=category]').value = p.category; m.querySelector('[name=sku]').value = p.sku;
  m.querySelector('[name=costPrice]').value = p.costPrice; m.querySelector('[name=salePrice]').value = p.salePrice; m.querySelector('[name=qty]').value = p.qty; m.querySelector('[name=minQty]').value = p.minQty; }
function saveProductEdit(e){ e.preventDefault(); const d = loadDB(); const f = e.target; const id = f.id.value; const p = findById(d.products,id); if(!p) return;
  Object.assign(p, { name:f.name.value.trim(), category:f.category.value.trim(), sku:f.sku.value.trim(), costPrice:+f.costPrice.value||0, salePrice:+f.salePrice.value||0, qty:+f.qty.value||0, minQty:+f.minQty.value||0, });
  saveDB(d); document.querySelector('#productModal').classList.remove('open'); refreshInventory(); toast("تم حفظ التعديل"); }
function deleteProduct(id){ if(!confirm("تأكيد حذف المنتج؟")) return; const d=loadDB(); d.products = (d.products||[]).filter(p=>p.id!==id); saveDB(d); refreshInventory(); toast("تم الحذف"); }

/* People */
function refreshPeople(type){ const d=loadDB(); const list = type==='customers'? d.customers : d.suppliers; const tbody = document.querySelector('#peopleBody'); if(!tbody) return;
  tbody.innerHTML = (list||[]).map(p=>`
    <tr><td>${p.name}</td><td>${p.phone||'-'}</td><td>${fmt(p.balance||0)}</td>
    <td><button class="btn btn-warning" onclick="editPerson('${type}','${p.id}')">تعديل</button>
    <button class="btn btn-danger" onclick="deletePerson('${type}','${p.id}')">حذف</button></td></tr>`).join(""); }
function addPersonFromForm(type,e){ e.preventDefault(); const d=loadDB(); const f=e.target; const obj={id:uid(), name:f.name.value.trim(), phone:f.phone.value.trim(), balance:0};
  if(type==='customers') d.customers.push(obj); else d.suppliers.push(obj); saveDB(d); f.reset(); refreshPeople(type); toast("تمت الإضافة"); }
function editPerson(type,id){ const d=loadDB(); const list = type==='customers'? d.customers: d.suppliers; const p=findById(list,id); if(!p) return;
  const m=document.querySelector('#personModal'); m.classList.add('open'); m.querySelector('[name=type]').value = type; m.querySelector('[name=id]').value = p.id;
  m.querySelector('[name=name]').value = p.name; m.querySelector('[name=phone]').value = p.phone||''; }
function savePersonEdit(e){ e.preventDefault(); const d=loadDB(); const f=e.target; const type=f.type.value; const list = type==='customers'? d.customers: d.suppliers; const p=findById(list,f.id.value); if(!p) return;
  p.name = f.name.value.trim(); p.phone = f.phone.value.trim(); saveDB(d); document.querySelector('#personModal').classList.remove('open'); refreshPeople(type); toast("تم الحفظ"); }
function deletePerson(type,id){ if(!confirm("تأكيد حذف؟")) return; const d=loadDB(); if(type==='customers') d.customers = d.customers.filter(x=>x.id!==id); else d.suppliers = d.suppliers.filter(x=>x.id!==id);
  saveDB(d); refreshPeople(type); toast("تم الحذف"); }

/* Invoices */
function calcInvoiceTotals(items){ let subtotal = 0; for(const it of items){ subtotal += ((+it.qty||0) * (+it.price||0)); } const taxPerc = +getSettings().tax||0; const tax = subtotal * (taxPerc/100); const total = subtotal + tax; return {subtotal, tax, total}; }
function refreshInvoicePage(kind){ const d=loadDB(); const tbody=document.querySelector('#invListBody'); if(!tbody) return; const list = kind==='sales'? d.sales : d.purchases;
  tbody.innerHTML = (list||[]).map(v=>`
    <tr><td>${v.code}</td><td>${v.date}</td>
      <td>${kind==='sales'? (findById(d.customers,v.partyId)?.name||'-') : (findById(d.suppliers,v.partyId)?.name||'-')}</td>
      <td>${fmt(v.total||0)}</td>
      <td><span class="badge">${v.paymentType==='cash'?'نقدي':'آجل'}</span></td>
      <td><button class="btn btn-muted" onclick="viewInvoice('${kind}','${v.id}')">عرض</button>
      <button class="btn btn-danger" onclick="deleteInvoice('${kind}','${v.id}')">حذف</button></td></tr>`).join("");
  const sel = document.querySelector('#party'); if(sel){ const arr = (kind==='sales'? d.customers : d.suppliers); sel.innerHTML = arr.map(x=>`<option value="${x.id}">${x.name}</option>`).join(""); showPartyBalance(kind); }
  const prodSel = document.querySelector('#prod'); if(prodSel){ prodSel.innerHTML = (d.products||[]).map(p=>`<option value="${p.id}">${p.name} — مخزون:${p.qty}</option>`).join(""); }
  recalcInvoiceUI(); }
function showPartyBalance(kind){ const d=loadDB(); const id = document.querySelector('#party')?.value; if(!id) return;
  const p = kind==='sales'? findById(d.customers,id) : findById(d.suppliers,id); document.querySelector('#partyBal').textContent = fmt(p?.balance||0); }
function addItemToDraft(){ const d=loadDB(); const prodId = document.querySelector('#prod').value; const qty = +document.querySelector('#qty').value||1;
  const p = findById(d.products, prodId); if(!p) return; const price = +document.querySelector('#price').value || (p ? (p.salePrice||0) : 0);
  const tbody = document.querySelector('#draftBody'); const rowId = uid(); const line = qty * price;
  tbody.insertAdjacentHTML('beforeend', `<tr data-id="${rowId}"><td>${p.name}</td><td><input type="number" value="${qty}" min="1" class="lineQty" /></td><td><input type="number" value="${price}" min="0" class="linePrice" /></td><td class="lineTotal">${line.toFixed(2)}</td><td><button class="btn btn-danger" onclick="this.closest('tr').remove(); recalcInvoiceUI();">✖</button></td></tr>`);
  recalcInvoiceUI(); }
function recalcInvoiceUI(){ const rows = Array.from(document.querySelectorAll('#draftBody tr')); const items = rows.map(r=>{ const qty = +r.querySelector('.lineQty').value||0; const price = +r.querySelector('.linePrice').value||0; const total = qty*price; r.querySelector('.lineTotal').textContent = total.toFixed(2); const name = r.children[0].textContent.trim(); return {name, qty, price, total}; });
  const totals = calcInvoiceTotals(items); document.querySelector('#subtotal').textContent = totals.subtotal.toFixed(2); document.querySelector('#tax').textContent = totals.tax.toFixed(2); document.querySelector('#grand').textContent = totals.total.toFixed(2); }
function saveInvoice(kind){ const d=loadDB(); const rows = Array.from(document.querySelectorAll('#draftBody tr')); if(!rows.length){ toast("أضف بنودًا أولاً"); return; }
  const partyId = document.querySelector('#party').value; const paymentType = document.querySelector('#payment').value; const items = rows.map(r=>{ const name=r.children[0].textContent.trim(); const qty= +r.querySelector('.lineQty').value||0; const price= +r.querySelector('.linePrice').value||0; const prodName = name; return {name:prodName, qty, price}; });
  const {subtotal,tax,total} = calcInvoiceTotals(items);
  const inv = { id: uid(), code: (kind==='sales'?'S':'P') + "-" + ( ( (kind==='sales'? d.sales:d.purchases).length + 1).toString().padStart(5,'0') ), date: new Date().toLocaleDateString('ar-EG'), partyId, items, subtotal, tax, total, paymentType };
  if(kind==='sales'){ d.sales.push(inv); items.forEach(it=>{ const p = d.products.find(pr=>pr.name===it.name); if(p) p.qty = (+p.qty||0) - (+it.qty||0); }); const c = findById(d.customers, partyId); if(paymentType==='credit'){ c.balance = (+c.balance||0) + total; } }
  else { d.purchases.push(inv); items.forEach(it=>{ const p = d.products.find(pr=>pr.name===it.name); if(p) p.qty = (+p.qty||0) + (+it.qty||0); }); const s = findById(d.suppliers, partyId); if(paymentType==='credit'){ s.balance = (+s.balance||0) + total; } }
  if(paymentType==='cash'){ d.cash.push({id:uid(),date:new Date().toLocaleDateString('ar-EG'),type: (kind==='sales'?'in':'out'), source: (kind==='sales'?'تحصيل فاتورة بيع':'سداد فاتورة شراء') + " " + inv.code, amount: total, note:""}); }
  saveDB(d); document.querySelector('#draftBody').innerHTML=''; recalcInvoiceUI(); refreshInvoicePage(kind); toast("تم حفظ الفاتورة"); }
function viewInvoice(kind,id){ const d=loadDB(); const inv = (kind==='sales'? d.sales: d.purchases).find(v=>v.id===id); if(!inv) return;
  const part = kind==='sales'? findById(d.customers,inv.partyId):findById(d.suppliers,inv.partyId); const wrap = document.querySelector('#viewArea');
  wrap.innerHTML = `<div class="card print-area"><div class="header"><h3>${kind==='sales'?'فاتورة بيع':'فاتورة شراء'} (${inv.code})</h3><button class="btn btn-muted no-print" onclick="window.print()">طباعة PDF</button></div>
  <div class="grid grid-3"><div><div class="badge">التاريخ</div>${inv.date}</div><div><div class="badge">${kind==='sales'?'العميل':'المورد'}</div>${part?.name||'-'}</div><div><div class="badge">طريقة الدفع</div>${inv.paymentType==='cash'?'نقدي':'آجل'}</div></div>
  <table class="table"><thead><tr><th>البند</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${inv.items.map(i=>`<tr><td>${i.name}</td><td>${i.qty}</td><td>${fmt(i.price)}</td><td>${fmt(i.qty*i.price)}</td></tr>`).join("")}</tbody></table>
  <div class="grid grid-3"><div></div><div class="card"><div>الإجمالي: <b>${fmt(inv.subtotal)}</b></div><div>الضريبة: <b>${fmt(inv.tax)}</b></div><div>الإجمالي النهائي: <b>${fmt(inv.total)}</b></div></div></div></div>`; }
function deleteInvoice(kind,id){ if(!confirm("تأكيد حذف الفاتورة؟")) return; const d=loadDB(); const list = kind==='sales'? d.sales: d.purchases; const inv = list.find(x=>x.id===id); if(!inv) return;
  if(kind==='sales'){ inv.items.forEach(it=>{ const p=d.products.find(pr=>pr.name===it.name); if(p) p.qty = (+p.qty||0) + (+it.qty||0); }); const c=findById(d.customers,inv.partyId); if(inv.paymentType==='credit'){ c.balance = (+c.balance||0) - inv.total; } }
  else { inv.items.forEach(it=>{ const p=d.products.find(pr=>pr.name===it.name); if(p) p.qty = (+p.qty||0) - (+it.qty||0); }); const s=findById(d.suppliers,inv.partyId); if(inv.paymentType==='credit'){ s.balance = (+s.balance||0) - inv.total; } }
  d.cash = d.cash.filter(c=>!(c.source||'').includes(inv.code)); if(kind==='sales') d.sales = list.filter(x=>x.id!==id); else d.purchases = list.filter(x=>x.id!==id);
  saveDB(d); refreshInvoicePage(kind); toast("تم حذف الفاتورة وإرجاع الأثر"); }

/* Cash */
function refreshCash(){ const d=loadDB(); const tbody=document.querySelector('#cashBody'); if(!tbody) return; tbody.innerHTML = (d.cash||[]).map(c=>`<tr><td>${c.date}</td><td>${c.type==='in'?'تحصيل':'صرف'}</td><td>${c.source||'-'}</td><td>${fmt(c.amount||0)}</td></tr>`).join("");
  const total = (d.cash||[]).reduce((acc,c)=> acc + (c.type==='in'? +c.amount : -c.amount),0); document.querySelector('#cashTotal').textContent = fmt(total); }
function addCash(e){ e.preventDefault(); const d=loadDB(); const f=e.target; d.cash.push({id:uid(), date:f.date.value, type:f.type.value, source:f.source.value, amount:+f.amount.value||0, note:f.note.value}); saveDB(d); f.reset(); refreshCash(); toast("تم تسجيل الحركة"); }

/* Expenses */
function refreshExpenses(){ const d=loadDB(); const tbody=document.querySelector('#expBody'); if(!tbody) return; tbody.innerHTML = (d.expenses||[]).map(x=>`<tr><td>${x.date}</td><td>${x.category}</td><td>${x.note||''}</td><td>${fmt(x.amount||0)}</td></tr>`).join(""); const total=(d.expenses||[]).reduce((a,x)=>a+(+x.amount||0),0); document.querySelector('#expTotal').textContent = fmt(total); }
function addExpense(e){ e.preventDefault(); const d=loadDB(); const f=e.target; d.expenses.push({id:uid(), date:f.date.value, category:f.category.value, amount:+f.amount.value||0, note:f.note.value}); saveDB(d); f.reset(); refreshExpenses(); toast("تم تسجيل المصروف"); }

/* Reports */
function refreshReports(){ const d=loadDB(); const salesSum = (d.sales||[]).reduce((a,x)=>a+(+x.total||0),0); const purchSum = (d.purchases||[]).reduce((a,x)=>a+(+x.total||0),0); const expSum = (d.expenses||[]).reduce((a,x)=>a+(+x.amount||0),0);
  const cashBal = (d.cash||[]).reduce((a,x)=>a+(x.type==='in'?+x.amount:-x.amount),0); const profit = salesSum - purchSum - expSum;
  document.querySelector('#rSales').textContent = fmt(salesSum); document.querySelector('#rPurch').textContent = fmt(purchSum); document.querySelector('#rExp').textContent = fmt(expSum); document.querySelector('#rCash').textContent = fmt(cashBal); document.querySelector('#rProfit').textContent = fmt(profit);
  const sbody=document.querySelector('#rSalesBody'); if(sbody){ sbody.innerHTML =(d.sales||[]).map(v=>`<tr><td>${v.code}</td><td>${v.date}</td><td>${fmt(v.total)}</td></tr>`).join(""); }
  const pbody=document.querySelector('#rPurchBody'); if(pbody){ pbody.innerHTML =(d.purchases||[]).map(v=>`<tr><td>${v.code}</td><td>${v.date}</td><td>${fmt(v.total)}</td></tr>`).join(""); } }

/* Backup */
function exportBackup(){ const data = localStorage.getItem(APP_KEY)||"{}"; const blob = new Blob([data], {type:"application/json"}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download = "micropos_backup.json"; a.click(); URL.revokeObjectURL(a.href); }
function importBackup(file){ const fr=new FileReader(); fr.onload = ()=>{ localStorage.setItem(APP_KEY, fr.result); toast("تم الاستيراد بنجاح"); setTimeout(()=>location.reload(), 500) }; fr.readAsText(file); }
