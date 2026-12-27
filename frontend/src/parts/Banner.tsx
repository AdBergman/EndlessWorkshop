import styles from "./Banner.module.css";

interface BannerProps {
  /** The line above the title. */
  subject: string;
  title: string;
  /** The picture for a wide window, and the one for up to 1050 pixels. Only one of the two is loaded. */
  art: string;
  smallArt: string;
  low?: boolean;
}

export function Banner({ subject, title, art, smallArt, low }: BannerProps) {
  return (
    <div className={`${styles.banner} ${low ? styles.low : ""}`}>
      <picture>
        <source media="(max-width: 1050px)" srcSet={smallArt} />
        <img src={art} alt="" />
      </picture>
      <p className="kicker">Endless Legend II / {subject}</p>
      <h1>{title}</h1>
    </div>
  );
}
