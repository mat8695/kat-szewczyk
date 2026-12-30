"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Button from "@/components/Button";
import GridAnimation from "@/components/GridAnimation/GridAnimation";
import AboutOverlay, { type AboutMe } from "@/components/AboutOverlay/AboutOverlay";
import { SHARP_EASE } from "@/lib/easing";
import styles from "./Footer.module.css";

gsap.registerPlugin(ScrollTrigger);

type LeadStatus = "idle" | "submitting" | "success" | "error";

export default function FooterClient({ about }: { about: AboutMe | null }) {
  const [showAbout, setShowAbout] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const heartRef = useRef<HTMLDivElement>(null);
  const leadFormRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const [leadStatus, setLeadStatus] = useState<LeadStatus>("idle");
  const [leadError, setLeadError] = useState("");

  // Grow the message field with its content; max-height in CSS caps it.
  useEffect(() => {
    const el = messageRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [message]);

  const handleLeadSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (leadStatus === "submitting") return;

    setLeadStatus("submitting");
    setLeadError("");

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Something went wrong. Please try again.");
      }

      setLeadStatus("success");
      setEmail("");
      setMessage("");
    } catch (err) {
      setLeadStatus("error");
      setLeadError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card) return;

    // Desktop-only, same scrollTrigger trigger/toggleActions as before.
    // Runs purely on transform: scale instead of width/height — those
    // force a layout recalculation on every tick, which is what caused
    // scroll stutter. transform is compositor-only, no reflow.
    const mm = gsap.matchMedia();

    mm.add("(min-width: 811px)", () => {
      // Collapsed, centered resting state — set immediately and
      // independent of scroll position, so the card is genuinely small
      // before it's ever scrolled into view (a tl.set() as the first
      // entry of a scrollTrigger'd timeline doesn't apply until the
      // trigger fires, which left it at full size until then).
      gsap.set(card, { scale: 0.6 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top center",
          toggleActions: "play none none reverse",
        },
      });

      // Pause: hold the collapsed, centered card in place briefly.
      tl.to(card, { duration: 0.17 });

      // Expand to fill the section.
      tl.to(card, { scale: 1, duration: 0.68, ease: SHARP_EASE });
    });

    return () => mm.revert();
  }, []);

  const formStatus = leadStatus !== "idle" && (
    <p className={styles.formStatus} role="status">
      {leadStatus === "submitting" && "Sending…"}
      {leadStatus === "success" && "Thanks — we'll be in touch."}
      {leadStatus === "error" && leadError}
    </p>
  );

  return (
    <footer className={styles.footer} ref={sectionRef}>
      <div className={styles.card} ref={cardRef}>
        {/* The hero's heart with its colors swapped; wide screens only. */}
        <GridAnimation
          src="/animations/kat%20anim.json"
          color="#1e1e1e"
          gain={1.4}
          wrapperRef={heartRef}
          className={styles.heart}
        />

        <div className={styles.topRow}>
          <div className={styles.columns}>
            <div className={styles.column}>
              <span className={styles.label}>Explore</span>
              <nav className={styles.linkList} aria-label="Explore">
                <Button variant="footer" className={styles.link} onClick={() => setShowAbout(true)}>
                  About
                </Button>
                <Button variant="footer" className={styles.link} href="/works">
                  Works
                </Button>
                <Button variant="footer" className={styles.link} href="/#services">
                  Services
                </Button>
              </nav>
            </div>

            <div className={styles.column}>
              <span className={styles.label}>Find me:</span>
              <nav className={styles.linkList} aria-label="Socials">
                <Button variant="footer" className={styles.link}>
                  Instagram
                </Button>
                <Button variant="footer" className={styles.link}>
                  Spotify
                </Button>
              </nav>
            </div>
          </div>

          <p className={styles.email}>halo@katszewczyk.com</p>
        </div>

        <div className={styles.footerBottom}>
          <div className={styles.formBlock}>
            <form className={styles.contactForm} ref={leadFormRef} onSubmit={handleLeadSubmit}>
              <h2 className={styles.contactHeading}>
                Don’t be shy,
                <br />
                contact me:
              </h2>
              <div className={styles.contactFields}>
                <input
                  type="email"
                  name="email"
                  placeholder="e-mail"
                  aria-label="E-mail"
                  required
                  autoComplete="email"
                  className={styles.contactInput}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={leadStatus === "submitting"}
                />
                <div className={styles.messageSlot}>
                  <textarea
                    ref={messageRef}
                    name="message"
                    rows={1}
                    placeholder="what's on your mind?"
                    aria-label="What's on your mind?"
                    className={`${styles.contactInput} ${styles.message}`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={leadStatus === "submitting"}
                  />
                </div>
                <div className={styles.sendRow}>
                  <div className={styles.sendSlot}>
                    <Button
                      className={styles.sendButton}
                      onClick={() => leadFormRef.current?.requestSubmit()}
                    >
                      send
                    </Button>
                  </div>
                  {formStatus}
                </div>
              </div>
            </form>
          </div>

          <div className={styles.bottomRow}>
            <span>Kat Szewczyk</span>
            <span>2026</span>
          </div>
        </div>
      </div>

      <AboutOverlay about={about} isOpen={showAbout} onClose={() => setShowAbout(false)} />
    </footer>
  );
}
