export function settingsLeaves(layer: HTMLDivElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const falling = new Map<HTMLElement, Animation>();
  let frame = 0;

  function ignite(leaf: HTMLElement, x: number, y: number) {
    falling.delete(leaf);
    leaf.getAnimations().forEach((animation) => animation.cancel());
    leaf.style.left = x + "px";
    leaf.style.bottom = "auto";
    leaf.style.top = y + "px";
    leaf.style.transform = "none";
    leaf.className = "burning-leaf";
    const burn = leaf.animate(
      [
        { scale: 1, filter: "drop-shadow(0 0 3px #ff9d24)" },
        { scale: 0.84, filter: "drop-shadow(0 0 6px #ff641c)", offset: 0.45 },
        { scale: 0.2, opacity: 0, filter: "brightness(.45)" },
      ],
      { duration: 560, fill: "forwards" },
    );
    burn.onfinish = () => leaf.remove();
  }

  function checkHeat() {
    frame = 0;
    if (reduced.matches || !falling.size) return;
    const fires = Array.from(
      document.querySelectorAll(".lit-avatar"),
      (avatar) => avatar.getBoundingClientRect(),
    ).filter((r) => r.width && r.bottom > 0 && r.top < innerHeight);
    if (fires.length) {
      for (const [leaf, flight] of falling) {
        // Delayed leaves still occupy their starting point while invisible.
        if (
          Number(flight.currentTime) <= Number(flight.effect?.getTiming().delay)
        )
          continue;
        const rect = leaf.getBoundingClientRect();
        const x = rect.left + rect.width / 2,
          y = rect.top + rect.height / 2;
        for (const fire of fires) {
          const radius = fire.width / 2;
          const dx = x - fire.left - radius,
            dy = y - fire.top - radius;
          const distance = Math.hypot(dx, dy);
          if (distance > radius + rect.width * 0.35 + 7) continue;
          // Keep a click directly on the avatar from obscuring the face.
          const edge = Math.max(radius + 4, distance);
          ignite(
            leaf,
            fire.left + radius + (distance ? dx / distance : 0) * edge,
            fire.top + radius + (distance ? dy / distance : -1) * edge,
          );
          break;
        }
      }
    }
    if (falling.size) frame = requestAnimationFrame(checkHeat);
  }

  // A label can forward another click to its input for the same gesture.
  let pendingClick = false;
  function start(event: PointerEvent) {
    pendingClick = event.isPrimary && event.button === 0;
  }
  function drop(event: MouseEvent) {
    if (!pendingClick) return;
    pendingClick = false;
    if (
      !event.detail ||
      event.button !== 0 ||
      document.querySelector("dialog[open]")
    )
      return;
    const { clientWidth: width, clientHeight: height } = layer;
    const count = 1 + Math.floor(Math.random() * 4);
    const first = Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const leaf = document.createElement("span");
      const size = 28 + Math.random() * 14;
      // The sheet holds four different leaf photographs in a two-by-two grid.
      const sprite = (first + i) % 4;
      leaf.style.backgroundPosition = `${(sprite % 2) * 100}% ${Math.floor(sprite / 2) * 100}%`;
      leaf.style.width = size + "px";
      const clearance = size * 0.29 + Math.random() * 4;
      const distance = Math.max(0, height - clearance - event.clientY);
      const wind = Math.min(78, distance * 0.23);
      const spread = (i - (count - 1) / 2) * size;
      const drift = spread + (Math.random() - 0.5) * (wind + 36);
      const endX = Math.max(
        size / 2,
        Math.min(width - size / 2, event.clientX + drift),
      );
      const angle = (Math.random() - 0.5) * 0.62;
      const direction = Math.random() < 0.5 ? -1 : 1;
      const duration =
        reduced.matches || distance < 8
          ? 0
          : 490 + distance * (2 + Math.random() * 0.9);
      const delay = duration ? i * (70 + Math.random() * 45) : 0;

      // Anchor the resting position to the viewport, even after resizing.
      leaf.style.left = (endX / width) * 100 + "%";
      leaf.style.bottom = clearance + "px";
      leaf.style.transform = `rotate(${angle}rad)`;
      layer.append(leaf);
      if (duration) {
        const frequency = Math.PI * (2.5 + Math.random() * 1.6);
        const frames = Array.from({ length: 49 }, (_, step) => {
          const t = step / 48;
          const phase = t * frequency;
          const envelope = Math.sin(t * Math.PI);
          const x =
            (event.clientX - endX) * (1 - t) +
            direction * wind * envelope * Math.sin(phase);
          const y = distance * (t - 1 - 0.029 * Math.sin(4 * Math.PI * t));
          const tilt =
            angle +
            direction * (0.9 * Math.cos(phase) * envelope + 0.6 * (1 - t));
          const roll = 1 - 0.82 * envelope * Math.sin(phase) ** 2;
          return {
            opacity: Math.min(1, t * 12),
            transform: `translate(${x}px,${y}px) rotate(${tilt}rad) scaleY(${roll})`,
          };
        });
        const flight = leaf.animate(frames, {
          duration,
          delay,
          fill: "backwards",
        });
        falling.set(leaf, flight);
        flight.onfinish = () => falling.delete(leaf);
        if (!frame && document.querySelector(".lit-avatar"))
          frame = requestAnimationFrame(checkHeat);
      }
      const fade = leaf.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: delay + duration + 4000 + Math.random() * 3000,
        duration: 1500,
        easing: "ease-in-out",
        fill: "forwards",
      });
      fade.onfinish = () => leaf.remove();
    }
  }

  document.addEventListener("pointerdown", start, true);
  document.addEventListener("click", drop, true);
  return () => {
    document.removeEventListener("pointerdown", start, true);
    document.removeEventListener("click", drop, true);
    cancelAnimationFrame(frame);
    falling.clear();
    layer
      .getAnimations({ subtree: true })
      .forEach((animation) => animation.cancel());
    layer.replaceChildren();
  };
}
