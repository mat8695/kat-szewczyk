"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Arrow from "@/components/Arrow";
import LanguageSwitch, { type Language } from "@/components/LanguageSwitch/LanguageSwitch";
import ScrollArea from "@/components/ScrollArea/ScrollArea";
import { SHARP_EASE } from "@/lib/easing";
import type { SanityTestimonial } from "@/components/Testimonials/types";
import styles from "./Testimonials2.module.css";

gsap.registerPlugin(ScrollTrigger);

interface Testimonials2ClientProps {
  testimonials: SanityTestimonial[];
}

export default function Testimonials2Client({ testimonials }: Testimonials2ClientProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [language, setLanguage] = useState<Language>("en");

  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLDivElement>(null);
  const authorRef = useRef<HTMLParagraphElement>(null);
  const isFirstRun = useRef(true);

  // Scroll-in reveal, same shape/easing as the original Testimonials
  // section: the card widens 60% -> 100%, then the quote rises in, then
  // the client name fades in.
  //
  // Not breakpoint-gated, unlike the original — that one is desktop-only
  // because it swaps to a different DOM (.tabletCard/.mobileCard) below
  // 1200px. This section keeps one layout at every width, so the reveal
  // runs everywhere.
  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card) return;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top 90%",
        toggleActions: "play none none reverse",
      },
    });

    tl.fromTo(card, { width: "60%" }, { width: "100%", duration: 0.6, ease: "circ.out" });

    if (quoteRef.current) {
      tl.fromTo(
        quoteRef.current,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.4, ease: "circ.out" }
      );
    }

    if (authorRef.current) {
      tl.fromTo(
        authorRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: "circ.out" }
      );
    }

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  const count = testimonials.length;
  const current = count ? testimonials[activeIndex % count] : undefined;
  const quote = (language === "en" ? current?.quoteEn : current?.quotePl) ?? "";
  const author = current?.clientName ?? "";

  // Crossfade whenever the quote swaps — either a different testimonial or
  // the same one in the other language. Skipped on mount so the first
  // render doesn't flash. The client name is deliberately left out: it
  // swaps instantly rather than animating with the quote.
  useEffect(() => {
    const target = quoteRef.current;
    if (!target) return;

    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    const tween = gsap.fromTo(
      target,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.4, ease: SHARP_EASE }
    );

    return () => {
      tween.kill();
    };
  }, [activeIndex, language]);

  const goPrev = () => setActiveIndex((i) => (i - 1 + count) % count);
  const goNext = () => setActiveIndex((i) => (i + 1) % count);

  if (!count) return null;

  return (
    <section className={styles.section} aria-label="Testimonials" ref={sectionRef}>
      <div className={styles.card} ref={cardRef}>
        <div className={styles.headerRow}>
          <h2 className={styles.title}>Love Notes</h2>
          <LanguageSwitch
            language={language}
            onChange={setLanguage}
            className={styles.languageSwitch}
          />
        </div>

        <div className={styles.quoteCell} ref={quoteRef}>
          <ScrollArea className={styles.quoteArea} resetKey={quote}>
            <blockquote className={styles.quote}>
              <p>{quote}</p>
            </blockquote>
          </ScrollArea>
        </div>

        <p className={styles.author} ref={authorRef}>
          {author}
        </p>

        <div className={styles.divider} aria-hidden="true" />

        <Arrow
          size={58}
          onClick={goPrev}
          ariaLabel="Previous testimonial"
          className={styles.arrowPrev}
        />
        <Arrow
          size={58}
          onClick={goNext}
          ariaLabel="Next testimonial"
          className={styles.arrowNext}
        />
      </div>
    </section>
  );
}
