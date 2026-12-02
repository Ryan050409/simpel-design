/**
 * Football Tracker - opschonen en ordenen in één bestand.
 * Gebruik in de projectroot: node css-definitief.cjs
 * Optioneel: node css-definitief.cjs App.cleaned.css
 * Schrijft App.definitief.css; bronbestanden blijven ongewijzigd.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const projectRequire = createRequire(path.join(process.cwd(), 'package.json'));
let postcss;
try { postcss = projectRequire('postcss'); }
catch {
  try { postcss = createRequire(projectRequire.resolve('vite/package.json'))('postcss'); }
  catch { console.error('PostCSS ontbreekt. Voer eerst npm install uit in de projectmap.'); process.exit(1); }
}
const groups = [
  ['general', 'Algemene styling, thema en gedeelde regels'],
  ['nav', 'Header, navigatie, profiel en authenticatie'],
  ['home', 'Homepage'],
  ['dashboard', 'Dashboard'],
  ['matches', 'Wedstrijdenpagina'],
  ['matchcenter', 'Match Center, wedstrijdstatistieken en opstellingen'],
  ['standings', 'Competitiestand'],
  ['players', 'Spelerspagina en spelerdetails'],
  ['ranking', 'Spelersranglijst'],
  ['compare', 'Spelers vergelijken'],
  ['clubs', 'Cluboverzicht'],
  ['clubdetail', 'Clubdetails'],
  ['admin', 'Beheercentrum'],
  ['audit', 'Auditlog'],
  ['forms', 'Gedeelde formulieren en modals'],
  ['help', 'Help en FAQ'],
];
const groupIndex = Object.fromEntries(groups.map(([key], i) => [key, i]));
const general = 0;
let jsxElements = null;
const selectorCache = new Map();
const sharedClasses = new Set([
  'app','light','dark','active','played','upcoming','warning','is-favorite',
  'stat-card','stats-grid','player-number','player-position','player-team',
  'player-assists','player-scorer','admin-empty-state','admin-primary-button',
  'page-header','add-button',
]);
// HomePage en Dashboard hergebruiken dezelfde wedstrijdmarkup.
const sharedHome = new Set(['home-page-match','home-page-match-date','home-page-match-list','home-page-match-score','home-page-match-teams']);
function owner(c) {
  if (sharedClasses.has(c) || sharedHome.has(c) || /^result-/.test(c)) return null;
  if (/^(nav(?:-|$)|mobile-|profile-)/.test(c)) return 'nav';
  if (/^(home-page(?:-|$)|featured-team-)/.test(c)) return 'home';
  if (/^(dashboard(?:-|$)|goals-(?:bar|comparison)|team-stat(?:s|-))/.test(c) || /^stat-(wins|losses|draws|points|percentage)$/.test(c)) return 'dashboard';
  if (/^(match-modal(?:-|$)|match-head-to-head(?:-|$)|match-form-result(?:s|$)|lineup-|pitch-|substitute-)/.test(c)) return 'matchcenter';
  if (/^(matches(?:-|$)|match-card(?:-|$)|match-filter(?:-|$)|match-details-button$|match-score$|match-status-filter$|score-|status-(played|upcoming)$|team-multiselect(?:-|$)|match-form-(?:team|grid)$)/.test(c)) return 'matches';
  if (/^standings(?:-|$)/.test(c)) return 'standings';
  if (/^(players-compare-page$|compare-)/.test(c)) return 'compare';
  if (/^(players-ranking(?:-|$)|ranking-)/.test(c)) return 'ranking';
  if (/^(players(?:-|$)|player-(?:card|details|filter|fullname|info|search|stat|team-filter)|team-filter-|scroll-top-button$)/.test(c)) return 'players';
  if (/^(club-detail(?:-|$)|club-match(?:es|-)|club-stat(?:s|-))/.test(c)) return 'clubdetail';
  if (/^(clubs(?:-|$)|club-card(?:-|$)|club-favorite$|club-logo-placeholder$|club-search$)/.test(c)) return 'clubs';
  if (/^audit-/.test(c)) return 'audit';
  if (/^admin-/.test(c)) return 'admin';
  if (/^(modal(?:-|$)|form-|h2-player$|back-player-button$|save-player-button$)/.test(c)) return 'forms';
  if (/^(help-page(?:-|$)|faq-)/.test(c)) return 'help';
  return null;
}
const route = { home:'home', dashboard:'dashboard', matches:'matches', matchcenter:'matches', standings:'standings', players:'players', ranking:'ranking', compare:'compare', clubs:'clubs', clubdetail:'clubdetail', admin:'admin', audit:'admin', help:'help' };
function splitTop(s, delim=',') {
  const out=[]; let start=0, p=0,b=0,q='';
  for(let i=0;i<s.length;i++) {
    const c=s[i]; if(c==='\\'){i++;continue;}
    if(q){if(c===q)q='';continue;}
    if(c==='"'||c==="'"){q=c;continue;}
    if(c==='(')p++; else if(c===')')p--; else if(c==='[')b++; else if(c===']')b--;
    if(!p&&!b&&c===delim){out.push(s.slice(start,i).trim());start=i+1;}
  }
  out.push(s.slice(start).trim()); return out;
}
function balancedEnd(s,start,open,close){let n=0,q='';for(let i=start;i<s.length;i++){const c=s[i];if(c==='\\'){i++;continue;}if(q){if(c===q)q='';continue;}if(c==='"'||c==="'"){q=c;continue;}if(c===open)n++;if(c===close&&--n===0)return i;}return -1;}
const cmpSpec=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
// Supported selector forms include all pseudo-classes in the reviewed App.css.
// Unknown syntax returns null so it cannot be assumed safe to reorder.
function selectorInfo(s){
  if(selectorCache.has(s))return selectorCache.get(s);
  if(/\\|\|\||\/\*/.test(s)) return {spec:null,tag:null,id:null,pseudo:null,owners:[]};
  let spec=[0,0,0], plain='', pseudo=null, known=true;
  for(let i=0;i<s.length;){
    const c=s[i];
    if(c==='['){const e=balancedEnd(s,i,'[',']');if(e<0){known=false;break;}spec[1]++;plain+='[ATTR]';i=e+1;continue;}
    if(c===':'){
      const m=s.slice(i).match(/^(:{1,2})([\w-]+)/);if(!m){known=false;break;}
      const n=m[2].toLowerCase();i+=m[0].length;
      if(m[1]==='::'||['before','after','first-line','first-letter'].includes(n)) {spec[2]++;pseudo=n;plain+='::'+n;}
      else if(s[i]!=='('){spec[1]++;plain+=':'+n;}
      if(s[i]==='('){const e=balancedEnd(s,i,'(',')');if(e<0){known=false;break;}
        const arg=s.slice(i+1,e);
        if(['is','not','has','where'].includes(n)){
          if(n!=='where'){const specs=splitTop(arg).map(x=>selectorInfo(x).spec);if(specs.some(x=>x===null))known=false;else{const max=specs.sort(cmpSpec).at(-1);spec=spec.map((v,j)=>v+max[j]);}}
        }else if(['nth-child','nth-last-child','nth-of-type','nth-last-of-type','lang','dir'].includes(n)){spec[1]++;if(/\bof\b/.test(arg))known=false;}
        else{known=false;}
        plain+=':'+n+'()';i=e+1;
      }
      continue;
    }
    if(c==='.'||c==='#'){
      const m=s.slice(i+1).match(/^[\w-]+/);if(!m){known=false;break;}
      spec[c==='#'?0:1]++;plain+=c+m[0];i+=m[0].length+1;continue;
    }
    if(/[a-zA-Z_-]/.test(c)){
      const m=s.slice(i).match(/^[\w-]+/);if(!m){known=false;break;}
      spec[2]++;plain+=m[0];i+=m[0].length;continue;
    }
    if(!/[\s>*+~]/.test(c))known=false;
    plain+=c;i++;
  }
  const positive=[...plain.matchAll(/\.([\w-]+)/g)].map(m=>m[1]);
  const owners=[...new Set(positive.map(owner).filter(Boolean))];
  const subjects=plain.trim().split(/\s+|[>+~]/).filter(Boolean), subject=subjects.at(-1)||'';
  const tag=subject.match(/^[a-zA-Z][\w-]*/)?.[0].toLowerCase()||null;
  const id=subject.match(/#([\w-]+)/)?.[1]||null;
  // Sibling combinators can connect different elements; do not infer exclusive route there.
  const routes=/[+~]/.test(plain)?[]:[...new Set(owners.map(x=>route[x]).filter(Boolean))];
  const classes=[...subject.matchAll(/\.([\w-]+)/g)].map(m=>m[1]);
  const info={spec:known?spec:null,tag,id,pseudo,owners,routes,classes,positive};
  if(jsxElements&&known&&classes.length){info.elements=new Set();for(let i=0;i<jsxElements.length;i++){const e=jsxElements[i];if((!tag||!e.tag||tag===e.tag)&&classes.every(c=>e.classes.has(c)||e.patterns.some(p=>p.test(c))))info.elements.add(i);}}
  selectorCache.set(s,info);return info;
}
function groupFor(selector){
  const infos=splitTop(selector).map(selectorInfo);
  const categories=infos.map(x=>{
    const owners=x.owners;
    if(owners.length===1)return owners[0];
    if(owners.length>1){
      // A scoped rule belongs to its containing page; cross-page lists stay shared.
      if(owners.every(o=>['matches','matchcenter'].includes(o)))return owners.includes('matchcenter')?'matchcenter':'matches';
      if(owners.every(o=>['admin','audit'].includes(o)))return owners.includes('audit')?'audit':'admin';
      if(owners.includes('forms')&&owners.length===2)return owners.find(o=>o!=='forms');
    }
    return 'general';
  });
  if(categories.every(x=>x===categories[0]))return groupIndex[categories[0]];
  return general;
}
const keyframeOwner={matchOverlayIn:'matchcenter',matchModalIn:'matchcenter',scrollTopSlideIn:'players',teamDropdownOpen:'matches'};
function family(p){
  if(p.startsWith('--'))return p;
  if(/^(?:min-|max-)?(?:width|height|inline-size|block-size)$/.test(p))return 'dimensions';
  if(/^(?:top|right|bottom|left|inset(?:-|$))/.test(p))return 'inset';
  if(/^(?:font(?:-|$)|line-height$)/.test(p))return 'font';
  if(/^(?:place-|align-|justify-)/.test(p))return 'alignment';
  if(/^(?:row-gap|column-gap|gap)$/.test(p))return 'gap';
  if(/^(?:grid(?:-|$))/.test(p))return 'grid';
  for(const name of ['background','border','margin','padding','flex','animation','transition','outline','overflow','text-decoration','list-style'])if(p===name||p.startsWith(name+'-'))return name;
  return p;
}
function declarations(node){return (node.nodes||[]).filter(n=>n.type==='decl').map(n=>({p:n.prop.startsWith('--')?n.prop:n.prop.toLowerCase(),v:n.value,i:!!n.important,f:family(n.prop.startsWith('--')?n.prop:n.prop.toLowerCase())}));}
function propConflict(a,b){
  for(const x of a)for(const y of b){
    if(x.i!==y.i)continue;
    if(x.p===y.p&&x.v===y.v)continue;
    if(x.f===y.f||((x.p==='all'||y.p==='all')&&!x.p.startsWith('--')&&!y.p.startsWith('--')))return true;
  }
  return false;
}
function couldMatch(a,b){
  // Empty sets mean no matching subject class combination in the inspected JSX.
  if((a.elements&&a.elements.size===0)||(b.elements&&b.elements.size===0))return false;
  if(a.elements&&b.elements&&a.elements.size&&b.elements.size){const small=a.elements.size<b.elements.size?a.elements:b.elements,large=small===a.elements?b.elements:a.elements;if(![...small].some(i=>large.has(i)))return false;}
  if(jsxElements&&a.elements&&a.elements.size&&b.tag&&!b.classes?.length&&![...a.elements].some(i=>!jsxElements[i].tag||jsxElements[i].tag===b.tag))return false;
  if(jsxElements&&b.elements&&b.elements.size&&a.tag&&!a.classes?.length&&![...b.elements].some(i=>!jsxElements[i].tag||jsxElements[i].tag===a.tag))return false;
  if(a.spec&&b.spec&&cmpSpec(a.spec,b.spec)!==0)return false;
  if(a.spec&&b.spec){if(a.pseudo!==b.pseudo)return false;if(a.tag&&b.tag&&a.tag!==b.tag)return false;if(a.id&&b.id&&a.id!==b.id)return false;}
  return true;
}
// Inspect actual JSX class combinations. Conditional branches are deliberately
// unioned, so even mutually exclusive variants may be treated as overlapping.
function collectJsxElements(){
  let ts;
  try { ts=projectRequire('typescript'); } catch { return null; }
  const elements=[];let uncertain=false;
  const marker='\u0000';
  const product=(a,b)=>{if(a.length*b.length>128)return [marker];return a.flatMap(x=>b.map(y=>x+y));};
  function values(e){
    if(!e)return [''];
    if(ts.isStringLiteral(e)||ts.isNoSubstitutionTemplateLiteral(e))return [e.text];
    if(ts.isParenthesizedExpression(e)||ts.isNonNullExpression(e)||ts.isAsExpression(e))return values(e.expression);
    if(ts.isConditionalExpression(e))return [...values(e.whenTrue),...values(e.whenFalse)];
    if(ts.isTemplateExpression(e)){let a=[e.head.text];for(const span of e.templateSpans){a=product(a,values(span.expression));a=product(a,[span.literal.text]);}return a;}
    if(ts.isIdentifier(e)){if(e.text==='undefined'||e.text==='null')return [''];if(e.text==='theme')return ['light','dark'];return [marker];}
    if(ts.isArrayLiteralExpression(e)){let a=[''];for(const child of e.elements)a=product(product(a,values(child)),[' ']);return a;}
    if(ts.isCallExpression(e)&&ts.isPropertyAccessExpression(e.expression)){
      const n=e.expression.name.text;
      if(n==='join'||n==='filter')return values(e.expression.expression);
      if(n==='toLowerCase')return values(e.expression.expression).map(x=>x.toLowerCase());
      return [marker];
    }
    if(ts.isBinaryExpression(e)){
      const kind=e.operatorToken.kind;
      if(kind===ts.SyntaxKind.PlusToken)return product(values(e.left),values(e.right));
      if(kind===ts.SyntaxKind.AmpersandAmpersandToken)return ['',...values(e.right)];
      if(kind===ts.SyntaxKind.BarBarToken||kind===ts.SyntaxKind.QuestionQuestionToken)return [...values(e.left),...values(e.right)];
    }
    if(ts.isNumericLiteral(e))return [e.text];
    return [marker];
  }
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function add(tag,vals){
    const classes=new Set(),patterns=[];
    for(const v of vals)for(const token of v.split(/\s+/).filter(Boolean)){
      if(token.includes(marker))patterns.push(new RegExp('^'+token.split(marker).map(esc).join('.*')+'$'));
      else classes.add(token);
    }
    if(classes.size||patterns.length)elements.push({tag,classes,patterns});
  }
  function scan(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,entry.name);
      if(entry.isDirectory()){if(!['node_modules','dist','.git'].includes(entry.name))scan(file);continue;}
      if(!/\.[jt]sx?$/.test(entry.name))continue;
      const code=fs.readFileSync(file,'utf8');
      // A project with imperative class changes or injected HTML requires a separate analysis.
      if(/\.classList\b|\.className\s*=|\.setAttribute\(\s*['"]class['"]|dangerouslySetInnerHTML/.test(code))uncertain=true;
      if(!/\.[jt]sx$/.test(entry.name))continue;
      const sf=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true,/\.tsx$/.test(file)?ts.ScriptKind.TSX:ts.ScriptKind.JSX);
      if(sf.parseDiagnostics?.length)uncertain=true;
      function visit(n){
        if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
          const name=n.tagName.getText(sf);
          const tag=/^[a-z][\w-]*$/.test(name)?name.toLowerCase():null;
          let vals=[],spread=false;
          for(const attr of n.attributes.properties){
            if(ts.isJsxSpreadAttribute(attr)){spread=true;continue;}
            if(attr.name?.getText(sf)!=='className')continue;
            const init=attr.initializer;
            if(init&&ts.isStringLiteral(init))vals.push(init.text);
            else if(init&&ts.isJsxExpression(init))vals.push(...values(init.expression));
            else vals.push(marker);
          }
          if(spread)vals.push(marker);
          if(vals.length)add(tag,vals);
        }
        ts.forEachChild(n,visit);
      }
      visit(sf);
    }
  }
  if(!fs.existsSync(path.resolve('src')))return null;
  scan(path.resolve('src'));
  const htmlFile=path.resolve('index.html');
  if(fs.existsSync(htmlFile)){const html=fs.readFileSync(htmlFile,'utf8');for(const m of html.matchAll(/<([a-z][\w-]*)\b[^>]*?\bclass\s*=\s*(['"])(.*?)\2[^>]*>/gi))add(m[1].toLowerCase(),[m[3]]);}
  if(uncertain||!elements.length)return null;
  // #root is created from index.html, not from JSX; it has no page class.
  return elements;
}

// Keep known dynamic families even if the current data contains no such items.
const dynamicFamilies = /^(?:result-|stat-(?:wins|losses|draws|points|percentage)$|lineup-player-\d+$|standings-podium-\d+$|audit-action-)/;
const stats = { deadSelectors: 0, deadRules: 0, duplicates: 0, overridden: 0, emptyRules: 0, mergedRules: 0, mediaBefore: 0, mediaAfter: 0, rulesBefore: 0 };
const protectedComments = [];
function knownClass(c) {
  return dynamicFamilies.test(c) || jsxElements.some(e => e.classes.has(c) || e.patterns.some(p => p.test(c)));
}
function flatten(root) {
  const records = [];
  function visit(container, ctx = []) {
    for (const node of container.nodes || []) {
      if (node.type === 'comment') {
        if (/^!|@license|@preserve|copyright/i.test(node.text)) protectedComments.push(node.toString());
        continue;
      }
      if (node.type === 'atrule' && node.name.toLowerCase() === 'media') {
        stats.mediaBefore++;
        visit(node, [...ctx, `@${node.name} ${node.params}`]);
        continue;
      }
      if (node.type === 'rule' && node.nodes?.every(n => ['decl', 'comment'].includes(n.type))) {
        stats.rulesBefore++;
        const selectors = splitTop(node.selector);
        const kept = selectors.filter(sel => {
          const info = selectorInfo(sel);
          // Never infer absence through :not(), :has(), or unsupported syntax.
          if (!jsxElements || !info.spec || !info.positive) return true;
          return !info.positive.some(c => !knownClass(c));
        });
        stats.deadSelectors += selectors.length - kept.length;
        if (!kept.length) { stats.deadRules++; continue; }
        const copy = node.clone({selector: kept.join(',\n')});
        records.push({node: copy, ctx, group: groupFor(copy.selector), infos: kept.map(selectorInfo), decls: declarations(copy), line: node.source.start.line});
        continue;
      }
      if (node.type === 'atrule' && /^(?:-webkit-)?keyframes$/i.test(node.name)) {
        records.push({node: node.clone(), ctx, group: groupIndex[keyframeOwner[node.params] || 'general'], infos: [], decls: [], line: node.source.start.line});
        continue;
      }
      throw new Error(`Onverwachte CSS-constructie op regel ${node.source?.start?.line || '?'} (${node.type} ${node.name || ''}). Bron blijft ongewijzigd.`);
    }
  }
  visit(root);
  return records;
}

// Remove overridden values only for a narrow list of ordinary, well-supported
// values. Keep potential fallbacks for calc(), var(), vendor prefixes, etc.
function plainValue(prop, value) {
  const v = value.trim().toLowerCase();
  if (/^(inherit|initial|unset|revert|revert-layer)$/.test(v) || /[()\\]/.test(v)) return false;
  const keywords = {
    display: 'none block inline inline-block flex inline-flex grid inline-grid table table-row table-cell contents list-item',
    position: 'static relative absolute fixed sticky',
    'box-sizing': 'border-box content-box',
    'flex-direction': 'row row-reverse column column-reverse',
    'flex-wrap': 'nowrap wrap wrap-reverse',
    'text-align': 'left right center justify start end',
    'object-fit': 'contain cover fill none scale-down',
    'white-space': 'normal nowrap pre pre-wrap pre-line',
    'overflow': 'visible hidden scroll auto clip',
    'overflow-x': 'visible hidden scroll auto clip',
    'overflow-y': 'visible hidden scroll auto clip',
    'font-weight': 'normal bold bolder lighter',
    'pointer-events': 'auto none',
    'cursor': 'auto default pointer text not-allowed move grab grabbing wait help',
  };
  if (keywords[prop]?.split(' ').includes(v)) return !['contents','clip','start','end'].includes(v);
  if (prop === 'font-weight' && /^\d{1,4}$/.test(v) && +v >= 1 && +v <= 1000) return true;
  if (/^(?:z-index|order)$/.test(prop)) return /^-?\d+$/.test(v);
  if (/^(?:flex-grow|flex-shrink|opacity)$/.test(prop)) return /^(?:\d+|\d*\.\d+)$/.test(v);
  const len = '(?:0|(?:\\d+|\\d*\\.\\d+)(?:px|rem|em|%|vh|vw))';
  if (/^(?:(?:min-|max-)?(?:width|height)|font-size|(?:column-|row-)?gap|border-radius|(?:padding|margin)(?:-(?:top|right|bottom|left|inline|block))?)$/.test(prop)) {
    const maxParts = /^(padding|margin|border-radius)$/.test(prop)?4:/^(gap|padding-inline|padding-block|margin-inline|margin-block)$/.test(prop)?2:1;
    return new RegExp('^'+len+'(?:\\s+'+len+'){0,'+(maxParts-1)+'}$').test(v) || (/^(?:width|height|margin(?:-.*)?|min-width|min-height)$/.test(prop) && v==='auto') || (/^max-(?:width|height)$/.test(prop)&&v==='none');
  }
  if (prop === 'color' || prop === 'background-color' || prop === 'border-color') return /^(?:#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|transparent|currentcolor|white|black)$/.test(v);
  return false;
}
function ruleKey(r) { return JSON.stringify([r.ctx, r.node.selector]); }
function clean(records) {
  const seen = new Map(), frames = new Map(), deletedFrames = new Set();
  for (const r of [...records].reverse()) {
    if (r.node.type === 'atrule') {
      const k=JSON.stringify([r.ctx,r.node.name,r.node.params]);
      const contents=JSON.stringify(r.node.nodes.map(n=>[n.selector,n.nodes?.filter(d=>d.type==='decl').map(semanticDecl)]));
      if(frames.get(k)===contents){deletedFrames.add(r);stats.emptyRules++;}else frames.set(k,contents);
      continue;
    }
    const k = ruleKey(r), later = seen.get(k) || new Map();
    for (const d of [...r.node.nodes].reverse()) {
      if (d.type !== 'decl') continue;
      const p = d.prop.startsWith('--') ? d.prop : d.prop.toLowerCase();
      const key = JSON.stringify([p, !!d.important]);
      const values = later.get(key) || [];
      if (values.includes(d.value)) { d.remove(); stats.duplicates++; }
      else if (!p.startsWith('--') && plainValue(p, d.value) && values.some(v => plainValue(p,v))) { d.remove(); stats.overridden++; }
      else { values.push(d.value); later.set(key, values); }
    }
    seen.set(k,later);
    r.decls = declarations(r.node);
  }
  return records.filter(r => {
    if(deletedFrames.has(r))return false;
    if (r.node.type === 'rule' && !r.decls.length) { stats.emptyRules++; return false; }
    return true;
  });
}

// If two viewport conditions cannot be true together, their relative order
// is not relevant. Do not make assumptions about other media features.
function mediaBounds(ctx) {
  let min=-Infinity,max=Infinity;
  for (const s of ctx) {
    if (/,|\bor\b|\bnot\b/.test(s)) return [-Infinity,Infinity];
    for (const m of s.matchAll(/\((min|max)-width\s*:\s*(\d+(?:\.\d+)?)px\)/g)) {
      if(m[1]==='min')min=Math.max(min,+m[2]);else max=Math.min(max,+m[2]);
    }
  }
  return [min,max];
}
function order(records) {
  for (const r of records) { r.originalGroup = r.group; r.bounds=mediaBounds(r.ctx); }
  const edges = [], adj = records.map(()=>[]), indeg=records.map(()=>0);
  for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++) {
    const a=records[i],b=records[j];
    if(a.bounds[0]>b.bounds[1]||b.bounds[0]>a.bounds[1])continue;
    let conflict;
    if(a.node.type==='atrule'||b.node.type==='atrule') {
      // Keyframes of the same name must retain their relative order.
      conflict=a.node.type==='atrule'&&b.node.type==='atrule'&&a.node.name===b.node.name&&a.node.params===b.node.params;
    } else conflict=ruleKey(a)===ruleKey(b)||(a.infos.some(x=>b.infos.some(y=>couldMatch(x,y)))&&propConflict(a.decls,b.decls));
    if(conflict){edges.push([i,j]);adj[i].push(j);indeg[j]++;}
  }
  // Keep the intended groups contiguous. Move only earlier dependencies into
  // the earlier group (shared or page-specific), never change precedence.
  for(let k=edges.length-1;k>=0;k--){const [i,j]=edges[k];if(records[i].group>records[j].group)records[i].group=records[j].group;}
  const ready=[]; for(let i=0;i<records.length;i++)if(!indeg[i])ready.push(i);
  const result=[]; let last=null;
  const context=r=>JSON.stringify(r.ctx);
  while(ready.length){
    let best=0;
    function score(i){const r=records[i];return [r.group,last&&last.group===r.group&&ruleKey(last)===ruleKey(r)?0:1,last&&last.group===r.group&&context(last)===context(r)?0:1,r.ctx.length?1:0,i];}
    const cmp=(a,b)=>{for(let k=0;k<a.length;k++){if(a[k]!==b[k])return a[k]-b[k];}return 0;};
    let bs=score(ready[0]);
    for(let k=1;k<ready.length;k++){const sc=score(ready[k]);if(cmp(sc,bs)<0){best=k;bs=sc;}}
    const [i]=ready.splice(best,1);last=records[i];result.push(last);
    for(const j of adj[i])if(--indeg[j]===0)ready.push(j);
  }
  if(result.length!==records.length)throw Error('Cascadecontrole: cyclische afhankelijkheid.');
  const pos=new Map(result.map((r,i)=>[r,i]));
  if(edges.some(([i,j])=>pos.get(records[i])>=pos.get(records[j])))throw Error('Cascadecontrole mislukt.');
  return result;
}
function semanticDecl(d){return [d.prop,d.value,!!d.important];}
function fingerprint(records){
  const map=new Map();
  for(const r of records){
    const key=JSON.stringify([r.ctx,r.node.type,r.node.type==='rule'?splitTop(r.node.selector):[r.node.name,r.node.params]]);
    const a=map.get(key)||[];
    if(r.node.type==='rule')a.push(...r.node.nodes.filter(d=>d.type==='decl').map(semanticDecl));
    else a.push(r.node.nodes.map(n=>[n.selector,n.nodes?.filter(d=>d.type==='decl').map(semanticDecl)]));
    map.set(key,a);
  }
  return JSON.stringify([...map].sort((a,b)=>a[0].localeCompare(b[0])));
}
function merge(records){
  const out=[];
  for(const r of records){const prev=out.at(-1);
    if(prev&&prev.node.type==='rule'&&r.node.type==='rule'&&prev.group===r.group&&ruleKey(prev)===ruleKey(r)){
      for(const d of r.node.nodes)prev.node.append(d.clone());stats.mergedRules++;
    } else out.push({...r,node:r.node.clone()});
  }
  return out;
}
function render(records, compact=false){
  const out=[...new Set(protectedComments)];
  let current=-1,ctx=[];
  const closeTo=n=>{for(let j=ctx.length-1;j>=n;j--)out.push('  '.repeat(j)+'}');ctx=ctx.slice(0,n);};
  function setContext(next){let n=0;while(n<ctx.length&&n<next.length&&ctx[n]===next[n])n++;closeTo(n);for(let j=n;j<next.length;j++){out.push('  '.repeat(j)+next[j]+' {');stats.mediaAfter++;}ctx=[...next];}
  function block(node,depth){const pad='  '.repeat(depth);if(node.type==='atrule'){
      out.push(pad+'@'+node.name+' '+node.params+' {');for(const n of node.nodes||[])if(n.type==='rule')block(n,depth+1);out.push(pad+'}');return;
    }
    const ds=node.nodes.filter(n=>n.type==='decl');
    const sel=splitTop(node.selector).join(',\n'+pad);
    function decl(d){const raw=d.raws.value?.value===d.value?d.raws.value.raw:d.value;return d.prop+': '+raw+(d.important?' !important':'')+';';}
    if(compact&&ds.length===1&&!sel.includes('\n')&&!ds[0].value.includes('\n')){out.push(pad+sel+' { '+decl(ds[0])+' }');return;}
    out.push(pad+sel+' {');for(const d of ds)out.push(pad+'  '+decl(d));out.push(pad+'}');
  }
  for(const r of records){if(r.group!==current){closeTo(0);if(out.length)out.push('');current=r.group;out.push(`/* ${String(current+1).padStart(2,'0')}. ${groups[current][1]} */`,'');}
    setContext(r.ctx);block(r.node,ctx.length);if(!compact&&!ctx.length)out.push('');
  }
  closeTo(0);return out.join('\n').replace(/\n(?:[ \t]*\n){2,}/g,'\n\n').trimEnd()+'\n';
}
function countLines(s){return s.replace(/\n$/,'').split('\n').length;}
function main(){
  const input=path.resolve(process.argv[2]||'src/App.css');
  const output=path.resolve('App.definitief.css');
  if(input===output||fs.existsSync(output))throw Error('App.definitief.css bestaat al. Hernoem of verwijder dat bestand eerst.');
  const original=fs.readFileSync(input,'utf8').replace(/\r\n/g,'\n');
  const root=postcss.parse(original,{from:input});
  jsxElements=collectJsxElements();
  if(!jsxElements)throw Error('React-broncode kon niet betrouwbaar worden gecontroleerd. Voer het script uit in de projectroot na npm install.');
  let records=clean(flatten(root));
  const expected=fingerprint(records);
  records=merge(order(records));
  if(fingerprint(records)!==expected)throw Error('Declaratiecontrole mislukt bij samenvoegen.');
  let result=render(records);
  if(countLines(result)>=Math.min(countLines(original),10281)||Buffer.byteLength(result)>=Buffer.byteLength(original)){
    stats.mediaAfter=0;result=render(records,true);
  }
  if(countLines(result)>=Math.min(countLines(original),10281)||Buffer.byteLength(result)>=Buffer.byteLength(original))throw Error('De uitvoer is niet korter en kleiner dan de invoer én de eerdere grens van 10.281 regels. Er is niets geschreven.');
  const savedStats={...stats};const parsed=postcss.parse(result,{from:output});
  const finalRecords=flatten(parsed);Object.assign(stats,savedStats);
  if(fingerprint(finalRecords)!==expected)throw Error('Controle mislukt: CSS-declaraties of media-condities verschillen na formatteren.');
  fs.writeFileSync(output,result,{encoding:'utf8',flag:'wx'});
  console.log('App.definitief.css aangemaakt. src/App.css blijft ongewijzigd.');
  console.log(`Regels: ${countLines(original)} -> ${countLines(result)} (${countLines(original)-countLines(result)} minder)`);
  console.log(`Bytes: ${Buffer.byteLength(original)} -> ${Buffer.byteLength(result)}`);
  console.log(`Ongebruikte selectors: ${stats.deadSelectors}; volledig ongebruikte blokken: ${stats.deadRules}`);
  console.log(`Dubbele declaraties: ${stats.duplicates}; overschreven eenvoudige declaraties: ${stats.overridden}`);
  console.log(`Lege blokken: ${stats.emptyRules}; samengevoegde blokken: ${stats.mergedRules}`);
  console.log(`Media queries: ${stats.mediaBefore} -> ${stats.mediaAfter}`);
  console.log(`Cascade-afhankelijkheden buiten hun oorspronkelijke groep: ${records.filter(r=>r.group!==r.originalGroup).length}`);
  for(let i=0;i<groups.length;i++)console.log(`${String(i+1).padStart(2,'0')}. ${groups[i][1]}: ${records.filter(r=>r.group===i).length} blokken`);
  console.log('Controleer beide thema’s en verschillende schermbreedtes voordat je src/App.css vervangt.');
}
try{main();}catch(e){console.error(e.message);process.exitCode=1;}
