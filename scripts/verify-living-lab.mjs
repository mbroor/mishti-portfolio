import fs from 'node:fs';
import path from 'node:path';
const out = path.resolve('dist');
const source = path.resolve('public/preview');
const pages = [
'index.html','research-projects.html','experience.html',
'technical-blogs.html','my-artwork.html','ask-about-mishti.html'];
let assertions = 0;
function assert(cond, explanation) {
  assertions++;
  if (!cond) throw new Error(explanation);
}
function read(file) {return fs.readFileSync(path.join(out, file),'utf8');}
for(const page of pages) {
  assert(fs.existsSync(path.join(out,page)), 'Missing root HTML page ' + page);
  const html = read(page);
  assert(html.includes('</html>'), 'Incomplete HTML page ' + page);
  assert(html.includes('https://mishtibroor.com/'), 'Missing canonical metadata ' + page);
  assert(!html.includes('/mishti-portfolio/'), 'Legacy project base path in ' + page);
  assert(html.includes('mb-chat.js'), 'Professional chat missing on ' + page);
  assert(!/[↗↓→⟶←↑]/.test(html), 'Decorative arrow remains on ' + page);
  assert(html.includes('theme.css?v=20261227-arrowfree-projectvisuals-footer'), 'Updated footer stylesheet missing on ' + page);
  const attrs = [...html.matchAll(/(?:href|src|data-art)="([^"]+)"/g)].map(m=>m[1]);
  for(let value of attrs) {
    if(value.startsWith('#')||/^(?:https?:|mailto:|tel:|data:)/i.test(value))continue;
    const relative=decodeURIComponent(value.split('?')[0].split('#')[0].replace(/^\//,''));
    if(!relative)continue;
    const dest = path.resolve(out, relative);
    assert(dest.startsWith(out+path.sep) && fs.existsSync(dest),
      page + ' points to missing local asset ' + value);
  }
}
for(let n=1;n<=22;n++){
  const image = 'images/artwork/page-' + String(n).padStart(2,'0')+'.jpg';
  assert(fs.existsSync(path.join(out,image)), 'Missing artwork: '+image);
}
const researchPage=read('research-projects.html');
assert(researchPage.includes('id="eeg-prototypes"')&&researchPage.includes('/images/eeg-attachments-in-use.jpg'),'Physical EEG prototype visual missing');
assert(fs.existsSync(path.join(out,'images','eeg-attachments-in-use.jpg')),'Missing fabricated electrode figure');
assert(researchPage.indexOf('id="eeg-cad"')<researchPage.indexOf('id="eeg-prototypes"'),'CAD gallery must precede physical prototype evidence');
assert(researchPage.includes('id="eeg-cad"') && researchPage.includes('cad-gallery.js?v=20261227-cad'), 'Electrode CAD gallery missing');
assert((researchPage.match(/data-cad-model="/g)||[]).length===6, 'Expected all six electrode configurations');
for(const slug of ['natural-unbraided','braided-short','braided-medium','braided-long','braided-extra-long','natural-twists']){
  const glb=path.join(out,'models','eeg-cad',slug+'.glb');
  const render=path.join(out,'images','eeg-cad',slug+'.webp');
  assert(fs.existsSync(glb)&&fs.existsSync(render),'Missing CAD model or render: '+slug);
  const bytes=fs.readFileSync(glb);
  assert(bytes.toString('ascii',0,4)==='glTF'&&bytes.readUInt32LE(4)===2&&bytes.readUInt32LE(8)===bytes.length,'Invalid GLB: '+slug);
  assert(researchPage.includes('/models/eeg-cad/'+slug+'.glb'),'Missing CAD selector: '+slug);
}
assert(fs.existsSync(path.join(out,'cad-gallery.js')),'CAD gallery script not deployed');
assert(researchPage.includes('id="forge"'), 'FORGE project section not found');
assert(researchPage.includes('A Wearable-Centric EEG Benchmark'), 'FORGE project title missing');
assert(researchPage.includes('85.4%') && researchPage.includes('90.6%'), 'FORGE workload comparison missing');
assert(researchPage.includes('href="/docs/forge-eeg-poster.pdf"'), 'FORGE final poster link missing');
assert(researchPage.includes('href="#forge"'), 'FORGE navigation link missing');
assert(researchPage.includes('https://github.com/mbroor/Novel-EEG-Electrodes'), 'Novel EEG electrodes source repository link missing');
assert(researchPage.includes('3D-printable electrode STL files'), 'Missing transparent repository description');
const spinalHtml=read('research-projects.html');
for(const photo of ["IMG_2712.jpeg","IMG_6758.jpeg","1000009597.jpeg"]) {
  assert(fs.existsSync(path.join(out,'images',photo)), 'Missing uploaded spinal gallery photo: '+photo);
  assert(spinalHtml.includes('/images/'+photo), 'Spinal project does not display '+photo);
}
assert(spinalHtml.includes('rp-spinal-gallery'), 'Spinal gallery markup missing');
const eeg=read('research-projects.html');
for (const image of ['IMG_2624 2.jpeg','IMG_6901 2.jpeg']) {
  assert(fs.existsSync(path.join(out,'images',image)), 'Uploaded EEG photo is missing: '+image);
  assert(eeg.includes('/images/'+encodeURIComponent(image)), 'EEG photo not linked in research page: '+image);
}
assert(eeg.includes('rp-eeg-new-gallery'), 'New EEG research gallery not found');
const eegPage=read('research-projects.html');
assert(eegPage.includes('With my coauthor and Sparky, UIC’s mascot.'), 'Missing UIC mascot caption');
assert(eegPage.includes('At CAURS with my coauthor and PI'), 'Missing CAURS caption');
const home=read('index.html');
const projectGrid=home.match(/<div class="home-project-grid">([\s\S]*?)<\/div><div class="page-links">/)?.[1]||'';
for(const id of ['eeg','forge','spinal','decoding']){
  const card=projectGrid.match(new RegExp('<a href="research-projects\\.html#'+id+'"[^>]*>([\\s\\S]*?)<\\/a>'))?.[1]||'';
  assert(card.includes('<img '), 'Featured project requires a visual: '+id);
}
for(const asset of ['images/forge-eeg-poster.webp','images/motor-imagery-csp-patterns.png','images/motor-imagery-accuracy.png']){
  assert(fs.existsSync(path.join(out,asset)), 'Featured project image missing: '+asset);
  assert(projectGrid.includes('/'+asset), 'Featured image not displayed: '+asset);
}

const ogImage = '<meta property="og:image" content="https://mishtibroor.com/images/eeg-poster-solo.jpeg"';
assert(home.includes(ogImage), 'Homepage must use the solo presentation photo for social preview');
assert(home.includes('name="twitter:image" content="https://mishtibroor.com/images/eeg-poster-solo.jpeg"'), 'Twitter preview image missing');
assert(home.includes('property="og:url" content="https://mishtibroor.com/"'), 'Canonical social URL mismatch');
assert(home.includes('og:image:alt'), 'Social image alternative text missing');
assert(home.includes('src="/images/eeg-poster-solo.jpeg" alt="Mishti Broor presenting'), 'Featured image still shows group');
assert(fs.existsSync(path.join(out,'images','eeg-poster-solo.jpeg')), 'Social preview photo missing from build');
assert(home.includes("Before the data, there's a device. <em>Before the device, there's a person.</em>"), 'Personal portfolio headline missing');
assert(home.includes("Hi, I'm Mishti, a biomedical engineering master's student at Northwestern. I work across neural sensing, bioelectronics, and medical device development."), 'Personal portfolio introduction missing');
const heroLinks=home.match(/<div class="hero-links">([\s\S]*?)<\/div>/)?.[1]||'';
assert(heroLinks.includes('href="research-projects.html">Explore my work</a>') && heroLinks.includes('href="#about">Get to know me</a>') && heroLinks.includes('>Résumé</a>'), 'Homepage highlighted navigation labels missing');
assert(!/[↗↓→⟶]/.test(heroLinks), 'Unexpected arrows in homepage hero navigation');
assert(home.includes('homepage-hero-refinement') && home.includes('background-color: #593943'), 'Highlighted homepage link styling missing');
assert(!home.includes('Turning neural engineering into'), 'Old EEG-specific headline remains');
assert(!home.includes('Designing for better scalp contact.'), 'Old EEG-specific focus card remains');
assert((home.match(/data-precision-card(?=\s)/g)||[]).length===4, 'Expected four scroll-focus portfolio areas');
assert(!home.includes('focus-editorial-sheet') && !home.includes('focus-document-sheet'), 'Placeholder writing or résumé graphic remains');
assert(home.includes('Meta Neural Band, demystified') && home.includes('Inside Muse S Athena') && home.includes('Oura Ring Gen 4'), 'Selected technical writing missing');
assert(home.includes('1st</strong>') && home.includes('4th overall among 200+ projects'), 'Verified engineering achievement missing');
assert(home.includes('href="experience.html">View experience</a>'), 'Experience action missing');
for (const page of ['research-projects.html','experience.html','technical-blogs.html','my-artwork.html']) {
 assert(home.includes('href="'+page+'"'), 'Missing homepage section link: '+page);
}
const { Script } = await import('node:vm');
for (const script of [...home.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)]) {
 if (script[1].trim()) new Script(script[1], {filename:'homepage-inline.js'});
}
assert(home.includes('id="about"') && home.includes('home-education'), 'Merged personal background missing');
assert(home.includes('research-projects.html#sfn'), 'Homepage SfN feature missing');
assert(home.includes('/docs/mishti-broor-resume.pdf'), 'Direct résumé link missing');
assert(read('experience.html').includes('id="skills"'), 'Merged technical skills missing');
assert(read('about-me.html').includes('/#about'), 'About redirect missing');
assert(read('skills.html').includes('/experience.html#skills'), 'Skills redirect missing');
assert(read('resume.html').includes('url=/docs/mishti-broor-resume.pdf'), 'Résumé redirect missing');
assert(researchPage.includes('id="sfn"') && researchPage.includes('PSTR159.03'), 'SfN presentation record missing');
for(const photo of ['poster','discussion','poster-audience','team','bci-panel','bci-session','lecture']){
  const asset='images/sfn/'+photo+'.webp';
  assert(fs.existsSync(path.join(out,asset)),'Missing SfN photo: '+photo);
  assert(researchPage.includes('/'+asset),'SfN gallery photo missing: '+photo);
}
for(const page of pages){
  const html=read(page);
  const nav=html.match(/<nav class="navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1]||'';
  assert(nav.includes('href="/docs/mishti-broor-resume.pdf"'), 'Updated résumé link missing on '+page);
 assert(nav.includes('>Writing</a>') && nav.includes('>Artwork</a>') && nav.includes('nav-resume'),'Consolidated navigation missing on '+page);
  assert(!nav.includes('about-me.html') && !nav.includes('skills.html') && !nav.includes('class="more"'),'Redundant navigation on '+page);
}
assert(home.includes('data-precision-card'), 'Scroll interaction missing');
assert(fs.existsSync(path.join(out,'mb-chat.js')),'Chat JS missing');
assert(fs.existsSync(path.join(out,'mb-chat.css')),'Chat CSS missing');
const blog=read('technical-blogs.html');
const moved=[...blog.matchAll(/https:\/\/sites\.google\.com\/view\/mishti-broor\/technical-blogs\/[a-z0-9-]+/g)];
assert(moved.length===37,'Expected 37 working-source article links, found '+moved.length);
assert(!blog.includes('https://www.mishtibroor.com/technical-blogs/'), 'Old blog links were not migrated');
for(const redirect of ['preview/index.html','preview/my-artwork.html','technical-blogs/index.html','about-me/index.html']){
 assert(fs.existsSync(path.join(out,redirect)), 'Missing legacy redirect '+redirect);
}
assert(read('CNAME').trim()==='mishtibroor.com','Domain metadata missing');
const {execFileSync}=await import('node:child_process');
execFileSync(process.execPath,['scripts/test-chat-professional.mjs'],{stdio:'inherit'});
const chatPage=read('mb-chat.js');
assert(!/[↗↓→⟶←↑]/.test(chatPage), 'Decorative arrow remains in chat labels');
assert(chatPage.includes('>Full page</a>') && chatPage.includes('>Send</button>') && chatPage.includes('>Open email draft</button>'), 'Text-first chat labels missing');
assert(/footer\.sitefoot\s*\{\s*display:block;/.test(read('theme.css')), 'Footer must stack its primary and copyright rows');
assert(/\.sitefoot>\.footfine\s*\{[\s\S]*?margin:26px auto 0;/.test(read('theme.css')), 'Footer copyright needs separate spacing');
assert(read('theme.css').includes('--action-light:#e7d6ce') && read('theme.css').includes('--action-dark:#593943'), 'Shared highlight styles missing');
assert((read('my-artwork.html').match(/<b aria-hidden="true">View<\/b>/g)||[]).length===22, 'Artwork cards need clear View labels');
assert(chatPage.includes('mailto:mishtibroor2028@u.northwestern.edu'), 'Missing visitor email draft path');
assert(chatPage.includes('mb-inquiry-form'), 'Missing professional inquiry form');
console.log('Living Lab build passed '+assertions+' link, page, art, and domain checks.');
