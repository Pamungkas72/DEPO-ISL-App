// Ikon mata tampil/sembunyikan kata sandi (sama dengan ISL HUB supaya kartu login tidak berubah saat pindah chip).
import { t } from "./bahasa.js";
const MATA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const CORET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.9 17.9A10.6 10.6 0 0 1 12 19C5.6 19 2 12 2 12a18 18 0 0 1 5.1-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
export function pasangMataSandi(id) {
  const inp = document.getElementById(id); if (!inp) return;
  const wrap = document.createElement("div"); wrap.className = "pw"; inp.replaceWith(wrap);
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "pw-mata";
  const set = (tampil) => {
    inp.type = tampil ? "text" : "password"; btn.classList.toggle("on", tampil); btn.setAttribute("aria-pressed", String(tampil));
    btn.setAttribute("aria-label", t(tampil ? "masuk.sembunyi" : "masuk.tampil")); btn.innerHTML = tampil ? CORET : MATA;
  };
  set(false); document.addEventListener("bahasa-berubah", () => set(inp.type === "text"));
  btn.addEventListener("click", () => { set(inp.type === "password"); inp.focus(); });
  wrap.append(inp, btn);
}
