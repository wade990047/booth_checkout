const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
process.chdir(root);

function walk(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const file=path.join(dir,entry.name);
  return entry.isDirectory()?walk(file):[file];
 });
}

for(const file of walk(root)){
 if(file.endsWith('.js'))new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
 if(!file.endsWith('.html'))continue;
 const html=fs.readFileSync(file,'utf8');
 for(const [,canonical,url] of html.matchAll(/(<link rel="canonical" )?(?:src|href)="([^"#]+)"/g)){
  if(canonical && url.startsWith('https://'))continue;
  const [relative]=url.split(/[?#]/,1);
  if(!fs.existsSync(path.resolve(path.dirname(file),relative)))throw Error('Missing '+url+' in '+file);
 }
}

for(const file of fs.readdirSync(path.join(root,'tools/tests'))){
 cp.execFileSync(process.execPath,[path.join(root,'tools/tests',file)],{stdio:'inherit'});
}
console.log('PASS: all JS syntax and all HTML entry dependencies');
