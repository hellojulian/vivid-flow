import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {parse} from '@babel/parser';
import { DOWNLOAD_URL, updateDownloadLinks, versionRuntimeLinks } from './release-config.mjs';
import {updatePrivacyHTML,updatePrivacyRuntime} from './privacy-content.mjs';

const SOURCE='https://decisive-adapts-589437.framer.app/';
const TARGET='https://hellojulian.github.io/vivid-flow/';
const BASE='/vivid-flow/';
const OUTPUT=path.resolve('site');
const assets=new Map();
const allowedHosts=new Set(['framerusercontent.com','fonts.gstatic.com']);
const assetExt=/\.(?:m?js|css|json|svg|png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf|mp4|webm|mov|glb|gltf|bin)(?:$|\?)/i;
const textExt=/\.(?:m?js|css|json|svg)$/i;
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&#38;','&');
function register(value,base=SOURCE){
  if(value.includes('${')||value.includes('\\'))return;
  let url;try{url=new URL(decode(value),base);}catch{return;}
  if(!allowedHosts.has(url.hostname)||!assetExt.test(url.pathname+url.search))return;
  url.hash='';const key=url.href;
  if(!assets.has(key)){
    const ext=path.posix.extname(url.pathname);
    const query=url.search?'-'+crypto.createHash('sha256').update(url.search).digest('hex').slice(0,10):'';
    const local='assets/'+url.hostname+url.pathname.slice(0,ext?-ext.length:undefined)+query+ext;
    assets.set(key,{url:key,local,status:'pending'});
  }
  return assets.get(key);
}
function discover(text,base){
  for(const match of text.matchAll(/https:\/\/(?:framerusercontent\.com|fonts\.gstatic\.com)\/[^\s"'`<>\)\\]+/g))register(match[0],base);
  if(/\.m?js(?:\?|$)/.test(base)){
    for(const match of text.matchAll(/(["'`])((?:\.\.?\/)[^"'`\s]+\.(?:m?js|css|json)(?:\?[^"'`\s]*)?)\1/g))register(match[2],base);
  }
}
function patchMain(text){
  const changes=[];
  const walk=node=>{
    if(!node||typeof node!=='object')return;
    if(node.type==='ObjectProperty'){
      const key=node.key.name||node.key.value;
      if(key==='EditorBar')changes.push([node.value.start,node.value.end,'void 0']);
      if(node.value.type==='TemplateLiteral'&&node.value.quasis.length===1&&node.value.quasis[0].value.cooked==='testimonials')changes.push([node.value.start,node.value.end,JSON.stringify('pricing-1')]);
      if(key==='siteCanonicalURL')changes.push([node.value.start,node.value.end,JSON.stringify(new URL(TARGET).origin)]);
      if(key==='path'){
        const value=node.value.type==='StringLiteral'?node.value.value:node.value.type==='TemplateLiteral'&&node.value.quasis.length===1?node.value.quasis[0].value.cooked:null;
        if(value?.startsWith('/'))changes.push([node.value.start,node.value.end,JSON.stringify(BASE+value.slice(1))]);
      }
    }
    if(node.type==='CallExpression'&&node.callee.type==='FunctionExpression'&&text.slice(node.callee.start,node.callee.end).includes('__framer-badge-container')){
      changes.push([node.start,node.end,'void 0']);return;
    }
    for(const [key,value]of Object.entries(node)){
      if(['loc','start','end','extra','comments','tokens'].includes(key))continue;
      if(Array.isArray(value))for(const child of value)walk(child);else if(value&&typeof value==='object')walk(value);
    }
  };
  walk(parse(text,{sourceType:'module'}));
  if(!changes.some(([, ,replacement])=>replacement==='void 0'))throw new Error('Expected platform bootstrap was not found; review the new export.');
  for(const [start,end,replacement]of changes.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+replacement+text.slice(end);
  return text;
}
function patchNavigation(text){
  if(!text.includes('MobileStack'))return text;
  const items={
    'framer-1joxpu9':{before:'About',label:'Overview',href:{hash:':kIdsWxA43',webPageId:'augiA20Il'}},
    'framer-ugiv11':{before:'Features',label:'Use Cases',href:{hash:':neevpaqA3',webPageId:'augiA20Il'}},
    'framer-rkimcr':{before:'Testimonials',label:'Examples',href:{hash:':lsqKdDuWt',webPageId:'augiA20Il'}},
    'framer-172h146':{before:'Pricing',label:'Download for Mac',href:DOWNLOAD_URL},
    'framer-1kvcv6d':{before:'FAQ',label:'FAQ',href:{hash:':EArIols72',webPageId:'augiA20Il'}},
  };
  const changes=[];let updated=0;
  const value=node=>node?.type==='StringLiteral'?node.value:node?.type==='TemplateLiteral'&&node.quasis.length===1?node.quasis[0].value.cooked:null;
  const visit=(node,callback)=>{
    if(!node||typeof node!=='object')return;
    callback(node);
    for(const [key,child]of Object.entries(node)){
      if(['loc','start','end','extra','comments','tokens'].includes(key))continue;
      if(Array.isArray(child))for(const item of child)visit(item,callback);else if(child&&typeof child==='object')visit(child,callback);
    }
  };
  visit(parse(text,{sourceType:'module'}),node=>{
    if(node.type!=='ObjectExpression')return;
    const className=node.properties.find(prop=>prop.type==='ObjectProperty'&&(prop.key.name||prop.key.value)==='className');
    const item=items[value(className?.value)];
    if(!item)return;
    updated++;
    visit(node,child=>{
      if(child.type!=='ObjectProperty')return;
      const key=child.key.name||child.key.value;
      if(key==='href')changes.push([child.value.start,child.value.end,JSON.stringify(item.href)]);
      if((key==='children'||key==='data-framer-name')&&value(child.value)===item.before)changes.push([child.value.start,child.value.end,JSON.stringify(item.label)]);
    });
  });
  if(updated!==5)throw new Error('Mobile navigation changed upstream; review links before exporting.');
  for(const [start,end,replacement]of changes.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+replacement+text.slice(end);
  // Keep the download last, as on desktop. The open/close handlers stay intact.
  visit(parse(text,{sourceType:'module'}),node=>{
    if(node.type!=='ObjectExpression')return;
    const property=key=>node.properties.find(prop=>prop.type==='ObjectProperty'&&(prop.key.name||prop.key.value)===key);
    if(value(property('className')?.value)!=='framer-3ifllf')return;
    const children=property('children')?.value;
    if(children?.type!=='ArrayExpression'||children.elements.length!==5)throw new Error('Unexpected mobile menu order');
    const items=children.elements.map(item=>text.slice(item.start,item.end));
    if(items[3].includes('Download for Mac'))text=text.slice(0,children.start)+'['+[items[0],items[1],items[2],items[4],items[3]].join(',')+']'+text.slice(children.end);
  });
  return text;
}
function patchMobileHTML(html){
  const links=[
    ['framer-1joxpu9','About','Overview',BASE+'#features'],
    ['framer-ugiv11','Features','Use Cases',BASE+'#usecases'],
    ['framer-rkimcr','Testimonials','Examples',BASE+'#pricing-1'],
    ['framer-172h146','Pricing','Download for Mac',DOWNLOAD_URL],
  ];
  for(const [className,before,label,href]of links){
    let offset=0;
    while(true){
      const start=html.indexOf('<div class="'+className+'"',offset);
      if(start<0)break;
      const tags=/<\/?div\b[^>]*>/g;tags.lastIndex=start;let depth=0,end;
      for(let match;(match=tags.exec(html));){depth+=match[0].startsWith('</')?-1:1;if(depth===0){end=tags.lastIndex;break;}}
      if(!end)throw new Error('Unclosed mobile navigation item');
      const replacement=html.slice(start,end).replace(/href="[^"]*"/g,'href="'+href+'"').replaceAll('>'+before+'<','>'+label+'<').replace('data-framer-name="'+before+'"','data-framer-name="'+label+'"');
      html=html.slice(0,start)+replacement+html.slice(end);offset=start+replacement.length;
    }
  }
  return html;
}
async function fetchOK(url){
  let failure;
  for(let attempt=0;attempt<3;attempt++){
    try{const r=await fetch(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error(`HTTP ${r.status}: ${url}`);return r;}catch(e){failure=e;if(attempt<2)await new Promise(r=>setTimeout(r,1000*(attempt+1)));}
  }
  throw failure;
}
fs.mkdirSync(OUTPUT,{recursive:true});
const sitemap=await(await fetchOK(new URL('sitemap.xml',SOURCE))).text();
const routeUrls=[...new Set([SOURCE,...[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>decode(match[1]))])];
if(routeUrls.length>20)throw new Error('Unexpected page count; review source sitemap.');
const pages=[];
for(const sourceUrl of routeUrls){
  const url=new URL(sourceUrl);
  if(url.origin!==new URL(SOURCE).origin||!/^\/(?:[a-zA-Z0-9_-]+\/?)*$/.test(url.pathname))throw new Error('Unexpected source page: '+sourceUrl);
  let html=await(await fetchOK(sourceUrl)).text();
  const sourceHash=crypto.createHash('sha256').update(html).digest('hex');
  const publishedAt=html.match(/<!-- Published (.*?) -->/)?.[1]||null;
  html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,tag=>/events\.framer\.com|__framer_force_showing_editorbar_since/.test(tag)?'':tag);
  html=html.replace(/<link\b[^>]*rel="preconnect"[^>]*>/gi,'');
  html=html.replace(/<meta\b[^>]*name="framer-search-index(?:-fallback)?"[^>]*>/gi,'');
  html=html.replace(/<!-- Made in Framer[^>]*-->/g,'');
  const title=url.pathname==='/'?'Vivid Flow — AI Creative Workflows for Mac':url.pathname==='/terms'?'Privacy Policy — Vivid Flow':null;
  if(title)html=html.replace(/<title>[^<]*<\/title>/,'<title>'+title+'</title>');
  html=html.replaceAll('Dream Motion - AI Image and Video Generator','Vivid Flow — AI Creative Workflows for Mac');
  html=html.replaceAll('Create AI images and videos for campaigns, product stories, ads, and social content with Dream Motion.','Explore images, video, and 3D concepts in Vivid Flow. A visual AI creative workspace for Mac.');
  // Resolve page-relative navigation before GitHub adds directory trailing slashes.
  html=html.replace(/href="([^"]+)"/g,(whole,value)=>{
    if(value.startsWith('#'))return whole;
    let link;try{link=new URL(decode(value),sourceUrl);}catch{return whole;}
    if(link.origin!==new URL(SOURCE).origin)return whole;
    return 'href="'+BASE+link.pathname.slice(1)+link.search.replaceAll('&','&amp;')+link.hash+'"';
  });
  html=html.replaceAll(SOURCE,TARGET);
  discover(html,sourceUrl);
  const route=url.pathname.replace(/^\/|\/$/g,'');
  pages.push({source:sourceUrl,route,file:route?route+'/index.html':'index.html',sourceHtmlSha256:sourceHash,sourcePublishedAt:publishedAt,html});
}
let downloaded=0;
while(true){
  const batch=[...assets.values()].filter(a=>a.status==='pending').slice(0,6);
  if(!batch.length)break;
  await Promise.all(batch.map(async asset=>{
    asset.status='loading';const response=await fetchOK(asset.url);const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes.length>95*1024*1024)throw new Error('Asset exceeds repository file limit: '+asset.url);
    asset.bytes=bytes.length;
    if(textExt.test(new URL(asset.url).pathname)){
      let text=bytes.toString('utf8');
      if(new URL(asset.url).pathname.includes('/script_main.'))text=patchMain(text);
      text=patchNavigation(text);
      text=updatePrivacyRuntime(text);
      asset.text=text;discover(text,asset.url);
    }else asset.binary=bytes;
    asset.status='ready';downloaded++;
  }));
  console.log(`Downloaded ${downloaded} assets; ${[...assets.values()].filter(a=>a.status==='pending').length} queued`);
  if(assets.size>400)throw new Error('Unexpected asset graph size; review dependencies.');
}
function rewrite(text){
  text=updateDownloadLinks(text);
  // Desktop/mobile use-case sections share the public navigation anchor.
  text=text.replaceAll('usecases-1','usecases');
  // Keep the product name together in the Creations heading, including hydration.
  text=text.replaceAll('See Vivid Flow in ', 'See Vivid\u00a0Flow in ');
  // Longer strings first, so a base URL cannot consume a queried variant.
  for(const asset of [...assets.values()].sort((a,b)=>b.url.length-a.url.length)){
    const local=BASE+asset.local;
    text=text.split(asset.url.replaceAll('&','&amp;')).join(local);
    text=text.split(asset.url).join(local);
  }
  return text;
}
// Assets are generated together; remove obsolete runtime versions after all fetches succeed.
fs.rmSync(path.join(OUTPUT,'assets'),{recursive:true,force:true});
for(const asset of assets.values()){
  const file=path.join(OUTPUT,asset.local);fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,asset.text!==undefined?versionRuntimeLinks(rewrite(asset.text)):asset.binary);
}
const entry=[...assets.values()].find(asset=>new URL(asset.url).pathname.includes('/script_main.'));
const revision=entry?crypto.createHash('sha256').update(versionRuntimeLinks(rewrite(entry.text))).digest('hex').slice(0,12):null;
// No host badge is mounted: the copied site's bootstrap no longer starts it.
function removeBadgeElement(document){
  const start=document.indexOf('<div id="__framer-badge-container"');
  if(start<0)return document;
  const tags=/<\/?div\b[^>]*>/g;tags.lastIndex=start;let depth=0;
  for(let match; (match=tags.exec(document));){
    depth+=match[0].startsWith('</')?-1:1;
    if(depth===0)return document.slice(0,start)+document.slice(tags.lastIndex);
  }
  throw new Error('Unclosed badge container');
}
for(const page of pages){
  let html=rewrite(page.html);
  if(entry)html=html.replaceAll(BASE+entry.local,BASE+entry.local+'?v='+revision);
  html=removeBadgeElement(html);
  html=patchMobileHTML(html);
  html=updatePrivacyHTML(html);
  html=html.replaceAll('#testimonials','#pricing-1');
  html=html.replace('</head>','<link rel="stylesheet" href="/vivid-flow/hosting.css"><style>html{scroll-padding-top:100px}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto!important}}</style></head>');
  const file=path.join(OUTPUT,page.file);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,versionRuntimeLinks(html));
}
fs.writeFileSync(path.join(OUTPUT,'.nojekyll'),'');
fs.writeFileSync(path.join(OUTPUT,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+TARGET+'sitemap.xml\n');
fs.writeFileSync(path.join(OUTPUT,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(page=>'<url><loc>'+TARGET+page.route+'</loc></url>').join('')+'</urlset>\n');
fs.writeFileSync(path.join(OUTPUT,'404.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — Vivid Flow</title><style>body{background:#0a0a0a;color:#fff;font:20px system-ui;padding:15vh 10vw}a{color:#7cd9ff}</style><h1>Page not found</h1><p>Find your way back to Vivid Flow.</p><a href="'+BASE+'">Back to the website</a></html>');
fs.mkdirSync('reports',{recursive:true});
fs.writeFileSync('reports/export.json',JSON.stringify({source:SOURCE,target:TARGET,exportedAt:new Date().toISOString(),pages:pages.map(({html,...page})=>page),assets:[...assets.values()].map(({url,local,bytes})=>({url,local,bytes})),hostBadgeBootstrapRemoved:true,hostEditorAndAnalyticsBootstrapRemoved:true},null,2)+'\n');
console.log('Export complete:',pages.length,'pages;',assets.size,'assets');
