'use strict';
const pref=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}};const setPref=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
document.documentElement.dataset.theme=pref('fz_theme','light');const NOTES=[];
const $=(s,r=document)=>r.querySelector(s), view=$('#view'); let D=null, sel=null, charts={}, crit='IPK';
const api=async(r,q='')=>{const x=await fetch(`api/index.php?r=${r}${q}`);if(x.status===401)location='login.php';const j=await x.json();if(!x.ok)throw new Error(j.detail||j.error);return j};
const toast=m=>{const t=document.createElement('div');t.className='toast';t.textContent=m;$('#toasts').append(t);setTimeout(()=>t.remove(),3500);NOTES.unshift({m,t:new Date()});NOTES.length=Math.min(NOTES.length,30);const b=$('#bc');if(b){b.hidden=false;b.textContent=Math.min(99,(+b.textContent||0)+1)}};
const icons=()=>{try{window.lucide&&lucide.createIcons()}catch(e){console.warn('Lucide gagal',e)}};
const badge=l=>`<span class="badge ${l==='Sangat Layak'?'g':l==='Tidak Layak'?'w':l==='Dipertimbangkan'?'m':''}">${l}</span>`;
const ini=n=>n.split(' ').map(w=>w[0]).slice(0,2).join('');
const countUp=(el,to,dec=0)=>{const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/900);el.textContent=(to*(1-Math.pow(1-p,3))).toFixed(dec);p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)};
const mk=(id,cfg)=>{if(!window.Chart){const c=$('#'+id);c&&c.parentNode.insertAdjacentHTML('beforeend','<p class="muted">Chart.js gagal dimuat (cek koneksi internet).</p>');return}charts[id]?.destroy();charts[id]=new Chart($('#'+id),cfg)};
if(window.Chart){const dk=document.documentElement.dataset.theme==='dark';Chart.defaults.color=dk?'#9DB0CC':'#3F5478';Chart.defaults.borderColor=dk?'rgba(160,190,230,.15)':'rgba(15,31,61,.1)';Chart.defaults.font.family="'Plus Jakarta Sans',sans-serif";}Chart.defaults.maintainAspectRatio=false;
const COL={Rendah:'#C2574B',Ringan:'#C2574B',Sedang:'#B8892B',Tinggi:'#3F6EA5',Berat:'#3F6EA5'};

const pages={
 async dashboard(){
  view.innerHTML='<div class="hd"><h1>Seleksi Asisten Laboratorium</h1><p>Sistem Pengambilan Keputusan Menggunakan Metode Fuzzy Tsukamoto</p></div><div class="grid g4"><div class="sk"></div><div class="sk"></div><div class="sk"></div><div class="sk"></div></div><div class="sk" style="min-height:300px"></div>';
  D=await api('dashboard',sel?`&cand=${sel}`:''); sel=D.selected?.id; draw();
 }
};
function draw(){
  const s=D.stats,R=D.ranking,top=[R[1],R[0],R[2]].filter(Boolean),S=D.selected;
  view.innerHTML=`<div class="hd"><h1>Seleksi Asisten Laboratorium</h1><p>Sistem Pengambilan Keputusan Menggunakan Metode Fuzzy Tsukamoto</p></div>
  <div class="grid g4">${[['users','Total Kandidat',s.total,0,'cu'],['trophy','Direkomendasikan',s.recommended,0,'cu'],['user-x','Tidak Layak',s.unfit,0,'cu'],['star','Skor Tertinggi',s.top_score,2,'cu']].map(k=>`<div class="panel kpi"><i data-lucide="${k[0]}"></i><div><small>${k[1]}</small><span class="num" data-to="${k[2]}" data-d="${k[3]}">0</span>${k[0]==='star'?`<small>${s.top_name}</small>`:''}</div></div>`).join('')}</div>
  <div class="grid g3"><div class="panel"><h3><i data-lucide="bar-chart-3"></i>Top 3 Kandidat</h3><div class="pod">${top.map(c=>`<div class="pc r${c.rank} ${c.id==sel?'sel':''}" data-id="${c.id}"><span class="rk">#${c.rank}</span><div class="av">${ini(c.name)}</div><b>${c.name}</b><small>${c.nim}</small><div class="sc num">${c.crisp.toFixed(2)}</div>${badge(c.label)}</div>`).join('')}</div></div>
  <div class="panel"><h3><i data-lucide="radar"></i>Analisis Data Kandidat</h3><div class="cv"><canvas id="rad"></canvas></div></div>
  <div class="panel"><h3><i data-lucide="activity"></i>Fungsi Keanggotaan</h3><div class="row"><select id="critsel">${Object.entries(D.curves).map(([k,v])=>`<option value="${k}" ${k===crit?'selected':''}>${v.name}</option>`).join('')}</select><small class="muted">μ marker = nilai ${S?.name||''}</small></div><div class="cv" style="height:210px"><canvas id="mf"></canvas></div></div></div>
  <div class="grid g3b"><div class="panel"><h3><i data-lucide="git-branch"></i>Proses Inferensi Fuzzy <span class="badge" style="margin-left:auto">LIVE</span></h3><div class="flow" id="flow"></div></div>
  <div class="panel res"><h3>Hasil Akhir · ${S?.name||''}</h3><div class="big num" id="crisp">0</div>${badge(S?.label||'-')}<div class="bar"><i id="conf"></i></div><small class="muted">Rule terkuat α = ${S?.eval.confidence}</small></div>
  <div class="panel"><h3><i data-lucide="grid-3x3"></i>Rule Activation Heatmap</h3><div class="hm" id="hm"></div><div class="leg"></div></div></div>
  <div class="panel"><h3><i data-lucide="area-chart"></i>Nilai z tiap Rule &amp; Rata-rata Terbobot</h3><div class="cv" style="height:220px"><canvas id="agg"></canvas></div></div>`;
  document.querySelectorAll('[data-to]').forEach(e=>countUp(e,+e.dataset.to,+e.dataset.d));
  if(S){countUp($('#crisp'),S.crisp,2);setTimeout(()=>$('#conf').style.width=S.eval.confidence*100+'%',100);radar();mf();flow();heat();agg()}
  document.querySelectorAll('.pc').forEach(e=>e.onclick=()=>{const id=+e.dataset.id;if(id===sel)detailDlg(D.ranking.find(c=>c.id===id));else{sel=id;pages.dashboard()}});
  $('#critsel').onchange=e=>{crit=e.target.value;mf()}; icons();
}
function radar(){const S=D.selected,a=D.average,n=(o,sks=1)=>[o.IPK/4*100,o.TEKNIS,o.MICRO,100-o.SKS/24*100];
 mk('rad',{type:'radar',data:{labels:['IPK','Tes Teknis','Microteaching','Beban SKS (kelonggaran)'],datasets:[
 {label:S.name,data:n({IPK:S.ipk,TEKNIS:S.tech_score,MICRO:S.micro_score,SKS:S.sks}),borderColor:'#3F6EA5',backgroundColor:'rgba(63,110,165,.25)'},
 {label:'Rata-rata',data:n(a),borderColor:'#7FA3CC',borderDash:[5,4],backgroundColor:'transparent'}]},options:{scales:{r:{min:0,max:100,ticks:{display:false},pointLabels:{color:getComputedStyle(document.documentElement).getPropertyValue('--tx').trim()||'#0B1F3A'}}},plugins:{legend:{position:'bottom'}}}})}
function mf(){const c=D.curves[crit],S=D.selected,v=crit==='IPK'?S.ipk:crit==='TEKNIS'?S.tech_score:crit==='MICRO'?S.micro_score:S.sks;
 const ds=c.sets.map(s=>({label:s.label,data:s.points,borderColor:COL[s.label],pointRadius:0,borderWidth:2,tension:0}));
 ds.push({label:'Input',data:[{x:v,y:0},{x:v,y:1}],borderColor:'#5B7FAE',borderDash:[4,3],pointRadius:[0,5]});
 mk('mf',{type:'line',data:{datasets:ds},options:{parsing:false,scales:{x:{type:'linear',min:c.min,max:c.max},y:{min:0,max:1}},plugins:{legend:{position:'bottom'},tooltip:{mode:'nearest',intersect:false}}}})}
function flow(){const e=D.selected.eval,fz=Object.entries(e.fuzzification).map(([k,o])=>k+':'+Object.values(o).map(x=>x.toFixed(2)).join('/')).join(' · '),act=e.rules.filter(r=>r.strength>0).length;
 const st=[['file-input','Input Data',Object.values(e.input).join(' | ')],['sigma','Fuzzifikasi',fz.slice(0,40)+'…'],['list-checks','Rule Evaluation',`${act}/${e.rules.length} rule aktif`],['layers','Nilai z','z = invers μ output'],['crosshair','Defuzzifikasi','Σα·z ÷ Σα = '+e.crisp],['badge-check','Keputusan',e.label]];
 $('#flow').innerHTML=st.map(x=>`<div class="st"><i data-lucide="${x[0]}"></i><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');icons();
 document.querySelectorAll('.st').forEach((el,i)=>setTimeout(()=>el.classList.add('on'),250*(i+1)))}
function heat(){const rs=D.selected.eval.rules,cs=['IPK','TEKNIS','MICRO','SKS'];
 $('#hm').innerHTML='<span></span>'+cs.map(c=>`<span>${c==='TEKNIS'?'Teknis':c==='MICRO'?'Micro':c}</span>`).join('')+rs.map(r=>`<span>${r.code}</span>`+cs.map(c=>{const k=r.conds.find(x=>x.crit===c);const v=k?k.mu:null;
 return v===null?'<span class="c" style="background:rgba(15,31,61,.05)">–</span>':`<span class="c" title="${r.code} ${c}: μ=${v}" style="background:rgba(63,110,165,${(.1+.9*v).toFixed(2)});color:${v>.5?'#fff':'inherit'}">${v.toFixed(2)}</span>`}).join('')).join('')}
function agg(){zChart('agg',D.selected.eval)}
function soon(p){const t={pool:'Candidate Pool',play:'Fuzzy Playground',rules:'Rule Studio',rank:'Ranking Arena',report:'Decision Report',settings:'Settings'}[p];
 view.innerHTML=`<div class="panel soon"><i data-lucide="hammer"></i><h2>${t}</h2><p class="muted">Modul ini dikerjakan pada tahap berikutnya. Endpoint <code>simulate</code> &amp; <code>ranking</code> sudah tersedia di API.</p></div>`;icons()}
async function route(){const p=(location.hash||'#dashboard').slice(1);document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.page===p));$('#side').classList.remove('open');
 try{await (pages[p]||(()=>soon(p)))()}catch(e){console.error(e);toast('Gagal memuat: '+e.message);view.innerHTML='<div class="panel"><b>Gagal memuat halaman.</b><br><span class="muted">Detail: '+String(e.message).replace(/</g,'&lt;')+'</span><br><small class="muted">Jika terkait database, buka api/index.php?r=ranking untuk melihat error aslinya.</small></div>'}}
if(pref('fz_mini','0')==='1')$('#side').classList.add('mini');$('#collapse').onclick=()=>{$('#side').classList.toggle('mini');setPref('fz_mini',$('#side').classList.contains('mini')?'1':'0')};$('#burger').onclick=()=>$('#side').classList.toggle('open');
addEventListener('hashchange',route);
addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='k'){e.preventDefault();$('#q').focus()}});
setInterval(()=>$('#clock').textContent=new Date().toLocaleString('id-ID',{dateStyle:'full',timeStyle:'medium'}),1000);
/* ===== util ===== */
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const post=async(r,b)=>{const x=await fetch('api/index.php?r='+r,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':CSRF},body:JSON.stringify(b)});const o=await x.json();if(!x.ok){const e=new Error(o.error||'Error');e.fields=o.fields;throw e}return o};
const debounce=(f,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
const csvOut=(rows,name)=>{const b=new Blob(['\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click()};
const xlsxOut=(rows,name)=>{if(!window.XLSX)return toast('Library Excel belum termuat');const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Data');XLSX.writeFile(wb,name)};
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z]/g,'');
const numv=v=>{if(typeof v==='number')return v;if(v==null||v==='')return null;const n=parseFloat(String(v).replace(',','.'));return isNaN(n)?null:n};
const dlg=(html,cls='')=>{document.getElementById('dlg')?.remove();const d=document.createElement('dialog');d.id='dlg';d.className=cls;d.innerHTML=html;document.body.append(d);d.showModal();return d};
const zChart=(id,e)=>{const act=e.rules.filter(r=>r.strength>0);
 mk(id,{type:'bar',data:{labels:act.map(r=>r.code),datasets:[
  {type:'bar',label:'z tiap rule',data:act.map(r=>r.z),backgroundColor:act.map(r=>(COL[r.output]||'#3F6EA5')+'99'),borderColor:act.map(r=>COL[r.output]||'#3F6EA5'),borderWidth:1,order:2},
  {type:'line',label:'z* = '+e.crisp,data:act.map(()=>e.crisp),borderColor:'#B8892B',borderDash:[6,4],pointRadius:0,borderWidth:2,order:1}]},
  options:{animation:false,scales:{y:{min:0,max:100,title:{display:true,text:'z'}}},plugins:{legend:{position:'bottom'},tooltip:{callbacks:{afterLabel:c=>{const r=act[c.dataIndex];return c.dataset.type==='bar'?`α = ${r.strength} · ${r.output}`:''}}}}}})};
const radarOf=c=>[c.ipk/4*100,+c.tech_score,+c.micro_score,100-c.sks/24*100];

/* ===== Excel/CSV parser: cocok dengan sheet "DATA KANDIDAT" (Kode Alternatif, Nama Kandidat, IPK, ...) ===== */
function parseSheet(wb){
 const names=[...wb.SheetNames].sort((a,b)=>(norm(b).includes('data'))-(norm(a).includes('data')));
 for(const nm of names){
  const a=XLSX.utils.sheet_to_json(wb.Sheets[nm],{header:1,defval:null,raw:true});
  const hi=a.findIndex(r=>{const h=r.map(norm);return h.some(x=>x.includes('nama'))&&h.some(x=>x.includes('ipk'))&&h.some(x=>x.includes('sks'))});
  if(hi<0)continue; const h=a[hi].map(norm),f=fn=>h.findIndex(fn);
  const ix={nim:f(x=>/^(nim|kode|id)/.test(x)),name:f(x=>x.includes('nama')),program:f(x=>x.includes('prodi')||x.includes('program')),email:f(x=>x.includes('email')),ipk:f(x=>x.includes('ipk')),tech:f(x=>x.includes('teknis')),micro:f(x=>x.includes('micro')),sks:f(x=>x.includes('sks'))};
  if(ix.nim<0)throw new Error('Kolom NIM / Kode Alternatif tidak ditemukan di sheet "'+nm+'"');
  const rows=[];
  for(const r of a.slice(hi+1)){const nim=r[ix.nim],name=r[ix.name],ipk=numv(r[ix.ipk]);
   if(nim==null||name==null||ipk==null){if(rows.length)break;else continue}
   rows.push({nim:String(nim).trim(),name:String(name).trim(),program:ix.program>=0?r[ix.program]:'',email:ix.email>=0?r[ix.email]:'',ipk,tech:numv(r[ix.tech]),micro:numv(r[ix.micro]),sks:numv(r[ix.sks])})}
  if(rows.length)return {rows,sheet:nm};
 }
 throw new Error('Format tidak dikenali. Pastikan ada kolom: Kode/NIM, Nama, IPK, Tes Teknis, Microteaching, SKS.');
}

/* ===== CANDIDATE POOL ===== */
pages.pool=async()=>{
 view.innerHTML='<div class="sk" style="min-height:300px"></div>';
 const {candidates}=await api('candidates');let q='',stf='',sk='rank',dir=1,pg=1,ps=10,vw=pref('fz_view','table');const chk=new Set();
 const cmpf=(x,y)=>{const A=x[sk],B=y[sk],a=+A,b=+B;return (isNaN(a)||isNaN(b)?String(A).localeCompare(String(B)):a-b)*dir};
 const data=()=>candidates.filter(c=>(c.name+c.nim+(c.program||'')).toLowerCase().includes(q)&&(!stf||c.label===stf)).sort(cmpf);
 view.innerHTML=`<div class="hd"><h1>Candidate Pool</h1><p>${candidates.length} kandidat · skor dihitung otomatis oleh mesin fuzzy</p></div>
 <div class="row" style="flex-wrap:wrap"><input id="pq" class="in" placeholder="Cari nama / NIM / prodi…"><select id="pf"><option value="">Semua status</option><option>Sangat Layak</option><option>Layak</option><option>Dipertimbangkan</option><option>Tidak Layak</option></select><button class="ghost" id="vt">${vw==='table'?'Tampilan card':'Tampilan tabel'}</button><button class="ghost" id="tpl">Template</button><button class="ghost" id="exp">Export CSV</button><button class="ghost" id="bd" style="display:none"></button><button class="ghost" id="imp">Upload Excel/CSV</button><button class="btn" id="add" style="padding:9px 18px;margin-left:0">+ Tambah</button><input type="file" id="fi" accept=".xlsx,.xls,.csv" hidden></div><div id="pt"></div><div class="row" id="pgn" style="justify-content:center;margin-top:12px"></div>`;
 const sync=()=>{const b=$('#bd');b.style.display=chk.size?'':'none';b.textContent=`Hapus terpilih (${chk.size})`};
 const draw=()=>{const a=data(),np=Math.max(1,Math.ceil(a.length/ps));pg=Math.min(pg,np);const s=a.slice((pg-1)*ps,pg*ps);
  const th=(k,l)=>`<th data-s="${k}" style="cursor:pointer">${l}${sk===k?(dir>0?' ▲':' ▼'):''}</th>`;
  const bt=c=>`<button class="ghost" data-e="${c.id}">Edit</button> <button class="ghost" data-d="${c.id}">Hapus</button>`;
  $('#pt').innerHTML=vw==='table'?`<div class="panel" style="overflow:auto"><table class="tb"><thead><tr><th><input type="checkbox" id="ca"></th>${th('rank','#')}${th('nim','NIM/Kode')}${th('name','Nama')}${th('ipk','IPK')}${th('tech_score','Teknis')}${th('micro_score','Micro')}${th('sks','SKS')}${th('crisp','Skor')}<th>Status</th><th>Aksi</th></tr></thead><tbody>${s.map(c=>`<tr><td><input type="checkbox" data-k="${c.id}" ${chk.has(c.id)?'checked':''}></td><td class="num">#${c.rank}</td><td>${esc(c.nim)}${c.is_dummy==1?' <span class="badge m">demo</span>':''}</td><td><b>${esc(c.name)}</b><br><small class="muted">${esc(c.program)}</small></td><td class="num">${(+c.ipk).toFixed(2)}</td><td class="num">${+c.tech_score}</td><td class="num">${+c.micro_score}</td><td class="num">${c.sks}</td><td class="num"><b>${c.crisp.toFixed(2)}</b></td><td>${badge(c.label)}</td><td>${bt(c)}</td></tr>`).join('')||'<tr><td colspan="11" class="muted">Tidak ada kandidat.</td></tr>'}</tbody></table></div>`
  :`<div class="rgrid">${s.map(c=>`<div class="panel cc"><div class="row"><span class="av">${esc(ini(c.name))}</span><div><b>${esc(c.name)}</b><br><small class="muted">${esc(c.nim)}</small></div><span style="margin-left:auto">${badge(c.label)}</span></div><div class="row" style="margin:6px 0 0"><span class="num" style="font-size:26px;font-weight:700">${c.crisp.toFixed(2)}</span><small class="muted">rank #${c.rank}</small></div><div class="bar"><i style="width:${c.crisp}%"></i></div><small class="muted">IPK ${(+c.ipk).toFixed(2)} · Teknis ${+c.tech_score} · Micro ${+c.micro_score} · SKS ${c.sks}</small><div class="row" style="margin:10px 0 0">${bt(c)}</div></div>`).join('')||'<p class="muted">Tidak ada kandidat.</p>'}</div>`;
  $('#pgn').innerHTML=`<button class="ghost" id="pp" ${pg<=1?'disabled':''}>‹</button><span class="muted">Halaman ${pg}/${np} · ${a.length} data</span><button class="ghost" id="pn" ${pg>=np?'disabled':''}>›</button><select id="ps">${[10,25,50].map(n=>`<option ${n===ps?'selected':''}>${n}</option>`).join('')}</select>`;
  $('#pp').onclick=()=>{pg--;draw()};$('#pn').onclick=()=>{pg++;draw()};$('#ps').onchange=e=>{ps=+e.target.value;pg=1;draw()};
  const ca=$('#ca');if(ca)ca.onchange=e=>{s.forEach(c=>e.target.checked?chk.add(c.id):chk.delete(c.id));draw();sync()};
 };
 $('#pt').onclick=async e=>{const t=e.target.closest('th[data-s]');if(t){const k=t.dataset.s;dir=sk===k?-dir:1;sk=k;draw();return}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e)form(candidates.find(c=>c.id==b.dataset.e));
  if(b.dataset.d&&confirm('Hapus kandidat ini? Data penilaiannya ikut terhapus.')){try{await post('candidate_delete',{id:+b.dataset.d});toast('Kandidat dihapus');pages.pool()}catch(x){toast(x.message)}}};
 $('#pt').onchange=e=>{const k=e.target.dataset.k;if(k){e.target.checked?chk.add(+k):chk.delete(+k);sync()}};
 $('#pq').oninput=e=>{q=e.target.value.toLowerCase();pg=1;draw()};$('#pf').onchange=e=>{stf=e.target.value;pg=1;draw()};
 $('#vt').onclick=e=>{vw=vw==='table'?'card':'table';setPref('fz_view',vw);e.target.textContent=vw==='table'?'Tampilan card':'Tampilan tabel';draw()};
 $('#add').onclick=()=>form(null);$('#imp').onclick=()=>$('#fi').click();
 $('#bd').onclick=async()=>{if(!confirm(`Hapus ${chk.size} kandidat terpilih beserta datanya?`))return;try{await post('candidate_delete',{ids:[...chk]});toast('Kandidat dihapus');pages.pool()}catch(x){toast(x.message)}};
 draw();
 $('#exp').onclick=()=>csvOut([['NIM','Nama','Program','Email','IPK','Teknis','Micro','SKS'],...candidates.map(c=>[c.nim,c.name,c.program,c.email,c.ipk,c.tech_score,c.micro_score,c.sks])],'kandidat.csv');
 $('#tpl').onclick=()=>xlsxOut([['Kode Alternatif','Nama Kandidat','IPK','Nilai Tes Teknis (0-100)','Nilai Microteaching (0-100)','Jumlah Beban SKS'],['A1','Contoh Nama',3.75,85,80,18]],'template_kandidat.xlsx');
 $('#fi').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!window.XLSX)return toast('Library Excel gagal dimuat (cek internet)');
  try{const {rows,sheet}=parseSheet(XLSX.read(await f.arrayBuffer(),{type:'array'}));
   const d=dlg(`<h3>Pratinjau import · sheet "${esc(sheet)}"</h3><p class="muted">${rows.length} baris terbaca. Kandidat dengan NIM/Kode yang sudah ada akan diperbarui.</p><div style="overflow:auto;max-height:260px"><table class="tb"><thead><tr><th>Kode</th><th>Nama</th><th>IPK</th><th>Teknis</th><th>Micro</th><th>SKS</th></tr></thead><tbody>${rows.slice(0,8).map(r=>`<tr><td>${esc(r.nim)}</td><td>${esc(r.name)}</td><td>${r.ipk}</td><td>${r.tech}</td><td>${r.micro}</td><td>${r.sks}</td></tr>`).join('')}</tbody></table></div>${rows.length>8?`<small class="muted">…dan ${rows.length-8} baris lainnya</small>`:''}<div id="ier" class="err"></div><div class="row"><button class="btn" id="go" style="padding:10px 20px">Import ${rows.length} kandidat</button><button class="ghost" id="cx">Batal</button></div>`,'wide');
   $('#cx').onclick=()=>d.close();
   $('#go').onclick=async()=>{try{const o=await post('candidates_import',{rows});if(o.errors.length){$('#ier').innerHTML=`Berhasil: ${o.inserted} baru, ${o.updated} diperbarui. ${o.errors.length} baris dilewati:<br>`+o.errors.slice(0,8).map(x=>`Baris ${x.row} (${esc(x.nim)}): ${esc(x.errors.join(', '))}`).join('<br>');$('#go').remove()}else{d.close();toast(`Import sukses: ${o.inserted} baru, ${o.updated} diperbarui`);pages.pool()}}catch(x){$('#ier').textContent=x.message}};
  }catch(x){toast(x.message)}};
 function form(c){
  const F=[['nim','NIM / Kode','text'],['name','Nama','text'],['program','Program studi','text'],['email','Email','email'],['ipk','IPK (0–4)','number','0.01'],['tech_score','Tes teknis (0–100)','number','0.01'],['micro_score','Microteaching (0–100)','number','0.01'],['sks','Beban SKS (0–24)','number','1']];
  const d=dlg(`<form method="dialog" id="cf"><h3>${c?'Edit':'Tambah'} Kandidat</h3>${F.map(f=>`<label>${f[1]}<input name="${f[0]}" type="${f[2]}" ${f[3]?`step="${f[3]}" min="0"`:''} value="${esc(c?c[f[0]]:'')}" ${['nim','name','ipk','tech_score','micro_score','sks'].includes(f[0])?'required':''}><small class="err" data-err="${f[0]}"></small></label>`).join('')}<div class="row"><button class="btn" style="padding:10px 20px">Simpan</button><button type="button" class="ghost" id="cx">Batal</button></div></form>`);
  $('#cx').onclick=()=>d.close();
  $('#cf').onsubmit=async e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));if(c)o.id=c.id;d.querySelectorAll('[data-err]').forEach(x=>x.textContent='');
   try{await post('candidate_save',o);d.close();toast('Kandidat disimpan');pages.pool()}catch(x){Object.entries(x.fields||{}).forEach(([k,m])=>{const el=d.querySelector(`[data-err="${k}"]`);if(el)el.textContent=m});toast(x.message)}};
 }
};

/* ===== FUZZY PLAYGROUND: wizard 5 tahap (Data masukan → Fuzzifikasi → Inferensi → Defuzzifikasi → Hasil rekomendasi) ===== */
const muOf=(s,x)=>{const a=+s.a,b=+s.b,c=+s.c,d=+s.d;switch(s.type){
 case 'left':return x<=a?1:x>=b?0:(b-x)/(b-a);
 case 'right':return x<=a?0:x>=b?1:(x-a)/(b-a);
 case 'tri':if(x<=a||x>=c)return 0;return x<=b?(x-a)/(b-a):(c-x)/(c-b);
 case 'trap':if(x<=a||x>=d)return 0;if(x<b)return(x-a)/(b-a);return x<=c?1:(d-x)/(d-c)}return 0};
const n2=(v,d=2)=>(+v).toFixed(d), n4=v=>String(Math.round(v*1e4)/1e4);
const muHow=(s,x)=>{const a=+s.a,b=+s.b,c=+s.c,d=+s.d;
 if(s.type==='left')return x<=a?`x ≤ ${a} → μ = 1`:x>=b?`x ≥ ${b} → μ = 0`:`(${b} − ${x}) ÷ (${b} − ${a})`;
 if(s.type==='right')return x<=a?`x ≤ ${a} → μ = 0`:x>=b?`x ≥ ${b} → μ = 1`:`(${x} − ${a}) ÷ (${b} − ${a})`;
 if(s.type==='tri'){if(x<=a||x>=c)return `x di luar ${a}–${c} → μ = 0`;return x<=b?`(${x} − ${a}) ÷ (${b} − ${a})`:`(${c} − ${x}) ÷ (${c} − ${b})`}
 if(s.type==='trap'){if(x<=a||x>=d)return `x di luar ${a}–${d} → μ = 0`;if(x<b)return `(${x} − ${a}) ÷ (${b} − ${a})`;return x<=c?`${b} ≤ x ≤ ${c} → μ = 1`:`(${d} − ${x}) ÷ (${d} − ${c})`}
 return ''};
const WZ_MAP={IPK:'ipk',TEKNIS:'tech_score',MICRO:'micro_score',SKS:'sks'}, WZ_DEF={IPK:3.5,TEKNIS:75,MICRO:70,SKS:18}, WZ_PAL=['#3F6EA5','#091D36','#B8892B','#7FA3CC','#C2574B','#5B7FAE','#8C6FB0','#D08A4E'];

pages.play=async()=>{
 view.innerHTML='<div class="sk" style="min-height:300px"></div>';
 const [R,cv,cl]=await Promise.all([api('rules'),api('curves'),api('candidates')]);
 const ins=R.criteria.filter(c=>!c.output),out=R.criteria.find(c=>c.output),outSets=out.sets,oc=cv.output_curves,nm=Object.fromEntries(ins.map(c=>[c.code,c.name]));
 const cur={};ins.forEach(c=>cur[c.code]=WZ_DEF[c.code]??(c.min+c.max)/2);
 const STEPS=['Data masukan','Fuzzifikasi','Inferensi','Defuzzifikasi','Hasil rekomendasi'];
 let st=1,reach=1,res=null,cand='',ck=ins[0].code,onlyAct=true;
 const stepOf=c=>c.max<=10?.01:1, shown=c=>c.max<=10?n2(cur[c.code]):cur[c.code], clampV=c=>Math.max(c.min,Math.min(c.max,cur[c.code]));
 const who=()=>cand?esc(cl.candidates.find(c=>c.id==cand)?.name||''):'Input manual';
 const sub=()=>`<b>${who()}</b> dinilai · ${cand?'data dari Candidate Pool':'nilai diisi manual'} · hitung langkah demi langkah dari tahap 1 sampai hasil rekomendasi`;
 view.innerHTML=`<div class="hd"><h1>Fuzzy Playground</h1><p id="wsub"></p></div><div id="wz"><div id="wzs"></div><div id="wzb"></div></div>`;

 const stepper=()=>`<div class="wz">${STEPS.map((s,i)=>{const n=i+1;return `${i?'<span class="wl"></span>':''}<button class="wp ${n===st?'on':n<reach?'done':''}" data-go="${n}" ${n>reach?'disabled':''}><i class="wn">${n}</i><b>${s}</b></button>`}).join('')}</div>`;
 const foot=()=>`<div class="row wfoot">${st>1?'<button class="ghost" id="wb">‹ Kembali</button>':''}${st<5?`<button class="btn" id="wn" style="padding:10px 22px">${st===1?'Mulai hitung':'Lanjut: '+STEPS[st]} ›</button>`:'<button class="btn" id="wr" style="padding:10px 22px">↺ Ulangi dari awal</button>'}</div>`;

 /* ---- Tahap 1 ---- */
 const s1=()=>`<div class="panel wzin"><h3><i data-lucide="file-input"></i>Tahap 1 · Data masukan</h3>
  <p class="muted wd">Pilih kandidat dari Candidate Pool atau isi nilai secara manual. Nilai-nilai ini disebut nilai tegas (<i>crisp</i>) dan akan diubah menjadi derajat keanggotaan pada tahap berikutnya.</p>
  <select id="pc" style="width:100%;max-width:420px"><option value="">Isi manual (tanpa kandidat)</option>${cl.candidates.map(c=>`<option value="${c.id}" ${cand==c.id?'selected':''}>${esc(c.name)} · ${esc(c.nim)}</option>`).join('')}</select>
  <div class="wcards">${ins.map((c,i)=>`<div class="wc2"><div class="row" style="margin:0"><small class="muted">C${i+1}</small><b>${esc(c.name)}</b></div>
   <div class="row" style="margin:8px 0 0"><input type="number" class="in" data-n="${c.code}" min="${c.min}" max="${c.max}" step="${stepOf(c)}" value="${cur[c.code]}" style="max-width:110px"><small class="muted">domain ${c.min}–${c.max}</small></div>
   <input type="range" data-r="${c.code}" min="${c.min}" max="${c.max}" step="${stepOf(c)}" value="${cur[c.code]}"><small class="muted">${c.sets.map(s=>esc(s.label.toLowerCase())).join(' · ')}</small></div>`).join('')}</div></div>${foot()}`;

 /* ---- Tahap 2 ---- */
 const s2=()=>{const c=ins.find(x=>x.code===ck),i=ins.indexOf(c),x=clampV(c),F=res.fuzzification;
  return `<div class="panel wzin"><h3><i data-lucide="sigma"></i>Tahap 2 · Fuzzifikasi</h3>
  <p class="muted wd">Pada tahap fuzzifikasi, setiap nilai tegas (<i>crisp</i>) diubah menjadi derajat keanggotaan (μ) pada tiap himpunan fuzzy, bernilai antara <b>0</b> dan <b>1</b>. Pilih salah satu kriteria di bawah untuk melihat grafik fungsi keanggotaannya.</p>
  <div class="wkrow">${ins.map((k,j)=>`<button class="wk ${k.code===ck?'on':''}" data-ck="${k.code}"><span class="row" style="margin:0"><small>C${j+1}</small><small style="margin-left:auto">input ${shown(k)}</small></span><b>${esc(k.name)}</b><small>${k.sets.map(s=>esc(s.label.toLowerCase())).join(' · ')}</small></button>`).join('')}</div></div>
  <div class="panel wzin"><h3>Grafik Fungsi Keanggotaan C${i+1} (${esc(c.name)}) <small class="muted" style="font-weight:400">· domain ${c.min}–${c.max} · input = ${c.max<=10?n2(x):x}</small></h3>
   <div class="cv" style="height:260px"><canvas id="wzm"></canvas></div>
   <div style="margin-top:12px">${c.sets.map(s=>{const m=F[c.code][s.label]??0,how=muHow(s,x);return `<div class="rl"><b style="color:${COL[s.label]||'var(--em)'}">μ ${esc(s.label)}</b> <small class="muted">(${c.max<=10?n2(x):x}) ${s.type}[${[s.a,s.b,s.c,s.d].slice(0,s.type==='tri'?3:s.type==='trap'?4:2).join(', ')}]</small><br><span class="num muted">${how}${how.includes('→')?'':' = '+n4(m)}</span> <b class="num" style="float:right">${n2(m)}</b><div class="bar"><i style="width:${m*100}%"></i></div></div>`}).join('')}</div></div>
  <div class="panel wzin"><h3><i data-lucide="table"></i>Ringkasan fuzzifikasi semua kriteria</h3><div style="overflow:auto"><table class="tb"><thead><tr><th>Kriteria</th><th>Input</th><th>Derajat keanggotaan (μ)</th></tr></thead><tbody>${ins.map(k=>`<tr><td><b>${esc(k.name)}</b></td><td class="num">${shown(k)}</td><td class="num">${k.sets.map(s=>`${esc(s.label)} <b>${n2(F[k.code][s.label]??0)}</b>`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></div>${foot()}`};

 /* ---- Tahap 3 ---- */
 const bands=R.bands,osOf=l=>outSets.find(s=>s.label===l);
 const zHow=(os,al)=>{const a=+os.a,b=+os.b;return os.type==='left'?`${b} − ${n4(al)} × (${b} − ${a})`:`${a} + ${n4(al)} × (${b} − ${a})`};
 const s3=()=>{const rr=res.rules,act=rr.filter(r=>r.strength>0),list=onlyAct?act:rr;
  return `<div class="panel wzin"><h3><i data-lucide="list-checks"></i>Tahap 3 · Inferensi</h3>
  <p class="muted wd">Setiap aturan <b>IF–THEN</b> dievaluasi memakai nilai μ dari tahap fuzzifikasi: <b>AND</b> mengambil nilai terkecil (MIN), <b>OR</b> mengambil nilai terbesar (MAX) sehingga diperoleh <b>α</b> (kekuatan aktivasi). Pada Tsukamoto, tiap aturan lalu menghasilkan nilai tegas <b>z</b> dengan membalik fungsi keanggotaan output yang monoton: cari z sehingga μ(z) = α.</p>
  <div class="row" style="flex-wrap:wrap"><label style="display:flex;flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="oa" ${onlyAct?'checked':''}> Hanya rule aktif (α &gt; 0)</label><small class="muted">${act.length} dari ${rr.length} rule aktif</small><button class="ghost" id="ed" style="margin-left:auto"><i data-lucide="pencil" style="width:14px;vertical-align:-2px"></i> Ubah aturan di Rule Studio</button></div>
  <div style="overflow:auto"><table class="tb"><thead><tr><th>Rule</th><th>IF … THEN …</th><th>α = MIN/MAX</th><th>z = invers μ output</th></tr></thead><tbody>${list.map(r=>{const os=osOf(r.output),on=r.strength>0;return `<tr class="${on?'':'off'}"><td><b>${esc(r.code)}</b></td><td class="wif">${r.conds.map((k,i)=>`<em>${i?r.operator:'IF'}</em> ${esc(nm[k.crit]||k.crit)} = <b>${esc(k.set)}</b> <span class="mu">μ ${n2(k.mu)}</span>`).join(' ')} <em class="th">THEN</em> <b>${esc(r.output)}</b></td><td class="num"><b>α = ${n2(r.strength)}</b><br><small class="muted">${r.operator==='OR'?'MAX':'MIN'}(${r.conds.map(k=>n2(k.mu)).join(', ')})</small></td><td class="num">${on&&os?`<b>z = ${n2(r.z)}</b><br><small class="muted">${zHow(os,r.strength)}</small>`:'<span class="muted">—</span>'}</td></tr>`}).join('')||'<tr><td colspan="4" class="muted">Tidak ada rule aktif untuk input ini.</td></tr>'}</tbody></table></div></div>
  <div class="panel wzin"><h3><i data-lucide="git-commit-horizontal"></i>Penentuan z: titik (z, α) pada fungsi keanggotaan output</h3><div class="cv" style="height:260px"><canvas id="wzi"></canvas></div></div>${foot()}`};

 /* ---- Tahap 4 ---- */
 const s4=()=>{const act=res.rules.filter(r=>r.strength>0);
  return `<div class="panel wzin"><h3><i data-lucide="crosshair"></i>Tahap 4 · Defuzzifikasi</h3>
  <p class="muted wd">Hasil akhir Tsukamoto adalah <b>rata-rata terbobot</b> dari seluruh nilai z, dengan α sebagai bobotnya. Tidak ada agregasi daerah maupun centroid.</p>
  <div style="overflow:auto"><table class="tb"><thead><tr><th>Rule</th><th>THEN</th><th>α</th><th>z</th><th>α · z</th></tr></thead><tbody>${act.map(r=>`<tr><td><b>${esc(r.code)}</b></td><td>${esc(r.output)}</td><td class="num">${n2(r.strength)}</td><td class="num">${n2(r.z)}</td><td class="num">${n2(r.az)}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Tidak ada rule aktif.</td></tr>'}</tbody><tfoot><tr><td colspan="2"><b>Jumlah</b></td><td class="num"><b>${n2(res.sum_a)}</b></td><td></td><td class="num"><b>${n2(res.sum_az)}</b></td></tr></tfoot></table></div></div>
  <div class="grid wzg"><div class="panel wzin"><h3>Rumus rata-rata terbobot</h3><p class="num" style="font-size:15px;line-height:1.9">z* = Σ(α · z) ÷ Σα<br>z* = ${n2(res.sum_az)} ÷ ${n2(res.sum_a)}<br>${res.sum_a>0?`z* = <b style="color:var(--em);font-size:22px">${res.crisp}</b>`:'<span class="muted">Tidak ada rule aktif → nilai = 0</span>'}</p></div>
  <div class="panel wzin"><h3>z tiap rule &amp; hasil akhir</h3><div class="cv" style="height:220px"><canvas id="wza"></canvas></div></div></div>${foot()}`};

 /* ---- Tahap 5 ---- */
 const rkInfo=()=>{const C=cl.candidates,N=C.length;if(cand){const c=C.find(x=>x.id==cand);return c?`Peringkat <b>#${c.rank}</b> dari ${N} kandidat di Ranking Arena.`:''}return `Jika ditambahkan ke Candidate Pool, nilai ini berada di peringkat <b>#${C.filter(x=>x.crisp>res.crisp).length+1}</b> dari ${N+1} kandidat.`};
 const gauge=()=>{const asc=[...bands].reverse();return `<div class="gauge">${asc.map((b,i)=>{const hi=i<asc.length-1?asc[i+1][1]:100;return `<span style="width:${hi-b[1]}%;background:${COL[b[0]]||'#3F6EA5'}33;border-color:${COL[b[0]]||'#3F6EA5'}"><small>${esc(b[0])}</small><em>${b[1]}</em></span>`}).join('')}<i class="gm" style="left:${Math.min(100,Math.max(0,res.crisp))}%"><b class="num">${res.crisp}</b></i></div>`};
 const s5=()=>`<div class="grid wzg"><div class="panel res wzin"><h3 style="justify-content:center"><i data-lucide="badge-check"></i>Tahap 5 · Hasil rekomendasi</h3><small class="muted">${who()} · nilai crisp z*</small><div class="big num" id="wzc">0</div>${badge(res.label)}<div class="bar"><i id="wzf"></i></div><small class="muted">Rule terkuat α = ${n2(res.confidence)}</small><p style="margin-top:10px">${rkInfo()}</p></div>
  <div class="panel wzin"><h3><i data-lucide="layers"></i>Penentuan kategori</h3><p class="muted wd">Nilai crisp <b>${res.crisp}</b> dicocokkan dengan batas kategori keputusan (skala 0–100).</p>${gauge()}
  <div style="margin-top:34px">${bands.map((b,i)=>{const hi=i?bands[i-1][1]:100,w=b[0]===res.label;return `<div class="rl" style="${w?'':'opacity:.6'}"><b style="color:${COL[b[0]]||'var(--em)'}">${w?'★ ':''}${esc(b[0])}</b> <span class="num muted" style="float:right">${i?`${b[1]} ≤ z* &lt; ${hi}`:`z* ≥ ${b[1]}`}</span></div>`}).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="ghost" id="rk">Lihat Ranking Arena</button><button class="ghost" id="ed">Ubah aturan di Rule Studio</button></div></div></div>
  <div class="panel wzin" id="quest"></div>${foot()}`;

 const paint=()=>{
  $('#wsub').innerHTML=sub();$('#wzs').innerHTML=stepper();
  $('#wzb').innerHTML=[s1,s2,s3,s4,s5][st-1]();
  if(st===2){const c=ins.find(x=>x.code===ck),x=clampV(c),cu=cv.curves[ck],F=res.fuzzification[ck];
   const ds=cu.sets.map(s=>({label:s.label,data:s.points,borderColor:COL[s.label]||'#3F6EA5',pointRadius:0,borderWidth:2}));
   ds.push({label:'Input = '+x,data:[{x,y:0},{x,y:1}],borderColor:'#5B7FAE',borderDash:[4,3],pointRadius:0,borderWidth:2});
   cu.sets.forEach(s=>ds.push({label:'μ '+s.label,data:[{x,y:F[s.label]??0}],showLine:false,pointRadius:6,pointBackgroundColor:COL[s.label]||'#3F6EA5',borderColor:COL[s.label]||'#3F6EA5'}));
   mk('wzm',{type:'line',data:{datasets:ds},options:{animation:false,parsing:false,scales:{x:{type:'linear',min:cu.min,max:cu.max},y:{min:0,max:1.05}},plugins:{legend:{position:'bottom',labels:{filter:i=>!i.text.startsWith('μ')}}}}})}
  if(st===3){const act=res.rules.filter(r=>r.strength>0),ds=oc.map(s=>({label:s.label,data:s.points,borderColor:COL[s.label]||'#7FA3CC',borderWidth:2,pointRadius:0}));
   act.forEach((r,i)=>{const col=WZ_PAL[i%WZ_PAL.length];ds.push({label:`${r.code}: z ${n2(r.z)}, α ${n2(r.strength)}`,data:[{x:r.z,y:r.strength}],showLine:false,pointRadius:7,pointBackgroundColor:col,borderColor:col})});
   mk('wzi',{type:'line',data:{datasets:ds},options:{animation:false,parsing:false,scales:{x:{type:'linear',min:+out.min,max:+out.max,title:{display:true,text:'z'}},y:{min:0,max:1.05,title:{display:true,text:'α'}}},plugins:{legend:{position:'bottom'}}}})}
  if(st===4)zChart('wza',res);
  if(st===5){countUp($('#wzc'),res.crisp,2);setTimeout(()=>{const f=$('#wzf');if(f)f.style.width=res.confidence*100+'%'},100);
   const rnd=async()=>{const c={};ins.forEach(k=>{const r=Math.random();c[k.code]=k.max<=10?+(2.8+r*(k.max-2.8)).toFixed(2):Math.round(k.min+(k.max-k.min)*(.45+r*.5))});return{r:await post('simulate',c),cur:c}};
   makeQuest($('#quest'),{snap:()=>({r:res,cur:{...cur}}),rand:rnd,bands,sets:outSets})}
  icons()};
 const go=n=>{st=n;paint();const w=$('#wz');if(w)w.scrollIntoView({behavior:'smooth',block:'start'})};
 const next=async()=>{if(st===1){try{res=await post('simulate',cur)}catch(e){return toast(e.message)}}reach=Math.max(reach,st+1);go(st+1)};
 const stale=()=>{reach=1;res=null;$('#wzs').innerHTML=stepper();$('#wsub').innerHTML=sub()};
 const syncIn=()=>ins.forEach(c=>{$(`[data-n="${c.code}"]`).value=cur[c.code];$(`[data-r="${c.code}"]`).value=cur[c.code]});

 const root=$('#wz');
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go&&!b.disabled)return go(+b.dataset.go);
  if(b.id==='wb')return go(st-1);if(b.id==='wn')return next();
  if(b.id==='wr'){reach=1;res=null;return go(1)}
  if(b.dataset.ck){ck=b.dataset.ck;return paint()}
  if(b.id==='ed')location.hash='#rules';if(b.id==='rk')location.hash='#rank'};
 root.oninput=e=>{const t=e.target,k=t.dataset.n||t.dataset.r;if(!k)return;let v=parseFloat(t.value);if(isNaN(v))return;const c=ins.find(x=>x.code===k);cur[k]=Math.max(c.min,Math.min(c.max,v));
  const o=$(`[${t.dataset.n?'data-r':'data-n'}="${k}"]`);if(o)o.value=cur[k];cand='';const s=$('#pc');if(s)s.value='';stale()};
 root.onchange=e=>{const t=e.target;
  if(t.id==='oa'){onlyAct=t.checked;paint()}
  if(t.id==='pc'){cand=t.value;const c=cl.candidates.find(x=>x.id==cand);if(c){ins.forEach(k=>{if(WZ_MAP[k.code])cur[k.code]=+c[WZ_MAP[k.code]]});syncIn()}stale()}};
 paint();
};

/* ===== RULE STUDIO ===== */
pages.rules=async()=>{
 const {rules,criteria}=await api('rules');let q='',fo='';
 const outs=criteria.find(c=>c.output).sets,ins=criteria.filter(c=>!c.output);
 const cards=()=>rules.filter(r=>(r.code+r.output+r.conds.map(c=>c.label+c.crit).join(' ')).toLowerCase().includes(q)&&(!fo||r.output===fo)).map(r=>`<div class="panel rc"><div class="row"><b>RULE ${String(r.id).padStart(3,'0')}</b><span style="margin-left:auto">${badge(r.output)}</span></div>${r.conds.map((c,i)=>`<div class="rr"><em>${i?r.operator:'IF'}</em> ${c.crit} = <b>${c.label}</b></div>`).join('')}<div class="rr"><em>THEN</em> KELAYAKAN = <b>${r.output}</b></div><div class="row" style="margin:12px 0 0"><button class="ghost" data-e="${r.id}">Edit</button><button class="ghost" data-c="${r.id}">Duplikat</button><button class="ghost" data-d="${r.id}">Hapus</button></div></div>`).join('')||'<p class="muted">Tidak ada rule.</p>';
 view.innerHTML=`<div class="hd"><h1>Rule Studio</h1><p>${rules.length} rule aktif · seluruhnya dibaca dari database dan dipakai mesin inferensi</p></div>
 <div class="row" style="flex-wrap:wrap"><input id="rq" class="in" placeholder="Cari rule…"><select id="rf"><option value="">Semua output</option>${outs.map(o=>`<option>${o.label}</option>`).join('')}</select><button class="btn" id="ra" style="padding:9px 18px">+ Tambah Rule</button></div><div class="rgrid" id="rg">${cards()}</div>`;
 $('#rq').oninput=e=>{q=e.target.value.toLowerCase();$('#rg').innerHTML=cards()};$('#rf').onchange=e=>{fo=e.target.value;$('#rg').innerHTML=cards()};
 $('#ra').onclick=()=>builder(null);
 $('#rg').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
  try{if(b.dataset.e)builder(rules.find(r=>r.id==b.dataset.e));
   if(b.dataset.c){await post('rule_duplicate',{id:+b.dataset.c});toast('Rule diduplikasi');pages.rules()}
   if(b.dataset.d&&confirm('Hapus rule ini? Hasil ranking akan berubah.')){await post('rule_delete',{id:+b.dataset.d});toast('Rule dihapus');pages.rules()}}catch(x){toast(x.message)}};
 function builder(r){
  const have=c=>r?.conds.find(k=>k.crit===c.code)?.set_id;
  const d=dlg(`<form id="rf2"><h3>${r?'Edit':'Tambah'} Rule</h3><label>Operator antar kondisi<select name="operator"><option ${r?.operator!=='OR'?'selected':''}>AND</option><option ${r?.operator==='OR'?'selected':''}>OR</option></select></label>
   ${ins.map(c=>`<label>IF ${c.name} =<select name="c_${c.code}"><option value="">— tidak dipakai —</option>${c.sets.map(s=>`<option value="${s.id}" ${have(c)==s.id?'selected':''}>${s.label}</option>`).join('')}</select></label>`).join('')}
   <label>THEN Kelayakan =<select name="out">${outs.map(o=>`<option value="${o.id}" ${r?.output_set_id==o.id?'selected':''}>${o.label}</option>`).join('')}</select></label>
   <div class="panel" id="prev" style="padding:10px"></div><div id="rp" class="muted" style="font-size:12px"></div><small class="err" id="rerr"></small><div class="row"><button class="btn" style="padding:10px 20px">Simpan</button><button type="button" class="ghost" id="cx">Batal</button></div></form>`);
  const f=$('#rf2'),pv=()=>{const o=Object.fromEntries(new FormData(f));const t=ins.filter(c=>o['c_'+c.code]).map((c,i)=>`${i?o.operator:'IF'} ${c.code} = ${c.sets.find(s=>s.id==o['c_'+c.code]).label}`);$('#prev').innerHTML=(t.join('<br>')||'<span class="muted">Pilih minimal satu kondisi</span>')+`<br>THEN KELAYAKAN = <b>${outs.find(s=>s.id==o.out).label}</b>`};
  const rpv=debounce(async()=>{const o=Object.fromEntries(new FormData(f)),conds=ins.map(c=>+o['c_'+c.code]).filter(Boolean);if(!conds.length){$('#rp').textContent='';return}try{const p=await post('rule_preview',{operator:o.operator,conds});$('#rp').innerHTML=`Pratinjau aktivasi: <b>${p.activated}/${p.total}</b> kandidat mengaktifkan rule ini. `+p.top.filter(x=>x.strength>0).map(x=>`${esc(x.name)} (α ${x.strength.toFixed(2)})`).join(', ')}catch(x){}},250);f.onchange=()=>{pv();rpv()};pv();rpv();$('#cx').onclick=()=>d.close();
  f.onsubmit=async e=>{e.preventDefault();const o=Object.fromEntries(new FormData(f));const conds=ins.map(c=>+o['c_'+c.code]).filter(Boolean);
   if(!conds.length){$('#rerr').textContent='Pilih minimal satu kondisi IF';return}
   try{await post('rule_save',{id:r?.id,operator:o.operator,output_set_id:+o.out,conds});d.close();toast('Rule disimpan');pages.rules()}catch(x){$('#rerr').textContent=(x.fields?Object.values(x.fields).join('; '):x.message)}};
 }
};

/* ===== RANKING ARENA ===== */
pages.rank=async()=>{
 const {ranking}=await api('ranking');let q='',st='',pick=[];const top=[ranking[1],ranking[0],ranking[2]].filter(Boolean),CL=['#3F6EA5','#B8892B','#7FA3CC'];
 view.innerHTML=`<div class="hd"><h1>Ranking Arena</h1><p>Peringkat otomatis dari nilai crisp Tsukamoto (z*) · klik kandidat untuk membandingkan (maks. 3)</p></div>
 <div class="panel"><div class="pod">${top.map(c=>`<div class="pc r${c.rank}"><span class="rk">#${c.rank}</span><div class="av">${ini(c.name)}</div><b>${esc(c.name)}</b><small>${esc(c.nim)}</small><div class="sc num">${c.crisp.toFixed(2)}</div>${badge(c.label)}</div>`).join('')}</div></div>
 <div class="grid" style="grid-template-columns:1.3fr 1fr;margin-top:16px"><div class="panel"><div class="row"><input id="kq" class="in" placeholder="Cari…"><select id="ks"><option value="">Semua status</option><option>Sangat Layak</option><option>Layak</option><option>Dipertimbangkan</option><option>Tidak Layak</option></select></div><div id="rl"></div></div>
 <div class="panel"><h3><i data-lucide="radar"></i>Perbandingan</h3><div class="cv" style="height:260px"><canvas id="cr"></canvas></div><div id="df" class="muted"></div></div></div>`;
 const list=()=>{$('#rl').innerHTML=ranking.filter(c=>(c.name+c.nim).toLowerCase().includes(q)&&(!st||c.label===st)).map((c,i)=>`<div style="animation-delay:${i*25}ms" class="rkrow ${pick.includes(c.id)?'pick':''}" data-id="${c.id}"><b class="num">#${c.rank}</b><div><b>${esc(c.name)}</b> <small class="muted">${esc(c.nim)}</small><div class="bar"><i style="width:${c.crisp}%"></i></div></div><b class="num">${c.crisp.toFixed(2)}</b>${badge(c.label)}<button class="ghost" data-dt="${c.id}">Detail</button></div>`).join('')||'<p class="muted">Tidak ada data.</p>';
  setTimeout(()=>document.querySelectorAll('#rl .bar i').forEach(i=>i.style.width=i.style.width),0)};
 const cmp=()=>{const P=pick.map(id=>ranking.find(c=>c.id===id));
  mk('cr',{type:'radar',data:{labels:['IPK','Tes Teknis','Microteaching','Beban SKS (kelonggaran)'],datasets:P.map((c,i)=>({label:c.name,data:radarOf(c),borderColor:CL[i],backgroundColor:CL[i]+'33'}))},options:{scales:{r:{min:0,max:100,ticks:{display:false}}},plugins:{legend:{position:'bottom'}}}});
  $('#df').innerHTML=P.length<2?'Pilih 2–3 kandidat dari daftar.':P.slice(1).map(c=>`${esc(P[0].name)} vs ${esc(c.name)}: selisih skor <b class="num">${Math.abs(P[0].crisp-c.crisp).toFixed(2)}</b> (${P[0].crisp>=c.crisp?esc(P[0].name):esc(c.name)} unggul)`).join('<br>')};
 $('#kq').oninput=e=>{q=e.target.value.toLowerCase();list()};$('#ks').onchange=e=>{st=e.target.value;list()};
 $('#rl').onclick=e=>{const dt=e.target.closest('[data-dt]');if(dt){detailDlg(ranking.find(c=>c.id==dt.dataset.dt));return}const r=e.target.closest('.rkrow');if(!r)return;const id=+r.dataset.id;pick=pick.includes(id)?pick.filter(x=>x!==id):[...pick,id].slice(-3);list();cmp()};
 pick=ranking.slice(0,2).map(c=>c.id);list();cmp();icons();
};

/* ===== DECISION REPORT ===== */
const CAT={'Sangat Layak':'#B8892B','Layak':'#3F6EA5','Dipertimbangkan':'#7FA3CC','Tidak Layak':'#C2574B'};
const xlsxBook=(sheets,name)=>{if(!window.XLSX)return toast('Library Excel belum termuat');const wb=XLSX.utils.book_new();sheets.forEach(([n,rows])=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),n));XLSX.writeFile(wb,name)};
pages.report=async()=>{
 view.innerHTML='<div class="sk" style="min-height:300px"></div>';
 const R=await api('report'),S=R.settings,rk=R.ranking,bands=R.bands,ins=R.criteria.filter(c=>!c.output),outC=R.criteria.find(c=>c.output),nm=Object.fromEntries(ins.map(c=>[c.code,c.name]));
 const tgl=new Date(R.date).toLocaleDateString('id-ID',{dateStyle:'long'}),fm=n=>String(n).replace('.',','),d2=n=>fm((+n).toFixed(2));
 const cnt=l=>rk.filter(c=>c.label===l).length,rec=rk.filter(c=>['Layak','Sangat Layak'].includes(c.label)),top=rk[0],demo=rk.some(c=>c.is_dummy==1);
 const title=S.title||'Seleksi Asisten Laboratorium Komputer',method='Fuzzy Tsukamoto';
 const ifthen=r=>r.conds.map((c,i)=>`${i?r.operator:'IF'} ${c.crit} = ${c.label}`).join(' ')+` THEN ${r.output}`;
 const setTxt=s=>{const a=+s.a,b=+s.b,c=+s.c,d=+s.d;return s.type==='left'?`turun: μ = 1 hingga ${fm(a)}, 0 mulai ${fm(b)}`:s.type==='right'?`naik: μ = 0 hingga ${fm(a)}, 1 mulai ${fm(b)}`:s.type==='tri'?`segitiga: ${fm(a)} – ${fm(b)} – ${fm(c)}`:`trapesium: ${fm(a)} – ${fm(b)} – ${fm(c)} – ${fm(d)}`};
 const colOf=l=>CAT[l]||COL[l]||'#3F6EA5';
 const miniMf=c=>{const W=210,H=62,lo=+c.min,hi=+c.max,P=s=>Array.from({length:61},(_,i)=>`${(i/60*W).toFixed(1)},${(H-4-muOf(s,lo+(hi-lo)*i/60)*(H-10)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%"><line x1="0" y1="${H-4}" x2="${W}" y2="${H-4}" stroke="#888" opacity=".4"/>${c.sets.map(s=>`<polyline fill="none" stroke="${colOf(s.label)}" stroke-width="2" points="${P(s)}"/>`).join('')}</svg>`};
 const bestRule=top?top.eval.rules.filter(x=>x.strength>0).sort((a,b)=>b.strength-a.strength)[0]:null;
 const detail=(c,i)=>{const e=c.eval,act=e.rules.filter(x=>x.strength>0);return `<details class="rp-det" ${i===0?'open':''}><summary><span class="rkc">#${c.rank}</span><b>${esc(c.name)}</b><small class="muted">${esc(c.nim)}</small><span style="margin-left:auto" class="num"><b>${d2(c.crisp)}</b></span>${badge(c.label)}</summary>
  <div class="rp-dg"><div><h4>Data masukan</h4><table class="tb"><tbody>${[['IPK',d2(c.ipk)],['Tes Teknis',fm(+c.tech_score)],['Microteaching',fm(+c.micro_score)],['Beban SKS',c.sks]].map(x=>`<tr><td>${x[0]}</td><td class="num"><b>${x[1]}</b></td></tr>`).join('')}</tbody></table></div>
  <div><h4>Fuzzifikasi (μ)</h4><table class="tb"><tbody>${ins.map(k=>`<tr><td>${esc(k.name)}</td><td class="num">${k.sets.map(s=>`${esc(s.label)} <b>${d2(e.fuzzification[k.code]?.[s.label]??0)}</b>`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></div>
  <h4>Inferensi &amp; defuzzifikasi (rule aktif)</h4><div style="overflow:auto"><table class="tb"><thead><tr><th>Rule</th><th>IF … THEN …</th><th>α</th><th>z</th><th>α · z</th></tr></thead><tbody>${act.map(x=>`<tr><td><b>${esc(x.code)}</b></td><td>${esc(ifthen({conds:x.conds.map(k=>({crit:nm[k.crit]||k.crit,label:k.set}),),operator:x.operator,output:x.output}))}</td><td class="num">${d2(x.strength)}</td><td class="num">${d2(x.z)}</td><td class="num">${d2(x.az)}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Tidak ada rule aktif.</td></tr>'}</tbody><tfoot><tr><td colspan="2"><b>Jumlah</b></td><td class="num"><b>${d2(e.sum_a)}</b></td><td></td><td class="num"><b>${d2(e.sum_az)}</b></td></tr></tfoot></table></div>
  <p class="rp-f num">z* = Σ(α·z) ÷ Σα = ${d2(e.sum_az)} ÷ ${d2(e.sum_a)} = <b>${d2(c.crisp)}</b> → ${badge(c.label)}</p></details>`};
 const kp=[['users','Total kandidat',rk.length,''],['trophy','Direkomendasikan',rec.length,'Layak &amp; Sangat Layak'],['scale','Dipertimbangkan',cnt('Dipertimbangkan'),''],['user-x','Tidak layak',cnt('Tidak Layak'),''],['star','Skor tertinggi',top?d2(top.crisp):'-',top?esc(top.name):'']];
 view.innerHTML=`<div class="row noprint"><div class="hd" style="margin:0"><h1>Decision Report</h1><p style="margin:2px 0 0">Laporan keputusan lengkap · siap cetak dan diunduh</p></div><span style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="ghost" id="pr">Cetak</button><button class="ghost" id="pd">Export PDF</button><button class="ghost" id="ec">Export CSV</button><button class="ghost" id="ex">Export Excel</button></span></div>
 <div class="rp">
  <div class="panel rp-head"><div><small class="rp-eyebrow">LAPORAN KEPUTUSAN · ${method.toUpperCase()}</small><h1>${esc(title)}</h1><p class="muted">${esc(S.institution||'')}${S.institution&&S.period?' · ':''}${esc(S.period||'')}</p></div>
   <dl class="rp-meta"><div><dt>Tanggal</dt><dd>${tgl}</dd></div><div><dt>Metode</dt><dd>${method}</dd></div><div><dt>Kandidat</dt><dd>${rk.length}</dd></div><div><dt>Aturan</dt><dd>${R.rules.length}</dd></div></dl></div>
  ${demo?'<div class="rp-warn">⚠ Laporan ini memuat data demo/dummy. Hapus data demo dan masukkan data asli sebelum laporan dipakai sebagai dasar keputusan.</div>':''}
  <section class="rp-sec"><h2><i>1</i>Ringkasan Eksekutif</h2>
   <div class="rp-kpis">${kp.map(k=>`<div class="panel rp-kpi"><i data-lucide="${k[0]}"></i><div><small class="muted">${k[1]}</small><b class="num">${k[2]}</b>${k[3]?`<small class="muted">${k[3]}</small>`:''}</div></div>`).join('')}</div>
   ${top?`<div class="panel rp-hero"><span class="rkc big">#1</span><div><small class="muted">Rekomendasi utama</small><h3>${esc(top.name)} <small class="muted">${esc(top.nim)}${top.program?' · '+esc(top.program):''}</small></h3><p>Memperoleh nilai akhir <b class="num">${d2(top.crisp)}</b> dengan kategori ${badge(top.label)}${bestRule?` Rule berpengaruh terbesar: <b>${esc(bestRule.code)}</b> (α = ${d2(bestRule.strength)}, THEN ${esc(bestRule.output)}).`:''}</p></div></div>`:''}
   <div class="rp-dist">${bands.map(b=>{const n=cnt(b[0]);return n?`<span style="flex:${n};background:${colOf(b[0])}44;border-color:${colOf(b[0])}">${esc(b[0])} · ${n}</span>`:''}).join('')}</div></section>
  <section class="rp-sec"><h2><i>2</i>Peringkat Kandidat</h2>
   <div class="panel"><div class="cv" style="height:${Math.max(200,rk.length*30+60)}px"><canvas id="rpc"></canvas></div></div>
   <div class="panel" style="overflow:auto;margin-top:14px"><table class="tb"><thead><tr><th>#</th><th>Kandidat</th><th>IPK</th><th>Teknis</th><th>Micro</th><th>SKS</th><th style="min-width:150px">Skor z*</th><th>Status</th></tr></thead><tbody>${rk.map(c=>`<tr><td><span class="rkc">${c.rank}</span></td><td><b>${esc(c.name)}</b><br><small class="muted">${esc(c.nim)}${c.program?' · '+esc(c.program):''}</small></td><td class="num">${d2(c.ipk)}</td><td class="num">${fm(+c.tech_score)}</td><td class="num">${fm(+c.micro_score)}</td><td class="num">${c.sks}</td><td class="num"><b>${d2(c.crisp)}</b><div class="bar"><i style="width:${c.crisp}%;background:${colOf(c.label)}"></i></div></td><td>${badge(c.label)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="rp-sec"><h2><i>3</i>Metode: Fuzzy Tsukamoto</h2>
   <div class="rp-steps">${[['Fuzzifikasi','Nilai tegas tiap kriteria diubah menjadi derajat keanggotaan μ (0–1) pada setiap himpunan fuzzy.'],['Inferensi','Tiap aturan IF–THEN menghasilkan α: AND memakai MIN, OR memakai MAX dari nilai μ kondisinya.'],['Nilai z tiap rule','Fungsi keanggotaan output bersifat monoton, sehingga z diperoleh dengan membalikkannya: cari z yang membuat μ(z) = α.'],['Defuzzifikasi','Nilai akhir adalah rata-rata terbobot z* = Σ(α·z) ÷ Σα, lalu dicocokkan dengan batas kategori.']].map((x,i)=>`<div class="panel"><i class="rp-n">${i+1}</i><b>${x[0]}</b><p class="muted">${x[1]}</p></div>`).join('')}</div>
   <div class="panel" style="margin-top:14px"><h3>Batas kategori keputusan</h3><table class="tb"><tbody>${bands.map((b,i)=>`<tr><td>${badge(b[0])}</td><td class="num">${i?`${b[1]} ≤ z* &lt; ${i?bands[i-1][1]:100}`:`z* ≥ ${b[1]}`}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="rp-sec"><h2><i>4</i>Kriteria &amp; Himpunan Fuzzy</h2>
   <div class="rp-crit">${R.criteria.map(c=>`<div class="panel"><h3>${esc(c.name)}${c.output?' <span class="badge m">output</span>':''} <small class="muted" style="font-weight:400">domain ${fm(c.min)}–${fm(c.max)}</small></h3>${miniMf(c)}<table class="tb"><tbody>${c.sets.map(s=>`<tr><td style="white-space:nowrap"><b style="color:${colOf(s.label)}">●</b> ${esc(s.label)}</td><td class="muted">${setTxt(s)}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div></section>
  <section class="rp-sec"><h2><i>5</i>Basis Aturan (IF–THEN)</h2><div class="panel" style="overflow:auto"><table class="tb"><thead><tr><th>Rule</th><th>Aturan</th><th>Hasil</th></tr></thead><tbody>${R.rules.map(r=>`<tr><td><b>${esc(r.code)}</b></td><td>${r.conds.map((c,i)=>`<em class="rp-k">${i?r.operator:'IF'}</em> ${esc(nm[c.crit]||c.crit)} = <b>${esc(c.label)}</b>`).join(' ')}</td><td><em class="rp-k">THEN</em> ${badge(r.output)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="rp-sec"><h2><i>6</i>Rincian Perhitungan per Kandidat</h2>${rk.map(detail).join('')}</section>
  <section class="rp-sec"><h2><i>7</i>Kesimpulan &amp; Rekomendasi</h2><div class="panel"><p>${rec.length?`Berdasarkan perhitungan ${method}, kandidat yang direkomendasikan (kategori Layak/Sangat Layak) adalah <b>${rec.map(c=>esc(c.name)+' ('+d2(c.crisp)+')').join(', ')}</b>.`:'Belum ada kandidat berkategori Layak atau Sangat Layak.'} Dari ${rk.length} kandidat, ${cnt('Dipertimbangkan')} berkategori Dipertimbangkan dan ${cnt('Tidak Layak')} Tidak Layak. Keputusan akhir tetap berada pada panitia seleksi.</p>
   <div class="rp-sign"><div><small>Disusun oleh</small><span></span><small>Nama &amp; tanda tangan</small></div><div><small>Disetujui oleh</small><span></span><small>Nama &amp; tanda tangan</small></div></div></div></section>
  <p class="muted rp-foot">Dihasilkan otomatis oleh FUZION pada ${tgl}.</p></div>`;
 mk('rpc',{type:'bar',data:{labels:rk.map(c=>`#${c.rank} ${c.name}`),datasets:[{data:rk.map(c=>c.crisp),backgroundColor:rk.map(c=>colOf(c.label)+'AA'),borderColor:rk.map(c=>colOf(c.label)),borderWidth:1,borderRadius:6}]},options:{indexAxis:'y',animation:false,scales:{x:{min:0,max:100,title:{display:true,text:'Nilai akhir z*'}}},plugins:{legend:{display:false},tooltip:{callbacks:{afterLabel:c=>rk[c.dataIndex].label}}}}});
 icons();
 const tbl=[['Rank','Nama','NIM','Program','IPK','Teknis','Micro','SKS','Skor z*','Status'],...rk.map(c=>[c.rank,c.name,c.nim,c.program||'',c.ipk,c.tech_score,c.micro_score,c.sks,c.crisp,c.label])];
 $('#pr').onclick=()=>window.print();$('#ec').onclick=()=>csvOut(tbl,'hasil_seleksi.csv');
 $('#ex').onclick=()=>xlsxBook([['Ranking',tbl],['Aturan',[['Rule','Aturan IF-THEN','Hasil'],...R.rules.map(r=>[r.code,r.conds.map((c,i)=>`${i?r.operator:'IF'} ${c.crit} = ${c.label}`).join(' '),r.output])]],
  ['Detail Rule',[['Rank','Kandidat','Rule','Hasil','Alpha','z','Alpha*z'],...rk.flatMap(c=>c.eval.rules.filter(x=>x.strength>0).map(x=>[c.rank,c.name,x.code,x.output,x.strength,x.z,x.az]))]],
  ['Himpunan Fuzzy',[['Kriteria','Himpunan','Tipe','a','b','c','d'],...R.criteria.flatMap(c=>c.sets.map(s=>[c.name,s.label,s.type,s.a,s.b,s.c,s.d]))]]],'hasil_seleksi.xlsx');
 $('#pd').onclick=()=>{const J=window.jspdf;if(!J||!J.jsPDF){toast('Library PDF belum termuat, memakai dialog cetak');return window.print()}
  const d=new J.jsPDF(),W=d.internal.pageSize.getWidth(),ascii=t=>String(t??'').replace(/[–—]/g,'-').replace(/[≤]/g,'<=').replace(/[≥]/g,'>=');
  d.setFillColor(11,17,16);d.rect(0,0,W,34,'F');d.setTextColor(32,214,154);d.setFontSize(9);d.text('LAPORAN KEPUTUSAN - FUZZY TSUKAMOTO',14,12);
  d.setTextColor(255,255,255);d.setFontSize(15);d.text(ascii(title),14,21);d.setFontSize(9);d.setTextColor(200,215,208);d.text(ascii([S.institution,S.period].filter(Boolean).join(' - '))||' ',14,28);d.text(tgl,W-14,28,{align:'right'});
  d.setTextColor(20,30,26);d.setFontSize(10);
  const sum=d.splitTextToSize(ascii(`Ringkasan: ${rk.length} kandidat dinilai dengan ${R.rules.length} aturan. ${rec.length} kandidat direkomendasikan (Layak/Sangat Layak), ${cnt('Dipertimbangkan')} Dipertimbangkan, ${cnt('Tidak Layak')} Tidak Layak.${top?` Peringkat 1: ${top.name} (z* = ${top.crisp}, ${top.label}).`:''}${demo?' Catatan: laporan memuat data demo.':''}`),W-28);d.text(sum,14,44);
  let y=44+sum.length*5+3;const hc={fillColor:[22,160,118],textColor:255};
  d.setFontSize(11);d.text('1. Peringkat kandidat',14,y);d.autoTable({head:[['#','Nama','NIM','IPK','Teknis','Micro','SKS','Skor z*','Status']],body:rk.map(c=>[c.rank,ascii(c.name),c.nim,c.ipk,c.tech_score,c.micro_score,c.sks,c.crisp,c.label]),startY:y+3,styles:{fontSize:8},headStyles:hc});
  y=d.lastAutoTable.finalY+9;d.setFontSize(11);d.text('2. Batas kategori (z*)',14,y);d.autoTable({head:[['Kategori','Syarat']],body:bands.map((b,i)=>[b[0],i?`${b[1]} <= z* < ${bands[i-1][1]}`:`z* >= ${b[1]}`]),startY:y+3,styles:{fontSize:8},headStyles:hc,tableWidth:90});
  y=d.lastAutoTable.finalY+9;d.setFontSize(11);d.text('3. Basis aturan IF-THEN',14,y);d.autoTable({head:[['Rule','Aturan']],body:R.rules.map(r=>[r.code,ascii(ifthen(r))]),startY:y+3,styles:{fontSize:8},headStyles:hc});
  d.addPage();d.setFontSize(11);d.text('4. Rincian rule aktif per kandidat (Alpha = kekuatan rule, z = hasil invers, Alpha*z)',14,16);
  d.autoTable({head:[['Rank','Kandidat','Rule','Hasil','Alpha','z','Alpha*z','z* akhir']],body:rk.flatMap(c=>{const a=c.eval.rules.filter(x=>x.strength>0);return a.map((x,i)=>[i?'':c.rank,i?'':ascii(c.name),x.code,x.output,x.strength,x.z,x.az,i?'':c.crisp])}),startY:20,styles:{fontSize:7.5},headStyles:hc});
  const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFontSize(8);d.setTextColor(120);d.text(`FUZION - ${method} - halaman ${i}/${n}`,W/2,d.internal.pageSize.getHeight()-8,{align:'center'})}
  d.save('laporan_seleksi.pdf')};
};

/* ===== SETTINGS ===== */
pages.settings=async()=>{
 const R=await api('settings'),S=R.settings;
 view.innerHTML=`<div class="hd"><h1>Settings</h1><p>Masuk sebagai ${esc(R.user)}</p></div>
 <div class="grid" style="grid-template-columns:1fr 1fr"><div class="panel"><h3>Identitas Seleksi</h3><form id="f1" style="display:grid;gap:10px"><label>Judul seleksi<input class="in" name="title" style="max-width:none" value="${esc(S.title||'')}"></label><label>Institusi<input class="in" name="institution" style="max-width:none" value="${esc(S.institution||'')}"></label><label>Periode<input class="in" name="period" style="max-width:none" value="${esc(S.period||'')}"></label><button class="btn" style="padding:10px">Simpan</button></form></div>
 <div class="panel"><h3>Ganti Password</h3><form id="f2" style="display:grid;gap:10px"><label>Password lama<input class="in" type="password" name="old" style="max-width:none" required></label><label>Password baru (min. 8)<input class="in" type="password" name="new" style="max-width:none" required minlength="8"></label><button class="btn" style="padding:10px">Ubah password</button></form></div></div>
 <div class="panel" style="margin-top:16px"><h3>Tampilan</h3><div class="row"><label style="display:flex;gap:8px;align-items:center">Tema <select id="th"><option value="dark">Gelap</option><option value="light">Terang</option></select></label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mn"> Sidebar ringkas</label></div><small class="muted">Pintasan: Ctrl+K cari · Alt+1…7 pindah menu</small></div><div class="panel" style="margin-top:16px"><h3>Parameter Himpunan Fuzzy</h3><p class="muted">Perubahan langsung memengaruhi seluruh perhitungan &amp; ranking. Syarat: left/right a&lt;b · tri a&lt;b&lt;c · trap a&lt;b≤c&lt;d.</p><div style="overflow:auto"><table class="tb"><thead><tr><th>Kriteria</th><th>Himpunan</th><th>Tipe</th><th>a</th><th>b</th><th>c</th><th>d</th><th></th></tr></thead><tbody>${R.criteria.flatMap(c=>c.sets.map(s=>`<tr data-id="${s.id}"><td>${c.name}</td><td>${s.label}</td><td>${s.type}</td>${['a','b','c','d'].map(k=>`<td><input class="in" style="width:70px" type="number" step="any" data-k="${k}" value="${s[k]}" ${(['left','right'].includes(s.type)&&['c','d'].includes(k))||(s.type==='tri'&&k==='d')?'disabled':''}></td>`).join('')}<td><button class="ghost">Simpan</button></td></tr>`).join('')).join('')}</tbody></table></div></div>`;
 $('#f1').onsubmit=async e=>{e.preventDefault();try{await post('settings_save',Object.fromEntries(new FormData(e.target)));toast('Pengaturan disimpan')}catch(x){toast(x.message)}};
 $('#th').value=pref('fz_theme','light');$('#th').onchange=e=>{setPref('fz_theme',e.target.value);document.documentElement.dataset.theme=e.target.value;toast('Tema diubah')};$('#mn').checked=pref('fz_mini','0')==='1';$('#mn').onchange=e=>{setPref('fz_mini',e.target.checked?'1':'0');$('#side').classList.toggle('mini',e.target.checked)};
 $('#f2').onsubmit=async e=>{e.preventDefault();try{await post('password',Object.fromEntries(new FormData(e.target)));toast('Password diubah');e.target.reset()}catch(x){toast(x.message)}};
 view.querySelectorAll('tr[data-id] button').forEach(b=>b.onclick=async()=>{const tr=b.closest('tr'),o={id:+tr.dataset.id};tr.querySelectorAll('input').forEach(i=>o[i.dataset.k]=+i.value);try{await post('set_save',o);toast('Himpunan fuzzy diperbarui')}catch(x){toast(x.message)}});
};

/* ===== util tambahan: PDF, detail, notifikasi, pencarian global, shortcut, health ===== */
const pdfOut=(title,rows,name,extra)=>{const J=window.jspdf;if(!J||!J.jsPDF){toast('Library PDF belum termuat, memakai dialog cetak');return window.print()}
 const d=new J.jsPDF();d.setFontSize(13);d.text(title,14,16);d.autoTable({head:[rows[0]],body:rows.slice(1),startY:22,styles:{fontSize:8}});
 if(extra&&extra.length)d.autoTable({head:[['Rule','Aturan']],body:extra,startY:d.lastAutoTable.finalY+10,styles:{fontSize:8}});d.save(name)};
const detailDlg=async c=>{if(!c)return;try{const r=await post('simulate',{IPK:c.ipk,TEKNIS:c.tech_score,MICRO:c.micro_score,SKS:c.sks});
 const d=dlg(`<h3>${esc(c.name)} <small class="muted">${esc(c.nim)}</small></h3><div class="num" style="font-size:34px;color:var(--em)">${r.crisp.toFixed(2)}</div>${badge(r.label)}<h4 style="margin:12px 0 4px">Fuzzifikasi</h4>${Object.entries(r.fuzzification).map(([k,o])=>`<div><b>${k}</b>: ${Object.entries(o).map(([l,v])=>`μ ${l} = ${v.toFixed(2)}`).join(' · ')}</div>`).join('')}<h4 style="margin:12px 0 4px">Rule aktif</h4>${r.rules.filter(x=>x.strength>0).map(x=>`<div>${x.code} → ${x.output} (α = ${x.strength.toFixed(2)}, z = ${x.z.toFixed(2)})</div>`).join('')||'—'}<div class="muted" style="margin-top:6px">z* = Σα·z ÷ Σα = ${r.sum_az} ÷ ${r.sum_a}</div><div class="row" style="margin-top:14px"><button class="ghost" id="cx">Tutup</button></div>`,'wide');$('#cx').onclick=()=>d.close()}catch(e){toast(e.message)}};
$('#bell').onclick=()=>{const n=$('#np');n.hidden=!n.hidden;if(!n.hidden){n.innerHTML=NOTES.length?NOTES.map(x=>`<div>${esc(x.m)}<br><small>${x.t.toLocaleTimeString('id-ID')}</small></div>`).join(''):'<small>Belum ada notifikasi.</small>';$('#bc').hidden=true;$('#bc').textContent='0'}};
$('#q').addEventListener('input',debounce(async e=>{const v=e.target.value.trim().toLowerCase(),box=$('#sr');if(!v){box.hidden=true;return}
 try{const {ranking}=await api('ranking');const r=ranking.filter(c=>(c.name+c.nim).toLowerCase().includes(v)).slice(0,6);box.innerHTML=r.map(c=>`<div class="sri" data-id="${c.id}"><b>${esc(c.name)}</b> <small class="muted">${esc(c.nim)} · #${c.rank} · ${c.crisp.toFixed(2)}</small></div>`).join('')||'<small class="muted">Tidak ditemukan</small>';box.hidden=false}catch(x){}},250));
$('#sr').onclick=e=>{const r=e.target.closest('.sri');if(!r)return;$('#sr').hidden=true;$('#q').value='';sel=+r.dataset.id;if((location.hash||'#dashboard')==='#dashboard')pages.dashboard();else location.hash='#dashboard'};
document.addEventListener('click',e=>{if(!e.target.closest('.search'))$('#sr').hidden=true;if(!e.target.closest('.bellw'))$('#np').hidden=true});
addEventListener('keydown',e=>{if(e.altKey&&/^[1-7]$/.test(e.key)){e.preventDefault();location.hash='#'+['dashboard','pool','play','rules','rank','report','settings'][e.key-1]}if(e.key==='Escape'){$('#sr').hidden=true;$('#np').hidden=true}});
api('health').then(h=>{$('#st-db').textContent=h.db?'connected':'error';$('#st-en').textContent=h.engine?`ready · ${h.rules} rule`:'tidak ada rule'}).catch(()=>{$('#st-db').textContent='error';$('#st-db').style.color='#C2574B'});

/* ===== FUZZY QUEST: perhitungan Tsukamoto sebagai game 6 level. Semua soal dibuat dari hasil simulate (PHP). ===== */
function makeQuest(root,{snap,rand,bands,sets}){
 const NAMES={IPK:'IPK',TEKNIS:'Tes Teknis',MICRO:'Microteaching',SKS:'Beban SKS'};
 const STEPS=[['Fuzzifikasi','sigma'],['Evaluasi Rule','list-checks'],['Hitung z','git-commit-horizontal'],['Jumlah bobot','sigma'],['Defuzzifikasi','crosshair'],['Keputusan','badge-check']];
 const MAX=750;let S=null,lv=0,score=0,streak=0,tries=0,done=false,hinted=false,Q=null,fb='',guess=50,stars=0;
 const f2=n=>(+n).toFixed(2),pick=a=>a[Math.floor(Math.random()*a.length)],shuffle=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
 const osOf=l=>sets.find(s=>s.label===l),zOf=r=>{if(r.z!=null)return +r.z;const o=osOf(r.output);return o.type==='left'?+o.b-r.strength*(+o.b-+o.a):+o.a+r.strength*(+o.b-+o.a)};
 const numOpts=(ok,extra,lo=0,hi=1,d=.15)=>{const seen=new Set([f2(ok)]),o=[{t:f2(ok),ok:true}];
  for(const v of [...extra,ok+d,ok-d,ok+2*d,ok-1.7*d,(lo+hi)/2,lo+(hi-lo)*.25,lo+(hi-lo)*.75]){const c=Math.max(lo,Math.min(hi,v));if(!seen.has(f2(c))){seen.add(f2(c));o.push({t:f2(c),ok:false})}if(o.length>=4)break}
  return shuffle(o)};
 const build=()=>{tries=0;done=false;hinted=false;fb='';const r=S.r,act0=r.rules.filter(x=>x.strength>0),act=act0.length?act0:r.rules;
  if(lv===0){const all=Object.entries(r.fuzzification).flatMap(([c,o])=>Object.entries(o).map(([s,m])=>({c,s,m}))),mid=all.filter(x=>x.m>.01&&x.m<.99),q=pick(mid.length?mid:all);
   Q={kind:'mc',text:`Input ${NAMES[q.c]} = ${S.cur[q.c]}. Berapa derajat keanggotaan μ himpunan "${q.s}"?`,opts:numOpts(q.m,[]),hint:'Lihat posisi input pada kurva: di lereng naik/turun, μ = jarak ke titik batas ÷ lebar lereng.',expl:`μ ${q.s} (${NAMES[q.c]}) = ${f2(q.m)}. Fuzzifikasi mengubah nilai tegas menjadi derajat keanggotaan lewat fungsi keanggotaan.`}}
  if(lv===1){const multi=act.filter(x=>x.conds.length>=2&&new Set(x.conds.map(c=>c.mu)).size>1),ru=pick(multi.length?multi:act),mus=ru.conds.map(c=>c.mu),mn=Math.min(...mus),mx=Math.max(...mus),ok=ru.operator==='OR'?mx:mn;
   Q={kind:'mc',text:`Rule ${ru.code}: IF ${ru.conds.map(c=>`${NAMES[c.crit]} = ${c.set} (μ ${f2(c.mu)})`).join(` ${ru.operator} `)} THEN ${ru.output}. Berapa kekuatan aktivasi α?`,opts:numOpts(ok,[ru.operator==='OR'?mn:mx,mus.reduce((a,b)=>a+b,0)/mus.length,mus.reduce((a,b)=>a*b,1)]),hint:'AND mengambil nilai terkecil (MIN), OR mengambil yang terbesar (MAX).',expl:`${ru.operator==='OR'?'OR = MAX':'AND = MIN'} dari ${mus.map(f2).join(', ')} → α = ${f2(ok)}.`}}
  if(lv===2){const ru=pick(act),os=osOf(ru.output),a=+os.a,b=+os.b,ok=zOf(ru),mir=a+b-ok;
   Q={kind:'mc',text:`Rule ${ru.code} menghasilkan α = ${f2(ru.strength)} dan THEN "${ru.output}", yaitu himpunan output ${os.type==='left'?'turun':'naik'} dengan a = ${a}, b = ${b}. Berapa nilai z?`,opts:numOpts(ok,[mir,ru.strength*100,os.type==='left'?a:b],0,100,4),
    hint:os.type==='left'?`Fungsi turun: z = b − α × (b − a).`:`Fungsi naik: z = a + α × (b − a).`,expl:`z = ${os.type==='left'?`${b} − ${f2(ru.strength)} × (${b} − ${a})`:`${a} + ${f2(ru.strength)} × (${b} − ${a})`} = ${f2(ok)}. Tsukamoto membalik fungsi keanggotaan output: cari z sehingga μ(z) = α.`}}
  if(lv===3){const v=act.map(x=>x.strength),ok=v.reduce((a,b)=>a+b,0);
   Q={kind:'mc',text:`Rule aktif: ${act.map(x=>`${x.code} (α ${f2(x.strength)})`).join(', ')}. Berapa jumlah bobot Σα?`,opts:numOpts(ok,[Math.max(...v),v.reduce((a,b)=>a+b,0)/v.length,Math.min(...v)],0,Math.max(ok*2,2),.25),hint:'Jumlahkan seluruh nilai α dari rule yang aktif.',expl:`Σα = ${v.map(f2).join(' + ')} = ${f2(ok)}. Nilai ini menjadi penyebut pada rata-rata terbobot.`}}
  if(lv===4){guess=50;Q={kind:'cent',text:`Batang menunjukkan z tiap rule. Hasil akhir z* = Σ(α·z) ÷ Σα adalah rata-rata z yang dibobot α. Geser penanda ke tebakanmu, lalu tembak!`,expl:''}}
  if(lv===5){const lst=bands.map((b,i)=>`${b[0]} (${i?`${b[1]} ≤ z* < ${bands[i-1][1]}`:`z* ≥ ${b[1]}`})`).join(', ');
   Q={kind:'mc',boss:true,text:`BOSS: nilai crisp z* = ${r.crisp}. Batas kategori: ${lst}. Termasuk kategori apa?`,opts:shuffle(bands.map(b=>({t:b[0],ok:b[0]===r.label}))),hint:'Cari batas terbesar yang masih ≤ z*.',expl:`z* = ${r.crisp} masuk kategori "${r.label}". Keputusan: ${r.label}.`}}
 };
 const award=(base)=>{const p=base*(lv===5?2:1);score+=p;return p};
 const drawC=()=>{const e=S.r,act=e.rules.filter(x=>x.strength>0);
  const ds=[{type:'bar',label:'z tiap rule',data:act.map(x=>x.z),backgroundColor:act.map(x=>(COL[x.output]||'#3F6EA5')+'99'),borderColor:act.map(x=>COL[x.output]||'#3F6EA5'),borderWidth:1},
   {type:'line',label:'Tebakanmu = '+guess,data:act.map(()=>guess),borderColor:'#5B7FAE',pointRadius:0,borderWidth:2}];
  if(done)ds.push({type:'line',label:'z* = '+e.crisp,data:act.map(()=>e.crisp),borderColor:'#B8892B',borderDash:[6,4],pointRadius:0,borderWidth:2});
  mk('pq',{type:'bar',data:{labels:act.map(x=>x.code),datasets:ds},options:{animation:false,scales:{y:{min:0,max:100}},plugins:{legend:{position:'bottom'}}}})};
 const start=async rnd=>{try{S=rnd?await rand():snap();if(!S||!S.r){S=null;return toast('Tunggu hasil simulasi')}lv=0;score=0;streak=0;build();render()}catch(e){toast(e.message)}};
 const render=()=>{
  const head=`<h3><i data-lucide="gamepad-2"></i>Fuzzy Quest<span class="badge" style="margin-left:auto">Skor ${score}</span><span class="badge m">Streak ${streak}</span></h3>`;
  if(!S){root.innerHTML=head+`<p class="muted">Selesaikan 6 level sesuai urutan perhitungan Tsukamoto: Fuzzifikasi → Evaluasi Rule → Hitung z → Jumlah bobot → Defuzzifikasi → Keputusan. Soal dibuat dari input saat ini dan dicek dengan hasil hitung PHP.</p><div class="row"><button class="btn" id="qs1" style="padding:10px 18px">Mulai (input saat ini)</button><button class="ghost" id="qs2">Mulai (input acak)</button></div>`;
   root.querySelector('#qs1').onclick=()=>start(false);root.querySelector('#qs2').onclick=()=>start(true);icons();return}
  const inp=`Input: IPK ${(+S.cur.IPK).toFixed(2)} · Teknis ${S.cur.TEKNIS} · Micro ${S.cur.MICRO} · SKS ${S.cur.SKS}`;
  const st=STEPS.map((s,i)=>`<div class="qn ${i<lv||lv>=6?'done':i===lv?'on':''}"><i data-lucide="${s[1]}"></i><small>${s[0]}</small></div>`).join('<span class="qa">›</span>');
  if(lv>=6){const pc=Math.round(score/MAX*100),t=pc>=90?'Fuzzy Master':pc>=70?'Fuzzy Engineer':pc>=40?'Fuzzy Apprentice':'Fuzzy Newbie';
   root.innerHTML=head+`<div class="qs">${st}</div><div class="res panel" style="margin:12px 0"><small class="muted">Quest selesai</small><div class="big num">${score}</div><b>${t}</b><div class="bar"><i id="qb" style="width:0"></i></div><small class="muted">${pc}% dari skor sempurna · hasil akhir: ${S.r.crisp} (${S.r.label})</small></div><div class="row"><button class="btn" id="qs2" style="padding:10px 18px">Main lagi (input acak)</button><button class="ghost" id="qs1">Ulang dengan input ini</button></div>`;
   setTimeout(()=>{const b=root.querySelector('#qb');if(b)b.style.width=pc+'%'},50);
   root.querySelector('#qs1').onclick=()=>start(false);root.querySelector('#qs2').onclick=()=>start(true);icons();return}
  let body;
  if(Q.kind==='mc')body=`<p class="qt">${Q.text}</p><div class="opts">${Q.opts.map((o,i)=>`<button class="opt ${o.st||''}" data-i="${i}" ${done||o.st==='bad'?'disabled':''}>${o.t}</button>`).join('')}</div>${done||hinted?'':'<button class="ghost" id="qh" style="margin-top:10px">Petunjuk (−30 poin)</button>'}${hinted&&!done?`<div class="fb">💡 ${Q.hint}</div>`:''}`;
  else body=`<p class="qt">${Q.text}</p><div class="cv" style="height:210px"><canvas id="pq"></canvas></div><input type="range" id="qg" min="0" max="100" step="0.5" value="${guess}" ${done?'disabled':''}><div class="num">Tebakan z*: <b id="qgv">${guess}</b></div>${done?'':'<button class="btn" id="qf" style="padding:10px 20px;margin-top:8px">Tembak!</button>'}`;
  root.innerHTML=head+`<small class="muted">${inp}</small><div class="qs">${st}</div>${body}${fb?`<div class="fb">${fb}</div>`:''}${done?`<div class="row" style="margin-top:12px"><button class="btn" id="qn" style="padding:10px 20px;margin-left:0">${lv===5?'Lihat hasil akhir':'Level berikutnya'}</button></div>`:''}`;
  root.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
  const h=root.querySelector('#qh');if(h)h.onclick=()=>{hinted=true;render()};
  const n=root.querySelector('#qn');if(n)n.onclick=()=>{lv++;if(lv<6)build();else toast(`Quest selesai: ${score} poin`);render()};
  if(Q.kind==='cent'){const g=root.querySelector('#qg');g.oninput=e=>{guess=+e.target.value;root.querySelector('#qgv').textContent=guess;drawC()};const f=root.querySelector('#qf');if(f)f.onclick=fire;drawC()}
  icons();
 };
 const answer=i=>{if(done)return;const o=Q.opts[i];
  if(o.ok){const p=award((tries===0?100+Math.min(50,streak*10):50)-(hinted?30:0));streak++;o.st='good';done=true;fb=`✅ Benar! +${p} poin. ${Q.expl}`}
  else{o.st='bad';tries++;streak=0;if(tries>=2){Q.opts.forEach(x=>{if(x.ok)x.st='good'});done=true;fb=`❌ Belum tepat. ${Q.expl}`}else fb='Belum tepat, coba sekali lagi (sisa 1 kesempatan).'}
  render()};
 const fire=()=>{const e=S.r,err=Math.abs(guess-e.crisp);stars=err<=3?3:err<=8?2:err<=15?1:0;const p=award([20,50,100,150][stars]);done=true;
  fb=`${'★'.repeat(stars)}${'☆'.repeat(3-stars)} Selisih ${err.toFixed(1)} dari z* asli <b>${e.crisp}</b>. +${p} poin. z* = Σ(α·z) ÷ Σα = ${f2(e.sum_az)} ÷ ${f2(e.sum_a)}.`;streak=stars>=2?streak+1:0;render()};
 render();
}

route();
