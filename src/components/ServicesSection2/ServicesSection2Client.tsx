"use client";

import { useCallback, useId, useState, type ReactNode } from "react";
import AboutOverlay, { type AboutMe } from "@/components/AboutOverlay/AboutOverlay";
import LanguageSwitch, { type Language } from "@/components/LanguageSwitch/LanguageSwitch";
import PlusIcon from "@/components/PlusIcon/PlusIcon";
import type { SanityServiceCategory } from "@/components/Services/types";
import { splitParagraphs } from "@/lib/paragraphs";
import { EXHIBITIONS } from "./exhibitions";
import styles from "./ServicesSection2.module.css";

interface ServicesSection2ClientProps {
  about: AboutMe | null;
  categories: SanityServiceCategory[];
}

interface RowProps {
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function Row({ label, open, onToggle, children }: RowProps) {
  const panelId = useId();

  return (
    <div className={styles.row}>
      <button
        type="button"
        className={styles.toggle}
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
      >
        {label}
        <PlusIcon open={open} />
      </button>
      <div id={panelId} className={styles.panel} data-open={open} inert={!open}>
        <div className={styles.panelClip}>
          <div className={styles.panelInner}>{children}</div>
        </div>
      </div>
    </div>
  );
}

// The layout uses short labels instead of the full CMS titles.
function categoryLabel(category: SanityServiceCategory, index: number) {
  if (/workshop/i.test(category.title)) return "workshops";
  return index === 0 ? "service" : category.title.toLowerCase();
}

export default function ServicesSection2Client({ about, categories }: ServicesSection2ClientProps) {
  // One language for the whole section.
  const [language, setLanguage] = useState<Language>("en");
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const closeAbout = useCallback(() => setShowAbout(false), []);

  const toggle = (row: string) => setOpenRow((current) => (current === row ? null : row));

  // id="services" is the anchor the Footer and menu link to (/#services).
  return (
    <section id="services" className={styles.section} aria-label="Services">
      <div className={styles.accordion}>
        <div className={styles.row}>
          <button type="button" className={styles.toggle} onClick={() => setShowAbout(true)}>
            about me
            <PlusIcon />
          </button>
        </div>

        {categories.map((category, index) => (
          <Row
            key={category._id}
            label={categoryLabel(category, index)}
            open={openRow === category._id}
            onToggle={() => toggle(category._id)}
          >
            <LanguageSwitch language={language} onChange={setLanguage} />
            <div className={styles.description}>
              {splitParagraphs(
                language === "en" ? category.descriptionEN : category.descriptionPL
              ).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </Row>
        ))}

        <Row
          label="selected exhibitions"
          open={openRow === "exhibitions"}
          onToggle={() => toggle("exhibitions")}
        >
          <ul className={styles.exhibitions}>
            {EXHIBITIONS.map((exhibition) => (
              <li key={exhibition.date}>
                <span>{exhibition.date}</span>
                <div>
                  <p>{exhibition.title}</p>
                  <p className={styles.place}>
                    {exhibition.kind}
                    <br />
                    {exhibition.place}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Row>
      </div>

      <AboutOverlay about={about} isOpen={showAbout} onClose={closeAbout} />
    </section>
  );
}
