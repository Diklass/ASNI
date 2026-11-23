import {useCallback,useEffect,useRef,useState} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {Search,SlidersHorizontal,ChevronDown,AlertCircle,X,Pause,Play} from 'lucide-react';
import {SearchForm,SourceCard,SaveDialog,ErrorBox} from './main';
import {useApp} from './app-context';
import {request} from './lib/api';
import {FeaturedPublications} from './featured-publications';

export function SearchWorkspace(){
  const {t,user}=useApp();const navigate=useNavigate();const [params,setParams]=useSearchParams();
  const query=params.get('q')||'';const historyId=params.get('history');
  const [data,setData]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [yearFrom,setYearFrom]=useState(''),[yearTo,setYearTo]=useState(''),[type,setType]=useState('all'),[sort,setSort]=useState('relevance');
  const [providers,setProviders]=useState(['crossref','semantic-scholar']),[filtersOpen,setFiltersOpen]=useState(false);
  const [saveId,setSaveId]=useState<string|null>(null),[saved,setSaved]=useState<Set<string>>(new Set());
  const [motionPaused,setMotionPaused]=useState(false);
  const activeRequest=useRef<AbortController|null>(null);
  const runSearch=useCallback(async(q:string,reset=false)=>{
    if(!user){navigate('/login',{state:{from:'/?q='+encodeURIComponent(q)}});return;}
    if(!reset&&!providers.length){setError(t('Выберите хотя бы один источник.','Select at least one provider.'));return;}
    activeRequest.current?.abort();const controller=new AbortController();activeRequest.current=controller;setBusy(true);setError('');
    try{const result=await request('/search',{method:'POST',signal:controller.signal,body:JSON.stringify({query:q,providers:reset?['crossref','semantic-scholar']:providers,yearFrom:!reset&&yearFrom?Number(yearFrom):undefined,yearTo:!reset&&yearTo?Number(yearTo):undefined,type:reset?'all':type,sort:reset?'relevance':sort})});if(!controller.signal.aborted)setData(result);}
    catch(e){if(!controller.signal.aborted)setError((e as Error).message);}
    finally{if(!controller.signal.aborted)setBusy(false);}
  },[user,providers,yearFrom,yearTo,type,sort,navigate]);
  useEffect(()=>{
    if(historyId&&user){activeRequest.current?.abort();const controller=new AbortController();activeRequest.current=controller;setBusy(true);setError('');request('/search/history/'+historyId,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted)setData(value);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});}
    else if(query)void runSearch(query);else{activeRequest.current?.abort();setBusy(false);setData(null);setError('');}
    return()=>activeRequest.current?.abort();
    // Filters are applied explicitly; changing a draft filter must not issue a request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[query,historyId,user?.id]);
  const submit=(q:string)=>{if(!user){navigate('/login',{state:{from:'/?q='+encodeURIComponent(q)}});return;}if(query===q&&!historyId)void runSearch(q);else setParams({q});};
  const resetFilters=()=>{setYearFrom('');setYearTo('');setType('all');setSort('relevance');setProviders(['crossref','semantic-scholar']);if(query)void runSearch(query,true);};
  const filtersCount=Number(!!yearFrom||!!yearTo)+Number(type!=='all')+Number(sort!=='relevance')+Number(providers.length!==2);
  return <section className="search-workspace" aria-labelledby="search-title">
    <div className={`search-stage ${motionPaused?'is-motion-paused':''}`}><div className="search-stage-heading"><h1 id="search-title">{t('Научный поиск','Scientific search')}</h1><button className="icon-button gradient-control" aria-pressed={motionPaused} aria-label={t('Приостановить анимацию градиента','Pause gradient animation')} title={motionPaused?t('Продолжить анимацию','Resume animation'):t('Приостановить анимацию','Pause animation')} onClick={()=>setMotionPaused(value=>!value)}>{motionPaused?<Play size={17}/>:<Pause size={17}/>}</button></div><SearchForm initial={query||data?.query||''} onSearch={submit} busy={busy}/>
      <div className="search-options"><button className={`button filter-toggle ${filtersOpen?'tonal':''}`} onClick={()=>setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen} aria-controls="search-filters"><SlidersHorizontal size={18}/>{t('Фильтры','Filters')}{filtersCount>0&&<span className="filter-count">{filtersCount}</span>}<ChevronDown className={filtersOpen?'is-rotated':''} size={16}/></button>{filtersCount>0&&<button className="text-button" onClick={resetFilters}><X size={15}/>{t('Сбросить','Reset')}</button>}</div>
    </div>
    {filtersOpen&&<form id="search-filters" className="filter-panel" onSubmit={e=>{e.preventDefault();if(query)void runSearch(query);}}><label>{t('С года','From year')}<input type="number" min={1500} max={2200} value={yearFrom} onChange={e=>setYearFrom(e.target.value)} placeholder="2020"/></label><label>{t('По год','To year')}<input type="number" min={yearFrom||1500} max={2200} value={yearTo} onChange={e=>setYearTo(e.target.value)} placeholder="2026"/></label><label>{t('Тип публикации','Publication type')}<select value={type} onChange={e=>setType(e.target.value)}><option value="all">{t('Все типы','All types')}</option><option value="article">{t('Статьи','Articles')}</option><option value="review">{t('Обзоры','Reviews')}</option><option value="book">{t('Книги','Books')}</option><option value="conference">{t('Конференции','Conferences')}</option></select></label><label>{t('Сортировка','Sort')}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="relevance">{t('По релевантности','Relevance')}</option><option value="newest">{t('Сначала новые','Newest first')}</option></select></label><fieldset><legend>{t('Источники','Providers')}</legend>{['crossref','semantic-scholar'].map(provider=><label key={provider} className="checkbox-label"><input type="checkbox" checked={providers.includes(provider)} onChange={e=>setProviders(e.target.checked?[...providers,provider]:providers.filter(p=>p!==provider))}/>{provider==='crossref'?'Crossref':'Semantic Scholar'}</label>)}</fieldset><button className="button tonal" disabled={!query||!providers.length||busy}>{t('Применить фильтры','Apply filters')}</button>{!providers.length&&<p className="inline-error" role="alert">{t('Выберите хотя бы один источник.','Select at least one provider.')}</p>}</form>}
    <div className="search-results" aria-busy={busy} aria-label={t('Результаты поиска','Search results')}>
      <div className="search-live-status" role="status" aria-live="polite">{busy?t('Ищем публикации…','Searching for papers…'):data?t('Найдено источников: ','Sources found: ')+data.sources.length:''}</div>
      {busy&&<div className="search-progress" aria-hidden="true"><span/></div>}
      {error&&<ErrorBox message={error} retry={()=>void runSearch(query)}/>}
      {data?<><div className="results-heading"><h2>{historyId?t('Сохранённые результаты','Saved results'):t('Публикации','Publications')}<span>{data.sources.length}</span></h2><span className="muted small-text">{t('До 12 источников','Up to 12 sources')}</span></div>{data.warnings?.map((warning:string,index:number)=><div className="notice" key={index}><AlertCircle size={18}/><p>{warning.includes('semantic-scholar')?t('Semantic Scholar временно недоступен. Показаны результаты доступных источников.','Semantic Scholar is temporarily unavailable. Results from available sources are shown.'):warning}</p></div>)}{data.sources.length?data.sources.map((source:any)=><SourceCard key={source.id} source={source} onSave={()=>setSaveId(source.id)} saved={saved.has(source.id)}/>):<div className="search-blank"><Search size={36}/><h2>{t('Публикации не найдены','No papers found')}</h2><p>{t('Измените запрос или расширьте фильтры.','Try different keywords or broader filters.')}</p></div>}</>:busy?<div className="source-skeletons" aria-hidden="true">{[1,2,3].map(n=><div className="source-skeleton" key={n}><span/><span/><span/></div>)}</div>:!error&&<FeaturedPublications onSearch={submit}/>}
    </div>
    <SaveDialog sourceId={saveId} close={()=>setSaveId(null)} onSaved={()=>{if(saveId)setSaved(previous=>new Set([...previous,saveId]));}}/>
  </section>;
}
