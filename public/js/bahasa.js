// Bahasa tampilan (id | en). Teks UI hanya lewat kamus; elemen memakai data-i18n, data-i18n-ph, data-i18n-aria, data-i18n-title.
import { KAMUS } from "./kamus.js";
const K = "depo-bahasa";
const sah = (v) => v === "id" || v === "en";
export function bahasa() {
  try { const v = localStorage.getItem(K); if (sah(v)) return v; } catch (e) { /* abaikan */ }
  return /^en/i.test(navigator.language || "") ? "en" : "id"; // sama dengan ISL HUB
}
export function t(kunci, isi) {
  let s = (KAMUS[bahasa()] && KAMUS[bahasa()][kunci]) || KAMUS.id[kunci] || kunci;
  if (isi) for (const k of Object.keys(isi)) s = s.replace("{" + k + "}", isi[k]);
  return s;
}
export function terapkan(akar = document) {
  document.documentElement.lang = bahasa();
  akar.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  akar.querySelectorAll("[data-i18n-ph]").forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
  akar.querySelectorAll("[data-i18n-aria]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.i18nAria)); });
  akar.querySelectorAll("[data-judul]").forEach(() => { document.title = t(document.body.dataset.judul); });
  document.querySelectorAll("[data-bahasa]").forEach((b) => b.classList.toggle("is-pilih", b.dataset.bahasa === bahasa()));
}
export function setBahasa(v) {
  if (!sah(v)) return;
  try { localStorage.setItem(K, v); } catch (e) { /* abaikan */ }
  terapkan();
  document.dispatchEvent(new CustomEvent("bahasa-berubah"));
}
export function pasangSakelar() {
  document.querySelectorAll("[data-bahasa]").forEach((b) => b.addEventListener("click", () => setBahasa(b.dataset.bahasa)));
}
