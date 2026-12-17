// Latar portal pelabuhan 2,5D (sama dengan ISL HUB). Tanpa WebGL: foto diam.
const hp = matchMedia("(max-width: 760px)");
const portal = document.getElementById("portal");
if (portal) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  (async () => {
    const kanvas = document.getElementById("portal-kanvas");
    try {
      const { mulaiParallax } = await import("./portal-parallax.js");
      const ponsel = hp.matches, P = "assets/portal/";
      await mulaiParallax(kanvas, { foto: P + "foto-hd.jpg", depth: P + "depth-hd.png", kurangiGerak: reduce,
        ringan: ponsel, fokus: ponsel ? 0.42 : 0.5, amp: ponsel ? 0.02 : 0.035, giro: ponsel });
    } catch (err) {
      portal.style.background = "#0b1a30 url(assets/portal/foto-hd.jpg) center / cover no-repeat";
      kanvas.style.display = "none";
    }
    portal.classList.add("siap");
  })();
}
