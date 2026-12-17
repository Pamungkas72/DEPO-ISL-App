/* Data TIRUAN seluruhnya fiktif (nama, nomor, nopol, telepon). */
const CUS=[
 {id:'c1',nama:'PT Contoh Satu',tipe:'importir',kode:'CNT1',top:'30 hari',pic:2},
 {id:'c2',nama:'PT Contoh Dua',tipe:'importir',kode:'CNT2',top:'14 hari',pic:1},
 {id:'c3',nama:'PT Contoh Tiga',tipe:'eksportir',kode:'CNT3',top:'Cash',pic:1},
 {id:'c4',nama:'PT Contoh Empat',tipe:'importir',kode:'CNT4',top:'30 hari',pic:2},
 {id:'f1',nama:'PT Forwarder Alfa',tipe:'forwarder',kode:'FWA',top:'30 hari',pic:3,importir:['c1','c2','c4']},
 {id:'f2',nama:'PT Forwarder Beta',tipe:'forwarder',kode:'FWB',top:'14 hari',pic:2,importir:['c1','c3']},
 {id:'f3',nama:'PT Forwarder Gama',tipe:'forwarder',kode:'FWG',top:'Cash',pic:1,importir:['c2']}];
const cus=id=>CUS.find(c=>c.id===id)||{nama:'-'};
const VEN=[{id:'v1',nama:'PT Trans Contoh',pengurus:'Pengurus Contoh A',n:42,pakai:'PT Forwarder Alfa'},{id:'v2',nama:'CV Angkut Contoh',pengurus:'Pengurus Contoh B',n:27,pakai:'PT Forwarder Beta'},{id:'v3',nama:'Trucking Perorangan',pengurus:'-',n:11,pakai:'PT Contoh Dua'},{id:'v4',nama:'PT Lintas Contoh',pengurus:'Pengurus Contoh C',n:19,pakai:'PT Forwarder Gama'}];
const SOP=[{id:'s1',nama:'Sopir Contoh Satu',wa:'0812-0000-0001',nopol:'B 1111 AAA',v:'v1',n:14,last:'17 Des'},{id:'s2',nama:'Sopir Contoh Dua',wa:'0812-0000-0002',nopol:'B 2222 BBB',v:'v2',n:9,last:'17 Des'},{id:'s3',nama:'Sopir Contoh Tiga',wa:'0812-0000-0003',nopol:'B 3333 CCC',v:'v1',n:21,last:'16 Des'},{id:'s4',nama:'Sopir Contoh Empat',wa:'0812-0000-0004',nopol:'F 4444 DDD',v:'v3',n:4,last:'15 Des'},{id:'s5',nama:'Sopir Contoh Lima',wa:'0812-0000-0005',nopol:'B 5555 EEE',v:'v4',n:7,last:'14 Des'}];
const STG=[ // tahap penerimaan (kolom papan)
 {id:0,id_:'Pemeriksaan krani',en:'Krani inspection',st:'menunggu_pemeriksaan'},
 {id:1,id_:'Checklist & TTD driver',en:'Checklist & driver sign',st:'checklist_terbit'},
 {id:2,id_:'Data dokumen',en:'Documents',st:'ttd_driver_diterima'},
 {id:3,id_:'Karcis & TTD',en:'Ticket & signature',st:'karcis_terbit'},
 {id:4,id_:'Siap diturunkan',en:'Ready to unload',st:'karcis_ttd_diterima'}];
// status: 0-4 = tahap penerimaan, 5 = di depo (dibongkar), 6 = sudah keluar
function mk(i,o){return Object.assign({id:'k'+i,no:'DEMU'+String(2000000+i*7919%8999999).padStart(7,'0').slice(0,7),uk:[20,40,40,20][i%4],tp:['DRY','DRY','RF','TNK','DRY'][i%5],dg:i%11===0,pemilik:['c1','c2','c3','c4'][i%4],pembawa:i%3===0?null:['f1','f2','f3'][i%3],arah:i%5===4?'export':'import',nopol:['B 1111 AAA','B 2222 BBB','B 3333 CCC','F 4444 DDD'][i%4],sopir:['s1','s2','s3','s4'][i%4],lok:'ABCDEF'[(i*5)%6]+'-'+String(1+(i*7)%12).padStart(2,'0')+'-'+(1+i%3),dmg:i%7===0?['D','S']:[],foto:6+i%3,hari:0},o)}
const CT=[];
for(let i=1;i<=64;i++){let st=i<=3?0:i<=6?1:i<=8?2:i<=10?3:i<=12?4:i<=54?5:6;CT.push(mk(i,{st,hari:st===5?(i*5)%46:st===6?(i%9)+2:0,tgl:st===6?'16 Des':'1x'}))}
CT.forEach(c=>{c.penanggung=c.pembawa||c.pemilik;c.masuk=c.st<5?'17 Des':(c.hari<1?'17 Des':c.hari+' hari lalu')});
CT[0].no='DEMU2000007';CT[1].no='TEMU3100412';CT[2].no='DEMU2001239';
const ctno=n=>n.slice(0,4)+' '+n.slice(4,10)+' '+n.slice(10);
const inDepo=()=>CT.filter(c=>c.st===5);
const REQ=[ // permintaan keluar
 {id:'r1',kode:'KMRTZ',cust:'f1',sumber:'portal',ct:['k20','k21','k22'],keluar:1,st:'aktif',waktu:'09:12',pic:'-'},
 {id:'r2',kode:'HBQWD',cust:'c2',sumber:'whatsapp_admin',ct:['k25','k26'],keluar:0,st:'aktif',waktu:'08:40',pic:'PIC Contoh'},
 {id:'r3',kode:'PXLNS',cust:'f2',sumber:'portal',ct:['k30'],keluar:0,st:'aktif',waktu:'07:55',pic:'-'},
 {id:'r4',kode:'TGRVC',cust:'c3',sumber:'portal',ct:['k33','k34'],keluar:2,st:'selesai',waktu:'Kemarin',pic:'-'},
 {id:'r5',kode:'WSFJK',cust:'f1',sumber:'portal',ct:['k40'],keluar:0,st:'dibatalkan',waktu:'Kemarin',pic:'-'}];
const KEG=[
 {no:'BK-261217-0014',kg:'Stripping container to truck',ct:'DEMU2000771',cust:'f1',ttd:[1,1,0],st:'ttd_belum',waktu:'11:20'},
 {no:'BK-261217-0013',kg:'Plugging reefer',ct:'DEMU2000015',cust:'c3',ttd:[1,1,1],st:'lengkap',waktu:'10:05'},
 {no:'BK-261217-0012',kg:'Depo shifting',ct:'DEMU2000126',cust:'c1',ttd:[1,1,1],st:'lengkap',waktu:'09:48'},
 {no:'BK-261216-0031',kg:'Behandle / rework',ct:'DEMU2000899',cust:'f2',ttd:[1,0,0],st:'ttd_belum',waktu:'Kemarin'},
 {no:'BK-261216-0030',kg:'LOLO full',ct:'DEMU2000342',cust:'c2',ttd:[1,1,1],st:'lengkap',waktu:'Kemarin'}];
const EST=[
 {no:'ET-0098',ct:'DEMU2000556',cust:'f1',tgl:'16 Des',total:4850000,top:'30 hari',tempo:'18 Jan',st:'belum'},
 {no:'ET-0097',ct:'DEMU2000118',cust:'c2',tgl:'15 Des',total:2310000,top:'14 hari',tempo:'01 Jan',st:'belum'},
 {no:'ET-0091',ct:'DEMU2000440',cust:'c3',tgl:'05 Des',total:1275000,top:'Cash',tempo:'08 Des',st:'outstanding',tanggapan:'bukti_bayar'},
 {no:'ET-0088',ct:'DEMU2000902',cust:'f2',tgl:'28 Nov',total:6120000,top:'14 hari',tempo:'15 Des',st:'outstanding'},
 {no:'ET-0085',ct:'DEMU2000067',cust:'f1',tgl:'20 Nov',total:3480000,top:'30 hari',tempo:'23 Des',st:'belum',tanggapan:'banding'},
 {no:'ET-0079',ct:'DEMU2000310',cust:'c1',tgl:'02 Nov',total:2990000,top:'30 hari',tempo:'05 Des',st:'outstanding'}];
const rp=n=>'Rp '+n.toLocaleString('id-ID');
const STAF=[
 {n:'Pemilik Contoh',r:'owner',aktif:1,absen:0},{n:'Admin Pusat Contoh',r:'admin_pusat',aktif:1,absen:0},
 {n:'Kepala Depo Contoh',r:'head',aktif:1,absen:1,jam:'08:52'},{n:'Admin Depo Satu',r:'admin',aktif:1,absen:1,jam:'08:55'},{n:'Admin Depo Dua',r:'admin',aktif:1,absen:1,jam:'20:58'},
 {n:'Krani Contoh Satu',r:'krani',aktif:1,absen:1,jam:'08:57'},{n:'Krani Contoh Dua',r:'krani',aktif:1,absen:1,jam:'20:55'},{n:'Krani Contoh Tiga',r:'krani',aktif:0,absen:0}];
const AJU=[
 {id:'a1',jenis:'Foto kontainer',target:'DEMU2000771 / foto 4',alasan:'Foto terunggah dua kali, buram',oleh:'Admin Depo Satu',st:'menunggu',waktu:'17 Des 09:30'},
 {id:'a2',jenis:'Kontainer salah input',target:'DEMU2001239',alasan:'Nomor salah ketik, belum ada foto',oleh:'Krani Contoh Satu',st:'menunggu',waktu:'17 Des 08:10'},
 {id:'a3',jenis:'Akun',target:'Krani Contoh Tiga',alasan:'Pegawai berhenti bekerja',oleh:'Kepala Depo Contoh',st:'disetujui',waktu:'15 Des'}];
const AKT=[
 ['Krani Contoh Satu','mengunci checklist','CK-261217-0021','DEMU2000007','09:42'],
 ['Admin Depo Satu','menerbitkan karcis','KB-261217-0018','TEMU3100412','09:31'],
 ['Krani Contoh Dua','memproses gate-out','permintaan KMRTZ','DEMU2000211','09:12'],
 ['Admin Depo Dua','menandai TTD driver diterima','CK-261217-0019','DEMU2000066','08:58'],
 ['Kepala Depo Contoh','menyetujui izin darurat karcis','KB-261217-0016','DEMU2000133','08:20']];
