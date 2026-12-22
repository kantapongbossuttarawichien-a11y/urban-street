"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import styles from "./StartupSplash.module.css";

const MIN_DISPLAY_MS = 1650;
const MAX_WAIT_MS = 4500;
const FADE_OUT_MS = 350;

export function StartupSplash() {
  const [phase, setPhase] = useState<"visible" | "exiting" | "hidden">("visible");

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minDuration = reducedMotion ? 150 : MIN_DISPLAY_MS;
    const fadeDuration = reducedMotion ? 0 : FADE_OUT_MS;

    let loaded = document.readyState === "complete";
    let minElapsed = false;
    let startedExit = false;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    const beginExit = () => {
      if (startedExit) return;
      startedExit = true;
      if (fadeDuration === 0) {
        setPhase("hidden");
        return;
      }
      setPhase("exiting");
      hideTimer = setTimeout(() => setPhase("hidden"), fadeDuration);
    };

    const tryExit = () => {
      if (loaded && minElapsed) beginExit();
    };

    const onLoad = () => {
      loaded = true;
      tryExit();
    };

    const minTimer = setTimeout(() => {
      minElapsed = true;
      tryExit();
    }, minDuration);

    const maxTimer = setTimeout(beginExit, MAX_WAIT_MS);

    if (!loaded) {
      window.addEventListener("load", onLoad, { once: true });
    }

    return () => {
      window.removeEventListener("load", onLoad);
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      className={phase === "exiting" ? `${styles.screen} ${styles.exiting}` : styles.screen}
      aria-hidden="true"
    >
      <div className={styles.background} />
      <div className={styles.brand}>
        <Image src="/brand/logo.svg" alt="" width={140} height={106} unoptimized priority />
        <h1>รินหลิวชา</h1>
        <p>RIN LIU CHA</p>
      </div>
      <div className={styles.petals}>
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
