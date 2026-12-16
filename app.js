const $=s=>document.querySelector(s),week=['Mon','Tue','Wed','Thu','Fri'],today=(new Date().getDay()+6)%7,db=JSON.parse(localStorage.gremlin||'{"history":[],"draft":{}}'),save=()=>localStorage.gremlin=JSON.stringify(db)
const basePlans=plans.map(p=>p[2].slice())
extra.forEach(([name,group,gear,cue])=>moves.push([name,'3','8–12',cue]))
db.defaults ||= {}
db.added ||= {}
function applyLibrary(){plans.forEach((p,d)=>p[2]=[...basePlans[d],...(db.added[d]||[]).filter(i=>moves[i]&&!basePlans[d].includes(i))])}
applyLibrary()
const preset=i=>db.defaults[i]||{sets:+moves[i][1],reps:'',weight:0}
let day=+(Object.keys(db.draft)[0]??today%5),page=0,ex=null,rest=0
const body=i=>i>=26?extra[i-26][2]==='body only':[5,6,16,19,25].includes(i),side=i=>[7,9,12].includes(i)||(i>=26&&/one.arm|single.leg|one.leg|alternat|lunge|kickback/i.test(extra[i-26][4])),gear=i=>i>=26?(body(i)?'Bodyweight':extra[i-26][2]):body(i)?'Bodyweight':[11,20].includes(i)?'Cable':[22,23].includes(i)?'Barbell':'Dumbbell',unit=i=>i===6?'sec':'reps',wait=i=>[0,7,8,9,11,12,13,17,18,22,23,24].includes(i)?120:75
const prev=i=>db.history.find(s=>s.sets[i]?.length)?.sets[i]||[],curr=()=>db.draft[day],rows=i=>curr()?.sets[i]||[],done=i=>rows(i).filter(r=>r.ok),pct=(a,b)=>{if(b==null)return 'First';if(!b)return +a?'New load':'0%';let n=Math.round((a/b-1)*1000)/10;return '<b class="'+(n>0?'up':n<0?'down':'')+'">'+(n>0?'+':'')+n+'%</b>'}
function go(p,d=day,i=null){page=p;day=d;ex=i;render();scrollTo(0,0)}
function start(i){if(!curr()){db.draft[day]={day,start:Date.now(),sets:{}};save()}go(0,day,i??plans[day][2].find(k=>!rows(k).length||done(k).length<rows(k).length)??plans[day][2][0])}
function render(){
 let [name,sub,list,...groups]=plans[day],count=list.reduce((n,i)=>n+done(i).length,0),total=list.reduce((n,i)=>n+(rows(i).length||preset(i).sets),0),html='',cta=''
 if(page===0&&ex===null){
 html='<nav>'+week.map((w,d)=>'<button onclick="go(0,'+d+')" class="'+(d===day?'hot':'')+'">'+w+'<b>'+(db.draft[d]?'•':d===today?'◆':'0'+(d+1))+'</b></button>').join('')+'</nav>'+
 '<section class=hero><img src="'+list[0]+'-1.jpg" alt=""><div class=tag>'+week[day]+' / Iron &amp; Amen</div><h1>'+name+'</h1>'+sub+'<br><br><b>◷ '+(Math.round((total*2.25+6)/5)*5)+' min　 ·　'+total+' sets</b></section>'+
 (curr()?'<small>'+count+' of '+total+' sets logged</small><div class=bar><div style="width:'+count/total*100+'%"></div></div>':'')+
 '<details><summary>Warm-up　 ·　 5 min</summary><p>March briskly for two minutes. '+([1,4].includes(day)?'Do 8 easy bodyweight squats, 6 alternating reverse lunges and 10 unloaded hip hinges.':'Do 10 arm circles each way, 10 shoulder blade squeezes and 8 wall push-ups.')+' Rehearse the first lift with 1–2 light sets before logging working sets.</p></details>'
 list.forEach((i,k)=>{let g=[[0,3,5],[0,1,3],[0,3,5],[0,2,3],[0,2,4]][day].indexOf(k),[n,,r]=moves[i],s=preset(i).sets;if(k===basePlans[day].length)html+='<h3>Added from library</h3>';if(g>=0)html+='<h3>0'+(g+1)+'　'+groups[g]+'</h3>'
 html+='<button class=row onclick="go(0,day,'+i+')"><img src="'+i+'-1.jpg" alt=""><span>'+n+'<small>'+gear(i)+' · '+(rows(i).length||s)+' × '+(preset(i).reps||r)+' '+unit(i)+(side(i)?' / side':'')+'</small></span>'+(done(i).length?'<em>'+done(i).length+' ✓</em>':'<i>›</i>')+'</button>'})
 html+='<p>Cool down with an easy walk and relaxed breathing for 3 minutes.</p>'+(curr()?'<button onclick="discard()">Discard draft</button>':'')
 cta=count&&count===total?button('Finish workout','finish()'):button(curr()?'Resume workout →':'Start workout →','start()')+(count&&count<total?'<button style="flex:auto;width:100%" onclick="finish()">Finish early</button>':'')
 }else if(page===0){
 let i=ex,[n,,r,c]=moves[i],s=preset(i).sets,k=list.indexOf(i)
 html='<button onclick="go(0)">‹ '+name+'</button>　<span class=tag>Move '+(k+1)+' / '+list.length+'</span><h2>'+n+'</h2><div class="pair flex"><img alt="Position one" src="'+i+'-0.jpg"><img alt="Position two" src="'+i+'-1.jpg"></div><p>'+c+'</p><a target=_blank rel=noopener href="'+video(i)+'">▶　Watch form video ↗</a><div class=box>'+gear(i)+'　·　'+s+' × '+(preset(i).reps||r)+' '+unit(i)+(side(i)?' per side':'')+'<small>Rest '+wait(i)+'s after each set. '+(side(i)?'Complete both sides and log the lower rep count. ':'')+(body(i)?'Log bodyweight without extra load.':gear(i).toLowerCase()==='dumbbell'?'Enter pounds per dumbbell.':'Enter total pounds, including the bar if used.')+'</small></div>'
 if(curr()){
 if(!rows(i).length){curr().sets[i]=Array.from({length:+s},(_,j)=>({r:preset(i).reps,w:body(i)?0:(db.defaults[i]?.weight??prev(i)[j]?.w??0),ok:false}));save()}
 html+='<div class=grid><small>#</small><small>'+unit(i)+'</small><small>lb</small><small>Log</small></div>'+rows(i).map((a,j)=>{let b=prev(i)[j];return '<div class=grid><b>'+(j+1)+'</b><input aria-label="Reps or seconds '+(j+1)+'" inputmode=numeric type=number min=1 value="'+a.r+'" oninput="edit('+j+',this,1)" '+(a.ok?'disabled':'')+'><input aria-label="Weight '+(j+1)+'" inputmode=decimal type=number step=any min=0 value="'+a.w+'" oninput="edit('+j+',this,0)" '+(a.ok||body(i)?'disabled':'')+'><button aria-label="Log or unlock set" class="'+(a.ok?'hot':'')+'" onclick="logSet('+j+')">✓</button></div><small id=d'+j+'>'+compare(i,a,b)+'</small>'}).join('')+'<div class=flex style="margin-top:14px"><button onclick="add()">＋ Set</button><button onclick="removeSet()">− Set</button></div>'
 cta=button(k===list.length-1?'Review workout →':'Next exercise →',k===list.length-1?'go(0)':'go(0,day,'+list[k+1]+')')
 }else cta=button('Start here →','start(ex)')
 }else if(page===1)html=progress()
 else if(page===3)html=library()
 else html=guide()
 $('main').innerHTML=html
 if(page===3&&libraryId===null)$('#search').value=query
 $('footer').innerHTML=cta+['Train','Progress','Guide','Library'].map((n,j)=>'<button class="'+(j===page?'up':'')+'" onclick="go('+j+')"><svg viewBox="0 0 24 24"><path d="'+['M2 9v6m3-9v12m0-6h14m0-6v12m3-9v6','M3 20h18M5 16v-4m6 4V8m6 8V4','M12 6Q6 3 2 5v14q5-2 10 0 5-2 10 0V5q-5-2-10 1v13','M3 5h18M3 12h18M3 19h18'][j]+'"/></svg>'+n+'</button>').join('')
 tick()
}
function button(n,f){return '<button class=cta onclick="'+f+'">'+n+'</button>'}
function compare(i,a,b){return b?'Last '+b.r+' '+unit(i)+(body(i)?'':' × '+b.w+' lb')+'　'+(a.r?unit(i)+' '+pct(a.r,b.r):'')+(body(i)||a.w===''?'':'　lb '+pct(a.w,b.w)):'New baseline'}
function edit(j,input,rep){let a=rows(ex)[j];a[rep?'r':'w']=input.value===''?'':+input.value;save();$('#d'+j).innerHTML=compare(ex,a,prev(ex)[j])}
function add(){rows(ex).push({r:'',w:rows(ex).at(-1).w,ok:false});save();render()}
function removeSet(){if(rows(ex).length>1&&(!rows(ex).at(-1).ok||confirm('Remove last logged set?'))){rows(ex).pop();save();render()}}
function logSet(j){let a=rows(ex)[j];if(!Number.isInteger(a.r)||a.r<1||a.w===''||a.w<0)return alert('Enter positive whole reps or seconds and a nonnegative weight.');a.ok=!a.ok;rest=a.ok?Date.now()+wait(ex)*1000:0;save();render()}
function tick(){let t=Math.ceil((rest-Date.now())/1000);$('#timer').innerHTML=t>0?'Rest　'+t+'s　<button onclick="rest=0;tick()">Skip</button>':'';$('#clock').textContent=curr()?'◷ '+Math.floor((Date.now()-curr().start)/60000)+' min':new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
function discard(){if(confirm('Discard this unfinished workout?')){delete db.draft[day];rest=0;save();go(0)}}
function finish(){let sets={};plans[day][2].forEach(i=>{if(done(i).length)sets[i]=done(i)});if(!confirm('Save only checked sets to history?'))return;db.history.unshift({day,date:Date.now(),sets});delete db.draft[day];rest=0;save();go(1)}
let pick=-1
function progress(){
 let h=db.history,ids=[...new Set(h.flatMap(s=>Object.keys(s.sets).map(Number)))],i=ids.includes(pick)?pick:ids[0]
 let html='<div class=tag>Training log</div><h1>Progress</h1><p>'+h.length+' sessions　·　'+h.reduce((n,s)=>n+Object.values(s.sets).flat().length,0)+' sets</p>'
 if(!h.length)return html+'<div class=box>Finish a workout to set your baseline. Repeat a lift to see changes.</div>'
 let hist=h.filter(s=>s.sets[i]),score=s=>s.sets[i].reduce((n,a)=>n+a.r,0),max=Math.max(...hist.map(score))
 return html+'<select aria-label="Exercise" onchange="pick=+this.value;render()">'+ids.map(k=>'<option value="'+k+'" '+(k===i?'selected':'')+'>'+moves[k][0]+'</option>').join('')+'</select><p>Total '+unit(i)+' per session · newest first</p>'+hist.map((s,j)=>{let b=hist[j+1]?.sets[i];return '<div class=box>'+new Date(s.date).toLocaleDateString()+'　'+score(s)+' '+unit(i)+'　'+pct(score(s),b&&score(hist[j+1]))+'<div class=bar><div style="width:'+score(s)/max*100+'%"></div></div>'+s.sets[i].map((a,k)=>'<p>Set '+(k+1)+'　'+a.r+' '+unit(i)+(body(i)?'':' × '+a.w+' lb')+'<small>'+compare(i,a,b?.[k])+'</small></p>').join('')+'</div>'}).join('')+'<h3>All sessions</h3>'+h.map(s=>'<details><summary>'+plans[s.day][0]+' · '+new Date(s.date).toLocaleDateString()+'</summary>'+Object.entries(s.sets).map(([k,v])=>'<p>'+moves[k][0]+'<small>'+v.map(a=>a.r+' '+unit(+k)+(body(+k)?'':' × '+a.w+' lb')).join(' · ')+'</small></p>').join('')+'</details>').join('')
}
function guide(){return `<div class=tag>Iron &amp; Amen / 8 weeks</div><h1>Field guide</h1><div class=box><b>Build muscle • Five days</b><p>Train Monday through Friday. Use weekends for rest or an easy walk. New or returning? Start with 1–2 working sets per move and add sets as recovery allows.</p>
<h3>Weeks 1–2 · Learn</h3><p>Choose loads that leave about three clean reps in reserve. Use a steady lowering phase. Stop if you feel sharp pain. Use a stable bench and secure plates.</p>
<h3>Weeks 3–7 · Build</h3><p>Keep one or two clean reps in reserve. Add a rep when ready. Once every set reaches the top of its range with good form, try the smallest weight increase and restart at the low end. For planks add five seconds up to the target.</p>
<h3>Week 8 · Review</h3><p>Compare similar sets and form. If fatigue is building, halve working sets for a week. Repeat when recovered. For definition, track waist and average morning weight alongside your lifts. Keep meals protein-rich and prioritize sleep.</p></div>
<details><summary>How percentages work</summary><p>Each checked set compares with the matching set number in the last saved session for that exercise. Change = (current − previous) ÷ previous × 100. Zero to positive is a new load. Extra sets start a baseline. Total reps can change simply because you added sets. These numbers measure workout performance, not muscle growth.</p></details>
<details open><summary>Install & protect your log</summary><p>On iPhone, open in Safari, tap Share → Add to Home Screen and open the installed app before logging. Allow the first load to finish online. Videos need internet.</p><p>Data stays in this browser or installed app. Clearing storage can erase it. Export regularly and restore when switching devices.</p><button class=cta onclick="backup()">Export backup ↓</button><label class=btn style="background:#30473e">Restore backup<input type=file hidden accept=".json" onchange="restore(this.files[0])"></label></details>
<p>Photos from <a href="https://github.com/yuhonas/free-exercise-db">Free Exercise DB</a> · <a href="https://acsm.org/resistance-training-guidelines-update-2026/">ACSM training guidance</a></p>`}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='IronAndAmen.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function restore(f){if(!f)return;try{let x=JSON.parse(await f.text());if(!Array.isArray(x.history)||!x.draft||typeof x.draft!=='object'||Array.isArray(x.draft))throw Error()
 for(let [k,s] of [...x.history.map(s=>[null,s]),...Object.entries(x.draft)]){
 if(!Number.isInteger(s.day)||!plans[s.day]||(k!==null&&k!==String(s.day))||!Number.isFinite(k===null?s.date:s.start)||!s.sets||Array.isArray(s.sets)||typeof s.sets!=='object')throw Error()
 for(let [i,v] of Object.entries(s.sets))if(String(+i)!==i||!moves[+i]||!Array.isArray(v)||!v.length||v.some(a=>typeof a.ok!=='boolean'||![a.r,a.w].every(n=>Number.isFinite(n)||n==='')||((a.ok||k===null)&&(!(a.r>0)||!Number.isFinite(a.w)))))throw Error()}
 if(confirm('Replace local workouts with this backup?')){if(!validSettings(x))throw Error();localStorage.gremlin=JSON.stringify(x);location.reload()}}catch{alert('Could not restore this file.')}}
let category='',query='',libraryId=null
function video(i){
 const id=videos[i]||directVideos[i]
 return id?'https://www.youtube.com/watch?v='+id:'https://www.youtube.com/results?search_query='+encodeURIComponent(moves[i][0]+' exercise form tutorial')
}
const groups=['Shoulders','Shoulders','Shoulders','Grip','Grip','Abs','Abs','Legs','Legs','Legs','Legs','Back','Back','Back','Biceps','Biceps','Abs','Chest','Chest','Chest','Triceps','Triceps','Legs','Legs','Legs','Abs']
function library(){
 if(libraryId!==null){
  const i=libraryId,[n,,range,cue]=moves[i],d=preset(i)
  return '<button onclick="libraryId=null;render()">‹ Library</button><h2>'+n+'</h2><div class="pair flex"><img src="'+i+'-0.jpg" alt="Starting position"><img src="'+i+'-1.jpg" alt="Ending position"></div><p>'+cue+'</p><a href="'+video(i)+'" target="_blank" rel="noopener">▶ '+((videos[i]||directVideos[i])?'Watch form video':'Find form videos')+' ↗</a><div class=box><form onsubmit="savePreset(event)"><p>Defaults for new set logs · suggested '+range+' '+unit(i)+'</p><label>Sets<input required name=sets type=number min=1 max=30 value="'+d.sets+'"></label><label>'+unit(i)+'<input name=reps type=number min=1 value="'+d.reps+'"></label><label>Weight (lb)<input required name=weight type=number min=0 step=any value="'+d.weight+'" '+(body(i)?'readonly':'')+'></label><button class=cta>Save defaults</button></form><small id=feedback role=status></small></div><div class=box><label>Workout day<select id=addDay>'+week.map((n,k)=>'<option value="'+k+'" '+(k===day?'selected':'')+'>'+n+' · '+plans[k][0]+'</option>').join('')+'</select></label><div class=flex><button onclick="changeDay(true)">＋ Add to day</button><button onclick="changeDay(false)">Remove from day</button></div><small id=dayFeedback role=status></small></div>'
 }
 return '<h1>Library</h1><p>'+moves.length+' exercises · choose a movement to set defaults or add it to a day.</p><input id=search type=search placeholder="Search exercises or equipment" aria-label="Search exercises" oninput="query=this.value;showResults()"><select aria-label="Muscle group" onchange="category=this.value;showResults()"><option value="">All muscle groups</option>'+[...new Set(groups)].sort().map(g=>'<option '+(g===category?'selected':'')+'>'+g+'</option>').join('')+'</select><div id=results>'+libraryResults()+'</div>'
}
function libraryResults(){
 return moves.map(([n],i)=>{const g=groups[i]||extra[i-26][1];return (!category||category===g)&&[n,g,gear(i)].join(' ').toLowerCase().includes(query.toLowerCase())?'<button class=row onclick="libraryId='+i+';render();scrollTo(0,0)"><img loading=lazy src="'+i+'-1.jpg" alt=""><span>'+n+'<small>'+g+' · '+gear(i)+'</small></span><i>›</i></button>':''}).join('')||'<p>No matching exercises.</p>'
}
function showResults(){$('#results').innerHTML=libraryResults()}
function savePreset(e){e.preventDefault();const f=e.currentTarget.elements;db.defaults[libraryId]={sets:+f.sets.value,reps:f.reps.value===''?'':+f.reps.value,weight:+f.weight.value};save();$('#feedback').textContent='Defaults saved for new set logs.'}
function changeDay(add){const d=+$('#addDay').value,i=libraryId,el=$('#dayFeedback');if(basePlans[d].includes(i)){el.textContent='This movement is part of the original plan for that day.';return}
 const list=db.added[d]||[]
 if(!add&&db.draft[d]?.sets[i]?.some(r=>r.ok)){el.textContent='Finish this workout before removing a movement with logged sets.';return}
 db.added[d]=add?[...new Set([...list,i])]:list.filter(k=>k!==i)
 applyLibrary();save();el.textContent=add?'Added to '+week[d]+'.':'Removed from '+week[d]+'.'
}
function validSettings(x){
 return Object.entries(x.added||{}).every(([d,a])=>week[d]&&Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&moves[i])) &&
 Object.entries(x.defaults||{}).every(([i,d])=>moves[i]&&Number.isInteger(d.sets)&&d.sets>=1&&d.sets<=30&&(d.reps===''||Number.isInteger(d.reps)&&d.reps>0)&&Number.isFinite(d.weight)&&d.weight>=0)
}
render();setInterval(tick,1000)
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')

if(location.hostname==='rep-gremlin.onrender.com'){
 const notice=document.createElement('aside')
 notice.className='box'
 notice.innerHTML='<b>Iron &amp; Amen has a new address</b><p>To bring your workouts, export a backup from Guide here and restore it at the new address.</p><a href="https://iron-and-amen.onrender.com/">Open Iron &amp; Amen ↗</a>'
 $('header').after(notice)
}
