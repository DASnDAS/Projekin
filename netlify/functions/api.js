import {getStore} from "@netlify/blobs";
export const config={path:"/api"};
const db=()=>getStore({name:"humas",consistency:"strong"});
const KAT="Profil,Strategi,Brand,Stakeholder,SOP,Krisis,Etika,Media,Lainnya".split(",");
const HARGA={"gemini-3.5-flash-lite":[.3,2.5,.03],"gemini-3.5-flash":[1.5,9,.15]};
const gagal=(kode,m)=>{throw Object.assign(Error(m),{kode})};
const cek=(c,m)=>c||gagal("VALIDASI",m);
const str=(v,a,b)=>typeof v=="string"&&v.trim().length>=a&&v.length<=b;
const now=()=>new Date().toISOString(), uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

function awal(){
 const m=(label,ikon,instruksi,saran)=>({label,ikon,instruksi,saran:[saran]});
 return {config:{nama_rs:"RS Mitra Contoh",kota:"Banjarbaru",gaya_bahasa:"Hangat, sopan, dan mudah dipahami.",model:"gemini-3.5-flash-lite",effort:"low",thinking:false,max_tokens:4000,batas_harian:100,kurs_idr:16500},
 pengetahuan:[["Profil","Profil singkat RS"],["Strategi","Visi, misi, dan nilai RS"],["Strategi","Renstra dan target tahun berjalan"],["Stakeholder","Peta stakeholder"],["Brand","Brand and message guideline"],["SOP","SOP penanganan keluhan"],["Media","Media kit dan FAQ"],["Krisis","Crisis communication plan"],["Etika","Checklist etika dan kepatuhan"]].map(([kategori,judul],i)=>({id:"k_awal"+i,kategori,judul,isi:`[ISI: ${judul}]`,aktif:true,diperbarui:now()})),
 modes:{tanya:m("Tanya jawab","💬","Jawab singkat dan langsung, sertakan rujukan.","Apa kanal resmi pengaduan RS kita?"),
 rencana:m("Susun PR plan","🗺️","Susun rencana dengan tujuan SMART dan kerangka RACE, sertakan anggaran, jadwal, dan indikator.","Susun PR plan 3 bulan untuk layanan hemodialisis."),
 konten:m("Produksi konten","✍️","Buat draf siap pakai sesuai brand guideline dan etika promosi RS.","Buat caption Instagram tentang cuci tangan."),
 krisis:m("Krisis & isu","🚨","Nilai tingkat krisis, buat holding statement, langkah 24 jam, dan jawaban untuk media.","Ada keluhan antrean yang viral, apa responsnya?"),
 evaluasi:m("Evaluasi KPI","📊","Analisis capaian KPI terhadap target dan beri rekomendasi.","Evaluasi capaian KPI bulan terakhir.")},
 kpi:[{bulan:"2026-11",indikator:"Pengikut Instagram baru",target:200,realisasi:150,satuan:"akun",sumber:"Contoh"}]};
}
async function muat(){
 let d=await db().get("data",{type:"json"});
 if(!d){await db().setJSON("data",awal(),{onlyIfNew:true});d=await db().get("data",{type:"json"});}
 return d;
}
const simpan=d=>db().setJSON("data",d);

function cekConfig(c){
 cek(str(c.nama_rs,1,100),"Nama RS wajib, 1–100 karakter.");
 cek(str(c.kota,0,100)&&str(c.gaya_bahasa,0,500),"Kota atau gaya bahasa terlalu panjang.");
 cek(HARGA[c.model],"Model tidak dikenal.");
 cek(["low","medium","high"].includes(c.effort)&&typeof c.thinking=="boolean","Effort atau thinking tidak valid.");
 for(const [k,a,b] of [["max_tokens",1000,16000],["batas_harian",1,1000],["kurs_idr",1000,100000]])
  cek(typeof c[k]=="number"&&c[k]>=a&&c[k]<=b&&(k=="kurs_idr"||Number.isInteger(c[k])),`${k} harus ${a}–${b}.`);
}
const cekDok=x=>cek(KAT.includes(x.kategori)&&str(x.judul,1,120)&&str(x.isi,1,20000)&&typeof x.aktif=="boolean","Dokumen tidak valid: kategori, judul (1–120), isi (1–20.000).");
const cekTotal=l=>l.filter(x=>x.aktif).reduce((n,x)=>n+x.isi.length,0)>150000&&gagal("BATAS_PENGETAHUAN","Total pengetahuan aktif melebihi 150.000 karakter.");
const cekMode=m=>cek(str(m.instruksi,1,4000)&&Array.isArray(m.saran)&&m.saran.length<=5&&m.saran.every(s=>str(s,1,200)),"Instruksi 1–4.000 karakter; maksimal 5 contoh @ 200 karakter.");
const cekKpi=r=>cek(Array.isArray(r)&&r.length<=100&&r.every(k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k.bulan)&&str(k.indikator,1,120)&&Number.isFinite(k.target)&&Number.isFinite(k.realisasi)&&str(k.satuan,0,30)&&str(k.sumber,0,120)),"Baris KPI tidak valid (bulan YYYY-MM, target dan realisasi angka, maks. 100 baris).");

function samar(t){
 let n=0;
 for(const [r,g] of [[/\b\d{16}\b/g,"[NIK DISAMARKAN]"],[/(\+62|62|0)8\d{1,3}[-\s]?\d{3,4}[-\s]?\d{3,5}\b/g,"[NO HP DISAMARKAN]"],[/[\w.+-]+@[\w-]+\.[\w.]+/g,"[EMAIL DISAMARKAN]"],[/\b(no\.?\s*)?(rm|rekam\s*medis)[\s.:#-]*\d{4,}\b/gi,"[NO RM DISAMARKAN]"]])
  t=t.replace(r,()=>(n++,g));
 return [t,n];
}
function susun(d,mode,pesan,riwayat){
 const c=d.config,m=d.modes[mode];
 cek(Object.hasOwn(d.modes,mode),"Mode tidak dikenal.");
 cek(str(pesan,1,8000),"Pesan wajib diisi, maksimal 8.000 karakter.");
 let [p,n]=samar(pesan); const bersih=p;
 if(mode=="evaluasi")p+="\n\nDATA KPI:\n| Bulan | Indikator | Target | Realisasi | Satuan | Sumber |\n|---|---|---|---|---|---|\n"+d.kpi.map(k=>`| ${k.bulan} | ${k.indikator} | ${k.target} | ${k.realisasi} | ${k.satuan} | ${k.sumber} |`).join("\n");
 const h=(Array.isArray(riwayat)?riwayat:[]).slice(-10).filter(x=>x&&["user","assistant"].includes(x.role)&&str(x.content,1,30000)).map(x=>({role:x.role,content:samar(x.content)[0]}));
 while(h[0]&&h[0].role!="user")h.shift();
 const dok=d.pengetahuan.filter(x=>x.aktif).map(x=>`\n## [${x.kategori}] ${x.judul}\n${x.isi}`).join("\n")||"(Belum ada dokumen pengetahuan aktif.)";
 const a=`Kamu adalah Asisten Humas untuk ${c.nama_rs}${c.kota?" di "+c.kota:""}. Penggunamu adalah staf humas/PR rumah sakit.

ATURAN WAJIB:
1. Selalu jawab dalam Bahasa Indonesia yang baik, ringkas, dan siap pakai.
2. Dasarkan jawaban pada DOKUMEN PENGETAHUAN RS di bawah. Sebutkan judul dokumen yang kamu rujuk, contoh: (Rujukan: Renstra 2025–2029).
3. Bila informasi tidak ada di dokumen, katakan terus terang "belum ada di dokumen RS", lalu beri saran umum yang ditandai [SARAN UMUM].
4. Jangan mengarang angka, nama pejabat, tanggal, atau data RS. Gunakan placeholder seperti [NAMA DIREKTUR] bila belum diketahui.
5. Jangan meminta, menyimpan, atau menampilkan identitas pasien (nama, NIK, No. RM, diagnosis). Ingatkan pengguna bila mereka menuliskannya.
6. Patuhi kerahasiaan medis, UU Kesehatan, UU Pelindungan Data Pribadi, dan KODERSI. Jangan membuat klaim promosi berlebihan (mis. "terbaik", "pasti sembuh").
7. Semua draf untuk publik adalah DRAF yang wajib disetujui atasan/direksi sebelum terbit. Tutup draf publik dengan baris: "Status: DRAF — perlu persetujuan".
8. Kaitkan rencana dan rekomendasi dengan visi, misi, dan tujuan strategis RS.${c.gaya_bahasa?"\n9. Gaya bahasa: "+c.gaya_bahasa:""}

=== DOKUMEN PENGETAHUAN RS ===
${dok}
=== AKHIR DOKUMEN ===`;
 const system=[a,`MODE KERJA SAAT INI: ${m.label.toUpperCase()}\n${m.instruksi}`];
 const messages=[...h,{role:"user",content:p}];
 return {model:c.model,system,messages,disamarkan:n,bersih,perkiraanToken:Math.ceil((system.join("")+messages.map(x=>x.content).join("")).length/3)};
}
async function panggilGemini_(model,body){
 try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:"POST",headers:{"x-goog-api-key":process.env.GEMINI_API_KEY,"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(27000)});
  return {status:r.status,body:await r.json()};}catch{return {status:0,body:null};}
}
const tanggal=()=>new Date(Date.now()+288e5).toISOString().slice(0,10).replaceAll("-","");
async function pakaiKuota(batas){
 const k="kuota_"+tanggal();
 for(let i=0;i<8;i++){
  const o=await db().getWithMetadata(k,{type:"json"}),n=o?o.data:0;
  if(n>=batas)gagal("KUOTA_HABIS","Kuota harian sudah habis.");
  if((await db().setJSON(k,n+1,o?{onlyIfMatch:o.etag}:{onlyIfNew:true})).modified)return n+1;
 }
 gagal("VALIDASI","Server sibuk, coba lagi.");
}
async function semuaLog(){
 const {blobs}=await db().list({prefix:"log/"});
 const l=await Promise.all(blobs.map(b=>db().get(b.key,{type:"json"})));
 return l.sort((a,b)=>b.waktu.localeCompare(a.waktu));
}

const F={
 async infoAplikasi(){const d=await muat();return {versi:"2.0",namaRs:d.config.nama_rs,apiKeyTerpasang:!!process.env.GEMINI_API_KEY,model:d.config.model,kuota:{tanggal:tanggal(),terpakai:await db().get("kuota_"+tanggal(),{type:"json"})||0,batas:d.config.batas_harian}}},
 getKonfigurasi:async()=>(await muat()).config,
 async simpanKonfigurasi(patch){const d=await muat();for(const k in d.config)if(patch&&k in patch)d.config[k]=patch[k];cekConfig(d.config);await simpan(d);return d.config},
 getPengetahuan:async()=>(await muat()).pengetahuan,
 async simpanDokumen(x){const d=await muat();cekDok(x);let i=d.pengetahuan.findIndex(y=>y.id===x.id);if(x.id&&i<0)gagal("TIDAK_DITEMUKAN","Dokumen tidak ditemukan.");
  const o={id:x.id||uid("k_"),kategori:x.kategori,judul:x.judul,isi:x.isi,aktif:x.aktif,diperbarui:now()};i<0?d.pengetahuan.push(o):d.pengetahuan[i]=o;cekTotal(d.pengetahuan);await simpan(d);return o},
 async hapusDokumen(id){const d=await muat(),n=d.pengetahuan.length;d.pengetahuan=d.pengetahuan.filter(x=>x.id!==id);if(n==d.pengetahuan.length)gagal("TIDAK_DITEMUKAN","Dokumen tidak ditemukan.");await simpan(d);return {id}},
 getModes:async()=>(await muat()).modes,
 async simpanMode(k,p){const d=await muat();if(!Object.hasOwn(d.modes,k))gagal("TIDAK_DITEMUKAN","Mode tidak ditemukan.");const m={...d.modes[k],instruksi:p.instruksi,saran:p.saran};cekMode(m);d.modes[k]=m;await simpan(d);return m},
 getKpi:async()=>(await muat()).kpi,
 async simpanKpi(r){cekKpi(r);const d=await muat();d.kpi=r;await simpan(d);return r},
 async pratinjauPrompt(mode,pesan,riwayat){const {bersih,...p}=susun(await muat(),mode,pesan,riwayat);return p},
 async kirimPesan(mode,pesan,riwayat){
  const d=await muat(),c=d.config,p=susun(d,mode,pesan,riwayat);
  if(!process.env.GEMINI_API_KEY)gagal("API_KEY_KOSONG","GEMINI_API_KEY belum diatur di Netlify.");
  const terpakai=await pakaiKuota(c.batas_harian);
  const body={systemInstruction:{parts:p.system.map(text=>({text}))},contents:p.messages.map(x=>({role:x.role=="assistant"?"model":"user",parts:[{text:x.content}]})),generationConfig:{maxOutputTokens:c.max_tokens,thinkingConfig:{thinkingLevel:c.thinking?c.effort:"minimal"}}};
  const mulai=Date.now();let r=await panggilGemini_(c.model,body);
  if((r.status==429||r.status>=500)&&Date.now()-mulai<20000){await new Promise(s=>setTimeout(s,2500));r=await panggilGemini_(c.model,body);}
  if(!r.status)gagal("GALAT_JARINGAN","Tidak dapat terhubung ke Gemini atau waktu tunggu habis.");
  if(r.status!=200)gagal("GALAT_AI",`Galat dari Gemini (${r.status}). Detail: ${r.body?.error?.message||"-"}`);
  const k=r.body.candidates?.[0],stop=k?.finishReason||"SAFETY",u=r.body.usageMetadata||{};
  let jawaban=(k?.content?.parts||[]).filter(x=>x.text&&!x.thought).map(x=>x.text).join("\n").trim();
  if(["SAFETY","PROHIBITED_CONTENT","BLOCKLIST","SPII"].includes(stop))jawaban="⚠️ Permintaan ini ditolak oleh model karena alasan keamanan. Ubah rumusan permintaan, pastikan tidak memuat data pasien atau isi yang melanggar etika.";
  else if(stop=="MAX_TOKENS")jawaban=jawaban?jawaban+"\n\n_(Jawaban terpotong — minta \"lanjutkan\" atau naikkan max_tokens.)_":"⚠️ Jawaban terpotong sebelum selesai. Naikkan max_tokens di Pengaturan atau persempit permintaan.";
  const cache=u.cachedContentTokenCount||0,masuk=(u.promptTokenCount||0)-cache,keluar=(u.candidatesTokenCount||0)+(u.thoughtsTokenCount||0),h=HARGA[c.model];
  const biayaUsd=+((masuk*h[0]+keluar*h[1]+cache*h[2])/1e6).toFixed(6),biayaIdr=+(biayaUsd*c.kurs_idr).toFixed(2),logId=uid("l_");
  await db().setJSON("log/"+logId,{id:logId,waktu:now(),mode,pesan:p.bersih.slice(0,2000),jawaban:jawaban.slice(0,5000),token_masuk:masuk,token_keluar:keluar,token_tulis_cache:0,token_baca_cache:cache,biaya_usd:biayaUsd,stop_reason:stop,umpan_balik:"",catatan:""});
  return {jawaban,stopReason:stop,usage:{input_tokens:masuk,output_tokens:keluar,cache_creation_input_tokens:0,cache_read_input_tokens:cache},biayaUsd,biayaIdr,disamarkan:p.disamarkan,logId,kuota:{terpakai,batas:c.batas_harian}};
 },
 async simpanUmpanBalik(logId,nilai,catatan=""){cek(["suka","tidak"].includes(nilai)&&str(catatan,0,500),"Umpan balik tidak valid.");const l=await db().get("log/"+logId,{type:"json"});if(!l)gagal("TIDAK_DITEMUKAN","Log tidak ditemukan.");await db().setJSON("log/"+logId,{...l,umpan_balik:nilai,catatan:samar(catatan)[0]});return {logId,nilai}},
 async getLog(batas){cek(batas>=1&&batas<=500,"Batas 1–500.");const l=await semuaLog(),c=(await muat()).config,jml=k=>l.reduce((n,x)=>n+x[k],0),suka=l.filter(x=>x.umpan_balik=="suka").length,tidak=l.filter(x=>x.umpan_balik=="tidak").length,usd=jml("biaya_usd");
  return {ringkasan:{total:l.length,perMode:Object.fromEntries(["tanya","rencana","konten","krisis","evaluasi"].map(m=>[m,l.filter(x=>x.mode==m).length])),suka,tidak,kepuasanPersen:suka+tidak?Math.round(suka*100/(suka+tidak)):null,totalBiayaUsd:+usd.toFixed(6),totalBiayaIdr:Math.round(usd*c.kurs_idr),rataBiayaUsd:l.length?+(usd/l.length).toFixed(6):0,totalTokenMasuk:jml("token_masuk"),totalTokenKeluar:jml("token_keluar")},item:l.slice(0,batas)}},
 async eksporData(){return {versi:"2.0",diekspor:now(),...await muat()}},
 async imporData(x){cek(x&&x.config&&Array.isArray(x.pengetahuan)&&x.modes,"Berkas ekspor tidak valid.");const d=await muat();
  for(const k in d.config)if(k in x.config)d.config[k]=x.config[k];cekConfig(d.config);x.pengetahuan.forEach(y=>{cek(/^k_\w+$/.test(y.id),"id dokumen tidak valid.");cekDok(y)});cekTotal(x.pengetahuan);cekKpi(x.kpi);
  for(const k in d.modes){const m={...d.modes[k],instruksi:x.modes[k]?.instruksi,saran:x.modes[k]?.saran};cekMode(m);d.modes[k]=m}
  d.pengetahuan=x.pengetahuan;d.kpi=x.kpi;await simpan(d);return {jumlah:{pengetahuan:d.pengetahuan.length,kpi:d.kpi.length}}}
};
export default async req=>{
 const out=(o,status=200)=>Response.json(o,{status});
 const pw=process.env.APP_PASSWORD;
 if(!pw||req.headers.get("x-app-password")!==encodeURIComponent(pw))return out({ok:false,kode:"AKSES",error:pw?"Kata sandi salah.":"APP_PASSWORD belum diatur di Netlify."},401);
 try{const {fn,args=[]}=await req.json();cek(Object.hasOwn(F,fn),"Fungsi tidak dikenal.");return out({ok:true,data:await F[fn](...args)})}
 catch(e){return out({ok:false,kode:e.kode||"VALIDASI",error:e.message})}
};
