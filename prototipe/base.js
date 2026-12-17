/* Inti prototipe: state, i18n sederhana, ikon, helper, shell, router, drawer.
   KONTRAK MODUL (lihat modul/*.js):
   PAGES.<rute> = { render:()=>html }              judul/ikon/peran ada di NAV
   DRAWERS.<nama> = (arg)=>({title,sub,body,footer}) dibuka lewat data-open="nama" data-a="arg"
   ACT.<nama> = (el)=>{...}                         dipanggil dari data-act="nama" data-a="arg"; render() otomatis setelahnya */
const S={dev:'dk',lang:'id',theme:'light',role:'head',route:'dashboard',drawer:null,toast:'',sheet:false,f:{}};
const PAGES={},DRAWERS={},ACT={};
const L=(a,b)=>S.lang==='id'?a:b;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const P={home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',inb:'M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3',out:'M12 15V3m0 0L8 7m4-4l4 4M4 17v3h16v-3',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',tool:'M14 6l4 4-9 9H5v-4zM13 7l4 4',bill:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',tag:'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',users:'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 010 6M18 14c2 .7 3 2.7 3 6',truck:'M2 6h12v10H2zM14 9h4l4 4v3h-8M6 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',clock:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',key:'M8 15a4 4 0 110-8 4 4 0 010 8zM11 11h10v3h-3v3h-3v-3',cog:'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 00-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 00-2 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-.9c.6.5 1.3.9 2 1.2l.4 2.6h4l.4-2.6c.7-.3 1.4-.7 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z',search:'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',bell:'M6 16V11a6 6 0 1112 0v5l2 2H4zM10 21h4',plus:'M12 5v14M5 12h14',check:'M5 12l5 5L20 7',x:'M6 6l12 12M18 6L6 18',chev:'M9 6l6 6-6 6',more:'M5 12h.01M12 12h.01M19 12h.01',print:'M7 9V3h10v6M7 17H4v-6h16v6h-3M7 14h10v7H7z',cam:'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',alert:'M12 4l10 17H2zM12 10v5M12 18h.01',lock:'M6 11h12v9H6zM8 11V8a4 4 0 118 0v3',file:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',qr:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-3',dl:'M12 4v11m0 0l-4-4m4 4l4-4M5 20h14',filter:'M4 5h16l-6 8v6l-4-2v-4z',map:'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',sun:'M12 16a4 4 0 100-8 4 4 0 000 8z',build:'M4 21V5l8-2v18M12 9h8v12M7 8h2M7 12h2M7 16h2'};
const ico=(n,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]||''}"/></svg>`;
const NAV=[
 {g:['Operasional','Operations'],i:[
  {r:'dashboard',ic:'home',l:['Dasbor','Dashboard']},{r:'masuk',ic:'inb',l:['Kontainer masuk','Containers in'],cnt:'masuk'},
  {r:'keluar',ic:'out',l:['Kontainer keluar','Containers out'],cnt:'keluar'},{r:'stok',ic:'grid',l:['Stok depo','Depo stock']},{r:'kegiatan',ic:'tool',l:['Bon kegiatan','Activity slips']}]},
 {g:['Keuangan','Finance'],i:[
  {r:'tagihan',ic:'bill',l:['Estimasi tagihan','Billing estimates']},{r:'tarif',ic:'tag',l:['Tarif & TOP','Rates & terms'],roles:['head']}]},
 {g:['Data induk','Master data'],i:[
  {r:'customer',ic:'build',l:['Customer & forwarder','Customers & forwarders']},{r:'sopir',ic:'truck',l:['Sopir & trucking','Drivers & trucking']}]},
 {g:['Kelola','Manage'],i:[
  {r:'absensi',ic:'clock',l:['Absensi & shift','Attendance & shifts']},{r:'ajuan',ic:'trash',l:['Ajuan hapus','Delete requests'],cnt:'ajuan'},
  {r:'pengguna',ic:'key',l:['Pengguna & peran','Users & roles'],roles:['head']},{r:'pengaturan',ic:'cog',l:['Pengaturan','Settings']}]}];
const can=r=>{const it=NAV.flatMap(g=>g.i).find(x=>x.r===r);return !it||!it.roles||it.roles.includes(S.role)};
const navTitle=r=>{const it=NAV.flatMap(g=>g.i).find(x=>x.r===r);return it?L(...it.l):r};
const counts=()=>({masuk:CT.filter(c=>c.st<5).length,keluar:REQ.filter(r=>r.st==='aktif').length,ajuan:AJU.filter(a=>a.st==='menunggu').length});
/* helper tampilan */
const chip=(t,tone='')=>`<span class="chip ${tone}">${t}</span>`;
const ctm=n=>`<span class="mono">${ctno(n)}</span>`;
const ph=(h,p,a='')=>`<div class="ph"><div><h2>${h}</h2>${p?`<p>${p}</p>`:''}</div>${a?`<div class="acts">${a}</div>`:''}</div>`;
const kpi=(l,v,ft,tone='')=>`<div class="card kpi"><small>${l}</small><b class="num ${tone}">${v}</b><span class="ft">${ft||''}</span></div>`;
const btn=(t,o={})=>`<button class="btn ${o.c||''}" ${o.go?`data-go="${o.go}"`:''}${o.act?`data-act="${o.act}" data-a="${o.a||''}"`:''}${o.open?`data-open="${o.open}" data-a="${o.a||''}"`:''}${o.dis?' disabled':''}>${o.i?ico(o.i,16):''}${t}</button>`;
const search=(k,ph_)=>`<label class="srch">${ico('search',16)}<input data-in="${k}" value="${esc(S.f[k]||'')}" placeholder="${ph_}" aria-label="${ph_}"></label>`;
const pills=(k,opts,def)=>`<div class="pillseg" role="group">${opts.map(([v,l])=>`<button data-set="${k}:${v}" aria-pressed="${(S.f[k]??def)===v}">${l}</button>`).join('')}</div>`;
/* tabel: cols=[{h, m:1 (sembunyi di HP), r:1}], rows=[{c:[html..], open, a, go}] */
function table(cols,rows,foot){
 const th=cols.map(c=>`<th class="${c.r?'r':''} ${c.m?'hm':''}">${c.h}</th>`).join('');
 const tr=rows.map(r=>`<tr ${r.open?`data-open="${r.open}" data-a="${r.a}"`:''}${r.go?`data-go="${r.go}"`:''}>${r.c.map((x,i)=>`<td data-l="${esc(cols[i].h)}" class="${cols[i].r?'r':''} ${cols[i].m?'hm':''}">${x}</td>`).join('')}</tr>`).join('');
 return `<div class="tw"><table class="t"><thead><tr>${th}</tr></thead><tbody>${tr||''}</tbody></table>${rows.length?'':`<div class="empty"><b>${L('Tidak ada data yang cocok','No matching data')}</b>${L('Ubah kata kunci atau filter.','Change the search or filters.')}</div>`}<div class="tfoot"><span>${rows.length} ${L('baris','rows')}</span><span class="pg"><button class="btn sm" disabled>${L('Sebelumnya','Previous')}</button><button class="btn sm" disabled>${L('Berikutnya','Next')}</button></span></div></div>`}
const stName=i=>{const s=STG[i];return s?L(s.id_,s.en):''};
const stTone=['wa','pri','pri','ac','ok'];
const q=(k)=>(S.f[k]||'').toLowerCase().replace(/\s/g,'');
const toast=m=>{S.toast=m;render();clearTimeout(toast.t);toast.t=setTimeout(()=>{S.toast='';render()},2400)};
const shiftNow=()=>{const h=+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',hourCycle:'h23'}).format(new Date());return h>=9&&h<21?'1 · 09.00–21.00':'2 · 21.00–09.00'};
const roleName=r=>({head:L('Kepala Depo','Depo Head'),admin:L('Admin Depo','Depo Admin'),krani:'Krani',owner:L('Pemilik','Owner'),admin_pusat:L('Admin Pusat','Central Admin')}[r]);
/* shell */
function navHtml(){const c=counts();return NAV.map(g=>{const its=g.i.filter(x=>can(x.r));return its.length?`<div class="grp">${L(...g.l)}</div>`+its.map(x=>`<button class="nv" data-go="${x.r}" ${S.route===x.r?'aria-current="page"':''}>${ico(x.ic)}<span>${L(...x.l)}</span>${x.cnt&&c[x.cnt]?`<span class="cnt ${x.cnt==='masuk'?'hot':''}">${c[x.cnt]}</span>`:''}</button>`).join(''):''}).join('')}
function topHtml(){const hp=S.dev==='hp';return `<div class="top">${hp?`<b style="font-size:16px">DEPO ISL</b>`:search('gq',L('Cari nomor kontainer, PT, nopol, sopir…','Search container, company, plate, driver…'))}<div class="sp">${hp?'':`<span class="chip pri">${L('Shift','Shift')} ${shiftNow()}</span>`}<button class="ib" data-go="ajuan" aria-label="${L('Notifikasi','Notifications')}">${ico('bell')}<span class="dot"></span></button>${hp?`<button class="ib" data-go="stok" aria-label="${L('Cari','Search')}">${ico('search')}</button>`:''}</div></div>`}
function render(){
 const d=document.documentElement;d.lang=S.lang;d.dataset.theme=S.theme;
 document.querySelectorAll('[data-dev]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dev===S.dev));
 document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===S.lang));
 document.querySelectorAll('[data-th]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.th===S.theme));
 document.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===S.role));
 if(!can(S.route))S.route='dashboard';
 const fr=document.getElementById('frame'),old=fr.querySelector('.scroll'),sc=old?old.scrollTop:0,pg=PAGES[S.route];
 const body=pg?pg.render():`<div class="page"><div class="empty"><b>${navTitle(S.route)}</b>${L('Modul belum dimuat.','Module not loaded.')}</div></div>`;
 const hp=S.dev==='hp',c=counts();
 const main=`<div class="main">${topHtml()}<div class="scroll"><div class="page">${body}</div></div>${hp?`<nav class="tabbar" aria-label="Menu">${[['dashboard','home',['Dasbor','Home']],['masuk','inb',['Masuk','In']],['keluar','out',['Keluar','Out']],['stok','grid',['Stok','Stock']]].map(([r,i,l])=>`<button data-go="${r}" ${S.route===r?'aria-current="page"':''}>${ico(i,22)}${L(...l)}</button>`).join('')}<button data-act="sheet">${ico('more',22)}${L('Lainnya','More')}</button></nav>`:''}</div>`;
 const side=`<aside class="side"><div class="brand"><i>ISL</i><div><b>DEPO ISL</b><small>PT Indo Sukses Logistik</small></div></div><nav aria-label="Menu">${navHtml()}</nav><div class="who"><span class="av">${S.role==='head'?'KD':'AD'}</span><div><b>${S.role==='head'?'Kepala Depo Contoh':'Admin Depo Satu'}</b><span style="color:var(--nav-mu)">${roleName(S.role)}</span></div></div></aside>`;
 fr.className='frame '+S.dev;
 fr.innerHTML=(hp?'':side)+main+(S.drawer?drawerHtml():'')+(S.sheet?`<div class="sheet" data-act="sheet"><div>${navHtml()}</div></div>`:'')+(S.toast?`<div class="toast" role="status">${esc(S.toast)}</div>`:'');
 const ns=fr.querySelector('.scroll');if(ns)ns.scrollTop=sc;
}
function drawerHtml(){const [n,a]=S.drawer,fn=DRAWERS[n];if(!fn)return'';const d=fn(a);return `<div class="scrim" data-act="close"><div class="dr" role="dialog" aria-modal="true" aria-label="${esc(d.title)}" data-stop><header><div style="flex:1"><h3>${d.title}</h3>${d.sub?`<div class="mu sm">${d.sub}</div>`:''}</div><button class="ib" data-act="close" aria-label="${L('Tutup','Close')}">${ico('x')}</button></header><div class="bd">${d.body}</div>${d.footer?`<footer>${d.footer}</footer>`:''}</div></div>`}
/* event */
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-go],[data-open],[data-act],[data-set],[data-dev],[data-lang],[data-th],[data-role]');
 if(!t){return}
 if(t.dataset.act==='close'&&e.target.closest('[data-stop]')&&!e.target.closest('button[data-act=close]'))return;
 if(t.dataset.dev)S.dev=t.dataset.dev;else if(t.dataset.lang)S.lang=t.dataset.lang;else if(t.dataset.th)S.theme=t.dataset.th;
 else if(t.dataset.role){S.role=t.dataset.role}
 else if(t.dataset.go){S.route=t.dataset.go;S.drawer=null;S.sheet=false}
 else if(t.dataset.open){S.drawer=[t.dataset.open,t.dataset.a]}
 else if(t.dataset.set){const [k,v]=t.dataset.set.split(':');S.f[k]=v}
 else if(t.dataset.act){const a=t.dataset.act;if(a==='close')S.drawer=null;else if(a==='sheet')S.sheet=!S.sheet;else if(ACT[a])ACT[a](t)}
 render();
});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.in;if(!k)return;S.f[k]=e.target.value;const p=e.target.selectionStart;render();const n=document.querySelector(`[data-in="${k}"]`);if(n){n.focus();n.setSelectionRange(p,p)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.in==='gq'){S.f.stok=S.f.gq;S.route='stok';render()}if(e.key==='Escape'&&S.drawer){S.drawer=null;render()}});
