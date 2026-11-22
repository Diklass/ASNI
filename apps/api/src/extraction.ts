import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
export type Page={page:number|null;text:string;start:number;end:number};
export async function extractText(bytes:Buffer,mime:string){
  const pages:Page[]=[];let offset=0;
  const add=(text:string,page:number|null)=>{const clean=text.replace(/\u0000/g,'').replace(/\r\n/g,'\n').trim();if(offset+clean.length>1_500_000)throw new Error('Документ содержит более 1,5 млн символов; разделите его');pages.push({page,text:clean,start:offset,end:offset+clean.length});offset+=clean.length+2;};
  if(mime==='application/pdf'){
    const pdf=await getDocument({data:new Uint8Array(bytes),useSystemFonts:true,isEvalSupported:false}).promise;
    try{if(pdf.numPages>400)throw new Error('Допустимо до 400 страниц PDF');for(let i=1;i<=pdf.numPages;i++){const p=await pdf.getPage(i);const content=await p.getTextContent();add(content.items.map((item:any)=>item.str?item.str+(item.hasEOL?'\n':' '):'').join(''),i);}}finally{await pdf.destroy();}
  }else if(mime==='text/plain')add(new TextDecoder('utf-8',{fatal:true}).decode(bytes),null);
  else add((await mammoth.extractRawText({buffer:bytes})).value,null);
  const text=pages.map(p=>p.text).join('\n\n');if(text.replace(/\s/g,'').length<30)throw new Error('Не удалось извлечь достаточно текста. Для сканированного PDF требуется OCR.');return {pages,text};
}
