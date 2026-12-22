"use client";
import {createContext,useContext,useEffect,useState,useCallback,useMemo,type ReactNode} from "react";
import {messages} from "@/lib/i18n";
type Language="th"|"en";
const Context=createContext<{language:Language;setLanguage:(v:string)=>void;t:(key:string)=>string}>({language:"th",setLanguage:()=>{},t:key=>key});
export function LanguageProvider({children}:{children:ReactNode}){
 const [language,setCurrent]=useState<Language>("th");
 useEffect(()=>{try{setCurrent(localStorage.getItem("urban-language")==="en"?"en":"th");}catch{/* Storage unavailable. */}},[]);
 useEffect(()=>{document.documentElement.lang=language;},[language]);
 const setLanguage=useCallback((v:string)=>{const next=v==="en"?"en":"th";setCurrent(next);try{localStorage.setItem("urban-language",next);}catch{/* Session only. */}},[]);
 const t=useCallback((key:string)=>language==="en"?(messages[key]??key):key,[language]);
 const value=useMemo(()=>({language,setLanguage,t}),[language,setLanguage,t]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useLanguage=()=>useContext(Context);
