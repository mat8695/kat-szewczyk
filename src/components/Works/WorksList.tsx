"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { urlFor, hasImageAsset } from "@/sanity/lib/image";
import { SHARP_EASE } from "@/lib/easing";
import { BackgroundGrid } from "./BackgroundGrid";
import { CaptionCard } from "./CaptionCard";
import { ProjectRow } from "./ProjectRow";
import type { SanityImageRef, SanityProject } from "./types";
import styles from "./WorksList.module.css";

interface WorksListProps {
  projects: SanityProject[];
}

// Preview size limits, and the least space to keep on either side of it.
const MAX_IMAGE_WIDTH = 420;
const MIN_IMAGE_WIDTH = 140;
const MIN_SIDE_GAP = 24;
// Where there is room to spare, the preview sits this close to the years.
const RIGHT_GAP = 80;
// Row padding (24) + arrow (46).
const ARROW_INSET = 70;

function getAspectRatio(image: SanityImageRef | undefined): number | undefined {
  const dims = image?.metadata?.dimensions;
  if (!dims) return undefined;
  if (dims.aspectRatio) return dims.aspectRatio;
  if (dims.width && dims.height) return dims.width / dims.height;
  return undefined;
}

export default function WorksList({ projects }: WorksListProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [activeProject, setActiveProject] = useState<SanityProject | null>(null);

  const rowsRef = useRef<HTMLDivElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 810px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (isMobile) return;
    gsap.set(floatingRef.current, { opacity: 0, scale: 0.96 });
  }, [isMobile]);

  // Places the preview between the longest text and the years. The
  // text's own right edge is measured, since its box stretches to the year.
  const placeImage = () => {
    const rows = rowsRef.current;
    const el = floatingRef.current;
    if (!rows || !el) return;

    const range = document.createRange();
    const textRight = Math.max(
      ...Array.from(rows.querySelectorAll("[data-row-text]"), (node) => {
        range.selectNodeContents(node);
        return range.getBoundingClientRect().right;
      })
    );
    const rowsRect = rows.getBoundingClientRect();
    const metaLeft = Math.min(
      // Left edge of the arrow, for rows without a year.
      rowsRect.right - ARROW_INSET,
      ...Array.from(rows.querySelectorAll("[data-row-meta]"), (node) => node.getBoundingClientRect().left)
    );

    const space = metaLeft - textRight;
    const width = Math.max(
      MIN_IMAGE_WIDTH,
      Math.min(MAX_IMAGE_WIDTH, window.innerWidth * 0.32, space - MIN_SIDE_GAP * 2)
    );
    el.style.width = `${width}px`;
    // Margin, not left: on a sticky element left is a scroll threshold.
    const rightGap = Math.min(RIGHT_GAP, (space - width) / 2);
    el.style.marginLeft = `${metaLeft - rightGap - width - rowsRect.left}px`;
  };

  const handleHoverStart = (project: SanityProject) => {
    setActiveProject(project);
    placeImage();
    gsap.to(floatingRef.current, {
      opacity: 1,
      scale: 1,
      duration: 0.35,
      ease: SHARP_EASE,
      overwrite: true,
    });
  };

  const handleHoverEnd = () => {
    gsap.to(floatingRef.current, {
      opacity: 0,
      scale: 0.96,
      duration: 0.3,
      ease: SHARP_EASE,
      overwrite: true,
    });
  };

  const activeImageUrl = activeProject?.coverImage && hasImageAsset(activeProject.coverImage)
    ? urlFor(activeProject.coverImage).width(900).url()
    : null;
  const activeAspectRatio = getAspectRatio(activeProject?.coverImage);

  if (isMobile) {
    return (
      <div className={styles.list}>
        <BackgroundGrid />
        <h1 className={styles.heading}>Works</h1>
        {projects.map((project) => (
          <CaptionCard key={project.slug} project={project} className={styles.mobileCard} />
        ))}
      </div>
    );
  }

  return (
    <div className={styles.list}>
      <h1 className={styles.heading}>Works</h1>

      <div className={styles.rows} ref={rowsRef}>
        {projects.map((project) => (
          <ProjectRow
            key={project.slug}
            project={project}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
          />
        ))}

        <div className={styles.imageLayer} aria-hidden="true">
          <div className={styles.preview} ref={floatingRef}>
            {activeImageUrl && (
              <img
                src={activeImageUrl}
                alt=""
                className={styles.image}
                style={activeAspectRatio ? { aspectRatio: activeAspectRatio } : undefined}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
