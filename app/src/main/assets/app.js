'use strict'
const $ = s => document.querySelector(s)
const native = window.Wimpd
const page = $('#page'), overlay = $('#overlay')
const escapeText = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const colors = ['#b69aff','#72afff','#6ee2d1','#8bd982','#f7ce70','#ff9e6a','#ff808b','#fa93cf']
const paths = {
  wallet:'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8m0 4h-5a2 2 0 1 0 0 4h5',
  home:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
  car:'M4 10l2-5h12l2 5M3 17v3h2v-3m14 0v3h2v-3M2 17v-5l2-2h16l2 2v5ZM6 13.5h1m10 0h1',
  phone:'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2ZM11 18h2',
  bank:'M2 9l10-6 10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  school:'M2 9l10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v7',
  card:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM2 10h20M6 15h3',
  bolt:'M13 2 3 14h8l-1 8 11-13h-9Z',
  wifi:'M2 8q10-8 20 0M5 12q7-6 14 0m-11 4q4-4 8 0m-4 3h.01',
  heart:'M12 21 3.5 12C-2 4 8 0 12 7c4-7 14-3 8.5 5Z',
  shield:'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3Zm-4 10 3 3 5-6',
  bag:'M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4',
  play:'M9 7v10l8-5Zm3-5a10 10 0 1 1-.01 0',
  music:'M9 17V5l12-2v12M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  water:'M12 2Q5 10 5 14a7 7 0 0 0 14 0q0-4-7-12Z',
  cash:'M2 5h20v14H2ZM12 9a3 3 0 1 1-.01 0M6 12h.1m12 0h.1',
  plus:'M12 5v14M5 12h14', close:'M6 6l12 12M6 18 18 6', check:'M4 12l5 5L20 6',
  bell:'M5 10a7 7 0 0 1 14 0c0 6 3 6 2 7H3c-1-1 2-1 2-7Zm5 10a2.5 2.5 0 0 0 4 0',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 11h18m-13 4h.1m4 0h.1m4 0h.1',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',
  back:'M20 12H4m7-7-7 7 7 7', list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',
  edit:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20Zm11-15 4 4',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
}
const icon = (name,size=22) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const btn = (key,label,body,cls='') => `<button type="button" class="${cls}" data-action="${key}" aria-label="${escapeText(label)}">${body}</button>`
const symbol = p => `<span class="symbol" style="--color:${p.color};--tint:${p.color}22">${icon(p.icon,24)}</span>`
const logo = `<svg width="36" height="36" viewBox="0 0 40 40"><rect transform="rotate(-18 19 18)" x="2" y="5" width="33" height="25" rx="5" fill="#8159ff"/><g transform="rotate(8 20 21)"><rect x="4" y="10" width="34" height="25" rx="5" fill="#c2adff"/><path d="M14 22l5 5 9-10" fill="none" stroke="#191528" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
const pad = n => String(n).padStart(2,'0')
const monthOf = d => d.getFullYear()+'-'+pad(d.getMonth()+1)
const current = () => monthOf(new Date())
const date = (m,d=1) => new Date(+m.slice(0,4),+m.slice(5)-1,d,12)
const shift = (m,n) => { const d=date(m); d.setMonth(d.getMonth()+n); return monthOf(d) }
const days = m => date(shift(m,1),0).getDate()
const due = (p,m) => date(m,Math.min(p.day,days(m)))
const dayNumber = d => Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
const fmt = (d,opts={month:'short',day:'numeric'}) => d.toLocaleDateString('en-US',opts)
const monthLabel = m => fmt(date(m),{month:'long',year:'numeric'})
const ordinal = n => n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th')
const money = n => (n/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const clock = t => (+t.slice(0,2)%12||12)+t.slice(2)+(+t.slice(0,2)>=12?' PM':' AM')
const leadName = n => n===0?'On due date':n+' day'+(n===1?'':'s')+' before'
const allowed = () => !native || native.allowed()
const paid = (p,m) => p.paid.includes(m)
let payments = JSON.parse(native ? native.read() : localStorage.getItem('payments')||'[]')
let month=current(), showPaid=false, calendar=false, selected=0, draft=null, detail=null, screen='home'
let lastToday=dayNumber(new Date()), timer
function toast(text){
  clearTimeout(timer); $('#toast').textContent=text
  timer=setTimeout(()=>$('#toast').textContent='',2800)
}
function persist(next) {
  try{
    const data=JSON.stringify(next)
    if(native){ if(!native.save(data)) throw Error() }
    else localStorage.setItem('payments',data)
    payments=next
    return true
  }catch(e){toast('Couldn’t save. Check your device storage.');return false}
}
function close(){
  overlay.hidden=true; overlay.innerHTML=''
  document.body.style.overflow=''
  page.removeAttribute('aria-hidden')
}
function sheet(title,content){
  document.body.style.overflow='hidden'
  page.setAttribute('aria-hidden','true')
  overlay.innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-label="${escapeText(title)}"><div class="handle"></div>
    <div class="between"><h2>${escapeText(title)}</h2>${btn('close','Close',icon('close',20),'circle')}</div>${content}</section>`
  overlay.hidden=false
}
function status(p,m){
  const diff=dayNumber(due(p,m))-dayNumber(new Date())
  if(paid(p,m)) return ['Paid','good']
  if(diff<0) return [-diff+'d overdue','hot']
  if(diff===0) return ['Due today','hot']
  if(diff===1) return ['Tomorrow','soon']
  return ['In '+diff+' days',diff<=7?'soon':'muted']
}
function item(p,m,sub,meta){
  const [text,tone]=status(p,m)
  return btn('detail:'+p.id+':'+m, p.name+', '+money(p.cents)+', '+(sub||text),`${symbol(p)}
    <span class="grow"><span class="name">${escapeText(p.name)}</span>
    <small>${sub||('Due '+fmt(due(p,m))+(p.enabled?icon('bell',13):''))}</small></span>
    <span class="price end">${money(p.cents)}<small class="${meta?'soon':tone}">${meta||text}</small></span>`,'item row')
}
function empty(title,hint){
  return `<section class="empty">${$('#empty').innerHTML}<h2>${title}</h2><p>${hint}</p></section>`
}
function warning(){
  return allowed()?'':btn('enable','Enable notifications','Notifications are off. Tap to enable.'+icon('right',18),'notice')
}
function monthGrid(list){
  let html=`<div class="week">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=>'<small>'+s+'</small>').join('')}`
  html+='<span></span>'.repeat(date(month).getDay())
  for(let d=1;d<=days(month);d++){
    const here=list.filter(p=>due(p,month).getDate()===d)
    const dots=here.slice(0,4).map(p=>`<i style="background:${p.color}"></i>`).join('')
    const today=month===current() && d===new Date().getDate()
    html+=btn('select:'+d,fmt(date(month,d))+', '+here.length+' payments',d+'<span class="bubbles center">'+dots+'</span>',selected===d?'selected':today?'current':'')
  }
  return html+'</div>'
}
function home(reset=false){
  close();screen='home';draft=detail=null
  const list=payments.filter(p=>p.start<=month).sort((a,b)=>due(a,month)-due(b,month))
  const toPay=list.filter(p=>!paid(p,month))
  let rows=list.filter(p=>paid(p,month)===showPaid)
  if(calendar && selected) rows=rows.filter(p=>due(p,month).getDate()===selected)
  let missing=''
  if(!rows.length){
    if(selected) missing='<p>No '+(showPaid?'paid':'unpaid')+' bills on this day.</p>'
    else if(!payments.length) missing=empty('No payments yet','Add your first monthly payment to track due dates and reminders.')
    else if(showPaid) missing=empty('No paid bills yet','Tap a payment and mark it paid to see it here.')
    else if(!list.length) missing=empty('Nothing scheduled','There are no payments for '+monthLabel(month)+'.')
    else missing=empty('All paid up','You’ve covered every payment for '+monthLabel(month)+'.')
  }
  let earlier=''
  if(month===current()&&!showPaid){
    for(const p of payments){
      let m=p.start
      while(m<month && paid(p,m)) m=shift(m,1)
      if(m<month && (!earlier||m<earlier)) earlier=m
    }
  }
  page.innerHTML=`<header class="between">
    <div class="brand center">${logo}WIMPD</div>
    ${btn('reminders','Reminders',icon('bell',23),'circle'+(payments.some(p=>p.enabled)?' dot':''))}
    </header>
    <section class="hero">${$('#art').innerHTML}
      <div class="label">${icon('calendar',16)} Monthly payments</div>
      <h1>${fmt(date(month),{month:'long'})} <span>${month.slice(0,4)}</span></h1>
      <div class="row arrows">
      ${btn('prev','Previous month',icon('left',20))}${btn('next','Next month',icon('right',20))}
      ${month!==current()?btn('today','This month','Today','today'):''}</div>
    </section>
    <div class="tabs row">
      ${btn('pending','To pay','To pay<span class="count">'+toPay.length+'</span>',!showPaid?'active':'')}
      ${btn('paid','Paid','Paid<span class="count">'+(list.length-toPay.length)+'</span>',showPaid?'active':'')}
      ${btn('view',calendar?'List view':'Calendar view',icon(calendar?'list':'calendar'),'view'+(calendar?' active':''))}
    </div>
    ${payments.some(p=>p.enabled)?warning():''}
    ${earlier?btn('earlier:'+earlier,'View earlier bills','Unpaid bills in '+monthLabel(earlier)+icon('right',18),'notice'):''}
    ${calendar?monthGrid(list.filter(p=>paid(p,month)===showPaid)):''}
    ${selected?'<div class="between dateheading"><h2>'+fmt(date(month,selected))+'</h2>'+btn('select:0','All dates','All dates','link')+'</div>':''}
    ${rows.map(p=>item(p,month)).join('')||missing}
    <footer>${btn('add','Add payment',icon('plus',23)+'Add payment','primary')}</footer>`
  $('#curves').innerHTML=Array.from({length:29},(_,i)=>`<path d="M${60+i*5} 190 Q${255+i*2} ${143-i*3} 390 ${78-i*5}"/>`).join('')
  if(reset) window.scrollTo(0,0)
}
function showDetails(p,m){
  detail=p
  const [text,tone]=status(p,m)
  const reminders=p.enabled?p.alerts.map(leadName).join(', ')+' at '+clock(p.time):'Off'
  const line=(key,value)=>`<div class="between"><span class="muted">${key}</span><span class="end">${value}</span></div>`
  sheet(p.name,`<div class="row">${symbol(p)}<span class="money" style="font-size:28px;overflow-wrap:anywhere">${money(p.cents)}</span></div>
    <div class="details">
    ${line('Due date',fmt(due(p,m),{month:'short',day:'numeric',year:'numeric'}))}
    ${line('Status','<span class="'+tone+'">'+text+'</span>')}
    ${line('Repeats','Monthly on the '+ordinal(p.day))}
    ${line('Reminders',reminders)}</div>
    ${btn('toggle:'+m,paid(p,m)?'Mark unpaid':'Mark paid',icon('check')+(paid(p,m)?'Mark unpaid':'Mark paid'),'primary')}
    <div class="row">${btn('edit','Edit payment',icon('edit',18)+'Edit','secondary')+btn('remove','Delete payment',icon('trash',18)+'Delete','secondary danger')}</div>`)
}
function reminders(){
  close();screen='reminders'
  const now=new Date(), alerts=[]
  for(const p of payments.filter(p=>p.enabled)){
    for(const lead of p.alerts){
      let m=p.start>current()?p.start:current()
      while(true){
        const t=due(p,m)
        t.setDate(t.getDate()-lead)
        t.setHours(+p.time.slice(0,2),+p.time.slice(3),0,0)
        if(t>now && !paid(p,m)){
          alerts.push({p,m,t,lead})
          break
        }
        m=shift(m,1)
      }
    }
  }
  page.innerHTML=`<header class="row">${btn('back','Back',icon('back'),'circle')}<h1>Reminders</h1></header>
    ${warning()}
    ${alerts.length?'<p style="margin-bottom:18px">The next alert for each reminder you’ve set.</p>':''}
    ${alerts.sort((a,b)=>a.t-b.t).map(a=>item(a.p,a.m,fmt(a.t)+' · '+clock(a.p.time),leadName(a.lead))).join('')||
    empty('No reminders yet','Turn on reminders when adding or editing a payment.') }`
}
function createDraft(){
  const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('')
  const start=month<current()?current():month
  return {id,name:'',cents:0,day:selected||new Date().getDate(),start,
    icon:'wallet',color:colors[payments.length%colors.length],paid:[],enabled:false,alerts:[7,3,0],time:'09:00'}
}
function editor(p){
  close()
  screen='edit'
  draft=p?JSON.parse(JSON.stringify(p)):createDraft()
  const d=draft
  page.innerHTML=`<form id="form" novalidate>
    <header class="row">${btn('back','Back',icon('back'),'circle')}<h1>${p?'Edit payment':'Add payment'}</h1></header>
    <div class="box"><label for="name" class="caption">Payment name</label>
      <div class="row">${btn('pickIcon','Choose icon',symbol(d),'pick')}
        <input id="name" class="grow" placeholder="e.g. SoFi loan" maxlength="60" autocomplete="off" value="${escapeText(d.name)}">
      </div>
    </div>
    <div class="columns">
      <label class="field"><span>Amount</span><div class="amount"><b>$</b>
        <input id="amount" type="text" inputmode="decimal" maxlength="12" placeholder="0.00" value="${p?(d.cents/100).toFixed(2):''}"></div></label>
      <div class="field"><span>Due every month</span>
        ${btn('pickDay','Choose due day',ordinal(d.day)+icon('down',18),'control')}</div>
    </div>
    <div id="first"></div>
    <div class="box"><span class="caption">Payment color</span><div class="colors"></div></div>
    <div class="between divider"><div class="row">${icon('bell',21)}<h2 style="font-size:18px">Reminders</h2></div>
      <button type="button" role="switch" aria-label="Reminders" class="switch" data-action="switch" aria-checked="${d.enabled}"></button></div>
    <div id="options" hidden>
      <small class="hint">Choose one or more reminders.</small><div class="chips"></div>
      <label class="between">Remind me at<input id="time" type="time" class="time" value="${d.time}"></label>
      <small class="hint">Local time. Android may delay alerts to save battery.</small>
      <div id="warn"></div>
    </div>
    <footer><button class="primary" type="submit">${p?'Save changes':'Save payment'}</button></footer>
  </form>`
  $('#form').onsubmit=e=>{e.preventDefault();save()}
  updateColor()
  updateDay()
  updateAlerts()
  window.scrollTo(0,0)
}
function updateDay(){
  const d=draft
  $('[data-action=pickDay]').innerHTML=ordinal(d.day)+icon('down',18)
  const m=current(), next=shift(m,1)
  const canChange=!detail && (d.start===m||d.start===next)
  const option=v=>`<option value="${v}" ${v===d.start?'selected':''}>${fmt(due(d,v),{month:'short',day:'numeric',year:'numeric'})}</option>`
  $('#first').innerHTML=(canChange?
    `<label class="field"><span>First due date</span><select id="start">${option(m)+option(next)}</select></label>`:
    `<small class="hint">${detail?'Changes apply to this recurring payment.':'Starts '+monthLabel(d.start)}</small>`)+
    (d.day>28?'<small class="hint">Uses the last day of shorter months.</small>':'')
  if($('#start')) $('#start').onchange=e=>{d.start=e.target.value}
}
function updateColor(){
  const names=['Violet','Blue','Teal','Green','Gold','Orange','Coral','Pink']
  $('.colors').innerHTML=colors.map((c,i)=>`<button type="button" aria-label="${names[i]}" aria-pressed="${draft.color===c}" data-action="color:${i}" style="--color:${c}" class="${draft.color===c?'chosen':''}">${draft.color===c?icon('check',18):''}</button>`).join('')
  $('.pick').innerHTML=symbol(draft)
}
function updateAlerts(){
  $('.switch').setAttribute('aria-checked',draft.enabled)
  $('#options').hidden=!draft.enabled
  const options=[...new Set([7,3,1,0,...draft.alerts])].sort((a,b)=>b-a)
  $('.chips').innerHTML=options.map(n=>{
    const active=draft.alerts.includes(n)
    return `<button type="button" data-action="lead:${n}" class="chip ${active?'active':''}" aria-pressed="${active}">${active?icon('check',15):''}${leadName(n)}</button>`
  }).join('')+btn('custom','Custom reminder',icon('plus',17)+'Custom','chip link')
  $('#warn').innerHTML=warning()
}
function save(){
  const d=draft
  d.name=$('#name').value.trim()
  const amount=$('#amount').value.trim().replace(',','.')
  if(!d.name){ $('#name').focus();return toast('Enter a payment name') }
  if(!/^(?:\d{1,9}(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount)||Number(amount)<=0){
    $('#amount').focus();return toast('Enter an amount like 65.00')
  }
  d.cents=Math.round(Number(amount)*100)
  const time=$('#time').value
  if(d.enabled&&!d.alerts.length)return toast('Select at least one reminder')
  if(d.enabled&&!time)return toast('Choose a reminder time')
  d.time=time||'09:00'
  const next=detail?payments.map(p=>p.id===d.id?d:p):payments.concat(d)
  const ask=d.enabled&&!allowed()
  if(!persist(next))return
  if(!detail || month<d.start)month=d.start
  selected=0;showPaid=paid(d,month)
  const change=!!detail
  home(true);toast(change?'Changes saved':'Payment added')
  if(ask)native.ask()
}
function changeMonth(m){
  if(m<'1900-01'||m>'2199-12')return
  month=m;selected=0
  home(true)
}
function goBack(){
  if(!overlay.hidden) close()
  else if(screen!=='home') home(true)
  else if(selected){selected=0;home()}
  else if(calendar){calendar=false;home()}
  else if(month!==current())changeMonth(current())
  else return false
  return true
}
function openPayment(id,m){
  const p=payments.find(p=>p.id===id)
  if(!p)return
  month=m;selected=0;showPaid=paid(p,m);home(true);showDetails(p,m)
}
function onWake(){
  const today=dayNumber(new Date())
  if(screen==='home' && overlay.hidden){
    if(today!==lastToday && month===monthOf(new Date(lastToday*86400000+43200000))) month=current()
    home()
  }else if(screen==='reminders' && overlay.hidden)reminders()
  else if(screen==='edit')$('#warn').innerHTML=warning()
  lastToday=today
}
document.addEventListener('click',e=>{
  if(e.target===overlay){close();return}
  const target=e.target.closest('button[data-action]')
  if(!target)return
  const [action,value,m]=target.dataset.action.split(':')
  const n=Number(value)
  switch(action){
    case 'prev':changeMonth(shift(month,-1));break
    case 'next':changeMonth(shift(month,1));break
    case 'today':changeMonth(current());break
    case 'earlier':changeMonth(value);break
    case 'paid':case 'pending':showPaid=action==='paid';selected=0;home();break
    case 'view':calendar=!calendar;selected=0;home();break
    case 'select':selected=selected===n?0:n;home();break
    case 'add':editor(null);break
    case 'reminders':reminders();window.scrollTo(0,0);break
    case 'enable':if(native)native.ask();break
    case 'detail':showDetails(payments.find(p=>p.id===value),m);break
    case 'toggle':{
      const was=paid(detail,value)
      const months=was?detail.paid.filter(v=>v!==value):detail.paid.concat(value)
      if(persist(payments.map(p=>p===detail?{...p,paid:months}:p))){
        close();if(screen==='reminders')reminders();else home()
        toast(was?'Marked unpaid':'Marked paid for '+monthLabel(value))
      }
      break
    }
    case 'edit':editor(detail);break
    case 'remove':
      sheet('Delete payment?',`<p>Remove ${escapeText(detail.name)} for every month, including its reminders and paid history?</p>
        <div class="row">${btn('close','Cancel','Cancel','secondary')+btn('confirm','Confirm deletion','Delete','secondary danger')}</div>`)
      break
    case 'confirm':
      if(persist(payments.filter(p=>p!==detail))){showPaid=false;selected=0;home(true);toast('Payment deleted')}
      break
    case 'pickDay':
      sheet('Day of the month','<div class="pickgrid">'+Array.from({length:31},(_,i)=>btn('day:'+(i+1),ordinal(i+1),i+1,draft.day===i+1?'chosen':'')).join('')+'</div><p>For shorter months, the last day is used.</p>')
      break
    case 'day':draft.day=n;updateDay();close();break
    case 'color':draft.color=colors[n];updateColor();break
    case 'pickIcon':
      sheet('Payment icon','<div class="pickgrid iconGrid">'+Object.keys(paths).slice(0,16).map(k=>btn('icon:'+k,k,icon(k,25),k===draft.icon?'chosen':'')).join('')+'</div>')
      break
    case 'icon':draft.icon=value;updateColor();close();break
    case 'switch':
      draft.enabled=!draft.enabled;updateAlerts()
      if(draft.enabled)window.scrollTo(0,document.body.scrollHeight)
      break
    case 'lead':
      draft.alerts=draft.alerts.includes(n)?draft.alerts.filter(v=>v!==n):draft.alerts.concat(n).sort((a,b)=>b-a)
      updateAlerts();break
    case 'custom':
      sheet('Custom reminder',`<p>How many days before the payment?</p><input id="offset" aria-label="Days before" placeholder="1 to 90 days" type="text" inputmode="numeric" maxlength="2"><div class="row">${btn('addLead','Add reminder','Add reminder','primary')}</div>`)
      $('#offset').focus();break
    case 'addLead':{
      const offset=$('#offset').value
      if(!/^\d+$/.test(offset)||+offset<1||+offset>90)return toast('Enter 1 to 90 days')
      if(!draft.alerts.includes(+offset))draft.alerts.push(+offset)
      draft.alerts.sort((a,b)=>b-a)
      updateAlerts();close();break
    }
    case 'close':close();break
    case 'back':goBack();break
  }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack()})
setInterval(()=>{if(dayNumber(new Date())!==lastToday)onWake()},60000)
home()
