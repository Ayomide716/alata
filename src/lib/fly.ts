"use client";

/**
 * "Fly to cart": a copy of the meal photo arcs from where it was added into
 * the cart, so customers see where their food went. Purely decorative.
 */
export function flyToCart(from: Element | null, imageUrl: string | null) {
  if (!from || !imageUrl) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const start = from.getBoundingClientRect();
  if (!start.width) return;

  // Wait two frames: the cart bar may only appear after this first add.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const targets = [...document.querySelectorAll<HTMLElement>("[data-cart-target]")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
      });
      const target = targets[targets.length - 1];
      if (!target) return;
      const end = target.getBoundingClientRect();

      const size = Math.min(96, Math.max(56, start.width * 0.6));
      const ghost = document.createElement("img");
      ghost.src = imageUrl;
      ghost.alt = "";
      Object.assign(ghost.style, {
        position: "fixed",
        left: `${start.left + start.width / 2 - size / 2}px`,
        top: `${start.top + start.height / 2 - size / 2}px`,
        width: `${size}px`,
        height: `${size}px`,
        objectFit: "cover",
        borderRadius: "999px",
        zIndex: "100",
        pointerEvents: "none",
        boxShadow: "0 12px 30px -8px rgb(7 26 21 / 0.5)",
        border: "3px solid #fbfaf6",
      });
      document.body.appendChild(ghost);

      const dx = end.left + end.width / 2 - (start.left + start.width / 2);
      const dy = end.top + end.height / 2 - (start.top + start.height / 2);
      const lift = Math.min(160, Math.abs(dy) * 0.35 + 60);

      const anim = ghost.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(0.8)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0.6 },
        ],
        { duration: 750, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
      );
      anim.onfinish = () => {
        ghost.remove();
        target.classList.remove("animate-bump");
        void target.offsetWidth; // restart the bump animation
        target.classList.add("animate-bump");
      };
    }),
  );
}
