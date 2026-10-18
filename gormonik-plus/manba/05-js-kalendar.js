
/* ============ 3. KALENDAR ============ */
var DAYS = ["Dush","Sesh","Chor","Pay","Jum","Shan","Yak"];
var SLOTS = [];
(function(){ for(var h=9;h<18;h++){ SLOTS.push(pad(h)+":00"); SLOTS.push(pad(h)+":30"); } })();
var SLB = {sched:"yozilgan",keldi:"keldi",otyapti:"o'tyapti",yopildi:"yopildi",kelmadi:"kelmadi",otmen:"otmen"};
var DOCS = ["Bobir Umurov","Charos Zokirovna","Aziza Abdullayeva"];
var calDoc = "Bobir Umurov";

function wkStart(o){ var d=new Date(); d.setDate(d.getDate()-((d.getDay()+6)%7)+o*7); d.setHours(0,0,0,0); return d; }
function sState(r){ if(!r||!r.name) return ""; return r.status||"sched"; }
function mTo(ds,ts){ var p=ds.split("-"),t=ts.split(":");
  return Math.round((new Date(+p[0],+p[1]-1,+p[2],+t[0],+t[1])-new Date())/60000); }
function hMin(m){ if(m<0) return "vaqti o'tdi"; if(m<60) return m+" daqiqa qoldi";
  var h=Math.floor(m/60),r=m%60; return h+" soat"+(r?" "+r+" daqiqa":"")+" qoldi"; }
function ckey(d,t){ return calDoc.replace(/ /g,"_")+"__"+d+"_"+t; }

function vKal(){
  var ws = wkStart(wkOff), days = [];
  for(var i=0;i<7;i++){ var d=new Date(ws); d.setDate(ws.getDate()+i); days.push(d); }

  var tdy = td(), soon=[], now=[];
  SLOTS.forEach(function(t){
    var r = D.cal[ckey(tdy,t)], s = sState(r);
    if(s==="otyapti"){ now.push(t+" · "+esc(r.name)); return; }
    if(s!=="sched" && s!=="keldi") return;
    var m = mTo(tdy,t);
    if(m<=120) soon.push({t:t,nm:r.name,m:m,ar:s==="keldi"});
  });
  var al = "";
  if(now.length) al += '<div class="msg ok on"><b>Hozir konsultatsiya o\'tyapti</b>'+now.join("<br>")+'</div>';
  if(soon.length){
    soon.sort(function(a,b){return a.m-b.m;});
    al += '<div class="msg '+(soon[0].m<=30?"err":"warn")+' on"><b>Yaqin konsultatsiyalar</b>'+
      soon.map(function(x){ return x.t+" · "+esc(x.nm)+" — <b>"+hMin(x.m)+"</b>"+(x.ar?" · keldi":""); }).join("<br>")+'</div>';
  }

  var qids = Object.keys(D.queue).filter(function(k){ return D.queue[k]&&D.queue[k].name&&D.queue[k].status==="kutmoqda"; });
  qids.sort(function(a,b){ return (D.queue[a].addedAt||0)-(D.queue[b].addedAt||0); });
  var qh = qids.length ? qids.map(function(id,i){
    var q = D.queue[id];
    return '<div class="li"><div class="main"><div class="t1">'+(i+1)+". "+esc(q.name)+'</div>'+
      (q.phone?'<div class="t2">'+esc(q.phone)+'</div>':"")+'</div>'+
      '<button class="pill" data-q="'+id+'">Yozish</button>'+
      '<button class="pill" data-qx="'+id+'">Ketdi</button></div>';
  }).join("") : '<div class="empty">Navbat yo\'q</div>';

  var g = '<div class="ch"></div>';
  days.forEach(function(d,i){
    g += '<div class="ch'+(iso(d)===tdy?" today":"")+'">'+DAYS[i]+'<div class="d">'+sd(iso(d))+'</div></div>';
  });
  SLOTS.forEach(function(t){
    g += '<div class="ct">'+t+'</div>';
    days.forEach(function(d,i){
      if(i===6){ g += '<div class="cs off"></div>'; return; }
      var key = ckey(iso(d),t), r = D.cal[key], s = sState(r);
      var inner = s ? esc(r.name)+(s!=="sched"?'<span class="st">'+SLB[s]+'</span>':"") : "";
      g += '<div class="cs '+s+'" data-c="'+key+'" data-d="'+iso(d)+'" data-t="'+t+'">'+inner+'</div>';
    });
  });

  $("app").innerHTML = al +
    '<div class="chips" id="dc">'+DOCS.map(function(d){
      return '<div class="chip'+(calDoc===d?" on":"")+'" data-d="'+esc(d)+'">'+esc(d.split(" ")[0])+'</div>';
    }).join("")+'</div>'+
    '<div class="sec"><h2>Jonli navbat · '+qids.length+' kishi</h2>'+
      '<div class="list" id="ql">'+qh+'</div>'+
      '<button class="addbtn" id="qAdd">+ Navbatga qo\'shish</button></div>'+
    '<div class="calhead"><button class="pill" id="pw">‹</button>'+
      '<div class="wk">'+sd(iso(days[0]))+" — "+sd(iso(days[6]))+'</div>'+
      '<button class="pill" id="nw">›</button></div>'+
    '<div class="cal" id="cg">'+g+'</div>'+
    '<div class="note">'+esc(calDoc)+' qabuli · 30 daqiqalik slotlar<br>Yozish uchun bo\'sh katak ustiga bosing</div>';

  Array.prototype.forEach.call($("dc").querySelectorAll(".chip"), function(c){
    c.onclick = function(){ calDoc = c.getAttribute("data-d"); vKal(); };
  });
  $("pw").onclick = function(){ wkOff--; vKal(); };
  $("nw").onclick = function(){ wkOff++; vKal(); };
  $("qAdd").onclick = qAdd;
  Array.prototype.forEach.call($("ql").querySelectorAll("[data-q]"), function(b){
    b.onclick = function(){ qAssign(b.getAttribute("data-q")); };
  });
  Array.prototype.forEach.call($("ql").querySelectorAll("[data-qx]"), function(b){
    b.onclick = function(){ var id=b.getAttribute("data-qx"); var q=D.queue[id]; q.status="ketdi";
      save("queue",id,q); vKal(); };
  });
  Array.prototype.forEach.call($("cg").querySelectorAll(".cs:not(.off)"), function(e){
    e.onclick = function(){ openSlot(e.getAttribute("data-c"), e.getAttribute("data-d"), e.getAttribute("data-t")); };
  });
}

function qAdd(){
  openM("Jonli navbat","Klinikaga kelgan bemor",
    '<div class="pbox">Bo\'sh vaqt chiqqanda yoki konsultatsiya erta tugaganda yoziladi.</div>'+
    fld("Bemor ismi","qN","","text","Ism familiya")+fld("Telefon","qP","","text","+998"),
    '<button class="btn s" id="bC">Bekor</button><button class="btn p" id="bOk">Qo\'shish</button>');
  onB("bC",closeM);
  onB("bOk", function(){
    var nm = v("qN"); if(!nm) return;
    save("queue", uid("q"), {name:nm, phone:v("qP"), addedAt:Date.now(), status:"kutmoqda"});
    closeM(); vKal();
  });
}
function qAssign(id){
  var q = D.queue[id]; if(!q) return;
  var tdy = td(), fs = null;
  for(var i=0;i<SLOTS.length;i++){
    if(!sState(D.cal[ckey(tdy,SLOTS[i])]) && mTo(tdy,SLOTS[i])>-30){ fs=SLOTS[i]; break; }
  }
  if(!fs){ warn("Bugun bo'sh vaqt qolmadi — qo'lda yozing"); return; }
  save("cal", ckey(tdy,fs), {name:q.name, phone:q.phone||"", note:"jonli navbat", status:"keldi", reason:"", doc:calDoc});
  q.status="qabul qilindi"; save("queue", id, q);
  clrWarn(); vKal();
}

function openSlot(key, ds, ts){
  if(!canW) return;
  var r = D.cal[key]||{}, s = sState(r);
  cur = {ck:key, ds:ds, ts:ts, rec:r};
  var bc = s==="otyapti"||s==="yopildi"?"g":(s==="kelmadi"?"r":"w");
  var body = s ? '<span class="badge '+bc+'">'+SLB[s]+'</span>' : "";
  var info = !s ? "Bu vaqt bo'sh" :
    ("<b>"+esc(r.name)+"</b>"+(r.phone?"<br>"+esc(r.phone):"")+
     (r.note?"<br><span style='opacity:.75'>"+esc(r.note)+"</span>":"")+
     (r.reason?"<br>Sabab: <b>"+esc(r.reason)+"</b>":"")+
     (ds===td()&&(s==="sched"||s==="keldi")?"<br><br><b>"+hMin(mTo(ds,ts))+"</b>":""));
  body += '<div class="pbox">'+info+'</div>';

  if(!s || s==="sched"){
    body += fld("Bemor ismi","cN",r.name)+fld("Telefon","cP",r.phone,"text","+998")+
            fld("Izoh","cNo",r.note,"text","qisqa izoh");
    openM(sd(ds)+" · "+ts, calDoc+" qabuli", body,
      (s?'<button class="btn g" id="bA">Keldi</button>':"")+
      '<button class="btn p" id="bOk">Saqlash</button>'+
      (s?'<button class="btn d" id="bNo">Kelmadi</button><button class="btn w" id="bCn">Otmen</button>':"")+
      '<button class="btn s" id="bC">Yopish</button>');
    onB("bOk", function(){ setSlot("sched"); });
    onB("bA", function(){ setSlot("keldi"); });
    onB("bNo", function(){ reason("kelmadi"); });
    onB("bCn", function(){ reason("otmen"); });
  } else if(s==="keldi"){
    openM(sd(ds)+" · "+ts, calDoc+" qabuli", body,
      '<button class="btn p" id="bGo">Konsultatsiya boshlandi</button>'+
      '<button class="btn d" id="bNo">Kelmadi</button>'+
      '<button class="btn s" id="bC">Yopish</button>');
    onB("bGo", function(){ setSlot("otyapti"); });
    onB("bNo", function(){ reason("kelmadi"); });
  } else if(s==="otyapti"){
    openM(sd(ds)+" · "+ts, calDoc+" qabuli", body,
      '<button class="btn p" id="bE">Konsultatsiya yopildi</button>'+
      '<button class="btn s" id="bC">Yopish</button>');
    onB("bE", function(){ setSlot("yopildi"); });
  } else {
    openM(sd(ds)+" · "+ts, calDoc+" qabuli", body,
      '<button class="btn s" id="bR">Qayta ochish</button>'+
      '<button class="btn d" id="bD">O\'chirish</button>'+
      '<button class="btn s" id="bC">Yopish</button>');
    onB("bR", function(){ setSlot("sched"); });
    onB("bD", function(){ save("cal", key, {name:"",phone:"",note:"",status:"",reason:"",doc:calDoc}); closeM(); vKal(); });
  }
  onB("bC", closeM);
}
function setSlot(st){
  var r = cur.rec||{};
  var rec = {name: $("cN")?v("cN"):(r.name||""), phone: $("cP")?v("cP"):(r.phone||""),
    note: $("cNo")?v("cNo"):(r.note||""), status: st==="sched"?"":st, reason:"", doc:calDoc};
  if(!rec.name) return;
  save("cal", cur.ck, rec);
  if(st==="yopildi") logit("konsultatsiya", {patient:rec.name, doc:calDoc});
  closeM(); vKal();
}
function reason(kind){
  var r = cur.rec||{};
  openM(kind==="kelmadi"?"Kelmadi — sababi":"Otmen — sababi", esc(r.name||""),
    fld("Sabab","cR","","text","sababini yozing"),
    '<button class="btn s" id="bB">Orqaga</button><button class="btn p" id="bOk">Tasdiqlash</button>');
  onB("bB", function(){ openSlot(cur.ck, cur.ds, cur.ts); });
  onB("bOk", function(){
    save("cal", cur.ck, {name:r.name||"", phone:r.phone||"", note:r.note||"",
      status:kind, reason:v("cR"), doc:calDoc});
    closeM(); vKal();
  });
}
