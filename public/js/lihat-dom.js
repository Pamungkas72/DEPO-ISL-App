// Pembantu DOM halaman tautan customer: semua teks lewat textContent (tanpa innerHTML), ikon dari daftar tetap.
const NS = "http://www.w3.org/2000/svg";
// Ikon: daftar bentuk [tag, ...atribut]; sama dengan prototipe.
const IKON = {
  ain: [["p", "M12 3v12M7 10l5 5 5-5M5 20h14"]],
  aout: [["p", "M12 16V4M7 9l5-5 5 5M5 20h14"]],
  sun: [["c", 12, 12, 4], ["p", "M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"]],
  moon: [["p", "M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"]],
  dn: [["p", "M6 9l6 6 6-6"]],
  cam: [["p", "M4 8h3l2-3h6l2 3h3v11H4z"], ["c", 12, 13, 3.5]],
  doc: [["p", "M6 3h8l4 4v14H6z"], ["p", "M14 3v4h4M9 13h6M9 17h6"]],
  fil: [["p", "M4 5h16l-6 8v6l-4-2v-4z"]],
  dl: [["p", "M12 4v11M7 11l5 5 5-5M5 20h14"]],
  x: [["p", "M6 6l12 12M18 6L6 18"]],
  al: [["p", "M12 4l9 16H3zM12 10v4M12 17v.5"]],
  se: [["c", 11, 11, 6], ["p", "M16 16l4 4"]],
  ok: [["p", "M5 12l5 5 9-10"]],
  pr: [["p", "M15 6l-6 6 6 6"]],
  nx: [["p", "M9 6l6 6-6 6"]],
  zm: [["c", 11, 11, 6], ["p", "M16 16l4 4M11 8v6M8 11h6"]],
  lk: [["p", "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"]],
};
export function ikon(nama, kelas = "") {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", ("ic " + kelas).trim());
  for (const [tag, ...a] of IKON[nama] || []) {
    const e = document.createElementNS(NS, tag === "p" ? "path" : "circle");
    if (tag === "p") e.setAttribute("d", a[0]); else { e.setAttribute("cx", a[0]); e.setAttribute("cy", a[1]); e.setAttribute("r", a[2]); }
    s.append(e);
  }
  return s;
}
// h("div", "kelas", anak...) atau h("button", {class, type, "data-a": ...}, anak...). Anak: Node, string/angka, atau null.
export function h(tag, atribut, ...anak) {
  const e = document.createElement(tag);
  if (typeof atribut === "string") { if (atribut) e.className = atribut; }
  else if (atribut) for (const [k, v] of Object.entries(atribut)) { if (v === false || v == null) continue; if (k === "class") e.className = v; else e.setAttribute(k, v === true ? "" : v); }
  for (const a of anak.flat(Infinity)) if (a != null && a !== false) e.append(a instanceof Node ? a : String(a));
  return e;
}
export const tampil = (el, ya) => el.classList.toggle("hidden", !ya);
export const kosongkan = (el) => { el.replaceChildren(); return el; };
// Tombol dengan data-a (aksi) untuk delegasi klik di lihat.js.
export const tombol = (aksi, atribut, ...anak) => h("button", { type: "button", "data-a": aksi, ...(typeof atribut === "string" ? { class: atribut } : atribut) }, ...anak);
export function picuUnduh(url, nama) {
  const a = document.createElement("a");
  a.href = url; a.rel = "noopener noreferrer"; if (nama) a.download = nama;
  document.body.append(a); a.click(); a.remove();
}
export function unduhBlob(data, tipe, nama) {
  const u = URL.createObjectURL(new Blob([data], { type: tipe }));
  picuUnduh(u, nama); setTimeout(() => URL.revokeObjectURL(u), 15000);
}
// Simpan isian dan fokus dialog yang sedang terbuka sebelum isinya digambar ulang; panggil hasilnya setelah isi baru dipasang (isian tidak hilang saat rincian selesai dimuat).
export function simpanIsian(akar) {
  const kunci = (e) => ((e.closest("form") || {}).dataset?.f || "") + ":" + (e.name || (e.dataset && e.dataset.d) || "");
  const medan = () => [...akar.querySelectorAll("input,textarea,select")].filter((e) => kunci(e).slice(-1) !== ":" && !["checkbox", "radio", "button", "submit"].includes(e.type));
  const nilai = new Map(medan().map((e) => [kunci(e), e.value])), a = document.activeElement;
  const fokus = a && akar.contains(a) && nilai.has(kunci(a)) ? { k: kunci(a), s: a.selectionStart, e: a.selectionEnd } : null;
  return () => {
    for (const e of medan()) { const v = nilai.get(kunci(e)); if (v !== undefined && e.value !== v) e.value = v; }
    const e = fokus && medan().find((x) => kunci(x) === fokus.k);
    if (e) { e.focus({ preventScroll: true }); try { if (fokus.s != null) e.setSelectionRange(fokus.s, fokus.e); } catch (x) { /* tipe tanpa seleksi */ } }
  };
}
