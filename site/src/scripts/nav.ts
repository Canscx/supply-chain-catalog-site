const nav = document.querySelector<HTMLElement>(".nav");
const progress = document.querySelector<HTMLElement>("[data-nav-progress]");

if (nav || progress) {
  let ticking = false;

  const update = () => {
    if (nav) nav.setAttribute("data-scrolled", String(window.scrollY > 4));

    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }

    ticking = false;
  };

  const schedule = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("load", schedule);

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => schedule()).observe(document.body);
  }
}
