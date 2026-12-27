// Grafik halaman tautan customer: batang In/Out (Hari/Minggu/Bulan, bisa diketuk) dan batang lama inap. SVG dibuat lewat DOM; warna lewat kelas CSS (variabel tema).
import { t, bahasa } from "./bahasa.js";
import { h, ikon } from "./lihat-dom.js";
import { S, semua } from "./lihat-keadaan.js";
import { hitungGrafik, samaPeriode, ringkasLama } from "./lihat-logika.js";

const NS = "http://www.w3.org/2000/svg";
const sv = (tag, a = {}, ...anak) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(a)) e.setAttribute(k, v);
  for (const x of anak) e.append(x instanceof Node ? x : String(x));
  return e;
};
const W = 360, H = 130, TOP = 14;

export const opsiBin = () => ({ batasMulai: S.data.batasMulai, bhs: bahasa(), labelMinggu: (n) => t("lihat.gr.minggu", { n }) });

function svgBatang() {
  const g = S.ch, B = hitungGrafik(semua(), g, opsiBin()), n = B.length, bw = Math.min(10, W / n / 3), mx = Math.max(...B.map((b) => Math.max(b.masuk, b.keluar)), 1), tinggi = (v) => (v / mx) * H * 0.86;
  const s = sv("svg", { viewBox: `0 0 ${W} ${TOP + H + 18}`, role: "group", "aria-label": t("lihat.gr.aria"), class: "gr" });
  for (const f of [0, 0.5, 1]) s.append(sv("line", { x1: 0, x2: W, y1: TOP + H - f * H * 0.86, y2: TOP + H - f * H * 0.86, class: "gr-garis" }));
  for (const b of B) {
    const x = (b.j + 0.5) * (W / n), cw = W / n / 2;
    for (const [w, v, bx, kelas, hx] of [["m", b.masuk, x - bw - 1, "gr-m", x - cw], ["k", b.keluar, x + 1, "gr-k", x]]) {
      const per = { g, j: b.j, w, bin: b.bin }, pilih = samaPeriode(S.f.per, per);
      s.append(sv("rect", { x: bx, y: TOP + H - tinggi(v), width: bw, height: Math.max(0, tinggi(v)), rx: 2, class: kelas + (pilih ? " pilih" : "") }));
      if (n <= 8 && v) s.append(sv("text", { x: bx + bw / 2, y: TOP + H - tinggi(v) - 3, "text-anchor": "middle", class: "gr-n" }, v));
      s.append(sv("rect", { x: hx, y: 0, width: cw, height: TOP + H, class: "gr-hit", role: "button", tabindex: "0", "data-a": "bar", "data-g": g, "data-j": b.j, "data-w": w, "aria-pressed": String(pilih), "aria-label": t(w === "m" ? "lihat.gr.masuk" : "lihat.gr.keluar", { tgl: b.bin.t, n: v }) }));
    }
    s.append(sv("text", { x, y: TOP + H + 13, "text-anchor": "middle", class: "gr-l" }, n > 10 && b.j % 2 ? "" : b.bin.l));
  }
  return s;
}

export function panelKontainer() {
  const opsi = [["hari", "lihat.gr.hari"], ["minggu", "lihat.gr.mgg"], ["bulan", "lihat.gr.bln"]];
  return h("div", "pn",
    h("h4", { title: t("lihat.gr.petunjuk") },
      h("span", "ttl", t("lihat.gr.judul"), h("span", "io in", ikon("ain"), "In"), h("span", "io out", ikon("aout"), "Out")),
      h("span", { class: "seg s sm", role: "group", "aria-label": t("lihat.gr.rentang") }, opsi.map(([v, k]) => h("button", { type: "button", "data-a": "ch", "data-v": v, "aria-pressed": String(S.ch === v) }, t(k))))),
    h("div", "cw", svgBatang()));
}

export function panelLama() {
  const batas = S.data.batasHari, R = ringkasLama(semua(), batas), mx = Math.max(...R.map((x) => x[1]), 1), kelas = { a: "ok", b: "c1", c: "wn" };
  return h("div", "pn", h("h4", "", t("lihat.gr.lama")),
    h("div", "hb", R.map(([k, n]) => h("button", { type: "button", "data-a": "lm", "data-v": k, class: S.f.lm === k ? "on" : "", "aria-pressed": String(S.f.lm === k) },
      h("span", "", t("lihat.lama." + k, { n: batas })), h("span", "tr", h("i", { class: "bg-" + kelas[k], "data-lebar": String(Math.round((n / mx) * 100)) })), h("b", "", String(n))))),
    h("p", "sub lh-petunjuk", t("lihat.gr.petunjuk")));
}

// Lebar batang lama inap lewat CSS custom property per elemen (tanpa atribut style di HTML statis).
export function terapkanLebar(akar) {
  akar.querySelectorAll("[data-lebar]").forEach((i) => i.style.setProperty("width", i.dataset.lebar + "%"));
}
export const blokGrafik = () => { const e = h("div", "charts", panelKontainer(), panelLama()); terapkanLebar(e); return e; };
