import { api as supabaseApi } from './backend.js'
import {House,ListChecks,Wallet,UserRound,Clock,Plus,ChevronLeft,ChevronRight,ArrowUpRight,CalendarDays,Flag,Check,X,Repeat,Pencil,Sun,Moon} from 'lucide'
const icon=a=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+a.map(([tag,o])=>'<'+tag+' '+Object.entries(o).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const now=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Taipei'}),date=s=>new Date(s+'T00:00Z'),iso=d=>d.toISOString().slice(0,10),add=(s,n)=>iso(new Date(+date(s)+86400000*n)),fmt=(s,o={day:'numeric',month:'long',weekday:'long'})=>date(s).toLocaleDateString('en-GB',{...o,timeZone:'UTC'}),short=s=>fmt(s,{month:'short',day:'numeric'}),monday=s=>add(s,-((date(s).getUTCDay()+6)%7)),month=s=>fmt(s,{month:'long',year:'numeric'})
let today=now().slice(0,10),sel=today,week=monday(today),open=false,page=0
const cats=['Learning','Trading','Personal','Work'],key='joseph-v1'
let db={colors:Object.fromEntries(cats.map((x,i)=>[x,['#ab83ff','#27ce99','#ffae55','#59bafa'][i]])),tasks:[]}
const occurs=(t,d)=>d>=t.date&&!t.skip.includes(d)&&(d===t.date||t.repeat==='Daily'||t.repeat==='Weekly'&&date(d).getUTCDay()===date(t.date).getUTCDay()||t.repeat==='Monthly'&&d.slice(8)===t.date.slice(8))
const done=(t,d)=>t.repeat==='Never'?t.done:t.checks.includes(d),on=d=>db.tasks.filter(t=>occurs(t,d)).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))
function upcoming(){let list=[];for(let t of db.tasks.filter(t=>t.priority==='High')){
let d=t.date>today?t.date:today
if(t.repeat==='Never'){if(d===t.date&&!t.done)list.push([t,d]);continue}
while(!occurs(t,d)||done(t,d))d=add(d,1)
list.push([t,d])}
return list.sort(([a,x],[b,y])=>(x+(a.time||'99')).localeCompare(y+(b.time||'99')))}
const btn=(fn,label,cls='',title='')=>`<button type=button onclick="${fn}" class="${cls}" ${title?'aria-label="'+title+'"':''}>${label}</button>`,round=(fn,i,title)=>btn(fn,icon(i),'circle',title),plus=()=>btn('edit()',icon(Plus)+'Add task','primary')
function day(d,monthly=false){return btn("pick('"+d+"')",(monthly?'':fmt(d,{weekday:'short'}))+'<b>'+Number(d.slice(8))+'</b><div class=dots>'+[...new Set(on(d).map(t=>(t.cat===null?'#959bb2':db.colors[t.cat])))].slice(0,4).map(c=>'<i style="background:'+c+'"></i>').join('')+'</div>','day '+(sel===d?'selected ':'')+(today===d?'today':''),d)}
function row(t,d,up=false){
let checked=done(t,d),args=t.id+",'"+d+"'",editFn='edit('+args+')'
return '<div class=row>'+btn('toggle('+args+')',checked?icon(Check):'','check '+(checked?'done':''),checked?'Reopen':'Complete')+btn(editFn,`<strong style="${checked?'text-decoration:line-through;color:#979db4':''}">${esc(t.name)}</strong><small><i class=dot style="background:${(t.cat===null?'#959bb2':db.colors[t.cat])}"></i>${esc(t.cat??'No category')} ${up?' · '+(d===today?'Today':short(d)):''} ${t.time?' · '+t.time:''} ${t.repeat==='Never'?'':icon(Repeat)}</small>`,'detail')+ (t.priority==='High'?btn(editFn,icon(Flag)+'High priority','badge'):'<small>'+t.priority+'</small>')+btn(editFn,icon(ChevronRight),'edit muted','Edit task')+'</div>'}
function agenda(){return '<section class=appear><div class="line section"><h2>'+fmt(sel)+'</h2>'+(page?'':round('collapse()',X,'Close'))+'</div>'+(on(sel).map(t=>row(t,sel)).join('')||'<div class=empty>No tasks for this day.</div>')+'</section>'}
function home(){
let tasks=on(today),n=tasks.filter(t=>done(t,today)).length,p=Math.round(n*100/(tasks.length||1)),end=add(week,6)
return `<div class="group clock">${icon(Clock)}<b id=time></b><span>${fmt(today,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span></div><div class=line><h1 id=greet></h1>${plus()}</div>
<div class=cards><button class=card onclick="go(1)"><div class=line><div class=title>${icon(ListChecks)}Today's Tasks</div><div class=circle>${icon(ArrowUpRight)}</div></div><div class=number>${n}<span> / ${tasks.length}</span></div><div class="line sub">Tasks completed<b>${p}%</b></div><div class=track><div style="width:${p}%"></div></div></button>
<button class=card onclick="go(2)"><div class=line><div class=title>${icon(Wallet)}Total Balance</div><div class=circle>${icon(ArrowUpRight)}</div></div><div class="number ${money(allBalance()).length>9?"long":""}">${money(allBalance())}</div><div class=sub>Monthly overview</div>${homeSummary()}</button></div>
<div class="line section"><h2>This Week</h2><div class="group muted">${btn('resetDay()',icon(CalendarDays)+(week.slice(0,7)===end.slice(0,7)?Number(week.slice(8)):short(week))+' – '+short(end),'','Current week')}${round('move(-1)',ChevronLeft,'Previous week')}${round('move(1)',ChevronRight,'Next week')}</div></div>
<div class=grid>${Array.from({length:7},(_,i)=>day(add(week,i))).join('')}</div>${open?agenda():''}
<div class="line section"><h2>Upcoming</h2>${btn('go(1)','View all tasks '+icon(ArrowUpRight),'muted')}</div>${upcoming().map(a=>row(...a,true)).join('')||'<div class=empty>No upcoming high priority tasks.</div>'}`}
function first(n=0){let d=date(sel);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);return iso(d)}
function calendar(){let cells='',d=first();for(let i=monday(d);i<d;i=add(i,1))cells+='<span></span>'
for(;d<first(1);d=add(d,1))cells+=day(d,true)
return `<div class=line><h1>Tasks</h1>${plus()}</div><div class=panel><div class=line>${round('move(-1)',ChevronLeft,'Previous month')}<h2>${month(sel)}</h2><div class=group>${btn('resetDay()','Today','muted')}${round('move(1)',ChevronRight,'Next month')}</div></div><div class="grid monthly">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(x=>'<small>'+x+'</small>').join('')}${cells}</div></div>${agenda()}`}
const pages=['Home','Tasks','Finance','Profile']
function tick(){let s=now();if(today!==s.slice(0,10)){today=s.slice(0,10);resetDay();return}if($('#time')){$('#time').textContent=s.slice(11,16);let h=+s.slice(11,13);$('#greet').textContent='Good '+(h<5||h>=18?'evening':h<12?'morning':'afternoon')+', '+profile.name+'.'}}
function render(){
$('header').innerHTML=`<div class=group><svg class=logo viewBox="0 0 36 36"><defs><linearGradient id="brand" x2=".76" y2="1"><stop stop-color="#94ccff"/><stop offset=".47" stop-color="#516cff"/><stop offset="1" stop-color="#312CEC"/></linearGradient></defs><path fill="url(#brand)" d="M2 9Q2 4 7 4H20L15 13H2ZM23 4H34L22 26Q16 36 4 30L9 21Q12 24 15 19Z"/></svg><strong>Your Dashboard</strong></div><nav>${pages.map((x,i)=>btn('go('+i+')',icon([House,ListChecks,Wallet,UserRound][i])+x,page===i?'active':'')).join('')}</nav>${btn('go(3)',esc(profile.name[0].toUpperCase()),'avatar','Profile')}</header>`
main.innerHTML=page===0?home():page===1?calendar():page===2?finance():profilePage();tick()}
function resetDay(){sel=today;week=monday(sel);open=false;render()}
function go(i){page=i;resetDay();scrollTo(0,0);main.animate([{opacity:.4},{opacity:1}],200)}
function move(i){sel=page?first(i):add(sel,i*7);week=monday(sel);open=false;render()}
function pick(d){sel=d;open=true;render()}
function toggle(id,d){let t=db.tasks.find(x=>x.id===id);if(t.repeat==='Never')t.done=!t.done;else t.checks=done(t,d)?t.checks.filter(x=>x!==d):[...t.checks,d];save();render()}
function validCategory(name){return name&&!(name in db.colors)&&!['+ new category','no category',...Object.keys(db.colors).map(x=>x.toLowerCase())].includes(name.toLowerCase())}
function edit(id,d=sel){
let old=db.tasks.find(x=>x.id===id),t=old||{name:'',date:d,cat:db.colors.Personal?'Personal':Object.keys(db.colors)[0]??null,priority:'Normal',repeat:'Never',time:'',notes:'',checks:[],skip:[]},series=t.repeat!=='Never'
const select=(label,k,values,v=t[k])=>'<label>'+label+'<select name='+k+'>'+values.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'
modal.innerHTML=`<form><div class=line><h2>${old?'Edit':'Add'} task</h2>${round('closeForm()',X,'Close')}</div>
${series?select('Apply changes to','scope',['This occurrence','Entire series']):''}
<label>Task name<input name=task required maxlength=120 autofocus value="${esc(t.name)}"></label>
<div class=fields><label>Date<input name=date required type=date min="1900-01-01" max="9998-12-31" value="${d}"></label><label>Time (optional)<input name=time type=time value="${t.time}"></label></div>
<div class=fields><label>Category<select name=cat><option value="">No category</option>${Object.keys(db.colors).map(k=>'<option value="'+esc(k)+'" '+(t.cat===k?'selected':'')+'>'+esc(k)+'</option>').join('')}<option>+ New category</option></select></label>${select('Priority','priority',['Low','Normal','High'])}</div>
<div id=categoryActions><div class="group muted" style="margin-top:10px;gap:18px"><button type=button id=renameCat style="color:#b2bfff">${icon(Pencil)} Rename</button><button type=button id=deleteCat style="color:#ff9999">Delete category</button></div></div>
<div id=custom hidden><div class=fields><label>Category name<input name=newcat maxlength=24></label><label>Color<input type=color name=color value="#fb80ce"></label></div></div>
<div class=fields>${select('Status','status',['Pending','Completed'],done(t,d)?'Completed':'Pending')}${select('Repeat','repeat',['Never','Daily','Weekly','Monthly'])}</div><label>Notes<textarea name=notes>${esc(t.notes)}</textarea></label>
<div class="group actions">${old?'<button type=button id=danger>Delete</button>':''}${btn('closeForm()','Cancel','soft')}<button class=primary>${old?'Save changes':'Create task'}</button></div></form>`
const form=$('form'),f=form.elements
if(series){f.repeat.disabled=true;f.scope.onchange=()=>{let single=!f.scope.selectedIndex;f.repeat.disabled=single;f.date.value=single?d:t.date;f.status.selectedIndex=+done(t,f.date.value)}}
function syncCategory(){
const selected=f.cat.value
f.newcat.required=selected==='+ New category'
$('#custom').hidden=!f.newcat.required
$('#categoryActions').hidden=!selected||f.newcat.required
f.newcat.setCustomValidity('')
}
f.cat.onchange=syncCategory
syncCategory()
function updateCategory(next){
const previous=f.cat.value
db.colors=Object.fromEntries(Object.entries(db.colors).flatMap(([k,v])=>k!==previous?[[k,v]]:next?[[next,v]]:[]))
for(const task of db.tasks)if(task.cat===previous)task.cat=next
const option=f.cat.selectedOptions[0]
if(next){option.textContent=next;option.value=next}
else{option.remove();f.cat.value=''}
syncCategory()
save()
}
$('#renameCat').onclick=()=>{
const dialog=document.createElement('dialog')
document.body.append(dialog)
dialog.innerHTML='<form><h2>Rename category</h2><label>Category name<input required maxlength=24 autofocus></label><br><small>Updates all tasks using this category.</small><div class="group actions"><button type=button class=soft>Cancel</button><button class=primary>Save name</button></div></form>'
const input=dialog.querySelector('input')
input.value=f.cat.value
input.oninput=()=>input.setCustomValidity('')
dialog.onclose=()=>dialog.remove()
dialog.querySelector('button').onclick=()=>dialog.close()
dialog.querySelector('form').onsubmit=e=>{
e.preventDefault()
const next=input.value.trim()
if(next===f.cat.value)return dialog.close()
if(!validCategory(next)){input.setCustomValidity('Choose a unique category name');return input.reportValidity()}
dialog.close()
updateCategory(next)
}
dialog.showModal()
input.select()
}
$('#deleteCat').onclick=()=>{
const count=db.tasks.filter(t=>t.cat===f.cat.value).length
if(confirm('Delete “'+f.cat.value+'”? '+(count?count+' linked task(s) will be kept without a category.':'No tasks will be deleted.')))updateCategory(null)
}
for(let x of [f.task,f.newcat])x.oninput=()=>x.setCustomValidity('')
const single=()=>series&&!f.scope.selectedIndex
function remove(){if(single())t.skip.push(d);else db.tasks=db.tasks.filter(x=>x!==t)}
if(old)$('#danger').onclick=()=>{if(confirm(single()?'Delete this occurrence?':series?'Delete entire series?':'Delete task?')){remove();save();modal.close();render()}}
form.onsubmit=e=>{
e.preventDefault()
if(!f.task.value.trim()){f.task.setCustomValidity('Enter a task name');return form.reportValidity()}
let cat=f.cat.value||null
if(f.newcat.required){cat=f.newcat.value.trim();if(!validCategory(cat)){f.newcat.setCustomValidity('Choose a unique category name');return form.reportValidity()}db.colors[cat]=f.color.value}
let date=f.date.value,completed=!!f.status.selectedIndex,repeat=single()?'Never':f.repeat.value
let x={name:f.task.value.trim(),date,time:f.time.value,cat,priority:f.priority.value,notes:f.notes.value,done:completed,repeat,id:Date.now(),skip:[],checks:[]}
if(series&&!single()&&repeat!=='Never'){x.skip=t.skip.filter(a=>a!==date);x.checks=t.checks.filter(a=>a!==date)}
if(completed&&repeat!=='Never')x.checks.push(date)
if(old)remove()
db.tasks.push(x);save();modal.close();week=monday(date);pick(date)}
modal.showModal()}
Object.assign(window,{go,edit,move,pick,toggle,resetDay,collapse(){open=false;render()},closeForm(){modal.close()}})
const fkey='joseph-finance-v1',types=['Income','Expense','Transfer'],views=['Daily','Calendar','Monthly','Stats','Accounts']
let book={accounts:[{name:'Cash',start:0},{name:'Bank',start:0}],entries:[],categories:[['Allowance','Salary','Petty cash','Bonus','Other'],['Food','Social Life','Pets','Transport','Culture','Household','Apparel','Beauty','Health','Education','Gift','Other']]}
let fd=today,view=1,stat=1,annual=false
const money=n=>'NT$ '+(n/100).toLocaleString('en-US',{maximumFractionDigits:2}),prefix=d=>d.slice(0,7)
function totals(rows){
let a=0,b=0
for(let r of rows){if(r.type===0)a+=r.amount;if(r.type===1)b+=r.amount}
return [a,b,a-b]}
function accountBalance(i){return book.entries.reduce((n,r)=>n+(r.account===i?(r.type===0?r.amount:-r.amount):0)+(r.type===2&&r.to===i?r.amount:0),book.accounts[i].start)}
function allBalance(){return book.accounts.reduce((n,a,i)=>n+accountBalance(i),0)}
function homeSummary(){let [a,b]=totals(book.entries.filter(r=>r.date.startsWith(prefix(today))))
return '<div class=monthlyFlow><div><span class=sub>Income</span><b>'+money(a)+'</b></div><div><span class=sub>Expenses</span><b>'+money(b)+'</b></div></div>'}
const period=(d,n)=>{let x=date(prefix(d)+'-01');x.setUTCMonth(x.getUTCMonth()+n);return iso(x)}
function ledger(rows){
return [...rows].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(r=>btn('entry('+r.id+')',`<span>${esc(r.cat)}<small>${short(r.date)} · ${r.time} · ${esc(book.accounts[r.account].name)}${r.type===2?' → '+esc(book.accounts[r.to].name):''}${r.note?' · '+esc(r.note):''}</small></span><b class="${['inc','out',''][r.type]}">${['+','−',''][r.type]}${money(r.amount)}</b>${icon(ChevronRight)}`,'ledger')).join('')||'<div class=empty>No transactions yet.</div>'}
function finance(){
let year=view===2||view===3&&annual,scope=year?fd.slice(0,4):prefix(fd),rows=book.entries.filter(r=>r.date.startsWith(scope)),sums=totals(rows)
let html=`<section class=finance><div class=line><h1>Finance</h1>${btn('entry()',icon(Plus)+'Add transaction','primary')}</div>
<div class=tabs>${views.map((v,i)=>btn('finView('+i+')',v,view===i?'current':'')).join('')}</div>`
if(view===4)return html+`<div class=line><h2>Total Balance</h2><h2>${money(allBalance())}</h2></div><div class=panel>${book.accounts.map((a,i)=>btn('accountForm('+i+')','<span>'+esc(a.name)+'<small>Opening balance · '+money(a.start)+'</small></span><b>'+money(accountBalance(i))+'</b>'+icon(Pencil),'ledger')).join('')}<br>${btn('accountForm()',icon(Plus)+'Add account','soft')}</div></section>`
html+=`<div class=line><div class=group>${round('finMove('+ (year?-12:-1)+')',ChevronLeft,'Previous period')}<h2>${year?scope:month(fd)}</h2>${round('finMove('+(year?12:1)+')',ChevronRight,'Next period')}</div>${view===3?'<select aria-label="Statistics period" onchange="finPeriod(this.value)"><option>Monthly</option><option '+(annual?'selected':'')+'>Yearly</option></select>':btn('finToday()','Today','soft')}</div>
<div class=metrics>${['Income','Expenses','Net'].map((x,i)=>'<div><small>'+x+'</small><b class="'+['inc','out',''][i]+'">'+money(sums[i])+'</b></div>').join('')}</div>`
if(view===0)html+=ledger(rows)
if(view===1){
let start=prefix(fd)+'-01',end=period(fd,1),cells=''
for(let i=monday(start);i<start;i=add(i,1))cells+='<span></span>'
for(let i=start;i<end;i=add(i,1)){
let list=rows.filter(r=>r.date===i),[a,b,n]=totals(list)
let num=x=>(x/100).toLocaleString('en-US',{notation:innerWidth<680&&Math.abs(x)>=100000?'compact':'standard',maximumFractionDigits:2})
cells+=btn("finPick('"+i+"')",'<strong>'+Number(i.slice(-2))+'</strong>'+(a?'<span class=inc>'+num(a)+'</span>':'')+(b?'<span class=out>'+num(b)+'</span>':'')+(list.length?'<span>'+num(n)+'</span>':''),'day '+(i===fd?'selected':i===today?'today':''),i)}
html+='<div class="grid fcal">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<small>'+x+'</small>').join('')+cells+'</div><div class="line section"><h2>'+fmt(fd)+'</h2>'+round('entry()',Plus,'Add on selected date')+'</div>'+ledger(rows.filter(r=>r.date===fd))}
if(view===2){
for(let i=12;i;i--){let d=scope+'-'+String(i).padStart(2,'0')+'-01',[a,b,n]=totals(rows.filter(r=>r.date.startsWith(prefix(d))))
html+=btn("finPick('"+d+"',0)",'<span>'+fmt(d,{month:'short'})+'</span><span class=inc>'+money(a)+'</span><span class=out>'+money(b)+'</span><span style="text-align:right">'+money(n)+'</span>','ledger')}}
if(view===3){
html+='<div class=group>'+['Income','Expenses'].map((x,i)=>btn('finStat('+i+')',x,i===stat?'primary':'soft')).join('')+'</div>'
let palette=['#7085ff','#40c8a2','#ff9576','#e3bb60','#ae83eb','#6bc4e8','#ec7f9b','#92c767','#aeabfc','#f69843','#cc79be','#55aaa1'],offset=0,parts=[],legend=''
book.categories[stat].map((cat,i)=>({cat,i,n:totals(rows.filter(r=>r.cat===cat))[stat]})).filter(x=>x.n).sort((a,b)=>b.n-a.n).forEach(({cat,n,i})=>{
let pct=n*100/sums[stat],color=palette[i%palette.length]
parts.push(color+' '+offset+'% '+(offset+pct)+'%');offset+=pct
legend+='<div class="line ledger"><i class=dot style="background:'+color+'"></i><span>'+esc(cat)+'</span><small>'+pct.toFixed(1)+'%</small><b>'+money(n)+'</b></div>'})
html+=legend?'<div class=panel><div class=pie role=img aria-label="Category breakdown" style="background:conic-gradient('+parts.join(',')+')"></div>'+legend+'</div>':'<div class=empty>No '+(stat?'expenses':'income')+' for this period.</div>'}
return html+'</section>'}
function commit(next){

book=next;save();modal.close();render()}
const field=(label,name,value='',attrs='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
const amt='type=number step=0.01 max=99999999999.99 required inputmode=decimal'
function financeForm(title,body,save,remove){
modal.innerHTML='<form><div class=line><h2>'+title+'</h2>'+round('closeForm()',X,'Close')+'</div>'+body+'<div class="group actions">'+(remove?'<button id=danger type=button>Delete</button>':'')+btn('closeForm()','Cancel','soft')+'<button class=primary>Save</button></div></form>'
let form=$('form')
form.onsubmit=e=>{e.preventDefault();save(form.elements)}
if(remove)$('#danger').onclick=()=>{if(confirm('Delete this transaction?'))remove()}
modal.showModal();return form.elements}
function accountForm(i){
let a=book.accounts[i]
financeForm(a?'Edit account':'Add account',field('Account name','title',a?.name||'','required maxlength=32')+field('Opening balance (NT$)','amount',(a?.start||0)/100,amt+' min=-99999999999.99'),f=>{
let name=f.title.value.trim()
if(!name||book.accounts.some((x,j)=>j!==i&&x.name.toLowerCase()===name.toLowerCase()))return alert('Enter a unique account name.')
let accounts=book.accounts.slice();accounts[i??accounts.length]={name,start:Math.round(+f.amount.value*100)};commit({...book,accounts})})}
function entry(id){
let old=book.entries.find(x=>x.id===id),r=old||{date:fd,time:now().slice(11,16),type:1,account:0,to:1,note:''},type=r.type,cat=r.cat
let choose=(label,name)=>'<label>'+label+'<select name='+name+'>'+book.accounts.map((a,i)=>'<option value="'+i+'" '+(r[name]===i?'selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></label>'
let f=financeForm(old?'Edit transaction':'Add transaction',`<div class=choices id=kinds></div><div class=fields>${field('Date','date',r.date,'type=date min=1900-01-01 max=9998-12-31 required')}${field('Time','time',r.time,'type=time required')}</div>${field('Amount (NT$)','amount',old?r.amount/100:'',amt+' min=0.01 placeholder="0.00"')}<div id=categories></div>${choose('Account','account')}<div id=target>${choose('To account','to')}</div>${field('Note','note',r.note,'maxlength=250')}`,v=>{
let account=+v.account.value,to=+v.to.value
if(type===2&&account===to)return alert('Select two different accounts.')
let categories=book.categories.map(c=>c.slice())
if(type!==2&&!cat){cat=v.custom.value.trim();if(!cat)return alert('Choose a category.');if(!categories[type].includes(cat))categories[type].push(cat)}
let item={id:id??Date.now(),date:v.date.value,time:v.time.value,amount:Math.round(+v.amount.value*100),type,account,to,cat:type===2?'Transfer':cat,note:v.note.value.trim()}
fd=item.date;commit({...book,categories,entries:[...book.entries.filter(x=>x.id!==id),item]})
},old?()=>commit({...book,entries:book.entries.filter(x=>x.id!==id)}):null)
function draw(){
$('#kinds').innerHTML=types.map((x,i)=>btn('',x,i===type?'primary':'soft')).join('')
$('#target').hidden=type!==2
$('#categories').innerHTML=type===2?'':'<label>Category</label><div class=choices>'+book.categories[type].map(x=>btn('',esc(x),cat===x?'primary':'soft')).join('')+btn('','+ Custom','soft')+'</div><input name=custom aria-label="Custom category" placeholder="New category" maxlength=28 hidden>'
document.querySelectorAll('#kinds button').forEach((b,i)=>b.onclick=()=>{if(type!==i){type=i;cat=i===r.type?r.cat:null;draw()}})
document.querySelectorAll('#categories button').forEach((b,i)=>b.onclick=()=>{cat=book.categories[type][i];draw();if(!cat){f.custom.hidden=false;f.custom.focus()}})}
draw()}
Object.assign(window,{entry,accountForm,finView(i){view=i;render()},finMove(n){fd=period(fd,n);render()},finToday(){fd=today;render()},finPick(d,i=1){fd=d;view=i;render()},finStat(i){stat=i;render()},finPeriod(x){annual=x==='Yearly';render()}})

let uid,rev,email,profile={name:'Joseph'},imports=[],busy=false,legacy=null,loaded=false,emptyDB=structuredClone(db),emptyBook=structuredClone(book)
const snapshot=()=>({db,book,profile,imports})
const api=(action,body)=>supabaseApi(action,body,uid)
function download(data,label){
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='Your-Dashboard-'+label+'-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function validate({db,book,profile}){
const validTime=t=>typeof t==='string'&&/^([0-2]\d:[0-5]\d)?$/.test(t),validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&iso(date(d))===d
if(typeof profile.name!=='string'||!Object.values(db.colors).every(x=>typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x))||
!db.tasks.every(t=>Number.isSafeInteger(t.id)&&validDate(t.date)&&validTime(t.time)&&['High','Normal','Low'].includes(t.priority)&&['Daily','Monthly','Weekly','Never'].includes(t.repeat)&&(t.cat===null||Object.hasOwn(db.colors,t.cat))&&Array.isArray(t.checks)&&Array.isArray(t.skip))||
!book.accounts.every(a=>typeof a.name==='string'&&Number.isSafeInteger(a.start))||
!book.entries.every(r=>Number.isSafeInteger(r.id)&&validDate(r.date)&&validTime(r.time)&&[0,1,2].includes(r.type)&&Number.isSafeInteger(r.amount)&&Number.isInteger(r.account)&&book.accounts[r.account]&&(r.type!==2||Number.isInteger(r.to)&&book.accounts[r.to])))throw Error('Invalid backup. No records imported.')}
async function readLegacy(){
let raw={[key]:localStorage.getItem(key),[fkey]:localStorage.getItem(fkey)}
if(!raw[key]&&!raw[fkey])return null
let bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(raw)))
let id=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
return {raw,id}}
function authPage(setup=false){
loaded=false;modal.close();modal.innerHTML='';$('header').innerHTML='<strong>Your Dashboard</strong>'
main.innerHTML=`<form class=panel id=login style="max-width:410px;margin:7vh auto"><h1>${setup?'Sign up':'Sign in'}</h1><p class=muted style="margin-top:12px">${setup?'Create your own private dashboard.':'Use your account for this public site.'}</p><label>Email<input name=email type=email required autocomplete=username></label><label>Password<input name=password type=password minlength=12 required autocomplete=${setup?'new-password':'current-password'}></label>${setup?'<small>At least 12 characters, up to 72 bytes.</small><label>Confirm password<input name=again type=password required autocomplete=new-password></label>':''}<p id=error role=alert style="color:#ff9999;margin:14px 0"></p><button class=primary style="width:100%">${setup?'Sign up':'Sign in'}</button><button type=button id=switchMode style="color:#b2bfff;margin:18px auto 0">${setup?'Already registered? Sign in':'New here? Sign up'}</button></form>`
$('#switchMode').onclick=()=>authPage(!setup)
$('#login').onsubmit=async e=>{e.preventDefault();let f=e.target.elements,button=$('#login button')
if(setup&&f.again.value!==f.password.value)return $('#error').textContent='Passwords do not match.'
button.disabled=true
try{const result=await api(setup?'signup':'login',{email:f.email.value,password:f.password.value});if(result.confirmEmail){authPage(false);$('#error').textContent='Check your email to confirm your account, then sign in.';return}location.reload()}
catch(code){button.disabled=false;$('#error').textContent=code===429?'Please wait a minute before trying again.':setup?'Sign-up failed. Check your details or try signing in.':'Sign-in failed. Check your email and password.'}}}
function profilePage(){return `<div class=line><h1>Profile</h1>${btn('logout()','Sign out','soft')}</div><div class=panel><h2>${esc(profile.name)}</h2><p class=muted>${esc(email)}</p><form onsubmit="event.preventDefault();renameOwner(this.elements.display.value)"><label>Display name<input name=display maxlength=36 required value="${esc(profile.name)}"></label><br><button class=primary>Save profile</button></form></div><div class=panel><h2>Data & sync</h2><p class=muted id=status style="margin:12px 0">Cloud connected · Version ${rev}</p><div class=group style="flex-wrap:wrap">${btn('exportCloud()','Export JSON','soft')}${rev===0?btn('importBackup()','Import backup','soft'):''}${legacy?btn('exportLocal()','Backup local data','soft'):''}${legacy&&!imports.includes(legacy.id)?btn('migrate()','Back up & migrate','primary'):''}</div><br><small>${legacy?(imports.includes(legacy.id)?'This local backup has been imported.':'Review and merge the old records from this browser. Originals stay on this device.'):'No legacy records found in this browser.'} Backups contain private data. Keep them secure.</small></div>`}
function apply(response){
let data=response.payload||{db:structuredClone(emptyDB),book:structuredClone(emptyBook),profile:{name:response.email.split("@")[0].slice(0,36)},imports:[]}
validate(data);({db,book,profile,imports}=data);uid=response.uid;rev=response.rev;email=response.email;loaded=true;render()
if(legacy&&!imports.includes(legacy.id))main.insertAdjacentHTML('afterbegin','<div class="row line"><small>Local data found on this device.</small>'+btn('go(3)','Review migration','soft')+'</div>')}
async function boot(){
try{let data=await api('load');if(!data.email)return authPage(data.setup)
legacy=null
apply(data)
if(legacy&&!imports.includes(legacy.id))go(3)
}catch{main.innerHTML='<div class=panel>Unable to load your dashboard.<br><br>'+btn('location.reload()','Retry','soft')+'</div>'}}
async function poll(){
if(!loaded||busy||document.hidden)return
let version=rev
try{let data=await api('load',{rev})
if(busy||version!==rev)return
if(!data.email||data.uid!==uid)return location.reload()
if(modal.open||document.activeElement?.name)return
if(data.rev!==rev)apply(data)
if($('#status'))$('#status').textContent='Cloud connected · Version '+rev
}catch{if($('#status'))$('#status').textContent='Offline · Reconnecting…'}}
async function save(){
if(busy)return
busy=true;document.body.inert=true
try{let payload=snapshot();validate(payload);let data=await api('save',{rev,payload});rev=data.rev;render()}
catch(code){
if(code===401||code===403)return location.reload()
if(confirm((code===409?'Another device saved a newer version.':"Cloud save couldn't be confirmed.")+' Download your pending changes before reloading the cloud version?'))download(snapshot(),'pending')
location.reload()
}finally{busy=false;document.body.inert=false}}
async function migrate(){
if(!legacy||imports.includes(legacy.id)||busy)return
try{
let {raw,id}=legacy,path='joseph-backup-'+id
download(raw,'legacy')
if(!localStorage.getItem(path))localStorage.setItem(path,JSON.stringify(raw))
if(localStorage.getItem(path)!==JSON.stringify(raw))throw Error('Could not verify local backup.')
let source={db:JSON.parse(raw[key])||emptyDB,book:JSON.parse(raw[fkey])||emptyBook,profile};validate(source)
let next=structuredClone(snapshot()),b=next.book,t=next.db
if(!raw[fkey])source.book={accounts:[],categories:[[],[]],entries:[]}
if(!rev){if(raw[fkey])b.accounts=[];if(raw[key])t.colors={}}
let added=0,skipped=0
const cancel=()=>{throw Error('Migration cancelled. Cloud data unchanged.')}
for(let [k,v] of Object.entries(source.db.colors))if(!Object.hasOwn(t.colors,k))Object.defineProperty(t.colors,k,{value:v,enumerable:true,writable:true,configurable:true})
for(let x of source.db.tasks){
let prior=t.tasks.find(y=>y.id===x.id)
if(prior){if(prior.name!==x.name&&!confirm('Task ID conflict: '+x.name+'. Keep the cloud task and skip this record?'))cancel();continue}
t.tasks.push(x)}
source.book.categories.forEach((list,i)=>{b.categories[i]=[...new Set([...b.categories[i],...list])]})
let accounts=source.book.accounts.map(a=>{
let index=b.accounts.findIndex(x=>x.name.toLowerCase()===a.name.toLowerCase())
if(index<0)return b.accounts.push(a)-1
if(b.accounts[index].start!==a.start&&!confirm('Different opening balance for '+a.name+'. Keep cloud balance and merge transactions?'))cancel()
return index})
let existing=b.entries.slice()
let signature=r=>JSON.stringify([r.date,r.time,r.type,r.account,r.type===2?r.to:null,r.amount,r.cat,r.note])
for(let x of source.book.entries){
let r={...x,account:accounts[x.account],to:accounts[x.to]??1}
let prior=b.entries.find(y=>y.id===r.id)
let label=r.date+' '+r.time+' '+r.cat+' '+money(r.amount)
if(prior){if(signature(prior)!==signature(r)&&!confirm('Conflicting transaction ID: '+label+'. Keep cloud version and skip local copy?'))cancel();skipped++;continue}
if(existing.some(y=>signature(y)===signature(r))&&!confirm('Possible duplicate: '+label+'. OK adds it as a separate payment. Cancel skips it.')){skipped++;continue}
b.entries.push(r);added++}
if(!confirm('Merge '+(t.tasks.length-db.tasks.length)+' tasks and '+added+' transactions? '+skipped+' transactions skipped. Existing records stay unchanged.'))return
next.imports.push(id);validate(next);db=t;book=b;imports=next.imports;await save()
}catch(e){alert('Migration stopped. '+e.message)}}
Object.assign(window,{migrate,exportCloud:()=>download({...snapshot(),email,rev},'cloud'),exportLocal:()=>download(legacy.raw,'legacy'),renameOwner(name){if(name.trim()){profile.name=name.trim();save()}},async logout(){try{await api('logout');location.reload()}catch{alert('Logout failed. Reconnect and try again.')}}})
async function importBackup(){
  if(busy||rev!==0)return
  const source=document.createElement('input')
  source.type='file'
  source.accept='.json,application/json'
  source.onchange=async()=>{
    const file=source.files[0]
    if(!file||busy||rev!==0)return
    try{
      if(file.size>1800000)throw Error('Backup exceeds the import limit.')
      const data=JSON.parse(await file.text())
      if(typeof data.email!=='string'||data.email.trim().toLowerCase()!==email.toLowerCase())
        throw Error('Sign in with the same email as the original export.')
      const {db:tasks,book:finance,profile:userProfile,imports:history=[]}=data
      const payload={db:tasks,book:finance,profile:userProfile,imports:history}
      validate(payload)
      if(!Array.isArray(history))throw Error('Invalid backup history.')
      if(busy||rev!==0)return
      if(!confirm('Import '+tasks.tasks.length+' tasks and '+finance.entries.length+' transactions into your empty dashboard?'))return
      busy=true
      try{
        const result=await api('save',{rev:0,payload})
        apply({uid,email,rev:result.rev,payload})
      }finally{busy=false}
    }catch(error){
      alert(error===409?'Data already exists. Import cancelled.':error instanceof Error?error.message:'Import failed. Keep your backup and retry.')
    }
  }
  source.click()
}
Object.assign(window,{importBackup})
boot();setInterval(()=>{if(loaded)tick()},1000);setInterval(poll,3000);document.addEventListener('visibilitychange',poll);window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

