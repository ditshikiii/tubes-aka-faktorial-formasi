/* Aplikasi Faktorial Iteratif vs Rekursif — logika antarmuka.
   Algoritma faktorial ada di src/faktorial.cpp (C++), dikompilasi ke WebAssembly.
   File ini hanya memanggil fungsi C++, mengukur waktu, dan menampilkan hasil. */
{
const $=id=>document.getElementById(id);
const DEF=[11,18,28,33,100,1000,10000,17560];
const NL={11:"satu tim",18:"skuad terkecil",28:"median skuad",33:"skuad terbesar",17560:"seluruh pemain",25000:"uji batas memori",30000:"uji batas memori",35000:"uji batas memori",40000:"uji batas memori"};
const st={rows:[],scale:"log",running:false,tok:null,modes:{it:true,rc:true},sizes:DEF.slice()};
window.__st=st;  /* untuk skrip pengukur otomatis: data mentah tiap putaran ada di __st.raw */
const nf=(x,d)=>x.toLocaleString("id-ID",d);
const ms=x=>x==null?"–":x<0.001?nf(x,{maximumSignificantDigits:2}):x<1?nf(x,{maximumFractionDigits:4}):nf(x,{maximumFractionDigits:2});
/* Kedua algoritma ditulis dalam C++ (faktorial.cpp) lalu dikompilasi ke WebAssembly:
   clang++ --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -Wl,--no-entry -o faktorial.wasm faktorial.cpp */
let W=null;
const loadW=WebAssembly.instantiate(Uint8Array.from(atob(window.FAKTORIAL_WASM_B64),c=>c.charCodeAt(0)),{}).then(r=>{W=r.instance.exports}).catch(e=>{$("stat").textContent="Browser ini tidak bisa menjalankan WebAssembly ("+e.message+"). Coba Chrome, Edge, atau Firefox versi terbaru."});
/* Banyak susunan formasi: 11 posisi dari N pemain, P(N, 11) = N! / (N − 11)! */
const POS=11;
const it=n=>W.susunanIteratif(n,POS),rc=n=>W.susunanRekursif(n,POS);
const tick=()=>new Promise(r=>setTimeout(r,0));
const win=x=>x.it==null||x.rc==null?null:x.rc/x.it>1.05?"it":x.rc/x.it<0.95?"rc":"dr";

try{const s=JSON.parse(localStorage.getItem("aka-sizes4"));if(Array.isArray(s))st.sizes=s.filter(v=>Number.isInteger(v)&&v>=11&&v<=40000)}catch(e){}
const save=()=>{try{localStorage.setItem("aka-sizes4",JSON.stringify(st.sizes))}catch(e){}};

function chips(){
  $("chips").innerHTML=st.sizes.length?st.sizes.map(v=>'<span class="chip">'+nf(v)+'<button type="button" data-rm="'+v+'" aria-label="Hapus '+v+'">×</button></span>').join(""):'<span class="hint">Belum ada ukuran input. Tambah atau pilih preset.</span>';
}
$("chips").onclick=e=>{const b=e.target.closest("[data-rm]");if(!b||st.running)return;st.sizes=st.sizes.filter(v=>v!==+b.dataset.rm);save();chips()};
$("addf").onsubmit=e=>{e.preventDefault();const v=Math.floor(+$("addn").value);
  if(!(v>=11&&v<=40000)){$("aerr").textContent="Isi angka 11 sampai 40.000 (minimal 11 pemain untuk 11 posisi).";return}
  $("aerr").textContent="";if(!st.sizes.includes(v))st.sizes=[...st.sizes,v].sort((a,b)=>a-b);$("addn").value="";save();chips()};
document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{if(st.running)return;st.sizes=b.dataset.p?b.dataset.p.split(",").map(Number):[];save();chips()});
["mIt","mRc"].forEach(id=>$(id).onclick=()=>{const k=id==="mIt"?"it":"rc";if(st.modes[k]&&!st.modes[id==="mIt"?"rc":"it"])return;st.modes[k]=!st.modes[k];$(id).setAttribute("aria-pressed",st.modes[k])});

$("run").onclick=()=>{if(st.running){finish("Dihentikan setelah "+st.rows.length+" ukuran input.");return}start()};
function start(){
  const modes=["it","rc"].filter(k=>st.modes[k]);
  if(!st.sizes.length){$("stat").textContent="Tambahkan minimal satu ukuran input.";return}
  st.rows=[];st.running=true;const tok=st.tok={};$("done").hidden=true;
  $("run").textContent="■ Hentikan";$("run").classList.add("stop");$("bar").style.width="0";render();
  bench(st.sizes.slice(),modes,tok);
}
/* Metode ukur tetap (sama dengan laporan): tiap n diukur minimal 300 ms per algoritma,
   diulang 3 putaran, lalu diambil median. */
const PUTARAN=3,MIN_MS=300;
const median=v=>{const a=[...v].sort((x,y)=>x-y);return a[a.length>>1]};
function keBaris(a){const row={n:a.n,d:a.d,f:a.f};for(const m of ["it","rc"]){if(a[m+"E"])row[m+"E"]=a[m+"E"];else if(a[m].length)row[m]=median(a[m])}return row}
async function bench(sizes,modes,tok){
  await loadW;if(!W){finish("Pengujian tidak bisa dijalankan: WebAssembly tidak tersedia.");return}
  {const t0=performance.now();do{W.susunanIteratif(50,POS);W.susunanRekursif(50,POS)}while(performance.now()-t0<200)}  /* pemanasan 200 ms agar kedua fungsi sama-sama siap */
  const acc=st.raw=sizes.map(n=>({n,it:[],rc:[]})),total=PUTARAN*sizes.length;let selesai=0;
  for(let r=0;r<PUTARAN;r++)for(let k=0;k<sizes.length;k++){
    $("stat").textContent="Putaran "+(r+1)+" dari "+PUTARAN+" · mengukur N = "+nf(sizes[k])+"…";await tick();if(st.tok!==tok)return;
    const a=acc[k],n=a.n,sig={};
    for(const m of modes){const f=m==="it"?it:rc;
      try{f(n);sig[m]=W.sidik();if(a.d==null){a.d=W.digit()-1;a.f=shortBig(topDigits(),a.d+1,12)}
        let reps=0,t0=performance.now(),t=0;
        do{f(n);reps++;t=performance.now()-t0}while(t<MIN_MS&&reps<500000);
        a[m].push(t/reps);
      }catch(err){a[m+"E"]=err instanceof RangeError?"stack overflow":"gagal"}
      await tick();if(st.tok!==tok)return}
    if(sig.it!=null&&sig.rc!=null&&sig.it!==sig.rc)a.rcE="hasil berbeda";
    selesai++;$("bar").style.width=(selesai/total*100)+"%";
    st.rows=acc.filter(x=>x.it.length||x.rc.length||x.itE||x.rcE).map(keBaris);render();
  }
  finish("Selesai. "+st.rows.length+" ukuran input diuji (3 putaran). Lihat kesimpulan di bawah grafik.");
}
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("show"),2800)}
function finish(msg){const ok=msg.startsWith("Selesai");$("done").hidden=!ok;
  if(ok){$("doneTxt").textContent="✓ Pengujian selesai: "+st.rows.length+" ukuran input diuji.";toast("Pengujian selesai. Buka menu Hasil untuk ringkasannya.");if($("v-hasil").hidden)document.querySelectorAll("[data-v=hasil]").forEach(a=>a.classList.add("has-new"))}
  st.tok=null;st.running=false;$("run").textContent="▶ Mulai pengujian";$("run").classList.remove("stop");$("stat").textContent=msg;render()}

function render(){table();summary();draw();$("hEmpty").hidden=st.rows.length>0;$("hBody").hidden=st.rows.length===0}

function table(){
  const r=st.rows;
  if(!r.length){$("tb").innerHTML='<tr><td colspan="6" class="empty">'+(st.running?"Pertandingan dimulai…":"Belum ada hasil. Tekan Mulai pengujian.")+'</td></tr>';return}
  const P={it:'<span class="pill p-it">Iteratif</span>',rc:'<span class="pill p-rc">Rekursif</span>',dr:'<span class="pill p-dr">Seri</span>'};
  $("tb").innerHTML=r.map(x=>{const w=win(x),c=m=>x[m+"E"]?'<td class="so">'+x[m+"E"]+'</td>':'<td>'+ms(x[m])+'</td>';
    return '<tr><td>'+nf(x.n)+(NL[x.n]?'<span class="nl">'+NL[x.n]+'</span>':'')+'</td><td class="fnum">'+(x.f||"–")+(x.d!=null&&x.d>=12?'<span class="nl">'+nf(Math.floor(x.d)+1)+' digit</span>':'')+'</td>'+c("it")+c("rc")+'<td class="hide-s">'+(w?nf(x.rc/x.it,{minimumFractionDigits:2,maximumFractionDigits:2})+"×":"–")+'</td><td>'+(st.running?'<span class="hint">menunggu</span>':w?P[w]:x.rcE&&x.it!=null?P.it:"–")+'</td></tr>'}).join("");
}

function summary(){
  const r=st.rows,both=r.filter(x=>win(x));
  const wi=r.filter(x=>win(x)==="it"||(x.rcE&&x.it!=null)).length,wr=both.filter(x=>win(x)==="rc").length,dr=both.filter(x=>win(x)==="dr").length;
  /* Skor hanya ditampilkan setelah ketiga putaran selesai (skor akhir), bukan nilai sementara */
  $("sIt").textContent=st.running?"–":wi;$("sRc").textContent=st.running?"–":wr;
  $("bnote").textContent=st.running?"Skor akhir muncul setelah 3 putaran selesai":r.length?(wi>wr?"Iteratif unggul":wr>wi?"Rekursif unggul":"Imbang")+(dr?" · "+dr+" seri":""):"Skor = jumlah ukuran input yang dimenangkan";
  const big=both.filter(x=>x.n>=1000);
  let h="Tekan Mulai pengujian untuk melihat hasil";
  if(st.running)h="Pertandingan sedang berjalan…";
  else if(both.length){
    const g=a=>Math.exp(a.reduce((s,x)=>s+Math.log(x.rc/x.it),0)/a.length);
    const gb=big.length?g(big):g(both);
    h=(big.length?"Untuk N ≥ 1.000, ":"")+(gb>=1?"iteratif rata-rata "+nf(gb,{maximumFractionDigits:2})+"× lebih cepat":"rekursif rata-rata "+nf(1/gb,{maximumFractionDigits:2})+"× lebih cepat");
    h=h[0].toUpperCase()+h.slice(1);
  }else if(r.length)h="Hasil satu algoritma";
  $("find").textContent=h;
  $("fsub").textContent="Waktu rata-rata per pemanggilan (milidetik)"+(st.scale==="log"?", kedua sumbu skala log.":".");
  const k=[];
  if(r.length){const l=r[r.length-1];
    if(l.it!=null)k.push([ms(l.it)+" ms","waktu iteratif untuk N terbesar ("+nf(l.n)+")"]);
    if(l.rc!=null)k.push([ms(l.rc)+" ms","waktu rekursif untuk N terbesar ("+nf(l.n)+")"]);
    const a=r.find(x=>x.n>=100&&x.it!=null),z=[...r].reverse().find(x=>x.it!=null);
    if(a&&z&&z.n>=a.n*4)k.push([nf(Math.log(z.it/a.it)/Math.log(z.n/a.n),{maximumFractionDigits:2}),"laju pertumbuhan waktu iteratif (1 = sebanding N)"]);
    if(l.d!=null)k.push([nf(Math.floor(l.d)+1),"digit banyak susunan untuk N = "+nf(l.n)]);
    const ov=r.find(x=>x.rcE);if(ov)k.push(["N = "+nf(ov.n),"rekursif mulai stack overflow"]);
  }
  const cl=[];
  if(st.running)cl.push("Pengujian sedang berjalan. Kesimpulan muncul setelah selesai.");
  else if(!r.length)cl.push("Kesimpulan muncul setelah pengujian selesai. Tekan Mulai pengujian.");
  else{
    const l=[...r].reverse().find(x=>win(x));
    if(l){const q=l.rc/l.it,f=q>=1?"iteratif":"rekursif",t=q>=1?q:1/q;
      cl.push("Untuk N = "+nf(l.n)+" pemain (banyak susunan "+nf(Math.floor(l.d)+1)+" digit), iteratif butuh "+ms(l.it)+" ms dan rekursif "+ms(l.rc)+" ms. "+(win(l)==="dr"?"Selisihnya kecil sekali, jadi bisa dianggap seri.":f[0].toUpperCase()+f.slice(1)+" sekitar "+nf(t,{maximumFractionDigits:2})+" kali lebih cepat."));}
    const sm=both.filter(x=>x.n<1000);
    if(sm.length){const a=sm.filter(x=>win(x)==="it").length,b=sm.filter(x=>win(x)==="rc").length;cl.push("Untuk N kecil (di bawah 1.000), iteratif menang "+a+" kali dan rekursif menang "+b+" kali dari "+sm.length+" ukuran input. Waktunya di bawah 1 ms, jadi bedanya tidak terasa oleh manusia.")}
    const a=r.find(x=>x.n>=100&&x.it!=null),z=[...r].reverse().find(x=>x.it!=null);
    if(a&&z&&z.n>=a.n*4){const g=Math.log(z.it/a.it)/Math.log(z.n/a.n);cl.push("Saat N naik "+nf(Math.round(z.n/a.n))+" kali (dari "+nf(a.n)+" ke "+nf(z.n)+"), waktu iteratif naik sekitar "+nf(Math.round(z.it/a.it))+" kali. Ini lebih cepat dari pertumbuhan linear, karena angka N! yang dihitung makin besar dan makin berat dikalikan.")}
    const ov=r.find(x=>x.rcE);
    if(ov)cl.push("Rekursif gagal (stack overflow) mulai N = "+nf(ov.n)+", sedangkan iteratif tetap berjalan. Ini contoh kelemahan rekursif: butuh memori tumpukan sebanyak N tingkat.");
    else if(both.length)cl.push("Secara teori keduanya sama-sama Θ(N). Bedanya, rekursif butuh memori tumpukan yang bertambah sesuai N, sedangkan iteratif tidak.");
  }
  $("cl").innerHTML=cl.map(x=>"<li>"+x+"</li>").join("");
  $("kpis").innerHTML=k.map(x=>'<div class="kpi"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join("");
}

const svg=$("chart");
function draw(){
  const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
  const lg=st.scale==="log",nar=W<520,m={l:nar?54:66,r:nar?22:30,t:26,b:42};
  const pts=[];st.rows.forEach(x=>["it","rc"].forEach(k=>{if(x[k]!=null)pts.push([x.n,x[k]])}));
  if(!pts.length){
    svg.innerHTML='<g opacity=".5"><circle cx="'+W/2+'" cy="'+(H/2-24)+'" r="22" fill="none" stroke="var(--mut)" stroke-width="2"/><path d="M'+(W/2-8)+' '+(H/2-36)+'l18 12-18 12z" fill="var(--mut)"/></g><text x="'+W/2+'" y="'+(H/2+24)+'" text-anchor="middle">Grafik muncul saat pengujian berjalan</text>';return}
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),f=lg?Math.log10:v=>v;
  let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  if(lg){x0=10**Math.floor(Math.log10(x0));x1=10**Math.ceil(Math.log10(x1));y0=10**Math.floor(Math.log10(y0));y1=10**Math.ceil(Math.log10(y1))}else{x0=0;y0=0;y1=y1*1.08||1}
  if(f(x1)===f(x0))x1=lg?x0*10:x0+1;if(f(y1)===f(y0))y1=lg?y0*10:y0+1;
  const X=v=>m.l+(f(v)-f(x0))/(f(x1)-f(x0))*(W-m.l-m.r),Y=v=>H-m.b-(f(v)-f(y0))/(f(y1)-f(y0))*(H-m.t-m.b);
  const nice=(a,b,c)=>{const s=(b-a)/c,p=10**Math.floor(Math.log10(s)),q=s/p,d=(q<1.5?1:q<3?2:q<7?5:10)*p,o=[];for(let v=Math.ceil(a/d)*d;v<=b+1e-12;v+=d)o.push(+v.toPrecision(12));return o};
  const tk=(a,b,c)=>{if(!lg)return nice(a,b,c);const o=[];for(let e=Math.round(Math.log10(a));e<=Math.round(Math.log10(b));e++)o.push(10**e);return o};
  let xt=tk(x0,x1,nar?4:7),yt=tk(y0,y1,nar?4:6);if(nar&&xt.length>5)xt=xt.filter((_,i)=>i%2===0);if(nar&&yt.length>5)yt=yt.filter((_,i)=>i%2===0);
  const tl=v=>nf(v,{maximumFractionDigits:lg?6:3});
  let s="";
  yt.forEach(v=>{const y=Y(v);s+='<line x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+y+'" y2="'+y+'" stroke="var(--rule)" stroke-dasharray="3 4"/><text x="'+(m.l-8)+'" y="'+(y+4)+'" text-anchor="end">'+tl(v)+'</text>'});
  xt.forEach(v=>{const x=X(v);s+='<text x="'+x+'" y="'+(H-m.b+20)+'" text-anchor="middle">'+tl(v)+'</text>'});
  s+='<text x="'+(m.l+6)+'" y="'+(m.t+12)+'">Waktu (ms) ↑ makin lambat</text>';
  s+='<line x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+(H-m.b)+'" y2="'+(H-m.b)+'" stroke="var(--mut)"/><text x="'+(m.l+(W-m.l-m.r)/2)+'" y="'+(H-4)+'" text-anchor="middle">Jumlah pemain N →</text>';
  [["it","Iteratif","var(--it)"],["rc","Rekursif","var(--rc)"]].forEach(([k,name,col])=>{
    const p=st.rows.filter(x=>x[k]!=null);if(!p.length)return;
    const d=p.map((x,i)=>(i?"L":"M")+X(x.n)+" "+Y(x[k])).join("");
    s+='<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    s+=p.map(x=>'<circle cx="'+X(x.n)+'" cy="'+Y(x[k])+'" r="5" fill="var(--pan)" stroke="'+col+'" stroke-width="2.5"><title>'+name+", N = "+nf(x.n)+": "+ms(x[k])+' ms</title></circle>').join("");
  });
  svg.innerHTML=s;
}
const ro=new ResizeObserver(draw);ro.observe(svg);
function setScale(v){st.scale=v;$("sLog").setAttribute("aria-pressed",v==="log");$("sLin").setAttribute("aria-pressed",v==="lin");summary();draw()}
$("sLog").onclick=()=>setScale("log");$("sLin").onclick=()=>setScale("lin");

$("copy").onclick=async()=>{
  /* Kolom tambahan: waktu tiap putaran (p1-p3), supaya data mentah bisa dipakai di laporan */
  const raw=n=>{const a=(st.raw||[]).find(z=>z.n===n)||{it:[],rc:[]},f=v=>[0,1,2].map(i=>v[i]!=null?v[i]:"");return [...f(a.it),...f(a.rc)]};
  const lines=["jumlah_pemain_N;banyak_susunan_P(N,11);digit;iteratif_ms;rekursif_ms;rasio_rek_iter;lebih_cepat;iteratif_p1;iteratif_p2;iteratif_p3;rekursif_p1;rekursif_p2;rekursif_p3",...st.rows.map(x=>{const w=win(x);return [x.n,(x.f||"").replace(/\./g,"").replace(/ × 10(\S+)/,(m,e)=>"E"+[...e].map(c=>"⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("")),x.d!=null?Math.floor(x.d)+1:"",x.it??x.itE??"",x.rc??x.rcE??"",w?(x.rc/x.it).toFixed(4):"",w?{it:"Iteratif",rc:"Rekursif",dr:"Seri"}[w]:"",...raw(x.n)].join(";")})];
  try{await navigator.clipboard.writeText(lines.join("\n").replace(/(\d)\.(\d)/g,"$1,$2"));$("copy").textContent="Tersalin ✓";toast("Tabel tersalin. Tempel di Excel atau Word.")}catch(e){$("copy").textContent="Gagal menyalin"}
  setTimeout(()=>{$("copy").textContent="Salin tabel (CSV)"},1600);
};

/* ===== Halaman Hitung: banyak susunan formasi dari N pemain =====
   11 posisi diisi dari N pemain yang tersedia: P(N, 11) = N! / (N − 11)!.
   Dihitung oleh fungsi C++ susunanIteratif / susunanRekursif (N! lalu dibagi (N − 11)!). */
const SUP="⁰¹²³⁴⁵⁶⁷⁸⁹",sup=v=>String(v).split("").map(c=>SUP[c]).join("");
const limbs=()=>new Uint32Array(W.memory.buffer,W.alamat(),W.panjang());
function bigStr(){const a=limbs();let s=String(a[a.length-1]);for(let i=a.length-2;i>=0;i--)s+=String(a[i]).padStart(9,"0");return s}
function topDigits(){const a=limbs();return String(a[a.length-1])+(a.length>1?String(a[a.length-2]).padStart(9,"0"):"")}
function shortBig(top,dig,maxFull){if(dig<=maxFull)return BigInt(bigStr()).toLocaleString("id-ID");return top[0]+","+top.slice(1,4)+" × 10"+sup(dig-1)}
const fmtStr=s=>s.length<=24?BigInt(s).toLocaleString("id-ID"):s[0]+","+s.slice(1,4)+" × 10"+sup(s.length-1);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const DATA=window.PEMAIN_FIFA17,TOTAL=DATA.jumlah;
const SEMUA=Object.values(DATA.posisi).flat();   /* nama seluruh 17.560 pemain */
const NAMA_POS={GK:"Kiper",CB:"Bek tengah",LB:"Bek kiri",RB:"Bek kanan",LWB:"Bek sayap kiri",RWB:"Bek sayap kanan",CDM:"Gelandang bertahan",CM:"Gelandang tengah",CAM:"Gelandang serang",LM:"Gelandang kiri",RM:"Gelandang kanan",LW:"Sayap kiri",RW:"Sayap kanan",ST:"Penyerang",CF:"Penyerang lubang"};
const FORMASI={
 "4-3-3":[["GK",9,50],["LB",24,16],["CB",22,38],["CB",22,62],["RB",24,84],["CDM",40,50],["CM",48,30],["CM",48,70],["LW",70,18],["ST",74,50],["RW",70,82]],
 "4-4-2":[["GK",9,50],["LB",24,16],["CB",22,38],["CB",22,62],["RB",24,84],["LM",48,14],["CM",45,38],["CM",45,62],["RM",48,86],["ST",72,38],["ST",72,62]],
 "4-2-3-1":[["GK",9,50],["LB",24,16],["CB",22,38],["CB",22,62],["RB",24,84],["CDM",38,38],["CDM",38,62],["LM",57,16],["CAM",56,50],["RM",57,84],["ST",75,50]],
 "3-5-2":[["GK",9,50],["CB",22,28],["CB",20,50],["CB",22,72],["LWB",42,12],["CM",44,36],["CM",44,64],["RWB",42,88],["CAM",58,50],["ST",74,38],["ST",74,62]],
 "5-3-2":[["GK",9,50],["LWB",30,10],["CB",22,30],["CB",20,50],["CB",22,70],["RWB",30,90],["CM",48,28],["CM",46,50],["CM",48,72],["ST",72,38],["ST",72,62]]};
const Hs={fm:"4-3-3",mode:"both",n:28,names:null,done:null};
$("fms").innerHTML=Object.keys(FORMASI).map(f=>'<button type="button" data-fm="'+f+'" aria-pressed="'+(f===Hs.fm)+'">'+f+'</button>').join("");
const ps=$("pitch");
function pitch(){
  const W_=ps.clientWidth,H_=ps.clientHeight;if(!W_||!H_)return;
  const slots=FORMASI[Hs.fm],r=Math.max(15,Math.min(21,W_/30)),L='stroke="#ffffffb3" stroke-width="2" fill="none"',nar=W_<520,n=Hs.done?Hs.done.n:Hs.n;
  let s='<rect width="'+W_+'" height="'+H_+'" fill="#0d6b3a"/>';
  for(let i=0;i<10;i+=2)s+='<rect x="'+(i*W_/10)+'" width="'+(W_/10)+'" height="'+H_+'" fill="#0b5f33"/>';
  s+='<rect x="8" y="8" width="'+(W_-16)+'" height="'+(H_-16)+'" '+L+'/><line x1="'+W_/2+'" x2="'+W_/2+'" y1="8" y2="'+(H_-8)+'" '+L+'/><circle cx="'+W_/2+'" cy="'+H_/2+'" r="'+H_*.15+'" '+L+'/>';
  s+='<rect x="8" y="'+H_*.22+'" width="'+W_*.14+'" height="'+H_*.56+'" '+L+'/><rect x="'+(W_-8-W_*.14)+'" y="'+H_*.22+'" width="'+W_*.14+'" height="'+H_*.56+'" '+L+'/>';
  slots.forEach(([p,x,y],i)=>{
    let lab=Hs.names?Hs.names[i]:nf(n-i);if(lab.length>14)lab=lab.slice(0,13)+"…";
    s+='<g class="pl" style="transform:translate('+x*W_/100+'px,'+y*H_/100+'px)"><ellipse cy="'+(r*.9)+'" rx="'+r*.9+'" ry="'+r*.3+'" fill="#0004"/><circle r="'+r+'" fill="'+(p==="GK"?"#ffd84d":"#fff")+'" stroke="#10201a33" stroke-width="2"/><text text-anchor="middle" y="5" style="font-size:'+(p.length>2?11:13)+'px">'+p+'</text>'
      +(nar?'':'<text class="pn" text-anchor="middle" y="'+(r+16)+'">'+esc(lab)+'</text>')+'</g>'});
  ps.innerHTML=s;
  /* layar sempit: label di bawah pemain dipindah ke daftar di bawah lapangan */
  $("plist").innerHTML=nar?slots.map(([p],i)=>'<span><b>'+p+'</b> '+esc(Hs.names?Hs.names[i]:nf(n-i)+" pilihan")+'</span>').join(""):"";
}
const pro=new ResizeObserver(pitch);pro.observe(ps);
const log10P=(n,k)=>{let s=0;for(let j=0;j<k;j++)s+=Math.log10(n-j);return s};
function ukur(fn,minMs){let t0=performance.now();do{fn()}while(performance.now()-t0<Math.min(20,minMs));let n=0;t0=performance.now();do{fn();n++}while(performance.now()-t0<minMs);return (performance.now()-t0)/n}
/* Masukan N: satu nilai atau beberapa nilai dipisah koma/spasi, misalnya "11, 28, 30, 60".
   Titik dianggap pemisah ribuan ("17.560" = 17560). */
const MAKS_N=12;
function bacaN(diam){
  const raw=$("nIn").value.split(/[\s,;]+/).filter(Boolean),list=[];
  for(const t of raw){const v=+t.replace(/\./g,"");
    if(!Number.isInteger(v)||v<11||v>40000){if(!diam)$("nerr").textContent="“"+t+"” tidak valid. Isi angka 11 sampai 40.000 (minimal 11 pemain untuk 11 posisi).";return null}
    if(!list.includes(v))list.push(v)}
  if(!list.length){if(!diam)$("nerr").textContent="Isi minimal satu nilai N, misalnya 28.";return null}
  if(list.length>MAKS_N){if(!diam)$("nerr").textContent="Paling banyak "+MAKS_N+" nilai N sekaligus. Untuk lebih banyak, pakai menu Uji.";return null}
  $("nerr").textContent="";return list}
function rinci(n){
  const slots=FORMASI[Hs.fm];
  $("rinci").tBodies[0].innerHTML=slots.map(([p],i)=>'<tr><td>'+(i+1)+'</td><td><b>'+p+'</b><span class="nl">'+NAMA_POS[p]+'</span></td><td class="fnum">'+nf(n-i)+'</td></tr>').join("");
  $("rinciNote").textContent="Banyak susunan = "+slots.map((_,i)=>nf(n-i)).join(" × ")+" = "+nf(n)+"! / "+nf(n-11)+"!.";
  $("rinciSub").textContent="Untuk N = "+nf(n)+". Posisi diisi berurutan; pemain yang sudah dipakai tidak bisa dipilih lagi.";
}
async function hitung(){
  await loadW;if(!W){$("hq").textContent="WebAssembly tidak tersedia di browser ini.";return}
  const list=bacaN();if(list==null)return;
  $("hgo").disabled=true;$("hstat").textContent="Menghitung…";await tick();await tick();
  const modes=Hs.mode==="both"?["it","rc"]:[Hs.mode];Hs.res={};
  for(const n of list){const out={};let str=null,dig=0;
    for(const m of modes){const f=m==="it"?it:rc;
      try{f(n);out[m]={sig:W.sidik()};if(!str){dig=W.digit();str=bigStr()}}
      catch(e){out[m]={err:e instanceof RangeError?"stack overflow":"gagal"}}
      await tick()}
    Hs.res[n]={n,out,str,dig}}
  $("hq").textContent="Mengukur waktu…";
  const pts=await grafikN(list,modes);
  for(const n of list){const pt=pts.find(p=>p.n===n);modes.forEach(m=>{const o=Hs.res[n].out[m];if(!o.err&&pt)o.t=pt[m]})}
  Hs.list=list;Hs.modes=modes;
  multi();tampil(list.includes(Hs.n)?Hs.n:list[0]);
  $("hgo").disabled=false;$("hout").classList.remove("stale");document.querySelector(".rwrap").classList.remove("stale");document.querySelector(".hchart").classList.remove("stale");
  $("hstat").textContent="✓ Banyak susunan untuk "+(list.length>1?list.length+" nilai N":"N = "+nf(list[0]))+" selesai dihitung.";
}
/* Tabel ringkas jika N lebih dari satu; klik baris untuk melihat detailnya */
function multi(){
  const L=Hs.list||[];$("hmulti").hidden=L.length<2;if(L.length<2)return;
  const P={it:'<span class="pill p-it">Iteratif</span>',rc:'<span class="pill p-rc">Rekursif</span>',dr:'<span class="pill p-dr">Seri</span>'};
  $("hmb").innerHTML=L.map(n=>{const r=Hs.res[n],o=r.out,t=m=>o[m]?(o[m].err?'<td class="so">'+o[m].err+'</td>':'<td>'+ms(o[m].t)+'</td>'):'<td>–</td>';
    const w=o.it&&o.rc&&o.it.t!=null&&o.rc.t!=null?(o.rc.t/o.it.t>1.05?"it":o.rc.t/o.it.t<0.95?"rc":"dr"):(o.rc&&o.rc.err&&o.it&&!o.it.err?"it":null);
    return '<tr data-sel="'+n+'"'+(n===Hs.n?' class="on"':'')+' tabindex="0"><td><b>'+nf(n)+'</b>'+(NLH[n]?'<span class="nl">'+NLH[n]+'</span>':'')+'</td><td class="fnum">'+(r.str?fmtStr(r.str):"–")+'</td>'+t("it")+t("rc")+'<td>'+(w?P[w]:"–")+'</td></tr>'}).join("");
  $("hmb").querySelectorAll("[data-sel]").forEach(tr=>{tr.onclick=()=>tampil(+tr.dataset.sel);tr.onkeydown=e=>{if(e.key==="Enter")tampil(+tr.dataset.sel)}});
}
const NLH={11:"satu tim",18:"skuad terkecil",28:"median skuad",33:"skuad terbesar",17560:"seluruh dataset"};
/* Detail satu N: angka besar, waktu, verdict, lapangan, rincian */
function tampil(n){
  const r=Hs.res&&Hs.res[n];if(!r)return;Hs.n=n;Hs.done={n,fm:Hs.fm};const modes=Hs.modes,out=r.out,{str,dig}=r;
  rinci(n);
  $("hq").textContent="11 posisi formasi "+Hs.fm+" dari N = "+nf(n)+" pemain"+(Hs.list.length>1?" · klik baris tabel untuk N lain":"");
  if(str){$("hres").textContent=fmtStr(str);$("hdig").textContent="· "+nf(dig)+" digit";$("hfull").hidden=dig<=24;$("hall").value=dig>24?str:""}
  else{$("hres").textContent="–";$("hdig").textContent=""}
  $("hform").textContent="P("+nf(n)+", 11) = "+nf(n)+"! / "+nf(n-11)+"!  ·  dihitung lewat "+nf(n)+"! yang panjangnya "+nf(Math.floor(log10P(n,n-1)+1))+" digit";
  const NM={it:["p-it","Iteratif","perulangan for · "+nf(n-1)+" perkalian, "+nf(Math.max(0,n-12))+" pembagian"],rc:["p-rc","Rekursif","sampai "+nf(n)+" tingkat pemanggilan"]};
  $("halgs").innerHTML=modes.map(m=>{const o=out[m],a=NM[m];return '<div class="alg'+(o.err?' bad':'')+'"><span class="pill '+a[0]+'">'+a[1]+'</span><span>'+a[2]+'</span><b>'+(o.err?"Gagal: "+o.err:ms(o.t)+" ms")+'</b></div>'}).join("");
  let v="";
  if(out.it&&out.rc&&!out.it.err&&!out.rc.err){const same=out.it.sig===out.rc.sig,q=out.rc.t/out.it.t;
    v=(same?"✓ Kedua algoritma menghasilkan angka yang sama. ":"⚠ Hasil kedua algoritma berbeda. ")+(q>1.05?"Iteratif "+nf(q,{maximumFractionDigits:2})+"× lebih cepat.":q<0.95?"Rekursif "+nf(1/q,{maximumFractionDigits:2})+"× lebih cepat.":"Waktunya hampir sama.")+(n<1000?" Selisih sekecil ini mudah dipengaruhi kondisi komputer.":"")}
  else if(out.rc&&out.rc.err)v="Rekursif gagal karena tumpukan pemanggilan (call stack) penuh setelah sekitar puluhan ribu tingkat. Iteratif tidak mengalami ini.";
  $("hver").textContent=v;
  $("hmb").querySelectorAll("[data-sel]").forEach(tr=>tr.classList.toggle("on",+tr.dataset.sel===n));
  if(Hs.names&&Hs.names.n!==n){Hs.names=null;$("unshuf").hidden=true;$("pnote").textContent="Angka di bawah tiap posisi = banyak pilihan pemain untuk slot itu. Semua angka ini dikalikan menjadi banyak susunan formasi."}
  pitch();
}
/* Grafik: P(N, 11) untuk N yang diisi (jika lebih dari satu) atau beberapa titik dari 11 sampai N, minimal 100 ms per titik */
function titikN(n){if(n<=18){const a=[];for(let v=11;v<=n;v++)a.push(v);return a}
  const a=new Set();for(let i=0;i<8;i++)a.add(Math.round(11*Math.pow(n/11,i/7)));return [...a].sort((x,y)=>x-y)}
async function grafikN(list,modes){
  const n=Math.max(...list),pts=(list.length>1?[...list].sort((x,y)=>x-y):titikN(n)).map(v=>({n:v}));
  /* Metode sama dengan menu Uji, dengan waktu per putaran lebih singkat: 3 putaran x minimal 100 ms, diambil median */
  const runs={};
  for(let r=0;r<3;r++)for(let k=0;k<pts.length;k++){const pt=pts[k];
    $("hstat").textContent="Mengukur waktu: putaran "+(r+1)+" dari 3, N = "+nf(pt.n)+"…";await tick();
    for(const m of modes){const f=m==="it"?it:rc;
      if(pt[m+"E"])continue;
      try{(runs[pt.n+m]=runs[pt.n+m]||[]).push(ukur(()=>f(pt.n),100))}catch(e){pt[m+"E"]=true}
      await tick()}
  }
  pts.forEach(pt=>modes.forEach(m=>{const a=runs[pt.n+m];if(a&&!pt[m+"E"])pt[m]=median(a)}));
  Hs.chart={pts,modes,n};drawF();
  const f=pts[0],l=pts[pts.length-1];let t="";
  if(l.rcE)t+="Rekursif gagal (stack overflow) mulai N = "+nf(pts.find(p=>p.rcE).n)+". ";
  modes.forEach(m=>{if(f[m]!=null&&l[m]!=null&&l.n>f.n)t+=(m==="it"?"Iteratif":"Rekursif")+": "+ms(f[m])+" ms (N = "+nf(f.n)+") → "+ms(l[m])+" ms (N = "+nf(l.n)+"). "});
  if(l.n>f.n&&l.it!=null)t+="Makin banyak pemain, makin banyak perkalian untuk N! dan makin panjang angkanya, jadi waktunya naik.";
  $("fnote").textContent=t;
  return pts;
}
const fsvg=$("fsvg");
function drawF(){
  const W_=fsvg.clientWidth,H_=fsvg.clientHeight;if(!W_||!H_)return;
  if(!Hs.chart){fsvg.innerHTML='<text x="'+W_/2+'" y="'+H_/2+'" text-anchor="middle">Tekan Hitung formasi untuk membuat grafik</text>';return}
  const {pts,modes}=Hs.chart,nar=W_<520,m={l:nar?62:74,r:nar?14:30,t:26,b:nar?46:46};
  const ys=pts.flatMap(r=>modes.map(k=>r[k]).filter(v=>v!=null));
  let y1=(Math.max(...ys,0)*1.12)||1;
  const nice=(a,b,c)=>{const st=(b-a)/c,p=10**Math.floor(Math.log10(st)),q=st/p,d=(q<1.5?1:q<3?2:q<7?5:10)*p,o=[];for(let v=Math.ceil(a/d)*d;v<=b+1e-15;v+=d)o.push(+v.toPrecision(12));return o};
  const yt=nice(0,y1,nar?4:5);y1=Math.max(y1,yt[yt.length-1]);
  const n=pts.length,cw=(W_-m.l-m.r)/n,X=i=>m.l+(i+.5)*cw,Y=v=>H_-m.b-v/y1*(H_-m.t-m.b);
  let s="";
  yt.forEach(v=>{const y=Y(v);s+='<line x1="'+m.l+'" x2="'+(W_-m.r)+'" y1="'+y+'" y2="'+y+'" stroke="var(--rule)" stroke-dasharray="3 4"/><text x="'+(m.l-8)+'" y="'+(y+4)+'" text-anchor="end">'+nf(v,{maximumSignificantDigits:3})+'</text>'});
  pts.forEach((r,i)=>{s+='<text x="'+X(i)+'" y="'+(H_-m.b+18)+'" text-anchor="middle" style="font-size:'+(nar?10:12)+'px">'+nf(r.n)+'</text>'});
  s+='<text x="'+(m.l+6)+'" y="'+(m.t-8)+'">Waktu (ms) ↑ makin lambat</text>';
  s+='<line x1="'+m.l+'" x2="'+(W_-m.r)+'" y1="'+(H_-m.b)+'" y2="'+(H_-m.b)+'" stroke="var(--mut)"/><text x="'+(m.l+(W_-m.l-m.r)/2)+'" y="'+(H_-4)+'" text-anchor="middle">Jumlah pemain N →</text>';
  [["it","Iteratif","var(--it)"],["rc","Rekursif","var(--rc)"]].forEach(([k,name,col])=>{
    if(!modes.includes(k))return;const p=pts.map((r,i)=>[i,r]).filter(([,r])=>r[k]!=null);if(!p.length)return;
    s+='<path d="'+p.map(([i,r],j)=>(j?"L":"M")+X(i)+" "+Y(r[k])).join("")+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    s+=p.map(([i,r])=>'<circle cx="'+X(i)+'" cy="'+Y(r[k])+'" r="'+(nar?4:5)+'" fill="var(--pan)" stroke="'+col+'" stroke-width="2.5"><title>'+name+", N = "+nf(r.n)+": "+ms(r[k])+" ms · ≈ "+nf(10**(log10P(r.n,11)%1),{maximumFractionDigits:2})+" × 10"+sup(Math.floor(log10P(r.n,11)))+' susunan</title></circle>').join("");
    pts.forEach((r,i)=>{if(r[k+"E"])s+='<text x="'+X(i)+'" y="'+(m.t+14)+'" text-anchor="middle" style="fill:'+col+';font-weight:700">×</text>'});
  });
  fsvg.innerHTML=s;
}
new ResizeObserver(drawF).observe(fsvg);
/* Mengubah N, formasi, atau algoritma hanya mengubah pilihan; perhitungan berjalan saat tombol Hitung formasi ditekan. */
function berubah(){$("hout").classList.add("stale");document.querySelector(".rwrap").classList.add("stale");document.querySelector(".hchart").classList.add("stale");$("hq").textContent="Pilihan berubah · tekan Hitung formasi";$("hstat").textContent="Pilihan berubah. Tekan Hitung formasi untuk melihat hasilnya.";$("hver").textContent="";pitch()}
function chipState(){const L=bacaN(true)||[];document.querySelectorAll("[data-n]").forEach(b=>b.setAttribute("aria-pressed",L.includes(+b.dataset.n)))}
function ubahN(){const L=bacaN();if(L){Hs.n=L[0];if(Hs.names){Hs.names=null;$("unshuf").hidden=true}berubah()}chipState()}
$("nIn").addEventListener("input",ubahN);
$("nform").onsubmit=e=>{e.preventDefault();$("hgo").click()};
/* Tombol nilai dataset: klik untuk menambah atau menghapus nilai itu dari daftar N */
document.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{const v=+b.dataset.n,L=bacaN(true)||[],i=L.indexOf(v);
  if(i>=0){if(L.length>1)L.splice(i,1)}else L.push(v);$("nIn").value=L.join(", ");ubahN()});
document.querySelectorAll("[data-fm]").forEach(b=>b.onclick=()=>{Hs.fm=b.dataset.fm;document.querySelectorAll("[data-fm]").forEach(x=>x.setAttribute("aria-pressed",x===b));if(Hs.done&&Hs.done.n===Hs.n){Hs.done.fm=Hs.fm;rinci(Hs.n);$("hq").textContent="11 posisi formasi "+Hs.fm+" dari N = "+nf(Hs.n)+" pemain";pitch()}else berubah()});
document.querySelectorAll("[data-hm]").forEach(b=>b.onclick=()=>{Hs.mode=b.dataset.hm;document.querySelectorAll("[data-hm]").forEach(x=>x.setAttribute("aria-pressed",x===b));berubah()});
$("hgo").onclick=async()=>{await hitung();if(innerWidth<900)$("hout").scrollIntoView({behavior:"smooth",block:"start"})};
/* Contoh susunan: N pemain diambil acak dari dataset, lalu 11 di antaranya ditempatkan acak di 11 posisi */
$("shuf").onclick=()=>{const n=Hs.n,pool=new Set();while(pool.size<Math.min(n,SEMUA.length))pool.add(Math.floor(Math.random()*SEMUA.length));
  const arr=[...pool];for(let i=0;i<11;i++){const j=i+Math.floor(Math.random()*(arr.length-i));[arr[i],arr[j]]=[arr[j],arr[i]]}
  Hs.names=arr.slice(0,11).map(i=>SEMUA[i]);Hs.names.n=n;$("unshuf").hidden=false;
  $("pnote").textContent="Salah satu kemungkinan susunan: "+nf(n)+" pemain diambil acak dari dataset FIFA17, lalu 11 di antaranya ditempatkan di 11 posisi.";pitch()};
$("unshuf").onclick=()=>{Hs.names=null;$("unshuf").hidden=true;$("pnote").textContent="Angka di bawah tiap posisi = banyak pilihan pemain untuk slot itu. Semua angka ini dikalikan menjadi banyak susunan formasi.";pitch()};
$("hcopy").onclick=async()=>{try{await navigator.clipboard.writeText($("hall").value);toast("Angka lengkap tersalin.")}catch(e){toast("Gagal menyalin.")}};
chipState();rinci(Hs.n);
const VIEWS=["hitung","uji","hasil","tentang","panduan"];
function route(){let v=location.hash.slice(1);if(!VIEWS.includes(v))v="hitung";
  VIEWS.forEach(k=>{$("v-"+k).hidden=k!==v});
  document.querySelectorAll("[data-v]").forEach(a=>{if(a.dataset.v===v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");if(v==="hasil")a.classList.remove("has-new")});
  window.scrollTo(0,0);draw();pitch()}
addEventListener("hashchange",route);
{const d=$("intro"),sl=[...d.querySelectorAll(".islide")],dots=[...d.querySelectorAll(".idots i")];let i=0;
 const show=k=>{i=k;sl.forEach((x,j)=>{x.hidden=j!==i});dots.forEach((x,j)=>x.classList.toggle("on",j===i));$("iNext").textContent=i===sl.length-1?"Mulai":"Lanjut"};
 const mark=()=>{try{localStorage.setItem("aka-intro","1")}catch(e){}};
 const open=()=>{show(0);try{d.showModal()}catch(e){d.setAttribute("open","")}};
 const close=()=>{mark();if(d.close)d.close();else d.removeAttribute("open")};
 $("iNext").onclick=()=>{if(i<sl.length-1)show(i+1);else close()};$("iSkip").onclick=close;d.addEventListener("cancel",mark);
 $("openIntro").onclick=open;$("replay").onclick=open;
 let seen=false;try{seen=localStorage.getItem("aka-intro")==="1"}catch(e){}
 if(!seen)open();}
chips();render();route();pitch();hitung();

}
