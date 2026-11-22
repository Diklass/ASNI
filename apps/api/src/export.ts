import { existsSync } from 'node:fs';
import PDFDocument from 'pdfkit';
import { Document,Packer,Paragraph,TextRun,HeadingLevel } from 'docx';
export async function exportDocx(title:string,content:string){const doc=new Document({creator:'АСНИ',title,sections:[{children:[new Paragraph({text:title,heading:HeadingLevel.TITLE}),...content.split('\n').map(text=>new Paragraph({children:[new TextRun({text,font:'Arial',size:22})],spacing:{after:120}}))]}]});return Packer.toBuffer(doc);}
export async function exportPdf(title:string,content:string){
  const font=[process.env.PDF_FONT_PATH,'assets/fonts/NotoSans-Regular.ttf','C:/Windows/Fonts/arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find(p=>p&&existsSync(p));if(!font)throw new Error('Для PDF настройте PDF_FONT_PATH (шрифт с кириллицей)');
  return new Promise<Buffer>((resolve,reject)=>{const chunks:Buffer[]=[];const doc=new PDFDocument({size:'A4',margin:50,info:{Title:title,Author:'АСНИ'}});doc.on('data',c=>chunks.push(c));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);doc.font(font).fontSize(20).text(title).moveDown();doc.fontSize(10.5).text(content,{lineGap:4});doc.end();});
}
