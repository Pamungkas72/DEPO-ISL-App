// Pembantu uji peramban: server statis lokal + SDK Firebase tiruan (tanpa jaringan, tanpa emulator). Data selalu fiktif.
// Playwright dicari lewat NODE_PATH; bila tidak ada, bukaPeramban() mengembalikan null dan uji peramban dilewati.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const AKAR = new URL("../../public/", import.meta.url).pathname;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".ico": "image/x-icon" };

const SDK = {
  "firebase-app.js": "export const initializeApp=()=>({});",
  "firebase-auth.js": `export const getAuth=()=>({currentUser:{uid:window.__TIRU.uid,email:window.__TIRU.email}}),connectAuthEmulator=()=>{};
export const onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(a.currentUser),0);return()=>{}};export const signOut=async()=>{};`,
  "firebase-storage.js": "export const getStorage=()=>({}),connectStorageEmulator=()=>{},ref=(s,p)=>p,uploadBytesResumable=()=>({on:(e,a,b,c)=>setTimeout(c,0),cancel(){}});",
  "firebase-functions.js": `export const getFunctions=()=>({}),connectFunctionsEmulator=()=>{};
export const httpsCallable=(f,n)=>async(d)=>{const r=await window.__fn(n,d||{});if(r&&r.__galat){const e=new Error(r.__galat);e.code='functions/'+r.__galat;throw e}window.__TIRU.col.containers=await window.__kol();window.__siar&&window.__siar();return{data:r}};`,
  "firebase-firestore.js": `export const getFirestore=()=>({}),connectFirestoreEmulator=()=>{};
export const doc=(db,...p)=>({_p:p.join('/')});
export const getDoc=async()=>({exists:()=>true,data:()=>({role:window.__TIRU.role,aktif:true,nama:window.__TIRU.nama})});
export const collection=(db,...p)=>({_c:p[0]}),where=(f,op,v)=>({f,op,v}),orderBy=()=>({}),limit=()=>({}),startAfter=()=>({});
export const query=(c,...w)=>({...c,w});
window.__langgan=window.__langgan||[];
const ubah=(v)=>Array.isArray(v)?v.map(ubah):v&&typeof v==='object'?(v.__ts?{toDate:()=>new Date(v.__ts)}:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,ubah(x)]))):v; // penanda waktu {__ts:ISO} menjadi Timestamp tiruan
const ambil=(q)=>(window.__TIRU.col[q._c]||[]).filter((d)=>(q.w||[]).every((x)=>x.op!=='in'||x.v.includes(d.data[x.f]))).map((d)=>({id:d.id,data:()=>ubah(d.data)}));
export const onSnapshot=(q,cb)=>{window.__langgan.push(()=>{const docs=ambil(q);cb({docs,docChanges:()=>docs.map((doc)=>({type:'added',doc}))})});window.__langgan[window.__langgan.length-1]();return()=>{}};
window.__siar=()=>window.__langgan.forEach((f)=>f());
export const getDocs=async()=>({docs:[],size:0});`,
};

export async function bukaPeramban() {
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch (e) { return null; }
  const server = createServer((q, r) => {
    const p = decodeURIComponent(q.url.split("?")[0].split("#")[0]), f = join(AKAR, p === "/" ? "index.html" : p);
    if (!f.startsWith(AKAR) || !existsSync(f) || statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader("content-type", MIME[extname(f)] || "application/octet-stream"); r.end(readFileSync(f));
  });
  await new Promise((s) => server.listen(0, "127.0.0.1", s));
  const peramban = await chromium.launch();
  const alamat = "http://127.0.0.1:" + server.address().port;
  // sesi: { role, uid, nama, kontainer:[{id,data}], customers:[{id,data}], fungsi:(nama,data)=>hasil, lebar, tinggi, bahasa, tema }
  async function sesi({ role = "admin", uid = "u-admin", nama = "Petugas Contoh", kontainer = [], customers = [], fungsi = async () => ({ ok: true }), lebar = 1280, tinggi = 800, bahasa = "id", tema = "gelap" } = {}) {
    const ctx = await peramban.newContext({ viewport: { width: lebar, height: tinggi }, deviceScaleFactor: 1 });
    const galat = [], panggilan = [];
    await ctx.addInitScript(([b, tm, tiru]) => { localStorage.setItem("depo-bahasa", b); localStorage.setItem("isl-tema", tm); window.__TIRU = tiru; }, [bahasa, tema, { role, uid, nama, email: uid + "@contoh.test", col: { containers: kontainer, customers } }]);
    await ctx.exposeFunction("__fn", async (n, d) => { panggilan.push([n, d]); return fungsi(n, d); });
    await ctx.exposeFunction("__kol", async () => kontainer); // daftar kontainer terkini (fungsi tiruan boleh mengubahnya)
    await ctx.route("https://www.gstatic.com/firebasejs/**", (r) => r.fulfill({ contentType: "text/javascript", body: SDK[r.request().url().split("/").pop()] || "" }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
    await ctx.route("**/__/firebase/init.json", (r) => r.fulfill({ contentType: "application/json", body: "{}" }));
    const page = await ctx.newPage();
    page.on("pageerror", (e) => galat.push("pageerror: " + e.message));
    page.on("console", (m) => { if (m.type() === "error") galat.push("console: " + m.text()); });
    await page.goto(alamat + "/app.html");
    await page.waitForSelector("#frame:not([hidden])");
    return { page, galat, panggilan, ctx };
  }
  return { sesi, tutup: async () => { await peramban.close(); server.close(); } };
}
