"use client";

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { CaptionCard } from "./CaptionCard";
import type { SanityProject } from "./types";
import styles from "./ProjectStack.module.css";

// Horizontal travel, in px, that counts as a swipe.
const SWIPE_DISTANCE = 40;

// Mobile homepage: one project in front with its neighbours peeking out on
// both sides. Swipe, or tap a neighbour, to bring another one forward.
export function ProjectStack({ projects }: { projects: SanityProject[] }) {
  const [active, setActive] = useState(0);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);
  const count = projects.length;

  const position = (index: number) => {
    const offset = (index - active + count) % count;
    if (offset === 0) return "front";
    if (offset === 1) return "right";
    if (offset === count - 1) return "left";
    return "hidden";
  };

  const handlePointerDown = (e: PointerEvent) => {
    startRef.current = { x: e.clientX, y: e.clientY };
    swipedRef.current = false;
  };

  const handlePointerUp = (e: PointerEvent) => {
    const start = startRef.current;
    startRef.current = null;
    if (!start || count < 2) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy)) return;
    swipedRef.current = true;
    setActive((i) => (i + (dx < 0 ? 1 : -1) + count) % count);
  };

  // Only a plain tap on the front card may follow its link.
  const handleClick = (e: MouseEvent, index: number) => {
    if (!swipedRef.current && index === active) return;
    e.preventDefault();
    e.stopPropagation();
    if (!swipedRef.current) setActive(index);
    swipedRef.current = false;
  };

  if (!count) return null;

  return (
    <div
      className={styles.stack}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => (startRef.current = null)}
      onDragStart={(e) => e.preventDefault()}
    >
      {projects.map((project, index) => (
        <div
          key={project.slug}
          className={styles.item}
          data-position={position(index)}
          onClickCapture={(e) => handleClick(e, index)}
          onFocus={(e) => {
            if (e.target.matches(":focus-visible")) setActive(index);
          }}
        >
          <CaptionCard project={project} />
        </div>
      ))}
    </div>
  );
}
