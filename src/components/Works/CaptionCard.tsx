import { urlFor, hasImageAsset } from "@/sanity/lib/image";
import { TransitionLink } from "@/components/Transition/TransitionLink";
import type { SanityProject } from "./types";
import styles from "./CaptionCard.module.css";

interface CaptionCardProps {
  project: SanityProject;
  className?: string;
}

// Mobile project card: cover image with a white caption underneath.
export function CaptionCard({ project, className }: CaptionCardProps) {
  const cls = [styles.card, className].filter(Boolean).join(" ");

  return (
    <TransitionLink href={`/works/${project.slug}`} className={cls}>
      <div className={styles.imageBox}>
        {project.coverImage && hasImageAsset(project.coverImage) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={urlFor(project.coverImage).width(860).url()}
            alt=""
            loading="lazy"
            className={styles.image}
          />
        )}
      </div>
      <div className={styles.caption}>
        <p className={styles.title}>{project.title}</p>
        <div className={styles.meta}>
          <span>{project.category}</span>
          <span>{project.year}</span>
        </div>
      </div>
    </TransitionLink>
  );
}
