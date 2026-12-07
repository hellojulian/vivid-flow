import {parse} from '@babel/parser';

export const rightsParagraphs=[
  'You can edit or delete supported prompts, folders, reference images, moodboard items and workflows, and download or export supported content. Removing an item from the interface may not remove copies in generation history, outputs, exports, temporary files or recovery backups.',
  'You can disconnect Google Drive in Settings or remove Vivid Flow’s access through your Google Account permissions. Existing Drive backups must be deleted separately in Google Drive. Deleting local content does not delete information already retained by fal or another provider.',
  'To request access to, correction of or deletion of personal information held by Studio Hola, or to raise a privacy complaint, email hi@studiohola.au. Do not send API keys or unnecessary private media. We will assess your request under applicable law. Depending on your circumstances, you may also be able to complain to the Office of the Australian Information Commissioner.',
];
const starts=['You can edit or delete local plans','To remove published information, disable sharing','Disconnecting Google revokes the connection, but does not delete events'];
const updateShared=text=>text.replaceAll('Last updated 3 December 2026','Last updated 7 December 2026').replaceAll('The Vivid Flow website is hosted by Framer.','The Vivid Flow website is hosted using Framer and GitHub Pages.');

export function updatePrivacyHTML(text){
  text=text.replace(/(<p\b[^>]*>)([\s\S]*?)(<\/p>)/g,(whole,open,body,close)=>{
    const index=starts.findIndex(start=>body.startsWith(start));
    return index<0?whole:open+rightsParagraphs[index]+close;
  });
  return updateShared(text);
}

export function updatePrivacyRuntime(text){
  if(!starts.some(start=>text.includes(start)))return updateShared(text);
  const changes=[];
  function visit(node){
    if(!node||typeof node!=='object')return;
    if(node.type==='ObjectProperty'&&(node.key.name||node.key.value)==='children'){
      const raw=text.slice(node.value.start,node.value.end);
      const index=starts.findIndex(start=>raw.startsWith('`'+start)||raw.startsWith('"'+start)||raw.startsWith('[`'+start));
      if(index>=0){
        const replacement=JSON.stringify(rightsParagraphs[index]);
        changes.push([node.value.start,node.value.end,node.value.type==='ArrayExpression'?'['+replacement+']':replacement]);
        return;
      }
    }
    for(const [key,child]of Object.entries(node)){
      if(['loc','start','end','extra','comments','tokens'].includes(key))continue;
      if(Array.isArray(child))for(const item of child)visit(item);else if(child&&typeof child==='object')visit(child);
    }
  }
  visit(parse(text,{sourceType:'module'}));
  if(changes.length!==3)throw new Error('Privacy rights section changed upstream; review before publishing.');
  for(const [start,end,replacement]of changes.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+replacement+text.slice(end);
  return updateShared(text);
}
