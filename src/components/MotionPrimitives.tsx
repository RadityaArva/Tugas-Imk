import React, { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Top 2px scroll-progress indicator driven via compositor scaleX (zero layout reflow).
 */
export function ScrollProgressLine() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 h-[2px] z-50 bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-primary-container via-primary to-secondary transition-none"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

/**
 * Multi-layer 3D spatial & scroll parallax backdrop.
 * Uses direct DOM ref transforms inside rAF for silky 60fps/120fps scroll parallax.
 */
export function ParallaxCanvas() {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const orb1Ref = useRef<HTMLDivElement | null>(null);
  const orb2Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;
    let scrollY = window.scrollY;
    let mouseX = 0;
    let mouseY = 0;

    const flush = () => {
      rafId = 0;
      if (gridRef.current) {
        const gridY = -(scrollY * 0.18);
        gridRef.current.style.transform = `perspective(900px) rotateX(58deg) translate3d(${(
          mouseX * -10
        ).toFixed(1)}px, ${gridY.toFixed(1)}px, -40px)`;
      }
      if (ringRef.current) {
        const ringY = -(scrollY * 0.28);
        const rot = scrollY * 0.04;
        ringRef.current.style.transform = `translate3d(${(mouseX * 14).toFixed(1)}px, ${ringY.toFixed(
          1
        )}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }
      if (orb1Ref.current) {
        const o1x = mouseX * -24;
        const o1y = mouseY * -18 - scrollY * 0.24;
        orb1Ref.current.style.transform = `translate3d(${o1x.toFixed(1)}px, ${o1y.toFixed(1)}px, 0)`;
      }
      if (orb2Ref.current) {
        const o2x = mouseX * 26;
        const o2y = mouseY * 20 - scrollY * 0.36;
        orb2Ref.current.style.transform = `translate3d(${o2x.toFixed(1)}px, ${o2y.toFixed(1)}px, 0)`;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const onScroll = () => {
      scrollY = window.scrollY;
      schedule();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      schedule();
    };

    flush();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {/* Layer 1: Deep 3D perspective spatial grid */}
      <div
        ref={gridRef}
        className="absolute -top-24 inset-x-0 h-[620px] opacity-[0.16] will-change-transform"
        style={{
          transformOrigin: "center top",
          backgroundImage:
            "linear-gradient(to right, rgba(249,148,110,0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(249,148,110,0.2) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          maskImage: "radial-gradient(ellipse 78% 72% at 50% 12%, black 15%, transparent 82%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 78% 72% at 50% 12%, black 15%, transparent 82%)",
        }}
      />

      {/* Layer 2: Midground subtle orbital radar rings that rotate & glide on scroll */}
      <div
        ref={ringRef}
        className="absolute top-16 right-[6%] w-[420px] h-[420px] rounded-full border border-primary-container/10 opacity-70 will-change-transform hidden md:flex items-center justify-center"
      >
        <div className="w-[290px] h-[290px] rounded-full border border-dashed border-secondary/15" />
        <div className="absolute w-[160px] h-[160px] rounded-full border border-primary-container/15" />
      </div>

      {/* Layer 3: Parallax depth ambient light orbs */}
      <div
        ref={orb1Ref}
        className="absolute -top-28 right-[8%] w-[400px] h-[400px] rounded-full blur-[110px] opacity-[0.12] bg-primary-container will-change-transform"
      />
      <div
        ref={orb2Ref}
        className="absolute top-[42%] -left-24 w-[340px] h-[340px] rounded-full blur-[120px] opacity-[0.09] bg-secondary will-change-transform"
      />
    </div>
  );
}

/**
 * Viewport-relative Scroll Parallax container.
 * Shifts smoothly in Y (and optional subtle 3D pitch) based on distance from viewport center.
 * Zero React re-renders during scroll (direct rAF transform updates).
 */
export function ScrollParallax({
  children,
  offsetPx = 22,
  tiltDeg = 0,
  className = "",
}: {
  children: React.ReactNode;
  offsetPx?: number;
  tiltDeg?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || (offsetPx === 0 && tiltDeg === 0)) return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const center = rect.top + rect.height * 0.5;
      // Normalized [-1, 1] relative to viewport center
      const norm = Math.max(-1.2, Math.min(1.2, (center - vh * 0.5) / (vh * 0.6)));
      const y = norm * offsetPx;
      const rx = tiltDeg !== 0 ? -norm * tiltDeg : 0;

      if (tiltDeg !== 0) {
        el.style.transform = `perspective(1200px) rotateX(${rx.toFixed(
          2
        )}deg) translate3d(0, ${y.toFixed(1)}px, 0)`;
      } else {
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [offsetPx, tiltDeg]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}

/**
 * Scroll-linked parallax wrapper for headers & top elements.
 */
export function ParallaxDepth({
  children,
  speed = 0.14,
  className = "",
}: {
  children: React.ReactNode;
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || speed === 0) return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = ref.current;
      if (!el) return;
      const clamped = Math.max(-36, Math.min(36, window.scrollY * -speed));
      const scale = Math.max(0.97, 1 - Math.min(0.03, window.scrollY * 0.00012));
      el.style.transform = `translate3d(0, ${clamped.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}

/**
 * Interactive 3D perspective card with subtle cursor-tracked tilt & specular highlight.
 */
export function TiltCard3D({
  children,
  className = "",
  maxTilt = 3.2,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * maxTilt * 2;
    const rx = (0.5 - py) * maxTilt * 2;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      className={`relative card-3d-stage transition-transform duration-200 ease-out ${className}`}
      style={{
        transform: tilt.active
          ? `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(
              2
            )}deg) translate3d(0, -2px, 0)`
          : "perspective(1100px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 186, 161, 0.08), transparent 70%)`,
        }}
      />
      {children}
    </div>
  );
}
