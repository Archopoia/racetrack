"use client";

import styles from "./race-control.module.css";

export default function Home() {
  return (
    <div className={styles.bodyWrapper}>
      <h1 className={styles.h1}>racetracky</h1>
      <div className={styles.sessionStatus}>
        <p className={styles.h2}>SESSION STATUS</p>
        <div className={styles.statusList}>
          <p className={styles.p}>Session: Ready</p>
          <p className={styles.p}>Race: Started</p>
          <p className={styles.p}>Mode: Safe</p>
        </div>
      </div>
      <div className={styles.timeRemaining}>
        <p className={styles.h2}>TIME REMAINING</p>
        <p id={styles.timer} className={styles.p}>
          06:53
        </p>
        <div className={styles.timerBtnContainer}>
          <button className={styles.timerBtn}>Stop Race</button>
          <button className={styles.timerBtn}>End Session</button>
        </div>
      </div>
      <div className={styles.raceModes}>
        <p className={styles.h2}>RACE MODES</p>
        <div className={styles.modeBtnContainer}>
          <button className={styles.modeBtn}>Safe</button>
          <button className={styles.modeBtn}>Finish</button>
        </div>
        <div className={styles.modeBtnContainer}>
          <button className={styles.modeBtn}>Hazard</button>
          <button className={styles.modeBtn}>Danger</button>
        </div>
      </div>
      <div className={styles.currentRace}>
        <p className={styles.h2}>CURRENT RACE</p>
        <div className={styles.raceData}>Race Data</div>
      </div>
    </div>
  );
}
