import {useEffect,useState,type FormEvent,type ReactNode} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Loader2,LogOut,ArrowUpRight,SlidersHorizontal,HelpCircle,Layers,Sun,Moon} from 'lucide-react';
import {Dialog} from './components/ui/dialog';
import {useApp} from './app-context';
import {SearchWorkspace} from './search-workspace';
import {ScientificSourcesPage} from './scientific-sources';
import {post,supabase,appConfig} from './lib/api';

export function ApprovedShell({children,onLogout}:{children:ReactNode;onLogout:()=>Promise<void>}){
  const {user,t,lang,setLang,help,notify,scale,setScale,theme,setTheme,resolvedTheme}=useApp();
  const location=useLocation();const [viewOpen,setViewOpen]=useState(false);
  useEffect(()=>{document.getElementById('main')?.focus();window.scrollTo(0,0);},[location.pathname]);
  return <div className="material-app"><a href="#main" className="skip-link">{t('К содержимому','Skip to content')}</a>
    <header className="app-header"><Link to="/" className="brand" aria-label={t('АСНИ — на главную','ASNI — home')}><span className="brand-symbol" aria-hidden="true"><Layers size={25}/></span><strong>АСНИ</strong></Link>
      <div className="app-header-actions">
        <button className="icon-button theme-toggle" data-theme={resolvedTheme} onClick={()=>setTheme(resolvedTheme==='dark'?'light':'dark')} aria-label={resolvedTheme==='dark'?t('Включить светлую тему','Use light theme'):t('Включить тёмную тему','Use dark theme')} title={resolvedTheme==='dark'?t('Светлая тема','Light theme'):t('Тёмная тема','Dark theme')}><span className="theme-sun" aria-hidden="true"><Sun size={21}/></span><span className="theme-moon" aria-hidden="true"><Moon size={21}/></span></button>
        <button className="icon-button" onClick={event=>{event.currentTarget.focus();setViewOpen(true);}} aria-label={t('Настройки вида и языка','Display and language settings')} title={t('Настройки вида и языка','Display and language settings')}><SlidersHorizontal size={21}/></button>
        <button className="icon-button help-trigger" onClick={event=>{event.currentTarget.focus();help();}} aria-label={t('Помощь F1','Help F1')} title={t('Помощь F1','Help F1')}><HelpCircle size={21}/></button>
        {location.pathname!=='/login'&&<Link className="button tonal account-link" to={user?'/account':'/login'} aria-current={location.pathname==='/account'?'page':undefined}>{user?t('Личный кабинет','My account'):t('Войти','Sign in')}<ArrowUpRight size={18}/></Link>}
      </div>
    </header>
    <main id="main" className="app-main" tabIndex={-1}>{children}</main>
    <footer className="app-footer"><small>АСНИ · {t('Учебный проект','Educational project')} · 2026</small><nav className="footer-navigation" aria-label={t('Дополнительные разделы','Additional sections')}><Link to="/providers">{t('Научные источники','Scientific sources')}</Link><Link to="/goals">{t('Древо целей','Goal tree')}</Link><Link to="/about">{t('О системе','About')}</Link><button className="text-button" onClick={event=>{event.currentTarget.focus();help();}}>{t('Помощь','Help')}</button><button className="text-button" onClick={event=>{event.currentTarget.focus();setViewOpen(true);}}>{t('Настройки','Settings')}</button></nav></footer>
    <Dialog open={viewOpen} onOpenChange={setViewOpen} title={t('Вид и язык','Display & language')}>
      <fieldset className="view-setting"><legend>{t('Тема','Theme')}</legend><div className="theme-options">{[['system',t('Системная','System')],['light',t('Светлая','Light')],['dark',t('Тёмная','Dark')]].map(([value,label])=><label key={value} className="theme-option"><input type="radio" name="theme-preference" checked={theme===value} onChange={()=>setTheme(value as 'system'|'light'|'dark')}/><span>{label}</span></label>)}</div></fieldset>
      <div className="view-setting"><h3>{t('Размер текста','Text size')}</h3><div className="text-size-controls"><button className="button" disabled={scale<=100} onClick={()=>setScale(Math.max(100,scale-25))} aria-label={t('Уменьшить текст','Decrease text')}>A−</button><button className="button tonal" onClick={()=>setScale(100)} aria-label={t('Сбросить масштаб','Reset scale')}>{scale}%</button><button className="button" disabled={scale>=200} onClick={()=>setScale(Math.min(200,scale+25))} aria-label={t('Увеличить текст','Increase text')}>A+</button></div></div>
      <fieldset className="view-setting"><legend>{t('Язык интерфейса','Interface language')}</legend><div className="theme-options">{[['ru','Русский'],['en','English']].map(([value,label])=><label className="theme-option" key={value}><input type="radio" name="interface-language" checked={lang===value} onChange={()=>setLang(value)}/><span>{label}</span></label>)}</div></fieldset>
      {user&&<button className="text-button signout-action" onClick={()=>{setViewOpen(false);onLogout().catch(e=>notify(e.message,true));}}><LogOut size={18}/>{t('Выйти из аккаунта','Sign out')}</button>}
    </Dialog>
  </div>;
}

export function ApprovedHome(){return <SearchWorkspace/>;}

export function ApprovedAuth({onSuccess}:{onSuccess:()=>Promise<void>}){
  const {t}=useApp();const [register,setRegister]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));setBusy(true);setError('');try{
    if(supabase){const result=register?await supabase.auth.signUp({email:String(values.email),password:String(values.password),options:{data:{full_name:values.fullName}}}):await supabase.auth.signInWithPassword({email:String(values.email),password:String(values.password)});if(result.error)throw result.error;if(register&&!result.data.session){setError(t('Подтвердите адрес по ссылке в письме, затем войдите.','Confirm your email, then sign in.'));return;}}
    else await post(register?'/auth/register':'/auth/login',values);
    await onSuccess();
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  return <section className="auth-container"><h1>{register?t('Создать аккаунт','Create an account'):t('Войти в личный кабинет','Sign in to your account')}</h1><div className="panel auth-panel"><form onSubmit={submit}>{register&&<label>{t('Имя','Full name')}<input name="fullName" autoComplete="name" required minLength={2} maxLength={255}/></label>}<label>{t('Электронная почта','Email')}<input type="email" name="email" autoComplete="email" required maxLength={255}/></label><label>{t('Пароль','Password')}<input type="password" name="password" autoComplete={register?'new-password':'current-password'} required minLength={10} maxLength={128} placeholder={t('Не менее 10 символов','At least 10 characters')}/></label>{error&&<p className="inline-error" role="alert">{error}</p>}<button className="button primary full" disabled={busy}>{busy&&<Loader2 className="spin" size={18}/>} {register?t('Создать аккаунт','Create account'):t('Войти','Sign in')}</button></form><p className="auth-switch">{register?t('Уже есть аккаунт?','Already have an account?'):t('Нет аккаунта?','No account yet?')} <button className="text-button" onClick={()=>{setRegister(!register);setError('');}}>{register?t('Войти','Sign in'):t('Зарегистрироваться','Register')}</button></p><p className="muted small-text">{appConfig.authMode==='local'?t('Локальный запуск: данные сохраняются на этом сервере.','Local installation: data is stored on this server.'):t('Ваши проекты и документы доступны только вам.','Your projects and documents are private.')}</p></div></section>;
}

export function ProvidersPage(){return <ScientificSourcesPage/>;}

export function AboutPage(){const {t,help}=useApp();return <><h1>{t('О системе и данных','About the system & data')}</h1><section className="panel"><h2>АСНИ</h2><p>{t('Учебная исследовательская платформа с настоящей БД, личными проектами, научным поиском, обработкой документов, сравнением и обзорами.','An educational research platform with a real database, private projects, scientific search, document processing, comparison and reviews.')}</p><p>{t('Groq анализирует небольшие тексты по вашему согласию. Цитаты восстанавливаются из исходных фрагментов на сервере. Проверяйте выводы самостоятельно.','Groq analyzes short texts with your consent. The server reconstructs quotations from source fragments. Verify findings yourself.')}</p><div className="notice">{t('Для демонстрационного ИИ: до 6 000 символов. Сканированные документы требуют предварительного OCR. Соответствие ISO/WCAG не сертифицировано.','Demo AI: up to 6,000 characters. Scanned documents require prior OCR. ISO/WCAG conformance is not certified.')}</div><button className="button" onClick={event=>{event.currentTarget.focus();help();}}>{t('Открыть помощь','Open help')}</button></section></>;}
