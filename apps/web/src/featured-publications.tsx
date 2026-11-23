import {ArrowUpRight,Search} from 'lucide-react';
import {useApp} from './app-context';

// Curated examples, verified against the original arXiv records on 2026-11-23.
// These are not personalized recommendations or fabricated search results.
const publications=[
  {id:'1706.03762',title:'Attention Is All You Need',authors:'Ashish Vaswani, Noam Shazeer, Niki Parmar',year:2017,
    description:['Работа об архитектуре Transformer: механизме внимания для обработки последовательностей, в том числе машинного перевода.','A paper introducing the Transformer architecture and attention for sequence processing, including machine translation.']},
  {id:'2005.11401',title:'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',authors:'Patrick Lewis, Ethan Perez, Aleksandra Piktus',year:2020,
    description:['Работа о RAG: сочетании поиска по внешним документам и генерации ответов языковой моделью.','A paper on RAG: combining retrieval from external documents with language-model generation.']}
];

export function FeaturedPublications({onSearch}:{onSearch:(query:string)=>void}){
  const {t}=useApp();
  return <section className="featured-publications" aria-labelledby="featured-title"><h2 id="featured-title">{t('Примеры научных статей','Scientific paper examples')}</h2><div className="featured-grid">{publications.map(paper=><article className="featured-paper" key={paper.id}><div className="featured-meta"><span>{paper.year}</span><span>arXiv:{paper.id}</span></div><h3><a href={'https://arxiv.org/abs/'+paper.id} target="_blank" rel="noopener noreferrer">{paper.title}<ArrowUpRight size={17} aria-hidden="true"/></a></h3><p className="featured-authors">{paper.authors} {t('и др.','et al.')}</p><p className="featured-description">{t(paper.description[0],paper.description[1])}</p><div className="featured-actions"><a className="text-button" href={'https://arxiv.org/abs/'+paper.id} target="_blank" rel="noopener noreferrer">{t('Читать на arXiv','Read on arXiv')}<ArrowUpRight size={16} aria-hidden="true"/></a><button className="text-button" onClick={()=>onSearch(paper.title)}><Search size={16} aria-hidden="true"/>{t('Найти в АСНИ','Find in ASNI')}</button></div></article>)}</div></section>;
}
