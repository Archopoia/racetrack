import styles from "./RaceModeFlag.module.css";

export default function RaceModeFlag({ mode }) {
  // Render different flags based on the race mode
  const renderFlag = () => {
    switch (mode) {
      case "finish":
        return <div className={styles.checkeredFlag}></div>
      case "hazard":
        return <div className={styles.yellowFlag}></div>;
      case "danger":
        return <div className={styles.redFlag}></div>;
      case "safe":
        return <div className={styles.greenFlag}></div>;
      default:
        return null;
    }
  };

  return <span className={styles.flag}>{renderFlag()}</span>;
}