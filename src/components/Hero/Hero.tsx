"use client";

import { useRef, useSyncExternalStore } from "react";
import Button from "@/components/Button";
import Navigation from "@/components/Navigation/Navigation";
import GridAnimation from "@/components/GridAnimation/GridAnimation";
import styles from "./Hero.module.css";

const MOBILE_QUERY = "(max-width: 810px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// Desktop centers the headline over the heart. On mobile they stack:
// headline, heart, button (see the CSS).
export default function Hero() {
  const heartRef = useRef<HTMLDivElement>(null);
  const isMobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false
  );

  return (
    <section className={styles.hero}>
      <Navigation />
      <div className={styles.navSpacer} aria-hidden="true" />

      <div className={styles.heart}>
        <GridAnimation
          src="/animations/kat%20anim.json"
          wrapperRef={heartRef}
          // The file's 110 columns are too fine at phone size.
          columns={isMobile ? 62 : undefined}
          // Lit cells at full strength, so the CSS opacity is what shows.
          gain={isMobile ? 1.4 : undefined}
          className={styles.heartAnimation}
        />
      </div>

      <div className={styles.content}>
        <h1 className={styles.tagline}>
          I was looking for peace, <br />
          but I’ve realized that <br />
          moodswing are all I can get
        </h1>
        <div className={styles.action}>
          <Button href="/works">moods collection</Button>
        </div>
      </div>
    </section>
  );
}
