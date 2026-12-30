"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ScrollArea.module.css";

interface ScrollAreaProps {
  children: ReactNode;
  className?: string;
  /** Which side of the text the thumb sits on. */
  side?: "left" | "right";
  /** Scrolls back to the top whenever this changes. */
  resetKey?: string;
}

// A box that scrolls once its content no longer fits, with an outlined
// thumb. The thumb is a real element because iOS ignores
// ::-webkit-scrollbar styling. Limit the height through className.
export default function ScrollArea({
  children,
  className,
  side = "right",
  resetKey,
}: ScrollAreaProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const [scrollable, setScrollable] = useState(false);

  const updateThumb = useCallback(() => {
    const box = boxRef.current;
    const thumb = thumbRef.current;
    if (!box || !thumb) return;
    const range = box.scrollHeight - box.clientHeight;
    const travel = Math.max(box.clientHeight - thumb.offsetHeight, 0);
    const progress = range > 0 ? Math.min(Math.max(box.scrollTop / range, 0), 1) : 0;
    thumb.style.transform = `translateY(${progress * travel}px)`;
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    if (!box || !content) return;

    const observer = new ResizeObserver(() => {
      setScrollable(content.offsetHeight > box.clientHeight + 1);
      updateThumb();
    });
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [updateThumb]);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = 0;
  }, [resetKey]);

  return (
    <div
      className={[styles.area, className].filter(Boolean).join(" ")}
      data-scrollable={scrollable}
      data-side={side}
    >
      <div
        className={styles.box}
        ref={boxRef}
        onScroll={updateThumb}
        tabIndex={scrollable ? 0 : undefined}
      >
        <div ref={contentRef}>{children}</div>
      </div>
      <span className={styles.thumb} ref={thumbRef} aria-hidden="true" />
    </div>
  );
}
