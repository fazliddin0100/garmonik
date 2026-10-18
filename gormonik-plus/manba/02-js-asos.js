"use strict";

/* ============ MA'LUMOTLAR ============ */
var ROOMS = {
  tsh: [
    {no:"201",fl:2,tp:"standart",bd:3,pr:8000000,nt:"Bemor ahvoliga qarab qo'shimcha to'lov bo'lishi mumkin"},
    {no:"202",fl:2,tp:"lyuks",bd:1,pr:11000000,fm:16000000,nt:"Ikki kishilik karavot"},
    {no:"203",fl:2,tp:"standart",bd:3,pr:8000000,nt:"Bemor ahvoliga qarab qo'shimcha to'lov bo'lishi mumkin"},
    {no:"204",fl:2,tp:"lyuks",bd:3,pr:10000000,nt:"Hamma narsa narx ichida"},
    {no:"205",fl:2,tp:"lyuks",bd:3,pr:10000000,nt:"Hamma narsa narx ichida"},
    {no:"206",fl:2,tp:"lyuks",bd:3,pr:10000000,nt:"Hamma narsa narx ichida"},
    {no:"301",fl:3,tp:"lyuks",bd:2,pr:11000000,nt:"Hamma narsa narx ichida"},
    {no:"302",fl:3,tp:"lyuks",bd:2,pr:11000000,nt:"Hamma narsa narx ichida"},
    {no:"303",fl:3,tp:"lyuks",bd:2,pr:11000000,nt:"Hamma narsa narx ichida"},
    {no:"304",fl:3,tp:"lyuks",bd:1,pr:11000000,fm:16000000,nt:"Ikki kishilik karavot"},
    {no:"305",fl:3,tp:"lyuks",bd:3,pr:10000000,nt:"Hamma narsa narx ichida"},
    {no:"306",fl:3,tp:"lyuks",bd:3,pr:10000000,nt:"Hamma narsa narx ichida"},
    {no:"307",fl:3,tp:"lyuks",bd:3,pr:10000000,nt:"Hamma narsa narx ichida"},
    {no:"401",fl:4,tp:"vip",bd:1,pr:17000000,nt:"Ikki kishilik karavot, bir kishilik VIP"},
    {no:"402",fl:4,tp:"vip",bd:1,pr:17000000,nt:"Ikki kishilik karavot, bir kishilik VIP"},
    {no:"403",fl:4,tp:"vip",bd:1,pr:17000000,nt:"Ikki kishilik karavot, bir kishilik VIP"},
    {no:"404",fl:4,tp:"vip",bd:1,pr:15000000,fm:20000000,nt:"Ikki kishilik karavot"},
    {no:"405",fl:4,tp:"vip",bd:2,pr:14900000,nt:"Ikki kishilik"},
    {no:"406",fl:4,tp:"vip",bd:2,pr:14900000,nt:"Ikki kishilik"},
    {no:"407",fl:4,tp:"vip",bd:2,pr:14900000,nt:"Ikki kishilik"}
  ],
  bux: [
    {no:"1",fl:1,tp:"lyuks",bd:2,pr:7000000,nt:"Ikki kishilik, hamma xizmat ichida"},
    {no:"2",fl:1,tp:"standart",bd:4,pr:5500000,nt:"To'rt kishilik"},
    {no:"3",fl:1,tp:"standart",bd:4,pr:5500000,nt:"To'rt kishilik"},
    {no:"4",fl:1,tp:"standart",bd:4,pr:5500000,nt:"To'rt kishilik"},
    {no:"5",fl:1,tp:"standart",bd:3,pr:6000000,nt:"Uch kishilik"},
    {no:"6",fl:1,tp:"standart",bd:4,pr:5500000,nt:"To'rt kishilik"},
    {no:"7",fl:1,tp:"standart",bd:4,pr:5500000,nt:"To'rt kishilik"},
    {no:"8",fl:1,tp:"standart",bd:3,pr:6000000,nt:"Uch kishilik"}
  ]
};
var TLB = {standart:"Standart", lyuks:"Lyuks", vip:"VIP"};
var BRLB = {tsh:"Toshkent", bux:"Buxoro"};
var FLNOTE = {4:"VIP qavat — umumiy massaj, fizioterapiya, dorilar 100%, kengaytirilgan tahlillar, alohida nazorat."};

var ROLES = [
  {id:"asoschi",  nm:"Asoschi",        tabs:["joy","bem","kal","tib","mol","omb","xod","his"]},
  {id:"ishyur",   nm:"Ish yurituvchi", tabs:["joy","bem","kal","mol","omb","xod","his"]},
  {id:"boshham",  nm:"Bosh hamshira",  tabs:["joy","omb","xod"]},
  {id:"shifokor", nm:"Shifokor",       tabs:["joy","kal","tib"]},
  {id:"regist",   nm:"Registratura",   tabs:["joy","bem","kal"]},
  {id:"kassa",    nm:"Kassa",          tabs:["mol"]},
  {id:"call",     nm:"Call-markaz",    tabs:["bem","kal","his"]}
];
var TABS = [
  {id:"joy",nm:"Joylar"},{id:"bem",nm:"Bemorlar"},{id:"kal",nm:"Kalendar"},
  {id:"tib",nm:"Tibbiy"},{id:"mol",nm:"Moliya"},{id:"omb",nm:"Ombor"},
  {id:"xod",nm:"Xodimlar"},{id:"his",nm:"Hisobot"}
];

var TASHXIS = ["diabet","qalqonsimon bez","semizlik","gormonal buzilish","boshqa","tashxis yo'q"];
var MANBA = ["Instagram","YouTube","Telegram","Tanish tavsiyasi","Boshqa"];
var CRMST = ["yangi","gaplashildi","o'ylayapti","bron qildi","keldi","kelmadi","rad etdi"];
var ETIROZ = ["narx","ishonmaydi","vaqti yo'q","oila bilan maslahat","boshqa"];
var FU = [[0,"Darhol"],[0,"O'sha kuni"],[2,"2-kun"],[4,"4-kun"],[7,"7-kun"],[14,"14-kun"],[30,"30-kun"]];
var XARKAT = ["Dori","Oziq-ovqat","Kommunal","Maosh","Marketing","Ta'mirlash","Boshqa"];

/* ============ HOLAT ============ */
var D = {beds:{}, pat:{}, cal:{}, med:{}, pay:{}, exp:{}, stock:{}, mov:{}, staff:{}, shift:{}, log:{}, queue:{}};
var br = "tsh", tab = "joy", role = "asoschi", me = "";
var db = null, canW = true, cur = null, wkOff = 0;
var flt = "all", crmFlt = "all", srch = "", period = "30", mTab = "bem";

try{ me = localStorage.getItem("gp_me")||""; role = localStorage.getItem("gp_role")||"asoschi"; }catch(e){}

/* ============ YORDAMCHI ============ */
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function pad(n){ return n<10?"0"+n:""+n; }
function iso(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function pISO(s){ if(!s) return null; var p=String(s).split("-"); return new Date(+p[0],+p[1]-1,+p[2]); }
function addD(s,n){ var d=pISO(s); if(!d) return ""; d.setDate(d.getDate()+n); return iso(d); }
function td(){ return iso(new Date()); }
function dLeft(e){ var x=pISO(e); if(!x) return null; return Math.round((x-pISO(td()))/86400000); }
function sd(s){ if(!s) return ""; var p=String(s).split("-"); return p[2]+"."+p[1]; }
function num(n){ n=+n||0; return n.toLocaleString("ru-RU").replace(/\u00a0/g," "); }
function uid(p){ return p+Date.now()+Math.floor(Math.random()*1000); }
function rooms(){ return ROOMS[br]; }
function roomBy(no){ var r=rooms(); for(var i=0;i<r.length;i++) if(r[i].no===no) return r[i]; return null; }
function roleObj(){ for(var i=0;i<ROLES.length;i++) if(ROLES[i].id===role) return ROLES[i]; return ROLES[0]; }
function allowed(t){ return roleObj().tabs.indexOf(t)>=0; }
function v(id){ var e=$(id); return e?String(e.value).trim():""; }
function vn(id){ var e=$(id); return e?(+String(e.value).replace(/\s/g,"")||0):0; }

function err(m){ var e=$("msgErr"); e.innerHTML=m; e.classList.add("on"); }
function clrErr(){ var e=$("msgErr"); e.innerHTML=""; e.classList.remove("on"); }
function warn(m){ var e=$("msgWarn"); e.innerHTML=m; e.classList.add("on"); }
function clrWarn(){ var e=$("msgWarn"); e.innerHTML=""; e.classList.remove("on"); }

function save(col,id,rec){
  D[col][id]=rec;
  if(!db){ err("<b>Baza ulanmagan</b>Ma'lumot saqlanmaydi. Sahifani claude.ai dan, tizimga kirgan holda oching."); return; }
  try{
    db.collection(col).doc(id).set(rec).then(clrErr).catch(function(e){
      var c=(e&&e.code)?e.code:"xato";
      if(c==="not_granted"||c==="revoked") err("<b>Huquq yo'q</b>Sizda yozish huquqi yo'q — faqat ko'rish mumkin.");
      else err("<b>Saqlanmadi</b>"+c);
    });
  }catch(e){ err("<b>Saqlanmadi</b>"+(e&&e.message?e.message:"xato")); }
}
function logit(type,extra){
  var r = {type:type, by:me||role, at:Date.now(), date:td(), br:br};
  for(var k in extra) if(extra.hasOwnProperty(k)) r[k]=extra[k];
  save("log", uid("l"), r);
}

/* ============ MODAL ============ */
function openM(title, sub, body, btns){
  $("mT").textContent = title;
  $("mS").textContent = sub||"";
  $("mBody").innerHTML = body||"";
  $("mB").innerHTML = btns||"";
  $("ov").classList.add("on");
}
function closeM(){ $("ov").classList.remove("on"); cur=null; }
function onB(id,fn){ var e=$(id); if(e) e.onclick=fn; }
function fld(lbl,id,val,type,ph){
  return '<label>'+esc(lbl)+'</label><input id="'+id+'" type="'+(type||"text")+
    '" value="'+esc(val==null?"":val)+'" placeholder="'+esc(ph||"")+'" autocomplete="off">';
}
function sel(lbl,id,val,opts){
  var o = opts.map(function(x){
    var vv = (x instanceof Array)?x[0]:x, lb = (x instanceof Array)?x[1]:x;
    return '<option value="'+esc(vv)+'"'+(String(val)===String(vv)?" selected":"")+'>'+esc(lb)+'</option>';
  }).join("");
  return '<label>'+esc(lbl)+'</label><select id="'+id+'">'+o+'</select>';
}
function ta(lbl,id,val,ph){
  return '<label>'+esc(lbl)+'</label><textarea id="'+id+'" placeholder="'+esc(ph||"")+'">'+esc(val||"")+'</textarea>';
}
