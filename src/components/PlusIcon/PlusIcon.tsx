import styles from "./PlusIcon.module.css";

interface PlusIconProps {
  size?: number;
  /** Turns the plus into a cross. */
  open?: boolean;
}

export default function PlusIcon({ size = 28, open = false }: PlusIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      className={styles.icon}
      data-open={open}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="13.5" />
      <path d="M14 7.5V20.5M7.5 14H20.5" />
    </svg>
  );
}
