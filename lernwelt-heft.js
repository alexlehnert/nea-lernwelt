/*
 * Motor für Lernpfad-Hefte: Startseite, Lernkarten, Übungsrunden, Blitz-Training, Chat und Probe-GLN.
 * Einbinden nach lernwelt-basis.js, dazu lernwelt-heft.css. Das Heft legt wie bisher KEY, DEF und S = load() an
 * und ruft am Ende lwPfad({...}) auf:
 *
 *   ch      Kapitel in der Reihenfolge des Hefts: {id, t, d, ico, n, types:[Aufgabenarten]}
 *             chat:true  Chat-Kapitel (Inhalt in chats) · blitz:{st:[6,10,15], txt, gen()} 60-Sekunden-Training
 *             test:true  Großer Test (types = Mischung, ohne Tipps und ohne Wiederholung)
 *   learn   Lernkarten {id: {h:()=>HTML, init()}}
 *   tasks   Aufgaben-Fabriken {art: ()=>Aufgabe}
 *   topic   Text je Thema (Aufgabe.topic) für „Schau dir das noch einmal an“
 *   chats, people, fach   für das Chat-Kapitel (lernwelt-chat.js)
 *   hero    {eyebrow, h, p}, figur()  Kopf der Startseite · cheer  Satz bei 3 Sternen
 *   entdecken {id, t, d, ico, run()}
 *
 * Eine Aufgabe: {kind, q, show, ex, lk, topic, tip?, say?} und je nach kind
 *   (key: kurze Kennung der Frage, falls sich show bei gleicher Frage ändert, damit in einer Runde nichts doppelt kommt)
 *   mc     opts:[{h, ok}], g2/g3 für zwei/drei Spalten
 *   kp     ans:['12', …] Ziffernblock, Lücken im show mit SL(0), SL(1); komma:true mit Komma-Taste
 *   text   ans:['Straße', …] selbst schreiben (Groß- und Kleinschreibung zählt, außer klein:true)
 *   order  items:[{h, v}] der Größe nach antippen
 *   mark   words:[{w, on}] alle passenden Wörter antippen
 *   cut    units:[…], cuts:[Index nach dem geschnitten wird], let:true für Buchstaben statt Wörter
 *   bau    words:[…] Reihenfolge antippen, ans:['ganzer Satz', …], pre fester Text davor, post Satzzeichen danach
 *   zug    parts:[{h, lok?}] umstellen durch Ziehen oder Tippen, ok(Indizes) prüft, fix: festes Ende
 *   sort   items:[{h, c}], cats:['Nomen', …] ein Wort nach dem anderen einsortieren
 *   zei    units:[Text|{z:'richtiges Zeichen oder leer'}], set:[mögliche Zeichen]
 */
"use strict";
let app=null,H=null,R=null,B=null;
const rnd=(a,b)=>a+rand(b-a+1);
const pick=a=>a[rand(a.length)];
const uniq=opts=>opts.filter((o,i,a)=>a.findIndex(x=>x.h===o.h)===i);
const gross=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* Zahlen mit Komma, ab 10 000 mit Tausenderpunkt (wie im Buch) */
const fmt=n=>{n=Number(n);return n.toLocaleString("de-DE",{maximumFractionDigits:6,useGrouping:Math.abs(n)>=10000})};
const SL=i=>`<span class="slot" id="slot${i}" data-si="${i}">?</span>`;
const sfxPop=()=>beep([784],.08,"sine",.12);
const mcOf=(right,wrong)=>shuffle(uniq([{h:right,ok:true},...wrong.map(h=>({h,ok:false}))]));

/* ================= Sprachausgabe ================= */
const TTS={ok:"speechSynthesis" in window&&"SpeechSynthesisUtterance" in window,v:null,run:0};
function pickVoice(){if(!TTS.ok)return;const vs=speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang));
  TTS.v=vs.find(v=>/de[-_]DE/i.test(v.lang)&&/anna|petra|helena|katja|google/i.test(v.name))||vs.find(v=>/de[-_]DE/i.test(v.lang))||vs[0]||null}
if(TTS.ok){pickVoice();speechSynthesis.addEventListener&&speechSynthesis.addEventListener("voiceschanged",pickVoice)}
function hush(){TTS.run++;if(TTS.ok)speechSynthesis.cancel()}
function speak(text,rate){if(!TTS.ok)return;hush();const u=new SpeechSynthesisUtterance(text);u.lang="de-DE";if(TTS.v)u.voice=TTS.v;u.rate=rate||.85;speechSynthesis.speak(u)}

/* ================= Symbole ================= */
const ln=(d,w)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w||2.4}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I={
  back:ln('<path d="M15 5l-7 7 7 7"/>',2.8),
  next:ln('<path d="M9 5l7 7-7 7"/>',2.8),
  del:ln('<path d="M21 5H9l-6 7 6 7h12z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>'),
  ton:ln('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  stairs:ln('<path d="M3 5h5v5h5v5h5v5h3"/>'),
  chat:ln('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  search:ln('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'),
  schere:ln('<circle cx="6" cy="6.5" r="2.8"/><circle cx="6" cy="17.5" r="2.8"/><path d="M8.4 8L20 17M8.4 16L20 7"/>'),
  tausch:ln('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  uhr:ln('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
  waage:ln('<path d="M12 4v16M7 20h10M5 7h14M5 7l-3 7a3.2 3.2 0 0 0 6 0zM19 7l-3 7a3.2 3.2 0 0 0 6 0z"/>',2.1),
  labor:ln('<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>'),
  bolt:`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2L4 14h6.5L9.5 22 20 9.5h-6.8z"/></svg>`,
  tipp:ln('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',2.2),
  star:on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="${on?"#FFC93C":"var(--lw-line)"}" stroke="${on?"#D99A00":"none"}" stroke-width="1.2" stroke-linejoin="round"/></svg>`
};
const starRow=(n,cls)=>`<span class="stars" aria-label="${n} von 3 Sternen">${[0,1,2].map(i=>I.star(i<n)).join("")}</span>`;
const bigStars=n=>`<div class="bigstars" role="img" aria-label="${n} von 3 Sternen">${[0,1,2].map(i=>I.star(i<n).replace("<svg",`<svg class="s${i+1}"`)).join("")}</div>`;

/* ================= Startseite und Lernkarten ================= */
const chOf=id=>H.ch.find(c=>c.id===id);
const chStars=c=>S.best[c.id]||0;
function home(){R=null;stopBlitz();hush();
  const ico=c=>`<span class="ico" style="font-size:${String(c.ico).length>3?".95rem":"1.2rem"}">${I[c.ico]||`<span>${c.ico}</span>`}</span>`;
  const card=(c,k)=>`<button class="st ${c.blitz||c.test?"extra":""}" data-ch="${c.id}">${ico(c)}<span class="grow"><span class="n">${c.test?"Großer Test":c.blitz?"Training":"Kapitel "+(k+1)}</span><h3>${c.t}</h3><p>${c.d}</p>${starRow(chStars(c))}</span></button>`;
  const E=H.entdecken;
  app.innerHTML=`<section class="panel hero">${H.figur()}<div><span class="eyebrow">${H.hero.eyebrow}</span><h2 style="font-size:1.35rem">${H.hero.h}</h2><p class="small" style="margin-top:4px">${H.hero.p}</p></div></section>
  <p class="part">Lernpfad</p><div class="stations">${H.ch.filter(c=>!c.blitz&&!c.test).map(card).join("")}</div>
  <p class="part">Üben und testen</p><div class="stations">${H.ch.filter(c=>c.blitz||c.test).map(card).join("")}
    ${E?`<button class="st extra" data-ch="${E.id}">${ico(E)}<span class="grow"><span class="n">Entdecken</span><h3>${E.t}</h3><p>${E.d}</p></span></button>`:""}</div>`;
  app.querySelectorAll(".st[data-ch]").forEach(b=>b.onclick=()=>openCh(b.dataset.ch));
  scrollTo(0,0)}
function openCh(id){if(H.entdecken&&id===H.entdecken.id){R=null;stopBlitz();H.entdecken.run();return}
  const c=chOf(id);if(!c)return;if(c.chat)return chatKap(c);if(c.blitz)return blitzIntro(c);if(c.test)return startRound(id);learn(id)}
const backBar=()=>`<div class="chead"><button class="backb" id="cbk">${I.back}Alle Kapitel</button></div>`;
const chHead=c=>`<div><span class="eyebrow">Kapitel ${H.ch.indexOf(c)+1}</span><h2>${c.t}</h2></div>`;
function learn(id){R=null;hush();const c=chOf(id),L=H.learn[id];
  app.innerHTML=`${backBar()}${chHead(c)}${L.h()}<button class="go" id="los">Jetzt üben</button>`;
  $("#cbk").onclick=home;$("#los").onclick=()=>startRound(id);if(L.init)L.init();scrollTo(0,0)}
/* Beispiel Schritt für Schritt aufdecken */
function stepper(el,lines,label){let n=1;
  el.innerHTML=`<div class="calc">${lines.map((l,i)=>`<span class="${i?"off":""}">${l}</span>`).join("")}</div><button class="ghost" type="button">${I.next}<span>${label||"Nächster Schritt"}</span></button>`;
  const b=el.querySelector("button"),sp=el.querySelectorAll(".calc > span");
  b.onclick=()=>{if(n<sp.length){sp[n].classList.remove("off");n++;sfxPop()}if(n>=sp.length){b.disabled=true;b.querySelector("span").textContent="Fertig ✓"}}}
/* Bausteine für Lernkarten */
const merk=(a,b)=>`<div class="merk">${a}${b?`<small>${b}</small>`:""}</div>`;
const falle=(t,x)=>`<div class="falle"><span class="em">⚠️</span><div><b>${t}</b><br>${x}</div></div>`;
const meta=rows=>`<div class="meta">${rows.map(r=>`<div class="mt"><span class="em">${r[0]}</span><div><b>${r[1]}</b>${r[2]}</div></div>`).join("")}</div>`;
const tab=(head,rows)=>`<table class="tbl2"><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</table>`;
const karte=(...x)=>`<section class="panel">${x.join("")}</section>`;

/* ================= Runde ================= */
/* Aufgabe bauen; dieselbe Frage kommt in einer Runde nur doppelt, wenn der Vorrat nicht reicht */
function makeTask(type,seen){let t;for(let i=0;i<25;i++){t=H.tasks[type]();t.type=type;t.sig=t.sig||type+"|"+t.q+"|"+(t.key||t.show||"");if(!seen.has(t.sig))break}seen.add(t.sig);return t}
function startRound(id){const c=chOf(id);stopBlitz();hush();
  const n=c.test?c.n:lwFragen(c.n),kinds=shuffle(Array.from(new Set(c.types)));
  let list=c.test?shuffle(c.types).slice(0,n):kinds.slice(0,n);while(list.length<n)list.push(pick(c.types));
  list=shuffle(list);for(let i=1;i<list.length;i++)if(list[i]===list[i-1]){const j=list.findIndex((x,k)=>k>i&&x!==list[i]);if(j>0)[list[i],list[j]]=[list[j],list[i]]}
  R={id,i:0,ok:0,res:[],miss:[],extra:0,test:!!c.test,seen:new Set()};
  R.tasks=list.map(k=>makeTask(k,R.seen));R.n0=R.tasks.length;showTask()}
function track(){$("#track").innerHTML=R.tasks.map((_,i)=>`<i class="${i<R.res.length?(R.res[i]?"ok":"no"):(i===R.i?"now":"")}"></i>`).join("")}
function leave(){const id=R&&R.id,t=R&&R.test;R=null;hush();if(id&&!t&&H.learn[id])return learn(id);home()}
function showTask(){const t=R.tasks[R.i];R.locked=false;R.kp=null;hush();
  app.innerHTML=`<div class="topbar"><button id="quit" aria-label="Runde beenden"></button><div class="track" id="track"></div></div>
    <div class="q"><b>${t.q}</b><span class="lk">${t.rep?"Nochmal":t.lk}</span></div><section class="stage" id="cb"></section>`;
  $("#quit").onclick=leave;track();
  const cb=$("#cb");
  cb.innerHTML=(t.say?`<div class="show"><button class="go" id="lis" type="button">${I.ton}<span>Anhören</span></button>${t.show||""}</div>`:t.show?`<div class="show">${t.show}</div>`:"")
    +(t.tip&&!R.test?`<button class="ghost tipb" id="tipb" type="button">${I.tipp}<span>Tipp</span></button>`:"")+`<div id="ans" class="stage"></div>`;
  if(t.say){$("#lis").onclick=()=>speak(t.say);speak(t.say)}
  if($("#tipb"))$("#tipb").onclick=e=>{const d=document.createElement("div");d.className="tipt";d.innerHTML=t.tip;e.currentTarget.replaceWith(d)};
  KIND[t.kind]($("#ans"),t,(ok,vor)=>done(ok,(vor?vor+" ":"")+t.ex));
  scrollTo(0,0)}
const checkBtn=label=>`<button class="check" type="button" id="chk" disabled>${label||"Prüfen"}</button>`;
const joinH=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" und "+a[a.length-1];

const KIND={
  mc(el,t,fin){el.innerHTML=`<div class="opts ${t.g2?"g2":""} ${t.g3?"g3":""}">${t.opts.map((o,i)=>`<button class="opt" type="button" data-i="${i}"><span>${o.h}</span></button>`).join("")}</div>`;
    const bs=[...el.querySelectorAll(".opt")];
    bs.forEach((b,k)=>b.onclick=()=>{if(R.locked)return;bs.forEach((x,i)=>{x.disabled=true;if(t.opts[i].ok)x.classList.add("ok")});if(!t.opts[k].ok)b.classList.add("bad");fin(t.opts[k].ok)})},

  /* Ziffernblock (eigener Block, damit keine Handy-Tastatur aufspringt) */
  kp(el,t,fin){const ans=t.ans,num=s=>Number(String(s).replace(",","."));
    el.innerHTML=keypad(ans.length,t.komma);const sl=ans.map(()=>"");let si=0;
    const okB=el.querySelector(".kp .ok"),sh=v=>/,/.test(v)||!v?v:fmt(v);
    const mark=()=>{ans.forEach((_,i)=>$("#slot"+i).classList.toggle("cur",i===si));okB.disabled=!/\d$/.test(sl[si]);okB.textContent=si<ans.length-1?"Weiter":"OK"};
    R.kp=k=>{if(R.locked)return;
      if(k==="ok"){if(!/\d$/.test(sl[si]))return;if(si<ans.length-1){si++;mark();return}
        const oks=ans.map((a,i)=>num(sl[i])===num(a));ans.forEach((_,i)=>{const s=$("#slot"+i);s.classList.remove("cur");s.classList.add(oks[i]?"ok":"bad")});
        const right=oks.every(Boolean);el.innerHTML="";fin(right,right?"":`Richtig ist <b>${ans.map(a=>fmt(num(a))).join(" und ")}</b>.`);return}
      let v=sl[si];
      if(k==="del"){if(!v&&si>0){si--;mark();return}v=v.slice(0,-1)}
      else if(k===","){if(!v||/,/.test(v))return;v+=k}
      else if(v.length<9)v=(v==="0"?"":v)+k;
      sl[si]=v;$("#slot"+si).textContent=v?sh(v):"?";mark()};
    el.querySelectorAll(".kp button").forEach(b=>b.onclick=()=>R.kp(b.dataset.k));
    ans.forEach((_,i)=>$("#slot"+i).onclick=()=>{if(R.locked||sl.slice(0,i).some(x=>!x))return;si=i;mark()});mark()},

  text(el,t,fin){el.innerHTML=`<form><input class="tin" id="tin" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="60" aria-label="Deine Antwort" placeholder="Hier schreiben"></form>${checkBtn()}`;
    const inp=$("#tin"),b=$("#chk"),norm=s=>{s=s.replace(/\s+/g," ").trim();return t.klein?s.toLowerCase():s};
    const go=()=>{if(R.locked||!inp.value.trim())return;const v=norm(inp.value),ok=t.ans.map(norm).includes(v);inp.disabled=true;inp.classList.add(ok?"ok":"bad");b.remove();
      const caps=!ok&&t.ans.some(a=>a.toLowerCase()===v.toLowerCase());
      fin(ok,ok?"":`Richtig ist <b>${t.ans[0]}</b>.${caps?" Achte auf groß und klein!":""}`)};
    inp.oninput=()=>b.disabled=!inp.value.trim();b.onclick=go;el.querySelector("form").onsubmit=e=>{e.preventDefault();go()}},

  /* der Reihe nach antippen */
  order(el,t,fin){el.innerHTML=`<div class="ord">${shuffle(t.items).map(it=>`<button class="opt ordb" type="button" data-v="${it.v}"><span>${it.h}</span></button>`).join("")}</div>`;
    const seq=[],btns=[...el.querySelectorAll(".ordb")],sorted=t.items.slice().sort((a,b)=>a.v-b.v);
    const paint=()=>btns.forEach(b=>{const k=seq.indexOf(b);b.classList.toggle("set",k>=0);const nr=b.querySelector(".nr");if(nr)nr.remove();if(k>=0)b.insertAdjacentHTML("beforeend",`<span class="nr">${k+1}</span>`)});
    btns.forEach(b=>b.onclick=()=>{if(R.locked)return;const k=seq.indexOf(b);if(k>=0)seq.splice(k);else{seq.push(b);sfxPop()}paint();
      if(seq.length<btns.length)return;const ok=seq.every((x,i)=>+x.dataset.v===sorted[i].v);
      seq.forEach((x,i)=>{x.disabled=true;x.classList.add(+x.dataset.v===sorted[i].v?"ok":"bad")});fin(ok,ok?"":`Richtig: <b>${sorted.map(x=>x.h).join(" → ")}</b>.`)})},

  mark(el,t,fin){el.innerHTML=`<div class="words">${t.words.map((w,i)=>`<button class="word" type="button" aria-pressed="false" data-i="${i}">${w.w}</button>`).join("")}</div>${checkBtn()}`;
    const bs=[...el.querySelectorAll(".word")],on=new Set(),b=$("#chk");
    bs.forEach((x,i)=>x.onclick=()=>{if(R.locked)return;if(on.has(i))on.delete(i);else{if(t.one)on.clear();on.add(i)}bs.forEach((y,k)=>{y.classList.toggle("on",on.has(k));y.setAttribute("aria-pressed",on.has(k))});b.disabled=!on.size});
    b.onclick=()=>{const ok=t.words.every((w,i)=>!!w.on===on.has(i));b.remove();
      bs.forEach((x,i)=>{x.disabled=true;x.classList.remove("on");if(on.has(i))x.classList.add(t.words[i].on?"ok":"bad");else if(t.words[i].on)x.classList.add("miss")});fin(ok)}},

  cut(el,t,fin){const last=t.units.length-1,on=new Set(),gp=i=>`<button class="gp" type="button" data-g="${i}" aria-label="Nach „${t.units[i]}“ schneiden" aria-pressed="false"></button>`;
    el.innerHTML=`<div class="show"><div class="cut ${t.let?"let":""}">${t.units.map((u,i)=>t.let?`<span class="un">${u}${i<last?gp(i):""}</span>`:`<span class="un">${u}</span>${i<last?gp(i):""}`).join("")}</div></div>${checkBtn(t.btn)}`;
    const bs=[...el.querySelectorAll(".gp")],b=$("#chk"),set=new Set(t.cuts);b.disabled=!t.none;
    bs.forEach((x,i)=>x.onclick=()=>{if(R.locked)return;on.has(i)?on.delete(i):(on.add(i),sfxPop());x.classList.toggle("on",on.has(i));x.setAttribute("aria-pressed",on.has(i));b.disabled=!on.size&&!t.none});
    b.onclick=()=>{b.remove();const ok=on.size===set.size&&[...on].every(i=>set.has(i));
      bs.forEach((x,i)=>{x.disabled=true;x.classList.remove("on");if(on.has(i))x.classList.add(set.has(i)?"ok":"bad");else if(set.has(i))x.classList.add("miss")});fin(ok)}},

  bau(el,t,fin){const pool=shuffle(t.words.map((w,i)=>({w,i}))),line=[];
    el.innerHTML=`<div class="show">${t.pre?`<p class="satz">${t.pre}</p>`:""}<div class="zug zeile" id="line"></div></div><div class="zug" id="pool"></div>${checkBtn()}`;
    const draw=()=>{$("#line").innerHTML=line.length?line.map((x,k)=>`<button class="bst" type="button" data-l="${k}">${x.w}</button>`).join(""):`<span class="small">Tippe die Wörter in der richtigen Reihenfolge an.</span>`;
      $("#pool").innerHTML=pool.filter(x=>!line.includes(x)).map(x=>`<button class="bst" type="button" data-p="${x.i}">${x.w}</button>`).join("");$("#chk").disabled=line.length<pool.length;
      el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{line.push(pool.find(x=>x.i===+b.dataset.p));sfxPop();draw()});
      el.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{line.splice(+b.dataset.l,1);draw()})};
    draw();
    $("#chk").onclick=()=>{const ok=t.ans.includes(line.map(x=>x.w).join(" "));$("#chk").remove();el.querySelectorAll(".bst").forEach(x=>{x.disabled=true;x.classList.add(ok?"ok":"bad")});fin(ok,ok?"":`Richtig: <b>${t.pre?t.pre+" ":""}${t.ans[0]}${t.post||""}</b>`)}},

  /* Bausteine umstellen: ziehen, oder erst den einen und dann das Ziel antippen */
  zug(el,t,fin){let ord=t.parts.map((_,i)=>i),sel=null,drag=null;
    el.innerHTML=`<div class="show"><div class="zug zieh" id="zug"></div><p class="small">Ziehen, oder zwei Teile nacheinander antippen.</p></div>${checkBtn()}`;
    const Z=$("#zug"),b=$("#chk");
    const move=(from,to)=>{if(from===to)return;const x=ord.splice(from,1)[0];ord.splice(to,0,x);sfxPop();b.disabled=false};
    const draw=()=>{Z.innerHTML=ord.map((p,k)=>`<button class="bst ${t.parts[p].lok?"lok":""} ${sel===k?"sel":""}" type="button" data-k="${k}">${k?t.parts[p].h:gross(t.parts[p].h)}</button>`).join("")+`<span class="bst fix">${t.fix||""}${t.end||"."}</span>`};
    const tap=k=>{if(sel===null)sel=k;else{const s=sel;sel=null;move(s,k)}draw()};
    draw();
    Z.addEventListener("pointerdown",e=>{const x=e.target.closest("[data-k]");if(!x||R.locked||drag)return;drag={x,k:+x.dataset.k,px:e.clientX,py:e.clientY,on:false,id:e.pointerId};try{x.setPointerCapture(e.pointerId)}catch(_){}});
    Z.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.px,dy=e.clientY-drag.py;if(!drag.on&&Math.hypot(dx,dy)<8)return;drag.on=true;drag.x.classList.add("drag");drag.x.style.transform=`translate(${dx}px,${dy}px)`});
    const end=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(e.type==="pointercancel"){draw();return}
      if(!d.on){tap(d.k);return}
      const c=d.x.getBoundingClientRect(),cx=c.left+c.width/2,cy=c.top+c.height/2;let best=d.k,bd=1e9;
      Z.querySelectorAll("[data-k]").forEach(y=>{if(y===d.x)return;const r=y.getBoundingClientRect(),q=Math.hypot(r.left+r.width/2-cx,(r.top+r.height/2-cy)*2);if(q<bd){bd=q;best=+y.dataset.k}});
      d.x.style.transform="";const own=d.x.getBoundingClientRect(),q0=Math.hypot(own.left+own.width/2-cx,(own.top+own.height/2-cy)*2);
      sel=null;if(bd<q0)move(d.k,best);draw()};
    Z.addEventListener("pointerup",end);Z.addEventListener("pointercancel",end);
    /* Tastatur: Eingabetaste löst click ohne Zeiger aus (detail 0) */
    Z.addEventListener("click",e=>{const x=e.target.closest("[data-k]");if(x&&e.detail===0&&!R.locked){const k=+x.dataset.k;tap(k);const y=Z.querySelector(`[data-k="${k}"]`);if(y)y.focus()}});
    b.onclick=()=>{const ok=t.ok(ord);b.remove();Z.querySelectorAll("[data-k]").forEach(x=>{x.disabled=true;x.classList.remove("sel","lok");x.classList.add(ok?"ok":"bad")});fin(ok,ok?"":`Zum Beispiel: <b>${t.sol}</b>`)}},

  sort(el,t,fin){let i=0;const res=[],bad=[];
    el.innerHTML=`<div class="show"><div class="sortw" id="sw" aria-live="polite"></div><div class="sortz" id="sz"></div></div><div class="opts ${t.cats.length>2?"g2":"g"+t.cats.length}">${t.cats.map((c,k)=>`<button class="opt" type="button" data-c="${k}"><span>${c}</span></button>`).join("")}</div>`;
    const draw=()=>{$("#sw").innerHTML=i<t.items.length?t.items[i].h:"Fertig!";$("#sz").innerHTML=t.items.map((_,k)=>`<i class="${k<res.length?(res[k]?"ok":"no"):""}"></i>`).join("")};draw();
    const bs=[...el.querySelectorAll(".opt")];let wait=false;
    bs.forEach((b,k)=>b.onclick=()=>{if(R.locked||wait||i>=t.items.length)return;const it=t.items[i],ok=it.c===k,me=R;res.push(ok);if(!ok)bad.push(`${it.h}: <b>${t.cats[it.c]}</b>`);
      wait=true;bs[it.c].classList.add("ok");if(!ok){b.classList.add("bad");sfxBad()}else sfxPop();i++;
      setTimeout(()=>{if(R!==me||!el.isConnected)return;wait=false;bs.forEach(x=>x.classList.remove("ok","bad"));draw();if(i>=t.items.length){bs.forEach(x=>x.disabled=true);fin(!bad.length,bad.length?bad.join(", ")+".":"")}},ok?300:1100)})},

  /* Satzzeichen: Plätze antippen, bei mehreren Zeichen aus der Leiste wählen */
  zei(el,t,fin){const slots=t.units.map((u,i)=>typeof u==="object"?i:-1).filter(i=>i>=0),val={};slots.forEach(i=>val[i]="");const one=t.set.length===1;let cur=one?null:slots[0];
    el.innerHTML=`<div class="show"><div class="zeis">${t.units.map((u,i)=>typeof u==="object"?`<button class="zsl" type="button" data-z="${i}" aria-label="Platz für ein Satzzeichen"></button>`:u).join("")}</div></div>${one?"":`<div class="pal">${t.set.map(z=>`<button type="button" data-s="${z}" aria-label="${ZNAME[z]||z}">${z}</button>`).join("")}<button type="button" data-s="" aria-label="Leer lassen">${I.del.replace("<svg",'<svg width="26"')}</button></div>`}${checkBtn()}`;
    const b=$("#chk"),bs=[...el.querySelectorAll(".zsl")];if(t.none)b.disabled=false;
    const draw=()=>bs.forEach(x=>{const i=+x.dataset.z;x.textContent=val[i];x.classList.toggle("cur",i===cur)});draw();
    bs.forEach(x=>x.onclick=()=>{if(R.locked)return;const i=+x.dataset.z;if(one){val[i]=val[i]?"":t.set[0];sfxPop()}else cur=i;b.disabled=!t.none&&!Object.values(val).some(Boolean);draw()});
    el.querySelectorAll("[data-s]").forEach(x=>x.onclick=()=>{if(R.locked||cur===null)return;val[cur]=x.dataset.s;sfxPop();if(x.dataset.s){const k=slots.indexOf(cur);if(k<slots.length-1)cur=slots[k+1]}b.disabled=!Object.values(val).some(Boolean);draw()});
    b.onclick=()=>{cur=null;draw();let ok=true;bs.forEach(x=>{const i=+x.dataset.z,r=val[i]===t.units[i].z;if(!r)ok=false;x.disabled=true;if(!r)x.classList.add("bad");else if(val[i])x.classList.add("ok")});b.remove();const p=el.querySelector(".pal");if(p)p.remove();
      fin(ok,ok?"":`Richtig: <b>${t.units.map(u=>typeof u==="object"?u.z:u).join("")}</b><br>`)}}
};
const ZNAME={"„":"Anführungszeichen unten","“":"Anführungszeichen oben",":":"Doppelpunkt",",":"Komma",".":"Punkt","?":"Fragezeichen","!":"Ausrufezeichen",";":"Semikolon"};
function keypad(n,komma){return `<div class="kp ${komma?"kom":""}">${[1,2,3,4,5,6,7,8,9].map(k=>`<button type="button" data-k="${k}">${k}</button>`).join("")}${komma?`<button type="button" data-k="," aria-label="Komma">,</button><button type="button" data-k="0">0</button><button type="button" class="del" data-k="del" aria-label="Löschen">${I.del}</button>`:`<button type="button" class="del" data-k="del" aria-label="Löschen">${I.del}</button><button type="button" data-k="0">0</button>`}<button type="button" class="ok" data-k="ok" disabled>${n>1?"Weiter":"OK"}</button></div>`}
document.addEventListener("keydown",e=>{if(!R||!R.kp||R.locked||e.metaKey||e.ctrlKey||e.altKey||!$(".kp"))return;
  if(/^[0-9]$/.test(e.key))R.kp(e.key);else if((e.key===","||e.key===".")&&$(".kp.kom"))R.kp(",");else if(e.key==="Backspace")R.kp("del");else if(e.key==="Enter"){e.preventDefault();R.kp("ok")}});

function done(ok,ex){if(R.locked)return;R.locked=true;R.kp=null;const t=R.tasks[R.i];
  R.res.push(ok);if(ok&&!t.rep)R.ok++;if(!ok&&!t.rep)R.miss.push(t);
  /* Falsch? Eine neue Aufgabe derselben Art kommt am Ende noch einmal (höchstens 3 extra), nicht im Test */
  if(!ok&&!R.test&&R.extra<3){R.extra++;R.tasks.push(Object.assign(makeTask(t.type,R.seen),{rep:true}))}
  ok?sfxOk():sfxBad();track();const tb=$("#tipb");if(tb)tb.remove();
  const fb=document.createElement("div");fb.className="fb "+(ok?"ok":"bad");fb.setAttribute("role","status");
  fb.innerHTML=`<strong>${ok?pick(["Richtig!","Super!","Genau!","Klasse!","Stark!"]):"Nicht ganz"}</strong><p>${ex}</p>`;
  const nx=document.createElement("button");nx.className="next";nx.type="button";nx.textContent=R.i+1>=R.tasks.length?"Ergebnis":"Weiter";
  nx.onclick=()=>{R.i++;R.i>=R.tasks.length?endRound():showTask()};
  lwSheet($("#cb"),ok,[fb,nx])}
function endRound(){const c=chOf(R.id),n=R.n0,ok=R.ok,q=ok/n,st=q>=.9?3:q>=.7?2:q>=.5?1:0,extra=R.extra;hush();
  S.best[R.id]=Math.max(S.best[R.id]||0,st);save();
  const nxt=c.test?null:H.ch[H.ch.indexOf(c)+1],topics=[...new Set(R.miss.map(t=>H.topic[t.topic]||t.topic))];
  app.innerHTML=`<section class="result">${H.figur()}<h2>${["Dranbleiben, das wird!","Gut gemacht!","Stark!",H.cheer][st]}</h2>${bigStars(st)}
    <p class="lead"><b>${ok} von ${n}</b> beim ersten Versuch richtig${extra?`<br><span class="small">${extra} ${extra===1?"Aufgabe hast":"Aufgaben hast"} du zusätzlich wiederholt.</span>`:""}</p>
    ${topics.length?`<div class="panel missed"><b>Schau dir das noch einmal an:</b><ul>${topics.map(x=>`<li>${x}</li>`).join("")}</ul></div>`:""}
    <button class="go" id="again">Nochmal üben</button>${nxt&&st>=2?`<button class="ghost" id="nx">Weiter: ${nxt.t}</button>`:""}<button class="ghost" id="hm">Alle Kapitel</button></section>`;
  if(st>=2)beep([523.25,659.25,783.99,1046.5],.2);
  R=null;$("#again").onclick=()=>startRound(c.id);$("#hm").onclick=home;if($("#nx"))$("#nx").onclick=()=>openCh(nxt.id);scrollTo(0,0)}

/* ================= Blitz-Training: 60 Sekunden ================= */
function stopBlitz(){if(B&&B.tm)clearInterval(B.tm);B=null}
function blitzIntro(c){R=null;stopBlitz();const z=c.blitz;
  app.innerHTML=`${backBar()}<div><span class="eyebrow">Training</span><h2>${c.t}</h2></div>
    <section class="panel"><p>${z.txt}</p>${tab(["Sterne","richtig"],z.st.map((n,i)=>["⭐".repeat(i+1),n]))}${S.blitzRek?`<p class="ssum">Dein Rekord: <b>${S.blitzRek}</b></p>`:""}</section>
    <button class="go" id="los">${I.bolt}Los geht’s</button>`;
  $("#cbk").onclick=home;$("#los").onclick=()=>startBlitz(c);scrollTo(0,0)}
function startBlitz(c){const me=B={left:60,score:0,wrong:0};R={id:c.id,kp:null,locked:false};let last="";
  app.innerHTML=`<div class="topbar"><button id="quit" aria-label="Training beenden"></button><div class="blitzhead grow"><span class="clock" id="clk">60</span><span class="grow"></span><span class="score" id="sc">0 richtig</span></div></div>
    <section class="stage"><p class="q"><b id="bf"></b></p><div class="show" id="bq"></div><p class="flash" id="fl" role="status"></p><div id="ans"></div></section>`;
  $("#quit").onclick=()=>{stopBlitz();blitzIntro(c)};
  const next=()=>{if(B!==me)return;let t;for(let i=0;i<8;i++){t=c.blitz.gen();if(t.show!==last)break}last=t.show;R.locked=false;$("#bf").innerHTML=t.q;$("#bq").innerHTML=t.show;
    KIND[t.kind]($("#ans"),t,ok=>{if(B!==me)return;R.locked=true;const fl=$("#fl");
      if(ok){B.score++;sfxOk();fl.className="flash ok";fl.textContent=pick(["Richtig!","Super!","Weiter so!","Zack!"]);$("#sc").textContent=B.score+" richtig"}
      else{B.wrong++;sfxBad();fl.className="flash bad";fl.innerHTML=t.kurz||"Nicht ganz"}
      setTimeout(next,ok?350:1700)})};
  next();
  B.tm=setInterval(()=>{if(B!==me)return;B.left--;const k=$("#clk");if(k){k.textContent=B.left;k.classList.toggle("low",B.left<=10)}if(B.left<=0)endBlitz(c)},1000);scrollTo(0,0)}
function endBlitz(c){const sc=B.score,wr=B.wrong,z=c.blitz.st;stopBlitz();R=null;const st=sc>=z[2]?3:sc>=z[1]?2:sc>=z[0]?1:0,rek=sc>(S.blitzRek||0);
  S.best[c.id]=Math.max(S.best[c.id]||0,st);if(rek)S.blitzRek=sc;save();if(st>=2||rek)beep([523.25,659.25,783.99,1046.5],.2);
  app.innerHTML=`<section class="result">${H.figur()}<h2>${rek?"Neuer Rekord!":["Weiter üben, das wird!","Gut gemacht!","Stark!","Blitzschnell!"][st]}</h2>${bigStars(st)}
    <p class="lead"><b>${sc} richtig</b> in 60 Sekunden${wr?`, ${wr} falsch`:""}</p><p class="small">Rekord: ${S.blitzRek||0}</p>
    <button class="go" id="again">${I.bolt}Nochmal</button><button class="ghost" id="hm">Alle Kapitel</button></section>`;
  $("#again").onclick=()=>startBlitz(c);$("#hm").onclick=home;scrollTo(0,0)}

/* ================= Chat (lernwelt-chat.js): jeder Chat ohne Fehler bringt einen Stern ================= */
function chatKap(c){R=null;stopBlitz();hush();
  app.innerHTML=`${backBar()}${chHead(c)}<p class="small">Deine Freunde verstehen etwas nicht. Erklär es ihnen Schritt für Schritt. Jeder Chat ohne Fehler bringt einen Stern.</p><div class="chatbox" id="chatbox"></div>`;
  $("#cbk").onclick=home;
  if(!window.lwChatPanel){$("#chatbox").innerHTML=`<p class="small">Der Chat lädt gerade nicht. Versuch es später nochmal.</p>`;return}
  lwChatPanel($("#chatbox"),{fach:H.fach,people:H.people,chats:H.chats,
    onEnd(i,res){if(res.every(r=>r.ok)){S.chat[i]=true;S.best[c.id]=Math.min(3,Object.keys(S.chat).length);save();beep([523.25,659.25,783.99],.16)}}});
  scrollTo(0,0)}

/* ================= Start ================= */
function kapitelSprung(){const id=location.hash.slice(1);if(!(H.entdecken&&id===H.entdecken.id)&&!chOf(id))return false;openCh(id);return true}
function lwPfad(o){H=o;app=$("#app");
  // Kam Nea über ein Kapitel der Lernwelt, führt „Alle Kapitel“ zurück zur Heft-Seite
  window.lwStart?lwStart("home",kapitelSprung):(kapitelSprung()||home());
  // Kapitel-Fortschritt für die Startseite (siehe sync.js)
  if(window.LW&&LW.kapitel)LW.kapitel(()=>H.ch.map(c=>({t:c.t,p:chStars(c)/3})))}
