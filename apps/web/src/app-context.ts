import {createContext,useContext} from 'react';
import type {ThemePreference} from './lib/theme';

export type Context={
  theme:ThemePreference;setTheme:(value:ThemePreference)=>void;resolvedTheme:'light'|'dark';
  user:any;t:(ru:string,en:string)=>string;lang:string;setLang:(value:string)=>void;
  notify:(text:string,error?:boolean)=>void;upload:(sourceId?:string,projectId?:string)=>void;
  help:()=>void;refreshUser:()=>Promise<void>;scale:number;setScale:(value:number)=>void;
};
// Keep one context identity when Vite replaces the application entry module.
export const AppContext=createContext<Context>(null!);
export const useApp=()=>useContext(AppContext);
