"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import styles from "./StartupSplash.module.css";
export function StartupSplash() {
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    let frame=0;
    const ready=()=>{frame=requestAnimationFrame(()=>setVisible(false));};
    if(document.readyState==="complete")ready();
    else window.addEventListener("load",ready,{once:true});
    return ()=>{window.removeEventListener("load",ready);cancelAnimationFrame(frame);};
  },[]);
  if(!visible)return null;
  return <div className={styles.screen} aria-hidden="true">
    <div className={styles.background}/>
    <div className={styles.brand}><Image src="/brand/logo.svg" alt="" width={140} height={106} unoptimized priority/><h1>รินหลิวชา</h1><p>RIN LIU CHA</p></div>
    <div className={styles.petals}><i/><i/><i/></div>
  </div>;
}
