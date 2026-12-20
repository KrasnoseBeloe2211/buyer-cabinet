import gsap from "gsap";
import { useLayoutEffect } from "react";

function motion(setup: () => void) {
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", setup);
  return () => media.revert();
}

export function usePortalMotion(route: string, count: number) {
  useLayoutEffect(
    () =>
      motion(() => {
        const main = document.querySelector("main");
        if (!main) return;
        const intro = gsap.timeline({
          defaults: {
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        });
        function enter(selector: string, vars: gsap.TweenVars, time: number) {
          const nodes = Array.from(main!.querySelectorAll(selector));
          if (nodes.length) intro.from(nodes, { opacity: 0, ...vars }, time);
        }
        enter(
          ".heading h1,.heading .badge,.heading .action,.heading .demo",
          { y: 10, stagger: 0.045 },
          0,
        );
        enter(
          ".primary,.accountBill,.history,.document,.blank,.columns article,.summaryBox",
          { y: 18, scale: 0.985, stagger: 0.065 },
          0.04,
        );
        enter(
          ".primary img",
          { x: 28, rotation: 3, scale: 0.92, duration: 0.65 },
          0.08,
        );
        enter(".products .toolbar", { x: -12 }, 0.09);
        enter(
          ".cards article",
          {
            y: 22,
            scale: 0.97,
            stagger: { each: 0.055, grid: "auto", from: "start" },
          },
          0.07,
        );
        enter(
          ".entry,.cartRow,.catalogRow",
          { y: 12, stagger: 0.035, duration: 0.35 },
          0.12,
        );
        enter(
          ".columns form label,.columns dl>div>dd,.columns dl>div>dt",
          { x: -10, stagger: 0.027, duration: 0.34 },
          0.14,
        );
        enter(
          ".columns form button,.summaryBox button",
          { y: 8, stagger: 0.04 },
          0.22,
        );
      }),
    [route],
  );

  useLayoutEffect(
    () =>
      motion(() => {
        const badge = document.querySelector(".cartLink em");
        if (badge)
          gsap.from(badge, {
            scale: 0.45,
            y: 4,
            duration: 0.4,
            ease: "back.out(2.4)",
            clearProps: "transform",
          });
      }),
    [count],
  );

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add(
      "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
      () => {
        // Delegate so new rows and buttons also receive hover effects.
        const selector =
          ".cards article,.entry,.primary,.action,.download,.catalogRow,.cartRow,.fav,.buyIcon,nav a,.cartLink,.added,.counter button,.trash,.secondary";
        const animated = new Set<Element>();
        function hover(event: PointerEvent) {
          if (!(event.target instanceof Element)) return;
          const over = event.type === "pointerover";
          const related = event.relatedTarget;
          let node = event.target.closest(selector);
          while (node) {
            if (related instanceof Node && node.contains(related)) break;
            const card = node.matches(".cards article,.primary");
            const row = node.matches(".entry,.catalogRow,.cartRow");
            const icon = node.querySelector("svg");
            const target = card
              ? node
              : row
                ? node.querySelector(".lucide-chevron-right,i, .trash svg")
                : icon;
            if (target) {
              animated.add(target);
              gsap.to(target, {
                y: over ? (card ? -4 : row ? 0 : -2) : 0,
                x: over && row ? 3 : 0,
                scale: over && !card ? 1.12 : 1,
                rotation:
                  over && node.matches(".fav,.buyIcon,.cartLink") ? -9 : 0,
                duration: over ? 0.25 : 0.3,
                ease: "power2.out",
                overwrite: "auto",
                onComplete: () => {
                  if (!over) animated.delete(target);
                },
              });
            }
            node = node.parentElement?.closest(selector) ?? null;
          }
        }
        document.addEventListener("pointerover", hover);
        document.addEventListener("pointerout", hover);
        return () => {
          document.removeEventListener("pointerover", hover);
          document.removeEventListener("pointerout", hover);
          for (const target of animated) {
            gsap.killTweensOf(target);
            gsap.set(target, { clearProps: "transform" });
          }
          animated.clear();
        };
      },
    );
    return () => media.revert();
  }, [route]);
}
export function useRowsMotion(filter: string) {
  useLayoutEffect(
    () =>
      motion(() => {
        const rows = document.querySelectorAll("tbody tr");
        if (rows.length)
          gsap.from(rows, {
            opacity: 0,
            y: 8,
            stagger: 0.025,
            duration: 0.3,
            ease: "power2.out",
            clearProps: "opacity,transform",
          });
      }),
    [filter],
  );
}

export function usePriceMotion(sum: number) {
  useLayoutEffect(
    () =>
      motion(() => {
        const price = document.querySelector(".summaryBox b");
        if (!price) return;
        gsap.fromTo(
          price,
          { color: "#008b79", y: 3, scale: 1.04 },
          {
            color: "#182536",
            y: 0,
            scale: 1,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "color,transform",
          },
        );
      }),
    [sum],
  );
}
