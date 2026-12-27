// Gambar denah per tipe kontainer (viewBox 222×78), statis tanpa data pengguna.
const ST = "#7b8ea3", FL = "#f4f8fc", OR = "#E07F00";
const r = (x, y, w, h, f = FL, s = ST, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" ${e}/>`;
const l = (a, b, c, d, s = ST, w = 1) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${w}"/>`;
const o = (x, y, rr, f = "#fff", s = ST) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${f}" stroke="${s}"/>`;
const deret = (a, b, langkah, f) => { let h = ""; for (let v = a; v <= b; v += langkah) h += f(v); return h; };
const sudut = (a, b, c, d) => [a, c].map((x) => [b, d].map((y) => r(x, y, 8, 8, "#fde9cc", OR)).join("")).join("");
const kotak = sudut(4, 10, 210, 64), atas = sudut(4, 12, 210, 58), ujung = sudut(58, 4, 154, 66);
const gelombang = (a, b, y1, y2) => deret(a + 7, b - 1, 7, (x) => l(x, y1, x, y2, "#dde5ee"));
const pintu = r(62, 8, 98, 64) + l(111, 8, 111, 72) + [76, 92, 130, 146].map((x) => l(x, 12, x, 68, "#b6c3d1", 2)).join("") + r(104, 36, 5, 10, ST) + r(113, 36, 5, 10, ST) + ujung;
const sisiDry = r(8, 14, 206, 54) + gelombang(8, 214, 14, 68) + r(8, 62, 206, 6, "#dfe7f0") + kotak;
const atapDry = r(8, 16, 206, 48) + deret(24, 56, 8, (y) => l(8, y, 214, y, "#dde5ee")) + atas;
const lantai = r(8, 16, 206, 48) + r(8, 16, 206, 6, "#dfe7f0") + r(8, 58, 206, 6, "#dfe7f0") + deret(20, 202, 14, (x) => r(x, 22, 3, 36, "#cfd9e4", "none")) + atas;
const depanDry = r(62, 8, 98, 64) + gelombang(62, 160, 8, 72) + ujung;
// Reefer
const rfSisi = r(8, 14, 206, 54) + [49, 90, 131, 172].map((x) => l(x, 14, x, 68, "#c4d2e1")).join("") + r(10, 20, 22, 30, "#e6eef7") + deret(26, 44, 6, (y) => l(12, y, 30, y)) + r(8, 62, 206, 6, "#dfe7f0") + kotak;
const rfAtap = r(8, 16, 206, 48) + r(16, 22, 190, 36, "none", "#c4d2e1") + l(79, 22, 79, 58, "#c4d2e1") + l(143, 22, 143, 58, "#c4d2e1") + atas;
const rfLantai = r(8, 16, 206, 48) + deret(22, 58, 6, (y) => l(14, y, 200, y, "#9fb0c3", 2)) + o(207, 22, 3) + o(207, 58, 3) + atas;
const rfDepan = r(62, 8, 98, 64) + r(70, 14, 82, 30, "#e6eef7") + o(91, 29, 12) + o(131, 29, 12) + l(79, 29, 103, 29) + l(91, 17, 91, 41) + l(119, 29, 143, 29) + l(131, 17, 131, 41) + r(70, 49, 48, 17, "#fff") + deret(54, 62, 4, (y) => l(74, y, 114, y, "#c4d2e1")) + r(124, 49, 28, 17, "#fde9cc", OR) + ujung;
const rfBlkg = r(62, 8, 98, 64) + r(68, 13, 86, 54, "none", "#c4d2e1") + l(111, 8, 111, 72, ST, 2) + [80, 96, 126, 142].map((x) => l(x, 13, x, 67, "#b6c3d1", 2)).join("") + [63, 154].map((x) => [16, 37, 58].map((y) => r(x, y, 5, 6, ST)).join("")).join("") + ujung;
// ISO tank
const rangka = r(8, 12, 206, 58, "none", ST, 'stroke-width="2"');
const tkSisi = rangka + l(8, 12, 30, 70) + l(30, 12, 8, 70) + l(192, 12, 214, 70) + l(214, 12, 192, 70) + r(20, 19, 182, 44, "#e6eef7", ST, 'rx="21"') + [58, 96, 134, 166].map((x) => l(x, 19, x, 63, "#c4d2e1")).join("") + r(52, 62, 12, 8, "#c4d2e1") + r(158, 62, 12, 8, "#c4d2e1") + r(96, 13, 30, 6, "#fde9cc", OR) + sudut(4, 8, 210, 62);
const tkAtas = r(8, 14, 206, 52, "none") + r(20, 19, 182, 42, "#e6eef7", ST, 'rx="18"') + r(30, 35, 162, 10, "#fff") + deret(40, 184, 12, (x) => l(x, 35, x, 45, "#c4d2e1")) + o(111, 40, 11, "#fde9cc", OR) + o(62, 40, 5) + o(160, 40, 5) + sudut(4, 10, 210, 60);
const tkBawah = r(8, 14, 206, 52, "none") + r(20, 20, 182, 40, "#e6eef7", ST, 'rx="18"') + r(8, 19, 206, 5, "#c4d2e1") + r(8, 56, 206, 5, "#c4d2e1") + r(52, 14, 6, 52, "#c4d2e1") + r(158, 14, 6, 52, "#c4d2e1") + o(186, 40, 8, "#fff", OR) + l(194, 40, 210, 40, OR, 3) + sudut(4, 10, 210, 60);
const bingkaiUjung = r(62, 8, 98, 64, "none", ST, 'stroke-width="2"');
const tkDepan = bingkaiUjung + l(62, 8, 82, 24) + l(160, 8, 140, 24) + l(62, 72, 82, 56) + l(160, 72, 140, 56) + o(111, 40, 29, "#e6eef7") + o(111, 40, 22, "none", "#c4d2e1") + ujung;
const tkBlkg = bingkaiUjung + o(111, 36, 26, "#e6eef7") + o(111, 36, 9, "#fff") + l(144, 8, 144, 72) + l(153, 8, 153, 72) + deret(16, 70, 9, (y) => l(144, y, 153, y)) + r(98, 56, 26, 13, "#fff", OR) + o(111, 62, 4, "none", OR) + ujung;
// Flat rack
const frSisi = r(8, 54, 206, 12, "#dfe7f0") + r(8, 12, 8, 42) + r(206, 12, 8, 42) + [40, 80, 120, 160, 190].map((x) => o(x, 52, 2.5, "none", OR)).join("") + sudut(4, 8, 210, 60);
const frDek = r(8, 16, 206, 48) + deret(28, 188, 20, (x) => o(x, 22, 2.5, "none", OR) + o(x, 58, 2.5, "none", OR)) + atas;
const frUjung = r(66, 8, 90, 56) + r(62, 62, 98, 8, "#dfe7f0") + deret(75, 147, 9, (x) => l(x, 8, x, 64, "#dde5ee")) + sudut(58, 4, 154, 64);

// Enam kotak: [sisi temuan, kunci label, gambar]
export const DENAH = {
  dry: [["kiri", "kiri", sisiDry], ["kanan", "kanan", sisiDry], ["atap", "atap", atapDry], ["lantai", "lantai", lantai], ["depan", "depan", depanDry], ["belakang", "belakang", pintu]],
  rf: [["kiri", "kiri", rfSisi], ["kanan", "kanan", rfSisi], ["atap", "atap", rfAtap], ["lantai", "lantai", rfLantai], ["depan", "depanRF", rfDepan], ["belakang", "belakang", rfBlkg]],
  tk: [["kiri", "kiri", tkSisi], ["kanan", "kanan", tkSisi], ["atap", "atas", tkAtas], ["lantai", "bawah", tkBawah], ["depan", "depan", tkDepan], ["belakang", "blkg", tkBlkg]],
  fr: [["kiri", "kiri", frSisi], ["kanan", "kanan", frSisi], ["atap", "dek", frDek], ["lantai", "bwh", lantai], ["depan", "ddepan", frUjung], ["belakang", "dblkg", frUjung]],
};
