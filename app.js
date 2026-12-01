import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
import {SUPABASE_URL,SUPABASE_ANON_KEY} from "./config.js";
const sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);const m=document.getElementById("m");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let role="seller";
function scan(cb){const o=document.createElement("div");o.style.cssText="position:fixed;inset:0;background:#000d;z-index:9;padding:12px";o.innerHTML='<div id=rd style="background:#fff"></div><button id=xc style="margin-top:10px">إغلاق</button>';document.body.appendChild(o);
 const h=new Html5Qrcode("rd");const done=async()=>{try{await h.stop()}catch(e){}o.remove()};
 h.start({facingMode:"environment"},{fps:10,qrbox:250},t=>{done();cb(t)}).catch(e=>{alert("تعذر فتح الكاميرا: "+e);o.remove()});o.querySelector("#xc").onclick=done}
async function boot(){const{data:{session}}=await sb.auth.getSession();if(!session)return login();
 const{data:p}=await sb.from("profiles").select("role").eq("id",session.user.id).single();role=p?.role||"seller";home("sell");}
function login(){m.innerHTML=`<div class=card><input id=e type=email placeholder="الإيميل"><input id=p type=password placeholder="كلمة السر"><button id=b>دخول</button></div>`;
 b.onclick=async()=>{const{error}=await sb.auth.signInWithPassword({email:e.value,password:p.value});error?alert(error.message):boot()}}
function nav(){return `<nav><button data-t=sell>بيع</button><button data-t=stock>المخزون</button>${role=="owner"?"<button data-t=buy>شراء من مورد</button><button data-t=sup>الموردين</button><button data-t=rep>تقرير</button>":""}<button data-t=out>خروج</button></nav>`}
async function home(t){m.innerHTML=nav()+`<div id=v></div>`;m.querySelectorAll("nav button").forEach(x=>x.onclick=()=>x.dataset.t=="out"?sb.auth.signOut().then(boot):home(x.dataset.t));
 const v=document.getElementById("v");
 const{data:prods}=await sb.from("products").select("*").order("name");
 if(t=="sell"){v.innerHTML=`<div class=card><select id=pr>${prods.filter(x=>x.qty>0).map(x=>`<option value=${x.id} data-p=${x.price}>${esc(x.name)} (${x.qty}) - ${x.price}</option>`).join("")}</select><input id=q type=number value=1 min=1><input id=up type=number placeholder="السعر"><button id=go>تسجيل بيع</button> <button id=sc>مسح كود بالكاميرا</button></div>`;
  sc.onclick=()=>scan(c=>{const p=prods.find(x=>x.imei==c&&x.qty>0);if(!p)return alert("الكود غير موجود أو نفد: "+c);pr.value=p.id;q.value=1});
  go.onclick=async()=>{const o=pr.selectedOptions[0];const{error}=await sb.from("sales").insert({product_id:+pr.value,qty:+q.value,unit_price:+(up.value||o.dataset.p)});error?alert(error.message):home("sell")}}
 if(t=="stock"){v.innerHTML=(role=="owner"?`<div class=card><input id=n placeholder="اسم المنتج"><input id=im placeholder="IMEI (اختياري)"><input id=c type=number placeholder="التكلفة"><input id=pp type=number placeholder="سعر البيع"><button id=add>إضافة منتج</button> <button id=si>مسح IMEI/باركود</button></div>`:"")+prods.map(x=>`<div class=card>${esc(x.name)} | كمية: ${x.qty} | بيع: ${x.price}${role=="owner"?` | تكلفة: ${x.cost}`:""}</div>`).join("");
  if(role=="owner")si.onclick=()=>scan(c=>{im.value=c});
  if(role=="owner")add.onclick=async()=>{const{error}=await sb.from("products").insert({name:n.value,imei:im.value||null,cost:+c.value,price:+pp.value});error?alert(error.message):home("stock")}}
 if(t=="sup"){const{data:s}=await sb.from("suppliers").select("*");v.innerHTML=`<div class=card><input id=sn placeholder="اسم المورد"><input id=sp placeholder="تليفون"><button id=sa>إضافة</button></div>`+s.map(x=>`<div class=card>${esc(x.name)} ${esc(x.phone)} | المستحق له: ${x.balance}</div>`).join("");
  sa.onclick=async()=>{await sb.from("suppliers").insert({name:sn.value,phone:sp.value});home("sup")}}
 if(t=="buy"){const{data:s}=await sb.from("suppliers").select("*");v.innerHTML=`<div class=card><select id=bp>${prods.map(x=>`<option value=${x.id}>${esc(x.name)}</option>`).join("")}</select><select id=bs>${s.map(x=>`<option value=${x.id}>${esc(x.name)}</option>`).join("")}</select><input id=bq type=number placeholder="الكمية"><input id=bc type=number placeholder="تكلفة الوحدة"><input id=bd type=number placeholder="المدفوع"><button id=bg>تسجيل شراء</button></div>`;
  bg.onclick=async()=>{const{error}=await sb.from("purchases").insert({product_id:+bp.value,supplier_id:+bs.value,qty:+bq.value,unit_cost:+bc.value,paid:+(bd.value||0)});error?alert(error.message):home("buy")}}
 if(t=="rep"){const d=new Date();d.setHours(0,0,0,0);const{data:s}=await sb.from("sales").select("qty,unit_price,product_id").gte("created_at",d.toISOString());const cost=Object.fromEntries(prods.map(p=>[p.id,p.cost]));
  const rev=s.reduce((a,x)=>a+x.qty*x.unit_price,0),pr=s.reduce((a,x)=>a+x.qty*(x.unit_price-cost[x.product_id]),0);v.innerHTML=`<div class=card>مبيعات اليوم: ${rev}<br>الربح: ${pr}<br>عدد العمليات: ${s.length}</div>`}}
boot();
