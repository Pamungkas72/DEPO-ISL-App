// Tanda versi di pojok kanan atas. Baris data di bawah ditimpa workflow deploy (deploy-firebase.yml); di komputer lokal tetap "lokal".
window.DEPO_VERSI = { pr: "", sha: "lokal", waktu: "" };
(function () {
  function pasang() {
    var v = window.DEPO_VERSI, el = document.createElement("div");
    el.className = "depo-versi";
    el.textContent = v.sha === "lokal" ? "lokal" : [v.pr ? "PR #" + v.pr : "", v.sha, v.waktu].filter(Boolean).join(" · ");
    document.body.appendChild(el);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasang);
  else pasang();
})();
