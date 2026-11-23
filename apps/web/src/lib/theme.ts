import {useEffect,useState} from 'react';

export type ThemePreference='system'|'light'|'dark';
const storedTheme=():ThemePreference=>{try{const value=localStorage.getItem('asni.theme');return value==='light'||value==='dark'?value:'system';}catch{return 'system';}};
export function useThemePreference(){
  const [theme,setTheme]=useState<ThemePreference>(storedTheme);
  const [systemDark,setSystemDark]=useState(()=>window.matchMedia('(prefers-color-scheme: dark)').matches);
  const resolvedTheme=theme==='system'?(systemDark?'dark':'light'):theme;
  useEffect(()=>{const media=window.matchMedia('(prefers-color-scheme: dark)');const change=()=>setSystemDark(media.matches);change();media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  useEffect(()=>{document.documentElement.dataset.theme=resolvedTheme;document.documentElement.style.colorScheme=resolvedTheme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',resolvedTheme==='dark'?'#101820':'#f8fafc');try{localStorage.setItem('asni.theme',theme);}catch{}},[theme,resolvedTheme]);
  return {theme,setTheme,resolvedTheme};
}
