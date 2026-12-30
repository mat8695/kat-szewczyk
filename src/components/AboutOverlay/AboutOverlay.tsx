"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { SHARP_EASE } from "@/lib/easing";
import { splitParagraphs } from "@/lib/paragraphs";
import Arrow from "@/components/Arrow";
import PlusIcon from "@/components/PlusIcon/PlusIcon";
import HeartLogo from "@/components/HeartLogo/HeartLogo";
import styles from "./AboutOverlay.module.css";

/** From the About me document in Sanity. */
export interface AboutMe {
  text?: string;
  textMobile?: string;
}

interface AboutOverlayProps {
  about: AboutMe | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function AboutOverlay({ about, isOpen, onClose }: AboutOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    let tween: gsap.core.Tween;

    if (isOpen) {
      // Make visible before the slide-up begins
      gsap.set(overlay, { opacity: 1, visibility: "visible", pointerEvents: "auto" });
      tween = gsap.to(overlay, { y: 0, duration: 0.7, ease: SHARP_EASE });
    } else {
      tween = gsap.to(overlay, {
        y: "100%",
        duration: 0.6,
        ease: SHARP_EASE,
        onComplete() {
          // Restore CSS-hidden state after slide-down finishes
          gsap.set(overlay, { opacity: 0, visibility: "hidden", pointerEvents: "none" });
        },
      });
    }

    return () => {
      tween.kill();
    };
  }, [isOpen]);

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="About Kat"
      aria-hidden={!isOpen}
    >
      <div className={styles.logo}>
        <HeartLogo />
      </div>

      <img
        src="/kat-photo.png"
        alt="Kat Szewczyk"
        className={styles.photo}
      />

      <div className={styles.arrowRow}>
        <Arrow
          onClick={onClose}
          ariaLabel="Close about panel"
          size={68}
          className={styles.closeButton}
        />
      </div>

      <div className={styles.scrollArea}>
        <div className={styles.text}>
          {splitParagraphs(about?.text).map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>

      {/* Mobile has its own layout and, optionally, its own text. */}
      <div className={styles.mobile}>
        <div className={styles.mobileHeader}>
          <h2 className={styles.mobileTitle}>about me</h2>
          <button
            type="button"
            className={styles.mobileClose}
            onClick={onClose}
            aria-label="Close about panel"
          >
            <PlusIcon size={33} open />
          </button>
        </div>
        <div className={styles.mobileText}>
          {splitParagraphs(about?.textMobile || about?.text).map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
