// Metadata uses existing page copy and published organization details only.
export function seoData(project,page){
 const origin=/^https:\/\/[a-z0-9.-]+\/?$/i.test(project.domain||'')?project.domain.replace(/\/$/,''):'';
 const location=(project.footer||'').match(/·\s*([^,\n]+),\s*([A-Z]{2})\s+\d{5}/);
 const title=page.path==='/'?project.name+(location?' | '+location[1].trim()+', '+location[2]:''):page.title+' | '+project.name;
 const description=page.description||page.blocks?.find(b=>b.text&&!b.hiddenText?.includes('text'))?.text||project.tagline||'';
 return {origin,title,description,canonical:origin?origin+page.path:''};
}
export function seoHead(project,page,esc,safeUrl){
 const data=seoData(project,page),{origin,title,description,canonical}=data;
 const source=page.blocks?.find(b=>safeUrl(b.image,true))?.image||project.logo;
 const image=origin&&safeUrl(source,true)?new URL(source,origin).href:'';
 return `<title>${esc(title)}</title><meta name="description" content="${esc(description)}">${canonical?`<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">`:''}<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(project.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta name="twitter:card" content="summary">${image?`<meta property="og:image" content="${esc(image)}"><meta property="og:image:alt" content="${esc(page.blocks?.find(b=>b.image===source)?.alt||project.name)}">`:''}`;
}
export function organizationData(project,esc,safeUrl){
 const {origin,description}=seoData(project,project.pages.find(p=>p.path==='/')||{});if(!origin)return '';
 const fields=[['name',project.name],['url',origin+'/'],['description',description]];
 if(safeUrl(project.logo,true))fields.push(['logo',new URL(project.logo,origin).href]);
 for(const social of project.socials||[])if(/^https:\/\//.test(safeUrl(social.url)))fields.push(['sameAs',social.url]);
 const email=(project.footer||'').match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0],phone=(project.footer||'').match(/\b\d{3}[. -]\d{3}[. -]\d{4}\b/)?.[0];
 const address=(project.footer||'').split('\n').find(line=>/\b[A-Z]{2}\s+\d{5}\b/.test(line));if(address)fields.push(['address',address]);
 if(email)fields.push(['email',email]);if(phone)fields.push(['telephone',phone]);
 return fields.map(([key,value])=>`<meta itemprop="${key}" content="${esc(value)}">`).join('');
}
