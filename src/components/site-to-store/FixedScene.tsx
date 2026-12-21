import styles from "./site-to-store.module.css";

export default function FixedScene() {
  return (
    <div
      className={styles.fixedScene}
      data-testid="fixed-scene"
      aria-hidden="true"
    >
      <div className={styles.sceneImage} />
      <div className={styles.sceneShade} />
    </div>
  );
}
