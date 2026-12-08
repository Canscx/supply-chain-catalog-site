const canvas = document.querySelector<HTMLCanvasElement>("[data-background-dots], [data-prototype-dots]");
const hero = canvas?.closest<HTMLElement>(".hero");

if (canvas && hero) {
  const context = canvas.getContext("2d", { alpha: true });
  if (context) {
    const root = document.documentElement;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const easing = 0.09;
    const settleThreshold = 0.12;

    type Dot = { x: number; y: number; offsetX: number; offsetY: number };
    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;

    function styles(): CSSStyleDeclaration {
      return getComputedStyle(canvas!);
    }

    function numberVariable(name: string, fallback: number): number {
      const value = Number.parseFloat(styles().getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    }

    function pixelVariable(name: string, fallback: number): number {
      return numberVariable(name, fallback);
    }

    function color(): string {
      const computed = styles();
      const rgb = computed.getPropertyValue("--dot-rgb").trim() || "21 61 47";
      const alpha = Number.parseFloat(computed.getPropertyValue("--dot-alpha")) || 0;
      return `rgb(${rgb} / ${alpha})`;
    }

    function rebuild() {
      const bounds = hero!.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const spacing = Math.max(8, pixelVariable("--dot-gap", 24));
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context!.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      dots = [];

      const columns = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const offsetX = (width % spacing) / 2;
      const offsetY = (height % spacing) / 2;
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          dots.push({
            x: offsetX + column * spacing,
            y: offsetY + row * spacing,
            offsetX: 0,
            offsetY: 0,
          });
        }
      }
      draw(false);
    }

    function draw(animate: boolean) {
      if (document.hidden) return;
      context!.clearRect(0, 0, width, height);
      context!.fillStyle = color();

      let moving = false;
      const repelRadius = Math.max(1, pixelVariable("--dot-repel-radius", 190));
      const maxOffset = Math.max(0, pixelVariable("--dot-repel-max", 12));
      const dotSize = Math.max(0.25, pixelVariable("--dot-size", 1));
      for (const dot of dots) {
        let targetX = 0;
        let targetY = 0;

        if (pointer && finePointer.matches && !reducedMotion.matches) {
          const dx = dot.x - pointer.x;
          const dy = dot.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < repelRadius) {
            const strength = (1 - distance / repelRadius) ** 2;
            const offset = Math.min(maxOffset, strength * maxOffset);
            targetX = (dx / distance) * offset;
            targetY = (dy / distance) * offset;
          }
        }

        dot.offsetX += (targetX - dot.offsetX) * easing;
        dot.offsetY += (targetY - dot.offsetY) * easing;
        if (Math.abs(targetX - dot.offsetX) > settleThreshold || Math.abs(targetY - dot.offsetY) > settleThreshold) {
          moving = true;
        }

        context!.beginPath();
        context!.arc(dot.x + dot.offsetX, dot.y + dot.offsetY, dotSize, 0, Math.PI * 2);
        context!.fill();
      }

      if (animate && moving) {
        frame = requestAnimationFrame(() => draw(true));
      } else {
        frame = 0;
      }
    }

    function scheduleDraw() {
      if (frame || reducedMotion.matches || !finePointer.matches || document.hidden) return;
      frame = requestAnimationFrame(() => draw(true));
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !finePointer.matches || reducedMotion.matches) return;
      const bounds = hero!.getBoundingClientRect();
      pointer = event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom
        ? { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
        : null;
      scheduleDraw();
    }

    function onPointerLeave() {
      pointer = null;
      scheduleDraw();
    }

    function syncMotionPreference() {
      if (reducedMotion.matches) pointer = null;
      scheduleDraw();
    }

    const themeObserver = new MutationObserver(() => draw(false));
    themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    window.addEventListener("resize", rebuild, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerout", (event) => {
      if (event.relatedTarget === null) onPointerLeave();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        draw(false);
      }
    });
    finePointer.addEventListener("change", () => {
      pointer = null;
      draw(false);
    });
    reducedMotion.addEventListener("change", syncMotionPreference);



    if ("ResizeObserver" in window) new ResizeObserver(rebuild).observe(hero);

    rebuild();
  }
}
