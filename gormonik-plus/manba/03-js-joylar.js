
/* ============ 1. JOYLAR ============ */
function vJoy(){
  var h = "", free=0, bron=0, busy=0, soon=0, soonL=[];
  var fls = {}; rooms().forEach(function(r){ fls[r.fl]=1; });
  var ks = Object.keys(fls).map(Number).sort(function(a,b){return a-b;});

  ks.forEach(function(f){
    var inner = "";
    rooms().filter(function(r){return r.fl===f;}).forEach(function(rm){
      var bh="", shown=false;
      for(var k=1;k<=rm.bd;k++){
        var id = br+"-"+rm.no+"-"+k;
        var st = D.beds[id]||{status:"free"};
        var s = st.status||"free";
        var dl = null;
        if(s==="busy" && st.endDate){
          dl = dLeft(st.endDate);
          if(dl!==null && dl<=2){ soon++; soonL.push(rm.no+"-xona "+k+"-joy · "+esc(st.name||"")+" · "+sd(st.endDate)); }
        }
        if(s==="free") free++; else if(s==="bron") bron++; else busy++;
        if(flt==="free" && s!=="free") continue;
        shown = true;
        var nm = st.name||""; if(st.name2) nm += " + "+st.name2;
        var sub = "";
        if(s==="bron") sub = '<span class="who">'+esc(nm||"bron")+'</span>'+(st.bronDate?'<span class="dt">'+sd(st.bronDate)+'</span>':"");
        else if(s==="busy") sub = '<span class="who">'+esc(nm||"band")+'</span>'+(st.endDate?'<span class="dt">'+sd(st.endDate)+(dl!==null&&dl<=2?" !":"")+'</span>':"");
        bh += '<div class="bed '+s+(dl!==null&&dl<=2?" soon":"")+'" data-no="'+rm.no+'" data-k="'+k+'">'+k+sub+'</div>';
      }
      if(flt!=="all" && flt!=="free" && flt!==rm.tp) return;
      if(flt==="free" && !shown) return;
      if(!bh) return;
      var fm = rm.fm ? '<div class="pr2">Oila: '+num(rm.fm)+" so'm</div>" : "";
      inner += '<div class="room'+(rm.tp==="vip"?" vip":"")+'"><div class="rh">'+
        '<span class="rn">'+rm.no+'</span><span class="rt">'+TLB[rm.tp]+" · "+rm.bd+' joy</span></div>'+
        '<div class="pr">'+num(rm.pr)+" so'm</div>"+fm+'<div class="beds">'+bh+'</div></div>';
    });
    if(inner){
      var ttl = br==="tsh" ? (f+"-qavat") : "Palatalar";
      var fn = (FLNOTE[f]&&br==="tsh") ? '<div class="hint">'+FLNOTE[f]+'</div>' : "";
      h += '<div class="sec"><h2>'+ttl+'</h2>'+fn+'<div class="rooms">'+inner+'</div></div>';
    }
  });

  var tps = {}; rooms().forEach(function(r){ tps[r.tp]=1; });
  var ch = '<div class="chip'+(flt==="all"?" on":"")+'" data-f="all">Hammasi</div>'+
           '<div class="chip'+(flt==="free"?" on":"")+'" data-f="free">Faqat bo\'sh</div>';
  ["standart","lyuks","vip"].forEach(function(t){
    if(tps[t]) ch += '<div class="chip'+(flt===t?" on":"")+'" data-f="'+t+'">'+TLB[t]+'</div>';
  });

  var al = soonL.length ? '<div class="msg warn on"><b>2 kun ichida chiqadi</b>'+soonL.join("<br>")+'</div>' : "";

  $("app").innerHTML =
    al +
    '<div class="grid4">'+
      '<div class="tile g"><div class="n">'+free+'</div><div class="l">Bo\'sh</div></div>'+
      '<div class="tile w"><div class="n">'+bron+'</div><div class="l">Bron</div></div>'+
      '<div class="tile r"><div class="n">'+busy+'</div><div class="l">Davolanmoqda</div></div>'+
      '<div class="tile"><div class="n">'+soon+'</div><div class="l">2 kunda chiqadi</div></div>'+
    '</div>'+
    '<div class="chips" id="jf">'+ch+'</div>'+ h +
    '<div class="note">Yashil — bo\'sh · Sariq — bron · Qizil — davolanmoqda<br>Punktir — 2 kun ichida chiqadi</div>';

  Array.prototype.forEach.call($("jf").querySelectorAll(".chip"), function(c){
    c.onclick = function(){ flt = c.getAttribute("data-f"); vJoy(); };
  });
  Array.prototype.forEach.call($("app").querySelectorAll(".bed"), function(e){
    e.onclick = function(){ openBed(e.getAttribute("data-no"), e.getAttribute("data-k")); };
  });
}

function openBed(no,k){
  var rm = roomBy(no); if(!rm) return;
  var id = br+"-"+no+"-"+k;
  var st = D.beds[id]||{status:"free"};
  var s = st.status||"free";
  cur = {id:id, rm:rm, k:k};

  var isFam = !!(rm.fm && st.name2);
  var ph = isFam ? "<b>"+num(rm.fm)+" so'm</b> — oila narxi, 7 kunlik kurs"
                 : "<b>"+num(rm.pr)+" so'm</b> — 7 kunlik kurs"+(rm.fm?"<br>Oila (2 kishi): <b>"+num(rm.fm)+" so'm</b>":"");
  if(rm.nt) ph += "<br><span style='opacity:.75'>"+rm.nt+"</span>";
  if(s==="busy"&&st.startDate){
    var dl = dLeft(st.endDate);
    ph += "<br><br>Boshlandi: <b>"+sd(st.startDate)+"</b><br>Chiqish: <b>"+sd(st.endDate)+" · 10:00</b>";
    if(st.extended) ph += "<br>Qo'shilgan: <b>+"+st.extended+" kun</b>";
    if(dl!==null) ph += "<br>Qolgan: <b>"+(dl<0?"muddat o'tgan":dl+" kun")+"</b>";
  }

  var nb = "";
  if(st.bronBy) nb += '<div class="nextbox">Bronni qildi: <b>'+esc(st.bronBy)+'</b></div>';
  if(s==="busy"){
    if(st.nextName) nb += '<div class="nextbox"><b>Keyingi bemor:</b> '+esc(st.nextName)+
      (st.nextPhone?" · "+esc(st.nextPhone):"")+(st.nextDate?"<br>Kelish: <b>"+sd(st.nextDate)+" · 11:00</b>":"")+'</div>';
    else nb += '<div class="nextbox">Keyingi bemor yozilmagan. Bu joy '+
      (st.endDate?sd(st.endDate)+" soat 11:00 dan":"bo'shagandan keyin")+' band qilinishi mumkin.</div>';
  }

  var bl = {free:"Bo'sh", bron:"Bron qilingan", busy:"Davolanmoqda"}[s];
  var bc = {free:"g", bron:"w", busy:"r"}[s];
  var body = '<span class="badge '+bc+'">'+bl+'</span><div class="pbox">'+ph+'</div>'+nb;
  var f2 = rm.fm ? fld("2-bemor — oila (ixtiyoriy)","fN2",st.name2||"","text","Ism familiya") : "";

  if(!canW){
    openM(no+"-xona · "+k+"-joy", TLB[rm.tp], body, '<button class="btn s" id="bC">Yopish</button>');
    onB("bC",closeM); return;
  }

  if(s==="free"){
    body += fld("Bemor ismi","fN","","text","Ism familiya")+f2+
      fld("Telefon","fP","","text","+998")+fld("Kelish sanasi","fB",td(),"date")+
      fld("Kim bron qildi","fBy",me,"text","Ism familiya");
    openM(no+"-xona · "+k+"-joy", TLB[rm.tp]+" · "+rm.bd+" joy", body,
      '<button class="btn s" id="bC">Bekor</button><button class="btn p" id="bOk">Bron qilish</button>');
    onB("bOk", doBron);
  } else if(s==="bron"){
    body += fld("Bemor ismi","fN",st.name)+f2+fld("Telefon","fP",st.phone)+
      fld("Kelish sanasi","fB",st.bronDate||td(),"date")+fld("Kim bron qildi","fBy",st.bronBy||me);
    openM(no+"-xona · "+k+"-joy", TLB[rm.tp]+" · "+rm.bd+" joy", body,
      '<button class="btn g" id="bGo">Keldi — davolanish boshlandi</button>'+
      '<button class="btn s" id="bOk">Saqlash</button>'+
      '<button class="btn d" id="bX">Bronni bekor qilish</button>');
    onB("bGo", doStart); onB("bOk", doBron); onB("bX", doFree);
  } else {
    body += fld("Bemor ismi","fN",st.name)+f2+fld("Telefon","fP",st.phone)+
      fld("Chiqish sanasi","fE",st.endDate,"date")+
      '<div style="height:8px"></div>'+
      fld("Keyingi bemor — ismi","fNx",st.nextName,"text","Navbatdagi")+
      fld("Keyingi bemor — telefon","fNxP",st.nextPhone,"text","+998")+
      fld("Keyingi bemor — kelish (11:00)","fNxD",st.nextDate||st.endDate||"","date");
    openM(no+"-xona · "+k+"-joy", TLB[rm.tp]+" · "+rm.bd+" joy", body,
      '<button class="btn w" id="bEx">+3 kun qo\'shish</button>'+
      '<button class="btn s" id="bOk">Saqlash</button>'+
      '<button class="btn d" id="bX">Chiqdi — bo\'shatish</button>');
    onB("bEx", doExt); onB("bOk", doSaveBusy); onB("bX", doFree);
  }
  onB("bC", closeM);
}

function doBron(){
  if(!cur) return;
  var st = D.beds[cur.id]||{};
  var by = v("fBy")||me;
  if(by){ me=by; try{localStorage.setItem("gp_me",by);}catch(e){} }
  var isNew = st.status!=="bron";
  var rec = {status:"bron", name:v("fN"), name2:v("fN2"), phone:v("fP"),
    bronDate:v("fB")||td(), startDate:"", endDate:"", extended:0, bronBy:by,
    nextName:"", nextPhone:"", nextDate:""};
  save("beds", cur.id, rec);
  if(isNew && by) logit("bron", {by:by, patient:v("fN"), room:cur.rm.no, bed:cur.k});
  closeM(); vJoy(); renderTop();
}
function doStart(){
  if(!cur) return;
  var st = D.beds[cur.id]||{};
  var s = td(), by = v("fBy")||st.bronBy||"";
  save("beds", cur.id, {status:"busy", name:v("fN"), name2:v("fN2"), phone:v("fP"),
    bronDate:v("fB")||"", startDate:s, endDate:addD(s,7), extended:0, bronBy:by,
    nextName:"", nextPhone:"", nextDate:""});
  if(by) logit("keldi", {by:by, patient:v("fN"), room:cur.rm.no, bed:cur.k});
  closeM(); vJoy();
}
function doSaveBusy(){
  if(!cur) return;
  var st = D.beds[cur.id]||{};
  save("beds", cur.id, {status:"busy", name:v("fN"), name2:v("fN2"), phone:v("fP"),
    bronDate:st.bronDate||"", startDate:st.startDate||"", endDate:v("fE")||st.endDate||"",
    extended:st.extended||0, bronBy:st.bronBy||"",
    nextName:v("fNx"), nextPhone:v("fNxP"), nextDate:v("fNxD")});
  closeM(); vJoy();
}
function doExt(){
  if(!cur) return;
  var st = D.beds[cur.id]||{};
  var ne = addD(v("fE")||st.endDate||td(), 3);
  var nd = v("fNxD");
  if(nd && pISO(nd)<=pISO(ne)) nd = ne;
  save("beds", cur.id, {status:"busy", name:v("fN"), name2:v("fN2"), phone:v("fP"),
    bronDate:st.bronDate||"", startDate:st.startDate||"", endDate:ne,
    extended:(st.extended||0)+3, bronBy:st.bronBy||"",
    nextName:v("fNx"), nextPhone:v("fNxP"), nextDate:nd});
  closeM(); vJoy();
}
function doFree(){
  if(!cur) return;
  var st = D.beds[cur.id]||{};
  if(st.nextName){
    save("beds", cur.id, {status:"bron", name:st.nextName, name2:"", phone:st.nextPhone||"",
      bronDate:st.nextDate||td(), startDate:"", endDate:"", extended:0, bronBy:st.bronBy||"",
      nextName:"", nextPhone:"", nextDate:""});
  } else {
    save("beds", cur.id, {status:"free", name:"", name2:"", phone:"", bronDate:"", bronBy:"",
      startDate:"", endDate:"", extended:0, nextName:"", nextPhone:"", nextDate:""});
  }
  closeM(); vJoy();
}
