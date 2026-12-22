// Ekspor .xlsx (OOXML minimal, tanpa pustaka) dan CSV. Tanpa teks UI: judul/nama lembar datang dari pemanggil (kamus).
import { buatZip } from "./zip.js";

const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const NS_REL = "http://schemas.openxmlformats.org/package/2006/relationships";
const enc = new TextEncoder();
const MAKS_TEKS = 32767; // batas sel Excel

const esc = (s) => String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF\r]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const huruf = (i) => { let s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };

/** 'YYYY-MM-DD' (atau Date) → nomor seri tanggal Excel; null bila tidak sah. */
export function serialTanggal(v) {
  let y, m, d;
  if (v instanceof Date) { if (isNaN(v)) return null; [y, m, d] = [v.getFullYear(), v.getMonth() + 1, v.getDate()]; }
  else { const r = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(v ?? "")); if (!r) return null; [y, m, d] = [+r[1], +r[2], +r[3]]; }
  const t = Date.UTC(y, m - 1, d), c = new Date(t);
  if (c.getUTCFullYear() !== y || c.getUTCMonth() !== m - 1 || c.getUTCDate() !== d) return null;
  return Math.round((t - Date.UTC(1899, 11, 30)) / 86400000);
}

// Registri gaya sel: font 0 biasa, 1 tebal, 2 merah tua; fill 0 kosong (1 wajib gray125), 2 header, 3 zebra, 4 kuning, 5 merah; border 1 garis atas (pemisah kelompok), 2 garis bawah (header), 3 kotak tipis.
class Gaya {
  constructor() { this.xf = []; this.peta = new Map(); this.warna = []; this.dapat({}); }
  // warna isi bebas (ARGB) di luar palet bawaan
  isi(c) { let i = this.warna.indexOf(c); if (i < 0) i = this.warna.push(c) - 1; return 6 + i; }
  dapat({ fmt = 0, font = 0, fill = 0, border = 0 }) {
    const k = [fmt, font, fill, border].join();
    if (!this.peta.has(k)) { this.peta.set(k, this.xf.length); this.xf.push({ fmt, font, fill, border }); }
    return this.peta.get(k);
  }
  xml() {
    const xf = this.xf.map((x) => `<xf numFmtId="${x.fmt}" fontId="${x.font}" fillId="${x.fill}" borderId="${x.border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>`).join("");
    const isi = (c) => `<patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill>`;
    const sisi = (n, w) => `<${n} style="${w}"><color rgb="FF808080"/></${n}>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${NS}">`
      + `<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="d\\-mmm\\-yy"/></numFmts>`
      + `<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/></font></fonts>`
      + `<fills count="${6 + this.warna.length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill>${isi("FFD9E1F2")}</fill><fill>${isi("FFF3F5F8")}</fill><fill>${isi("FFFFF2CC")}</fill><fill>${isi("FFFFC7CE")}</fill>${this.warna.map((c) => `<fill>${isi(c)}</fill>`).join("")}</fills>`
      + `<borders count="4"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/>${sisi("top", "medium")}<bottom/><diagonal/></border><border><left/><right/><top/>${sisi("bottom", "thin")}<diagonal/></border><border>${["left", "right", "top", "bottom"].map((n) => sisi(n, "thin")).join("")}<diagonal/></border></borders>`
      + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
      + `<cellXfs count="${this.xf.length}">${xf}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

function sel(ref, s, tipe, v) {
  const gaya = ` s="${s}"`;
  if (tipe === "angka") {
    const n = typeof v === "number" ? v : v === "" || v == null ? NaN : Number(v);
    return Number.isFinite(n) ? `<c r="${ref}"${gaya}><v>${n}</v></c>` : `<c r="${ref}"${gaya}/>`;
  }
  if (tipe === "tanggal") { const n = serialTanggal(v); return n == null ? `<c r="${ref}"${gaya}/>` : `<c r="${ref}"${gaya}><v>${n}</v></c>`; }
  if (tipe === "jam") { const m = /^([01]?\d|2[0-3])[:.]([0-5]\d)/.exec(String(v ?? "")); return m ? `<c r="${ref}"${gaya}><v>${(+m[1] * 60 + +m[2]) / 1440}</v></c>` : `<c r="${ref}"${gaya}/>`; }
  // rumus hanya dari kode ({rumus, nilai}), tidak pernah dari isian pengguna
  if (tipe === "rumus") return v ? `<c r="${ref}"${gaya}${typeof v.nilai === "number" ? "" : ' t="str"'}><f>${esc(v.rumus)}</f><v>${esc(v.nilai)}</v></c>` : `<c r="${ref}"${gaya}/>`;
  if (v == null || v === "") return `<c r="${ref}"${gaya}/>`;
  return `<c r="${ref}"${gaya} t="inlineStr"><is><t xml:space="preserve">${esc(String(v).slice(0, MAKS_TEKS))}</t></is></c>`;
}
const teksTampil = (tipe, v) => (v == null ? "" : tipe === "tanggal" ? "dd/mm/yyyy" : String(v));
const lebarKolom = (judul, nilai, tipe) => Math.min(50, Math.max(8, ...[judul, ...nilai].map((v) => teksTampil(tipe, v).split("\n").reduce((a, b) => Math.max(a, b.length), 0))) + 2);

// beku: [jumlah kolom kiri, jumlah baris atas]; bawaan baris judul saja
function pane([kx, by] = [0, 1]) {
  const sudut = huruf(kx) + (by + 1), sisi = kx ? "bottomRight" : "bottomLeft";
  return `<pane${kx ? ` xSplit="${kx}"` : ""} ySplit="${by}" topLeftCell="${sudut}" activePane="${sisi}" state="frozen"/><selection pane="${sisi}" activeCell="${sudut}" sqref="${sudut}"/>`;
}

function lembarXml(l, gaya, pertama) {
  const kol = l.kolom;
  const gKunci = l.kelompok;
  // satu kelompok = satu blok berurutan (urutan kemunculan pertama dipertahankan)
  let baris = l.baris;
  if (gKunci) { const peta = new Map(); for (const b of baris) { const k = String(b[gKunci] ?? ""); (peta.get(k) || peta.set(k, []).get(k)).push(b); } baris = [...peta.values()].flat(); }
  const hdr = gaya.dapat({ font: 1, fill: 2, border: 2 });
  let xml = `<row r="1">${kol.map((k, i) => sel(huruf(i) + "1", k.isiJudul ? gaya.dapat({ font: 1, fill: gaya.isi(k.isiJudul), border: l.kotak ? 3 : 2 }) : hdr, "teks", k.judul)).join("")}</row>`;
  baris.forEach((b, i) => {
    const kuning = !!l.gaya?.barisKuning?.(b), awal = gKunci && i > 0 && String(b[gKunci] ?? "") !== String(baris[i - 1][gKunci] ?? "");
    const r = i + 2;
    xml += `<row r="${r}">` + kol.map((k, c) => {
      const merah = !!l.gaya?.selMerah?.(b, k.kunci);
      const fill = merah ? 5 : kuning ? 4 : k.isi ? gaya.isi(k.isi) : i % 2 && !l.kotak ? 3 : 0;
      const s = gaya.dapat({ fmt: k.fmt ?? (k.tipe === "tanggal" ? 164 : 0), font: merah ? 2 : 0, fill, border: l.kotak ? 3 : awal ? 1 : 0 });
      return sel(huruf(c) + r, s, k.tipe, b[k.kunci]);
    }).join("") + "</row>";
  });
  const akhir = huruf(kol.length - 1) + (baris.length + 1);
  const cols = kol.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k.lebar ?? lebarKolom(k.judul, baris.map((b) => b[k.kunci]), k.tipe)}" customWidth="1"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}"><dimension ref="A1:${akhir}"/>`
    + `<sheetViews><sheetView workbookViewId="0"${pertama ? ' tabSelected="1"' : ""}>${pane(l.beku)}</sheetView></sheetViews>`
    + `<sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${xml}</sheetData><autoFilter ref="A1:${akhir}"/></worksheet>`;
}

// ringkasan: {nama, baris:[[sel,...]], judulBaris?:[indeks baris judul tabel], grafik?} -> lembar bebas kolom; sel kolom pertama tebal, baris judul tebal berlatar.
// grafik: {judul, kolomKategori, barisAwal (judul tabel, 0-based), jumlah, seri:[{kolom}], jangkar:{kolom, baris, lebar, tinggi}} -> grafik garis OOXML (drawing + chart).
function ringkasanXml(r, gaya, adaGrafik) {
  const tebal = gaya.dapat({ font: 1 }), biasa = gaya.dapat({}), jdl = gaya.dapat({ font: 1, fill: 2, border: 2 }), jb = new Set(r.judulBaris || []);
  const nk = Math.max(2, ...r.baris.map((x) => x.length));
  const rows = r.baris.map((row, i) => `<row r="${i + 1}">${row.map((v, j) => sel(huruf(j) + (i + 1), jb.has(i) ? jdl : j === 0 ? tebal : biasa, typeof v === "number" ? "angka" : "teks", v)).join("")}</row>`).join("");
  const w = (j) => Math.min(50, Math.max(8, ...r.baris.map((x) => String(x[j] ?? "").length)) + 2);
  const cols = Array.from({ length: nk }, (_, j) => `<col min="${j + 1}" max="${j + 1}" width="${j === 0 ? Math.max(w(0), 22) : w(j)}" customWidth="1"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}" xmlns:r="${NS_R}"><dimension ref="A1:${huruf(nk - 1)}${Math.max(1, r.baris.length)}"/>`
    + `<sheetViews><sheetView workbookViewId="0" tabSelected="1"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${rows}</sheetData>${adaGrafik ? '<drawing r:id="rId1"/>' : ""}</worksheet>`;
}
const NS_C = "http://schemas.openxmlformats.org/drawingml/2006/chart", NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main", NS_XDR = "http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing";
const WARNA_SERI = ["1F6FD1", "C96A00", "1B7F37"];
function grafikXml(g, namaLembar) {
  const q = "'" + namaLembar.replace(/'/g, "''") + "'!", rng = (kol, a, b) => `${q}$${huruf(kol)}$${a}:$${huruf(kol)}$${b}`;
  const a = g.barisAwal + 2, b = g.barisAwal + 1 + g.jumlah; // baris data (1-based)
  const seri = g.seri.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${esc(`${q}$${huruf(s.kolom)}$${g.barisAwal + 1}`)}</c:f></c:strRef></c:tx>`
    + `<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="${WARNA_SERI[i % 3]}"/></a:solidFill><a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>`
    + `<c:cat><c:strRef><c:f>${esc(rng(g.kolomKategori, a, b))}</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>${esc(rng(s.kolom, a, b))}</c:f></c:numRef></c:val><c:smooth val="0"/></c:ser>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="${NS_C}" xmlns:a="${NS_A}" xmlns:r="${NS_R}"><c:roundedCorners val="0"/><c:chart>`
    + `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:rPr lang="id-ID" sz="1200" b="1"/><a:t>${esc(g.judul)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>`
    + `<c:plotArea><c:layout/><c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${seri}<c:marker val="1"/><c:axId val="50010"/><c:axId val="50020"/></c:lineChart>`
    + `<c:catAx><c:axId val="50010"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="50020"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`
    + `<c:valAx><c:axId val="50020"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/><c:numFmt formatCode="0" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="50010"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea>`
    + `<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
}
function gambarXml(j) {
  const t = (c, r) => `<xdr:col>${c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r}</xdr:row><xdr:rowOff>0</xdr:rowOff>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="${NS_XDR}" xmlns:a="${NS_A}"><xdr:twoCellAnchor><xdr:from>${t(j.kolom, j.baris)}</xdr:from><xdr:to>${t(j.kolom + j.lebar, j.baris + j.tinggi)}</xdr:to>`
    + `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Grafik 1"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>`
    + `<a:graphic><a:graphicData uri="${NS_C}"><c:chart xmlns:c="${NS_C}" xmlns:r="${NS_R}" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`;
}

// Nama lembar: maks 31 karakter, tanpa []:*?/\ dan unik.
function namaLembar(nama, pakai) {
  const dasar = (String(nama ?? "").replace(/[\[\]:*?/\\]/g, " ").trim().slice(0, 31)) || "Sheet";
  let n = dasar, i = 2;
  while (pakai.has(n.toLowerCase())) { const s = " " + i++; n = dasar.slice(0, 31 - s.length) + s; }
  pakai.add(n.toLowerCase());
  return n;
}

/** { lembar:[{nama, kolom:[{kunci,judul,tipe,lebar?}], baris, kelompok?, kotak?, beku?, gaya?:{barisKuning(baris), selMerah(baris,kunci)}}], ringkasan?:{nama, baris:[[sel,...]], judulBaris?, grafik?} } → Uint8Array .xlsx */
export function buatXlsx({ lembar, ringkasan }, { waktu } = {}) {
  const gaya = new Gaya(), pakai = new Set(), sheets = [];
  if (ringkasan) { const nama = namaLembar(ringkasan.nama, pakai); sheets.push({ nama, xml: ringkasanXml(ringkasan, gaya, !!ringkasan.grafik), grafik: ringkasan.grafik }); }
  lembar.forEach((l, i) => sheets.push({ nama: namaLembar(l.nama, pakai), xml: lembarXml(l, gaya, !ringkasan && i === 0) }));
  if (!sheets.length) throw Object.assign(new Error("lembar_kosong"), { kode: "lembar_kosong" });
  const n = sheets.length, hdr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const berkas = [
    ["[Content_Types].xml", `${hdr}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ringkasan && ringkasan.grafik ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>' : ""}${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${hdr}<Relationships xmlns="${NS_REL}"><Relationship Id="rId1" Type="${NS_R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${hdr}<workbook xmlns="${NS}" xmlns:r="${NS_R}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${hdr}<Relationships xmlns="${NS_REL}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS_R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${n + 1}" Type="${NS_R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", gaya.xml()],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s.xml]),
    ...(sheets[0].grafik ? [
      ["xl/worksheets/_rels/sheet1.xml.rels", `${hdr}<Relationships xmlns="${NS_REL}"><Relationship Id="rId1" Type="${NS_R}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`],
      ["xl/drawings/drawing1.xml", gambarXml(sheets[0].grafik.jangkar)],
      ["xl/drawings/_rels/drawing1.xml.rels", `${hdr}<Relationships xmlns="${NS_REL}"><Relationship Id="rId1" Type="${NS_R}/chart" Target="../charts/chart1.xml"/></Relationships>`],
      ["xl/charts/chart1.xml", grafikXml(sheets[0].grafik, sheets[0].nama)],
    ] : []),
  ];
  return buatZip(berkas.map(([nama, isi]) => ({ nama, data: enc.encode(isi) })), { waktu });
}

/** CSV UTF-8 ber-BOM, CRLF. Sel teks berawalan = + - @ (atau tab/CR) diawali ' agar tidak dibaca sebagai rumus. */
export function buatCsv(kolom, baris) {
  const sel = (k, v) => {
    if (v == null) return "";
    let s = k.tipe === "tanggal" && v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const rows = [kolom.map((k) => sel({}, k.judul)).join(","), ...baris.map((b) => kolom.map((k) => sel(k, b[k.kunci])).join(","))];
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}
