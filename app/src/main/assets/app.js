'use strict'
const $ = s => document.querySelector(s)
const native = window.Wimpd
const fullName = 'When Is My Next Payment Due?'
const page = $('#page'), overlay = $('#overlay')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const escapeText = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const palette = {
  Violet:'#b69aff', Blue:'#72afff', Teal:'#6ee2d1', Green:'#8bd982',
  Gold:'#f7ce70', Orange:'#ff9e6a', Coral:'#ff808b', Pink:'#fa93cf',
  Indigo:'#8985ff', Cyan:'#43d5ff', Emerald:'#32ce8c', Lime:'#c3ec53',
  Lemon:'#fff375', Copper:'#d4966e', Raspberry:'#ff5386', Silver:'#c3cfdf'
}
const colors = Object.values(palette)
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
  right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',
  back:'M20 12H4m7-7-7 7 7 7', list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',
  edit:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20Zm11-15 4 4',
  settings:'M3 6h5m4 0h9M3 18h9m4 0h5M10 3a3 3 0 1 0 .01 0M14 15a3 3 0 1 0 .01 0',
  exportPdf:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  restore:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
}
const icon = (name,size=22) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const btn = (key,label,body,cls='') => `<button type="button" class="${cls}" data-action="${key}" aria-label="${escapeText(label)}">${body}</button>`
const symbol = p => `<span class="symbol" style="--color:${p.color};--tint:${p.color}22">${icon(p.icon,24)}</span>`
const logo = `<svg width="36" height="36" viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="wimpd-sky" gradientUnits="userSpaceOnUse" x1="34" y1="-5" x2="62" y2="113"><stop offset="0" stop-color="#41142D"/><stop offset="0.5" stop-color="#B1324A"/><stop offset="1" stop-color="#FF7556"/></linearGradient>
      <linearGradient id="wimpd-face" x1=".25" x2=".7" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFDFB2"/></linearGradient>
      <linearGradient id="wimpd-tint" x1="0" x2="1" y1=".4" y2=".6"><stop offset="0" stop-color="#FFDFB2"/><stop offset="0.5" stop-color="#FFB16B"/><stop offset="1" stop-color="#FF7556"/></linearGradient>
      <linearGradient id="wimpd-ink" x1="0" x2="1" y1=".45" y2=".55"><stop offset="0" stop-color="#FFB16B"/><stop offset="0.5" stop-color="#FF7556"/><stop offset="1" stop-color="#B1324A"/></linearGradient>
      <clipPath id="wimpd-cut"><rect x=".5" y=".5" width="99" height="99" rx="23"/></clipPath>
    </defs>
    <g clip-path="url(#wimpd-cut)">
      <g class="sky">
        <path fill="url(#wimpd-sky)" d="M-25 -25H125V125H-25Z"/>
        <path fill="#FFB16B" opacity=".12" d="M-25 81Q26 23 125 9V-25H-25Z"/>
        <path fill="#41142D" opacity=".35" d="M-25 63Q33 107 125 44V125H-25Z"/>
        <path fill="#41142D" opacity=".46" d="M-25 73Q45 115 125 54V125H-25Z"/>
      </g>
      <g style="filter:drop-shadow(0 2px 2.6px #0a061b4d)">
      <path fill="url(#wimpd-ink)" d="M19 41H81V68Q81 80 69 80H31Q19 80 19 68Z"/>
      <path fill="url(#wimpd-face)" fill-rule="evenodd" d="M19 39H81V64Q81 76 69 76H31Q19 76 19 64Z
        M33 57Q31 54 34 52Q36 50 39 52L46 59L61 44Q64 42 66 44Q69 47 66 50L49 67Q46 70 43 67Z"/>
      <path fill="url(#wimpd-tint)" d="M19 39V35Q19 23 31 23H69Q81 23 81 35V39Z"/>
      <path fill="#fff" d="M31 21A4 4 0 0 1 39 21V30A4 4 0 0 1 31 30ZM61 21A4 4 0 0 1 69 21V30A4 4 0 0 1 61 30Z"/></g>
    </g>
    <rect class="rim" x=".5" y=".5" width="99" height="99" rx="23" fill="none" stroke="white" stroke-opacity=".21"/>
  </svg>`;
const pad = n => String(n).padStart(2,'0')
const firstYear=1900, lastYear=2199
const validMonth = m => m>=firstYear+'-01' && m<=lastYear+'-12'
const monthOf = d => d.getFullYear()+'-'+pad(d.getMonth()+1)
const current = () => monthOf(new Date())
const date = (m,d=1) => new Date(+m.slice(0,4),+m.slice(5)-1,d,12)
const shift = (m,n) => { const d=date(m); d.setMonth(d.getMonth()+n); return monthOf(d) }
const days = m => date(shift(m,1),0).getDate()
const due = (p,key) => key.length===10 ? date(key.slice(0,7),+key.slice(8)) : date(key,Math.min(p.day,days(key)))
const isoDate = d => monthOf(d)+'-'+pad(d.getDate())
const dayNumber = d => Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
const fmt = (d,opts={month:'short',day:'numeric'}) => d.toLocaleDateString('en-US',opts)
const displayDate = d => d.getFullYear()===new Date().getFullYear()?fmt(d):fmt(d,{month:'short',day:'numeric',year:'numeric'})
const monthLabel = m => fmt(date(m),{month:'long',year:'numeric'})
const ordinal = n => n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th')
const money = n => (n/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const clock = t => (+t.slice(0,2)%12||12)+t.slice(2)+(+t.slice(0,2)>=12?' PM':' AM')
const leadName = n => n===0?'On due date':n+' day'+(n===1?'':'s')+' before'
const allowed = () => !native || native.allowed()
// Monthly and yearly bills use the original YYYY-MM paid keys. Biweekly
// bills use YYYY-MM-DD so each occurrence can be paid independently.
function occurrences(p,m){
  if(m<p.start)return []
  if(p.frequency==='yearly' && m.slice(5)!==p.start.slice(5))return []
  if(p.frequency!=='biweekly')return [m]
  const elapsed=dayNumber(date(m))-dayNumber(due(p,p.start))
  const first=m===p.start?p.day:1+(14-elapsed%14)%14
  const keys=[]
  for(let d=first;d<=days(m);d+=14)keys.push(m+'-'+pad(d))
  return keys
}
function repeatLabel(p){
  if(p.frequency==='biweekly')return 'Every 2 weeks'
  if(p.frequency==='yearly')return 'Yearly on '+fmt(due(p,p.start))
  return 'Monthly on the '+ordinal(p.day)
}
const paid = (p,m) => p.paid.includes(m)
const hasReminders = p => p.enabled && !p.paidOff
// Keep the local payment day even after travel. The timestamp orders payments on the same day.
// Older versions recorded only the installment key in paid[].
const paidDate = (p,key) => p.paidAt?.[key]?.date
const localDate = day => date(day.slice(0,7),+day.slice(8))
const fullDate = d => fmt(d,{month:'short',day:'numeric',year:'numeric'})
const paidLabel = day => day ? 'Paid '+fullDate(localDate(day)) : 'Date not recorded'
let payments = JSON.parse(native ? native.read() : localStorage.getItem('payments')||'[]')
let month=current(), showPaid=false, calendar=false, selected=0, draft=null, detail=null, screen='home'
let detailKey=''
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
  if(native && $('[data-action=applyBackup]'))native.discardBackup()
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
  fitAmount()
  const heading=$('.sheet h2')
  if(heading.scrollHeight>heading.clientHeight+1){
    const more=document.createElement('button')
    more.className='link expand'
    more.textContent='Show full name'
    more.onclick=()=>{heading.classList.add('expanded');more.remove()}
    heading.parentElement.after(more)
  }
}
function status(p,m){
  if(p.paidOff?.key===m)return ['Paid off','good']
  if(paid(p,m)) return ['Paid','good']
  const diff=dayNumber(due(p,m))-dayNumber(new Date())
  if(diff<0) return [-diff+'d overdue','hot']
  if(diff===0) return ['Due today','hot']
  if(diff===1) return ['Tomorrow','soon']
  return ['In '+diff+' days',diff<=7?'soon':'muted']
}
function item(p,m,sub,meta){
  const [text,tone]=status(p,m)
  const done=paid(p,m)
  const dateText=done?paidLabel(paidDate(p,m)):'Due '+displayDate(due(p,m))
  const auto=p.autopay && !done
  return btn('detail:'+p.id+':'+m, p.name+', '+money(p.cents)+', '+dateText+', '+(sub||text)+(auto?', Autopay':''),`${symbol(p)}
    <span class="grow"><span class="name">${escapeText(p.name)}</span>
    <span class="item-info"><small>${sub||(dateText+(hasReminders(p)&&!done?icon('bell',13):''))}</small>
    ${auto?'<span class="autopay">Autopay</span>':''}</span></span>
    <span class="price end">${money(p.cents)}<small class="${meta?'soon':tone}">${meta||text}</small></span>`,'item row'+(money(p.cents).length>10||document.documentElement.classList.contains('large')?' wide':''))
}
function empty(title,hint){
  return `<section class="empty">${$('#empty').innerHTML}<h2>${title}</h2><p>${hint}</p></section>`
}
function warning(){
  return allowed()?'':btn('enable','Enable notifications','Notifications are off. Tap to enable.'+icon('right',18),'notice')
}
function monthGrid(list,m=month){
  let html=`<div class="week">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=>'<small>'+s+'</small>').join('')}`
  html+='<span></span>'.repeat(date(m).getDay())
  const label=fmt(date(m),{month:'short'})
  const last=days(m), today=m===current()?new Date().getDate():0
  for(let d=1;d<=last;d++){
    const here=list.filter(row=>row.when.getDate()===d)
    const dots=here.slice(0,4).map(({p})=>`<i style="background:${p.color}"></i>`).join('')
    const state=m===month && selected===d?'selected':today===d?'current':''
    html+=btn('select:'+d,label+' '+d+', '+here.length+' payments',d+'<span class="bubbles center">'+dots+'</span>',state)
  }
  return html+'</div>'
}
function updateBanner(){
  const tag=native?native.available():''
  return tag?btn('download','Download update','Download WIMPD '+escapeText(tag)+icon('right',19),'notice update'):''
}
// Keep the installed release first so the history also works offline.
const releases=[
  ['1.3.7','Autopay and final payments','Label bills already on autopay. Choose Mark paid off in full to stop a bill’s schedule and reminders. You can reopen it from Paid.'],
  ['1.3.6','Payment dates','Paid history shows your most recent payments first. Tap a paid bill to add a missing payment date or correct one.'],
  ['1.3.5','Update history','You can now browse past updates in Settings, even offline.'],
  ['1.3.4','Future start dates','Choose any starting month and year for a monthly payment. Check its first due date before saving.'],
  ['1.3.3','Softer dark mode','The banner, buttons and save confirmations use darker, softer colors.'],
  ['1.3.2','Matching colors','The app and PDF backups now share the logo’s coral, peach and burgundy colors.'],
  ['1.3.1','New app icon','Look for the coral calendar and checkmark on your home screen and in WIMPD.'],
  ['1.3.0','PDF backups and swipe controls','Save a readable PDF and restore your data from the same file. Swipe through calendar months or browse 16 payment colors.'],
  ['1.2.1','Reminder defaults','When you turn on reminders for a new bill, only “3 days before” is selected.'],
  ['1.2.0','Bills in due date order','To pay shows the next unpaid date for every bill, earliest first. A red dot on the bell marks unread reminders.'],
  ['1.1.1','WIMPD spelled out','The home screen and Settings show the full name, “When Is My Next Payment Due?”'],
  ['1.1.0','More schedules','Set payments to repeat every two weeks or every year. Preview the reminder ding and check for updates in Settings.'],
  ['1.0.0','First release','Track monthly bills with colors and icons, set multiple reminders and mark payments paid.']
]
function changeHistory(version){
  return `<details class="changes">
    <summary>What’s changed${icon('down',20)}</summary>
    <ol>${releases.map(([number,title,note])=>`<li${number===version?' aria-current="true"':''}>
      <small>v${number}${number===version?' · Installed':''}</small>
      <h4>${escapeText(title)}</h4><p>${escapeText(note)}</p>
    </li>`).join('')}</ol>
  </details>`
}
let backupBusy=false
function settings(){
  const version=native?native.version():releases[0][0]
  sheet('Settings',`<section class="preferences">
    <h3>PDF backup</h3>
    <p>Save your payments, history and reminders in one PDF. Keep the original to restore after reinstalling. Anyone with the file can read it.</p>
    <div class="stacked-actions">
    ${btn('exportPdf','Export backup PDF',icon('exportPdf',19)+'Export backup PDF','secondary')}
    ${btn('openPdf','Restore from PDF',icon('restore',19)+'Restore from PDF','secondary')}</div>
    <p id="backup-feedback" role="status"></p>
    <h3>Reminder sound</h3>
    <p>Listen to WIMPD’s ding or choose another sound in Android.</p>
    ${btn('preview','Preview ding','Preview ding','secondary')}
    ${btn('soundSettings','Android notification settings','Android notification settings','link')}
    <h3>WIMPD ${escapeText(version)}</h3>
    <p class="full-name">${fullName}</p>
    ${changeHistory(version)}
    <p>WIMPD checks GitHub for updates when you open the app, up to once every 12 hours. No payment data is sent to GitHub.</p>
    <div id="release">${updateBanner()}</div>
    ${btn('check','Check for updates','Check for updates','secondary')}
    <p id="feedback" role="status"></p>
    </section>`)
  $('.changes').ontoggle=e=>{
    if(e.target.open)e.target.scrollIntoView({block:'start'})
  }
  backupControls()
}
function backupControls(message=''){
  if(!$('#backup-feedback'))return
  $('[data-action=exportPdf]').disabled=backupBusy||!payments.length
  $('[data-action=openPdf]').disabled=backupBusy
  $('#backup-feedback').textContent=message||(backupBusy?'Waiting for the PDF…':!payments.length?'Add a payment to create a backup.':'')
}
function backupResult(status,saved,count,paidCount,reminders,inbox){
  backupBusy=false
  if(status==='preview'){
    const date=new Date(saved).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'})
    const confirm=payments.length?'Replace and restore':'Restore backup'
    const line=(key,value)=>`<div class="between"><span class="muted">${key}</span><strong>${value}</strong></div>`
    sheet('Restore backup?',`<p>Saved ${date}</p>
      <div class="details">${line('Payments',count)}${line('Marked paid',paidCount)}
      ${line('With reminders',reminders)}${line('Received reminders',inbox)}</div>
      ${payments.length?'<p class="restore-warning">Restoring replaces all '+payments.length+' current payment'+(payments.length===1?'':'s')+', paid history and reminders on this phone. This can’t be undone.</p>':'<p>Restore these payments and their history to this phone.</p>'}
      <div class="stacked-actions">${btn('applyBackup',confirm,confirm,'primary')}
      ${btn('close','Cancel','Cancel','secondary')}</div>`)
    return
  }
  const message={
    saved:'PDF saved. Use this original file to restore your payments.',
    readError:'Couldn’t read the backup. Choose an original WIMPD PDF. Nothing was changed.',
    writeError:'Couldn’t save the backup. Check your storage and try again.',
    unavailable:'Android couldn’t open the file picker.'
  }[status]
  backupControls(message)
  if(message && !$('#backup-feedback'))toast(message)
}
function applyBackup(){
  if(!native.restoreBackup()){
    close()
    toast('Couldn’t restore. Check storage and try again.')
    return
  }
  payments=JSON.parse(native.read())
  calendar=showPaid=false
  home(true)
  toast('Backup restored')
  if(payments.some(hasReminders) && !allowed())native.ask()
}
function updateResult(ok,manual){
  if($('#release'))$('#release').innerHTML=updateBanner()
  if($('#banner'))$('#banner').innerHTML=updateBanner()
  if(manual && $('#feedback')){
    $('[data-action=check]').disabled=false
    $('#feedback').textContent=!ok?'Couldn’t reach a public release. Try again later.':
      native.available()?'Open the APK after downloading and approve the update in Android.':'You’re up to date.'
  }
}
// Stop at the first unpaid occurrence of each recurring bill. Starting
// from its original date retains overdue bills across month boundaries.
function nextUnpaid(p){
  const done=new Set(p.paid)
  const step=p.frequency==='yearly'?12:1
  for(let m=p.start;;m=shift(m,step)){
    for(const key of occurrences(p,m)){
      if(!done.has(key))return key
    }
  }
}
function paymentLists(m=month){
  const toPay=[], history=[]
  for(const p of payments){
    if(calendar && !p.paidOff){
      for(const key of occurrences(p,m)){
        if(!paid(p,key))toPay.push({p,key,when:due(p,key)})
      }
    }else if(!p.paidOff){
      const key=nextUnpaid(p)
      toPay.push({p,key,when:due(p,key)})
    }
    for(const key of p.paid){
      const day=paidDate(p,key)
      if(calendar && day?.slice(0,7)!==m)continue
      if(!occurrences(p,key.slice(0,7)).includes(key))continue
      history.push({p,key,when:day?localDate(day):null,recorded:p.paidAt?.[key]?.recorded||0})
    }
  }
  toPay.sort((a,b)=>a.when-b.when)
  history.sort((a,b)=>{
    if(!a.when || !b.when)return a.when?-1:b.when?1:due(b.p,b.key)-due(a.p,a.key)
    return b.when-a.when || b.recorded-a.recorded
  })
  return {toPay,history}
}
function scheduleHeading(){
  if(!calendar)return `<h1>${showPaid?'Paid history':'All payments'}</h1>
    <div class="label">${icon(showPaid?'check':'calendar',16)}${showPaid?'Most recently paid first':'Soonest due first'}</div>`
  return `<div class="label">${icon('calendar',16)} ${showPaid?'Paid history':'Payment schedule'}</div>
    <h1>${fmt(date(month),{month:'long'})} <span>${month.slice(0,4)}</span></h1>
    <div class="month-tools">
    ${month===current()?'Swipe to change month':btn('today','This month','Today','today')}</div>`
}
function home(reset=false){
  close();page.classList.remove('full');screen='home';draft=detail=null
  if(!calendar){month=current();selected=0}
  const {toPay,history}=paymentLists()
  const visible=showPaid?history:toPay
  const rows=selected?visible.filter(row=>row.when.getDate()===selected):visible
  let missing=''
  if(!rows.length){
    if(selected) missing='<p>No '+(showPaid?'paid':'unpaid')+' bills on this day.</p>'
    else if(!payments.length) missing=empty('No payments yet','Add your first payment to track due dates and reminders.')
    else if(showPaid && calendar) missing=empty('No payments recorded this month','Payments without a recorded date appear in list view.')
    else if(showPaid) missing=empty('No paid bills yet','Tap a payment and mark it paid to see it here.')
    else if(payments.every(p=>p.paidOff)) missing=empty('All paid off','You can review or reopen these bills in Paid.')
    else if(!payments.some(p=>!p.paidOff && occurrences(p,month).length)) missing=empty('Nothing scheduled','There are no payments for '+monthLabel(month)+'.')
    else missing=empty('All paid up','You’ve covered every payment for '+monthLabel(month)+'.')
  }
  page.innerHTML=`<header class="app-header">
    <div class="brand center">${logo}WIMPD</div>
    <div class="row">${btn('settings','Settings',icon('settings'),'circle')}${btn('reminders','Reminders',icon('bell',23),'circle')}</div>
    <p class="full-name">${fullName}</p>
    </header>
    <div id="banner">${updateBanner()}</div>
    ${calendar?'<div class="calendar">':''}
    <section class="hero${calendar?'':' overview'}">${$('#art').innerHTML}${scheduleHeading()}</section>
    <div class="tabs row">
      ${btn('pending','To pay','To pay<span class="count">'+toPay.length+'</span>',!showPaid?'active':'')}
      ${btn('paid','Paid','Paid<span class="count">'+history.length+'</span>',showPaid?'active':'')}
      ${btn('view',calendar?'List view':'Calendar view',icon(calendar?'list':'calendar'),'view'+(calendar?' active':''))}
    </div>
    ${payments.some(hasReminders)?warning():''}
    ${calendar?`<div class="month-window" role="group" aria-label="${monthLabel(month)}">
      <div class="month-track">${monthGrid(visible)}</div></div></div>`:''}
    ${selected?'<div class="between dateheading"><h2>'+fmt(date(month,selected))+'</h2>'+btn('select:0','All dates','All dates','link')+'</div>':''}
    ${rows.map(({p,key})=>item(p,key)).join('')||missing}
    <footer>${btn('add','Add payment',icon('plus',23)+'Add payment','primary')}</footer>`
  refreshBell()
  if(calendar)bindMonthSwipe()
  $('#curves').innerHTML=Array.from({length:29},(_,i)=>`<path d="M${60+i*5} 190 Q${255+i*2} ${143-i*3} 390 ${78-i*5}"/>`).join('')
  if(reset) page.scrollTo(0,0)
}
function showDetails(p,m){
  detail=p
  detailKey=m
  const done=paid(p,m), day=paidDate(p,m)
  const [text,tone]=status(p,m)
  const reminders=hasReminders(p)?p.alerts.map(leadName).join(', ')+' at '+clock(p.time):'Off'
  const line=(key,value)=>`<div class="between"><span class="muted">${key}</span><span class="end">${value}</span></div>`
  const toggle=done?'Mark unpaid':'Mark paid'
  const actions=p.paidOff?btn('payoff','Reopen payment','Reopen payment','primary'):
    btn('toggle:'+m,toggle,icon('check')+toggle,'primary')+
    btn('payoff','Mark paid off in full','Mark paid off in full','secondary')
  sheet(p.name,`<div class="row">${symbol(p)}<span class="money" style="font-size:28px;overflow-wrap:anywhere">${money(p.cents)}</span></div>
    <div class="details">
    ${done?line('Paid on',btn('editPaidDate',day?'Change payment date, '+fullDate(localDate(day)):'Add payment date',
      (day?fullDate(localDate(day)):'Add date')+icon('edit',16),'link paid-date'))+
      line('Installment',m.length===10?fullDate(due(p,m)):monthLabel(m)):line('Due date',fullDate(due(p,m)))}
    ${line('Status','<span class="'+tone+'">'+text+'</span>')}
    ${p.paidOff?line('Schedule','Ended'):line('Repeats',repeatLabel(p))}
    ${p.autopay && !p.paidOff?line('Autopay','On'):''}
    ${line('Reminders',reminders)}</div>
    <div class="stacked-actions">${actions}</div>
    <div class="row">${p.paidOff?'':btn('edit','Edit payment',icon('edit',18)+'Edit','secondary')}
    ${btn('remove','Delete payment',icon('trash',18)+'Delete','secondary danger')}</div>`)
}
function editPaidDate(){
  const day=paidDate(detail,detailKey)
  sheet('Payment date',`<p>When did you pay ${escapeText(detail.name)}?</p>
    <input type="date" id="paidDate" aria-label="Payment date" min="${firstYear}-01-01"
      max="${isoDate(new Date())}" value="${escapeText(day||'')}" required>
    <div class="row">${btn('back','Cancel','Cancel','secondary')+btn('savePaidDate','Save date','Save','primary')}</div>`)
}
function withPaymentDate(p,key,day){
  const paidAt={...p.paidAt}
  const keys=p.paid.filter(k=>k!==key)
  if(day){
    keys.push(key)
    paidAt[key]={date:day,recorded:paidAt[key]?.recorded||Date.now()}
  }else delete paidAt[key]
  return {...p,paid:keys,paidAt}
}
function setPaymentDate(day){
  const updated=withPaymentDate(detail,detailKey,day)
  if(!persist(payments.map(p=>p===detail?updated:p)))return
  if(calendar && paid(detail,detailKey) && day){month=day.slice(0,7);selected=0}
  if(screen==='reminders')reminders()
  else home()
  toast(day?paidLabel(day):'Marked unpaid')
}
function confirmPayoff(){
  const closed=detail.paidOff, name=escapeText(detail.name)
  const action=closed?'Reopen payment':'Mark paid off in full'
  const message=closed?
    `Resume the schedule and saved reminder settings for ${name}? ${closed.wasPaid?'Your payment history will stay the same.':'The final installment will be marked unpaid again.'}`:
    `WIMPD will remove ${name} from To pay and stop its reminders. ${paid(detail,detailKey)?'Your payment history will stay the same.':'This installment will be marked paid today.'} You can reopen it from Paid.`
  sheet(action+'?',`<p>${message}</p>
    ${!closed && detail.autopay?'<p class="restore-warning">This won’t cancel autopay with your bank or biller.</p>':''}
    <div class="stacked-actions">${btn('applyPayoff',action,action,'primary')+btn('back','Cancel','Cancel','secondary')}</div>`)
}
function applyPayoff(){
  const closed=detail.paidOff
  let updated
  if(closed){
    updated=closed.wasPaid?{...detail}:withPaymentDate(detail,closed.key,null)
    delete updated.paidOff
  }else{
    const wasPaid=paid(detail,detailKey)
    updated=wasPaid?{...detail}:withPaymentDate(detail,detailKey,isoDate(new Date()))
    updated.paidOff={key:detailKey,wasPaid}
  }
  if(!persist(payments.map(p=>p===detail?updated:p)))return
  calendar=false
  showPaid=!closed
  home(true)
  const key=closed?nextUnpaid(updated):updated.paidOff.key
  $('[data-action="detail:'+updated.id+':'+key+'"]')?.scrollIntoView({block:'nearest'})
  toast(closed?'Payment reopened':'Paid off in full')
  if(closed && hasReminders(updated) && !allowed())native.ask()
}
let inboxOpen=false
function delivered(){
  const byId=new Map(payments.map(p=>[p.id,p]))
  const entries=native?JSON.parse(native.alerts()):[]
  return entries.reverse().map(entry=>({...entry,p:byId.get(entry.id)})).filter(e=>e.p)
}
function refreshBell(){
  const bell=$('[data-action=reminders]')
  if(!bell)return
  const unread=delivered().filter(e=>e.unread).length
  bell.classList.toggle('unread',unread>0)
  bell.setAttribute('aria-label',unread?'Reminders, '+unread+' unread':'Reminders')
}
function onInboxChanged(){
  if(screen==='home')refreshBell()
  else if(screen==='reminders' && overlay.hidden && !document.hidden)reminders()
}
function receivedRows(entries){
  return entries.map(({p,key,posted})=>{
    const when=new Date(posted)
    const time=when.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
    const target=p.paidOff?.key||key
    return item(p,target,displayDate(when)+' · '+time,paid(p,target)?'':'Due '+displayDate(due(p,key)))
  }).join('')||empty('No reminders received','Your reminders will appear here after Android sends them.')
}
function upcomingRows(){
  const now=new Date(), alerts=[]
  for(const p of payments.filter(hasReminders)){
    for(const lead of p.alerts){
      let m=p.start>current()?p.start:current()
      findNext: while(true){
        for(const key of occurrences(p,m)){
          if(paid(p,key))continue
          const t=due(p,key)
          t.setDate(t.getDate()-lead)
          t.setHours(+p.time.slice(0,2),+p.time.slice(3),0,0)
          if(t>now){
            alerts.push({p,m:key,t,lead})
            break findNext
          }
        }
        m=shift(m,1)
      }
    }
  }
  return alerts.sort((a,b)=>a.t-b.t).map(a=>item(a.p,a.m,displayDate(a.t)+' · '+clock(a.p.time),leadName(a.lead))).join('')||
    empty('No reminders yet','Turn on reminders when adding or editing a payment.')
}
function reminders(received=inboxOpen){
  close();page.classList.add('full');screen='reminders'
  inboxOpen=received
  const entries=delivered()
  const unread=entries.filter(e=>e.unread).length
  page.innerHTML=`<header class="row">${btn('back','Back',icon('back'),'circle')}<h1>Reminders</h1></header>
    ${warning()}
    <div class="tabs row">
      ${btn('received','Received','Received',inboxOpen?'active':(unread?'new-alerts':''))}
      ${btn('upcoming','Upcoming','Upcoming',inboxOpen?'':'active')}
    </div>
    ${inboxOpen?receivedRows(entries):upcomingRows()}`
  if(inboxOpen && unread && !document.hidden)native.readAlerts()
}
function createDraft(){
  const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('')
  const start=!calendar || month<current()?current():month
  return {id,name:'',cents:0,day:selected||new Date().getDate(),start,
    icon:'wallet',color:colors[payments.length%colors.length],paid:[],autopay:false,enabled:false,alerts:[3],time:'09:00'}
}
function switchRow(action,symbol,label,on){
  return `<button type="button" role="switch" class="between switch-row" data-action="${action}" aria-checked="${!!on}">
    <span class="row">${icon(symbol,21)}${label}</span><span class="switch"></span></button>`
}
function editor(p){
  close()
  $('#toast').textContent=''
  page.classList.remove('full')
  screen='edit'
  draft=p?JSON.parse(JSON.stringify(p)):createDraft()
  const d=draft
  page.innerHTML=`<form id="form" novalidate>
    <header class="row">${btn('back','Back',icon('back'),'circle')}<h1>${p?'Edit payment':'Add payment'}</h1></header>
    <div class="box"><label for="name" class="caption">Payment name</label>
      <div class="row">${btn('pickIcon','Choose icon',symbol(d),'pick')}
        <input id="name" class="grow" placeholder="e.g. Phone bill" maxlength="60" autocomplete="off" value="${escapeText(d.name)}">
      </div>
    </div>
    <div class="columns">
      <label class="field"><span>Amount</span><div class="amount"><b>$</b>
        <input id="amount" type="text" inputmode="decimal" maxlength="12" placeholder="0.00" value="${p?(d.cents/100).toFixed(2):''}"></div></label>
      <label class="field"><span>Repeats</span>
        <select id="frequency">
          <option value="monthly">Monthly</option>
          <option value="biweekly">Every 2 weeks</option>
          <option value="yearly">Yearly</option>
        </select></label>
    </div>
    <div id="monthly" class="columns">
      <div class="field"><span>Due day</span>
        ${btn('pickDay','Choose due day',ordinal(d.day)+icon('down',18),'control')}</div>
      <div class="field"><span>Starts</span>
        <button type="button" id="start" data-action="pickStart" class="control" aria-haspopup="dialog"></button></div>
    </div>
    <div id="anchor" hidden>
      <label class="field"><span>First due date</span><input id="firstDate" type="date" min="${firstYear}-01-01" max="${lastYear}-12-31"></label>
    </div>
    <small id="scheduleHint" class="hint"></small>
    <div class="box"><div class="between color-caption"><span id="color-label">Payment color</span>
      <span id="color-name"></span></div>
      <div class="colors" role="group" aria-labelledby="color-label"></div></div>
    ${switchRow('autopay','card','On autopay?',d.autopay)}
    ${switchRow('switch','bell','Reminders',d.enabled)}
    <div id="options" hidden>
      <small class="hint">Choose one or more reminders.</small><div class="chips"></div>
      <label class="between">Remind me at<input id="time" type="time" class="time" value="${d.time}"></label>
      <small class="hint">Local time. Android may delay alerts to save battery.</small>
      <div id="warn"></div>
    </div>
    <footer><button class="primary" type="submit">${p?'Save changes':'Save payment'}</button></footer>
  </form>`
  $('#form').onsubmit=e=>{e.preventDefault();save()}
  d.frequency=d.frequency||'monthly'
  $('#frequency').value=d.frequency
  $('#frequency').onchange=()=>{
    d.frequency=$('#frequency').value
    if(d.frequency!=='monthly') d.day=due(d,d.start).getDate()
    updateDay()
  }
  $('#firstDate').onchange=e=>{
    if(!e.target.validity.valid || !e.target.value)return
    d.start=e.target.value.slice(0,7)
    d.day=+e.target.value.slice(8)
    updateDay()
  }
  const strip=$('.colors')
  strip.innerHTML=Object.entries(palette).map(([name,color],i)=>
    `<button type="button" aria-label="${name}" data-action="color:${i}" style="--color:${color}">${icon('check',18)}</button>`).join('')
  updateColor()
  updateDay()
  updateAlerts()
  page.scrollTo(0,0)
}
function pickStartMonth(){
  const years=Array.from({length:lastYear-firstYear+1},(_,i)=>`<option>${firstYear+i}</option>`).join('')
  sheet('Start month',`<label class="start-year">Year<select id="startYear">${years}</select></label>
    <div class="pickgrid month-picker"></div>`)
  const year=$('#startYear')
  year.value=draft.start.slice(0,4)
  function renderMonths(){
    $('.month-picker').innerHTML=Array.from({length:12},(_,i)=>{
      const m=year.value+'-'+pad(i+1)
      return btn('startMonth:'+m,monthLabel(m),fmt(date(m),{month:'short'}),m===draft.start?'chosen':'')
    }).join('')
  }
  year.onchange=renderMonths
  renderMonths()
}
function updateDay(){
  const d=draft
  $('[data-action=pickDay]').innerHTML=ordinal(d.day)+icon('down',18)
  const monthly=d.frequency==='monthly'
  $('#monthly').hidden=!monthly
  $('#anchor').hidden=monthly
  let hint=''
  if(monthly){
    $('#start').innerHTML=fmt(date(d.start),{month:'short',year:'numeric'})+icon('down',18)
    $('#start').setAttribute('aria-label','Starts '+monthLabel(d.start))
    hint='First due '+fmt(due(d,d.start),{month:'short',day:'numeric',year:'numeric'})+'.'
    if(d.day>28)hint+=' Uses the last day of shorter months.'
  }else{
    const first=due(d,d.start)
    $('#firstDate').value=isoDate(first)
    if(d.frequency==='biweekly'){
      const preview=[0,14,28].map(n=>fmt(date(d.start,d.day+n)))
      hint='Every 14 days · '+preview.join(', ')+'.'
    }else{
      hint='Every year on '+fmt(first)+'.'
      if(d.start.endsWith('-02') && d.day===29)hint+=' Uses Feb 28 in non-leap years.'
    }
  }
  $('#scheduleHint').textContent=[hint,detail?'Edits apply to the entire schedule.':''].filter(Boolean).join(' ')
  $('#scheduleHint').hidden=!$('#scheduleHint').textContent
}
function revealColor(){
  const strip=$('.colors'), choice=$('.colors [aria-pressed=true]')
  if(choice){
    const x=choice.offsetLeft-strip.scrollLeft
    if(x< -1 || x+choice.offsetWidth>strip.clientWidth+1){
      strip.scrollLeft=choice.offsetLeft-(strip.clientWidth-choice.offsetWidth)/2
    }
  }
}
function updateColor(){
  const index=colors.indexOf(draft.color)
  $('#color-name').textContent=Object.keys(palette)[index]||''
  document.querySelectorAll('.colors button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  revealColor()
  $('.pick').innerHTML=symbol(draft)
}
function updateAlerts(){
  $('[data-action=switch]').setAttribute('aria-checked',draft.enabled)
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
  if(d.frequency!=='monthly' && (!$('#firstDate').value || !$('#firstDate').validity.valid)){
    return toast('Choose a valid first due date')
  }
  const time=$('#time').value
  if(d.enabled&&!d.alerts.length)return toast('Select at least one reminder')
  if(d.enabled&&!time)return toast('Choose a reminder time')
  d.time=time||'09:00'
  if(detail && (detail.frequency==='biweekly')!==(d.frequency==='biweekly')){
    // Carry paid status over only when the same date is still scheduled.
    d.paid=[]
    d.paidAt={}
    for(const key of detail.paid){
      const day=isoDate(due(detail,key))
      const match=occurrences(d,day.slice(0,7)).find(k=>isoDate(due(d,k))===day)
      if(!match)continue
      d.paid.push(match)
      if(detail.paidAt?.[key])d.paidAt[match]=detail.paidAt[key]
    }
  }
  const next=detail?payments.map(p=>p.id===d.id?d:p):payments.concat(d)
  const ask=d.enabled&&!allowed()
  if(!persist(next))return
  month=detail?detailKey.slice(0,7):d.start
  if(!occurrences(d,month).length)month=d.start
  selected=0
  showPaid=!!detail && occurrences(d,month).includes(detailKey) && paid(d,detailKey)
  if(calendar && showPaid && paidDate(d,detailKey))month=paidDate(d,detailKey).slice(0,7)
  const change=!!detail
  home(true);toast(change?'Changes saved':'Payment added')
  if(ask)native.ask()
}
function changeMonth(m){
  if(!validMonth(m))return
  month=m;selected=0
  home()
}
function bindMonthSwipe(){
  const area=$('.calendar'), track=$('.month-track')
  let drag
  area.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    for(const animation of track.getAnimations())animation.cancel()
    track.querySelector('.neighbor')?.remove()
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,width:track.clientWidth,height:track.clientHeight,dx:0}
  }
  area.onpointermove=e=>{
    if(!drag || drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y
    if(!drag.active){
      if(Math.max(Math.abs(dx),Math.abs(dy))<9)return
      if(Math.abs(dx)<Math.abs(dy)*1.4){drag=null;return}
      // Capture only horizontal drags. Taps still go to dates and vertical scrolling stays native.
      area.setPointerCapture(e.pointerId)
      drag.active=true
    }
    const direction=dx<0?1:-1
    const target=shift(month,direction)
    drag.dx=validMonth(target)?Math.sign(dx)*Math.min(Math.abs(dx),drag.width):dx*.12
    if(reducedMotion.matches)return
    if(drag.target!==target){
      drag.target=target
      track.querySelector('.neighbor')?.remove()
      if(validMonth(target)){
        const {toPay,history}=paymentLists(target)
        track.insertAdjacentHTML('beforeend',monthGrid(showPaid?history:toPay,target))
        placeNeighbor(track.lastElementChild,direction)
      }
    }
    track.style.transform=`translateX(${drag.dx}px)`
  }
  function placeNeighbor(grid,direction){
    grid.classList.add('neighbor')
    grid.setAttribute('aria-hidden','true')
    grid.inert=true
    grid.style.left=direction*100+'%'
  }
  area.onpointerup=area.onpointercancel=e=>{
    if(!drag || drag.id!==e.pointerId)return
    const {dx,width,height,time,active}=drag
    drag=null
    if(!active)return
    const direction=dx<0?1:-1, target=shift(month,direction)
    const threshold=e.timeStamp-time<220?32:Math.min(68,width*.2)
    const commit=e.type==='pointerup' && validMonth(target) && Math.abs(dx)>=threshold
    if(commit)changeMonth(target)
    if(reducedMotion.matches)return
    const next=$('.month-track')
    if(commit){
      const old=track.firstElementChild
      placeNeighbor(old,-direction)
      next.appendChild(old)
    }
    next.style.transform=''
    const start=commit?dx+direction*width:dx
    // Settle months with different week counts without jumping the bill list.
    const neighbor=next.querySelector('.neighbor')
    const animation=next.animate([
      {transform:`translateX(${start}px)`,height:height+'px'},
      {transform:'translateX(0)',height:next.clientHeight+'px'}
    ],{duration:180,easing:'ease-out'})
    animation.onfinish=()=>neighbor?.remove()
  }
}
function goBack(){
  const changes=$('.changes[open]')
  if(changes) changes.open=false
  else if($('#paidDate') || $('[data-action=applyPayoff]'))showDetails(detail,detailKey)
  else if(!overlay.hidden) close()
  else if(screen!=='home') home(true)
  else if(selected){selected=0;home()}
  else if(calendar){calendar=false;home(true)}
  else if(month!==current())changeMonth(current())
  else return false
  return true
}
function openPayment(id,m){
  const p=payments.find(p=>p.id===id)
  if(!p)return
  if(p.paidOff){m=p.paidOff.key;calendar=false}
  const target=m.slice(0,7)
  if(!occurrences(p,target).includes(m))return
  month=target;selected=0;showPaid=paid(p,m)
  if(!showPaid && nextUnpaid(p)!==m) calendar=true
  home(true);showDetails(p,m)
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
    case 'today':changeMonth(current());break
    case 'paid':case 'pending':showPaid=action==='paid';selected=0;home();break
    case 'view':calendar=!calendar;selected=0;home(true);break
    case 'select':selected=selected===n?0:n;home();break
    case 'add':editor(null);break
    case 'settings':settings();break
    case 'exportPdf':case 'openPdf':
      if(!native){backupControls('Open WIMPD on Android to use PDF backups.');break}
      backupBusy=true
      backupControls()
      if(action==='exportPdf')native.exportPdf();else native.openPdf()
      break
    case 'applyBackup':applyBackup();break
    case 'preview':if(native)native.preview();break
    case 'soundSettings':if(native)native.soundSettings();break
    case 'download':if(native)native.download();break
    case 'check':
      if(native){target.disabled=true;$('#feedback').textContent='Checking…';native.check()}
      break
    case 'reminders':reminders(delivered().length>0);page.scrollTo(0,0);break
    case 'received':case 'upcoming':reminders(action==='received');page.scrollTo(0,0);break
    case 'enable':if(native)native.ask();break
    case 'detail':showDetails(payments.find(p=>p.id===value),m);break
    case 'toggle':setPaymentDate(paid(detail,value)?null:isoDate(new Date()));break
    case 'payoff':confirmPayoff();break
    case 'applyPayoff':applyPayoff();break
    case 'editPaidDate':editPaidDate();break
    case 'savePaidDate':{
      const input=$('#paidDate')
      if(!input.validity.valid)return toast('Choose today or an earlier date')
      setPaymentDate(input.value)
      break
    }
    case 'edit':editor(detail);break
    case 'remove':
      sheet('Delete payment?',`<p>Remove ${escapeText(detail.name)} for all dates, including its reminders and paid history?</p>
        <div class="row">${btn('close','Cancel','Cancel','secondary')+btn('confirm','Confirm deletion','Delete','secondary danger')}</div>`)
      break
    case 'confirm':
      if(persist(payments.filter(p=>p!==detail))){showPaid=false;selected=0;home(true);toast('Payment deleted')}
      break
    case 'pickDay':
      sheet('Day of the month','<div class="pickgrid">'+Array.from({length:31},(_,i)=>btn('day:'+(i+1),ordinal(i+1),i+1,draft.day===i+1?'chosen':'')).join('')+'</div><p>For shorter months, the last day is used.</p>')
      break
    case 'day':draft.day=n;updateDay();close();break
    case 'pickStart':pickStartMonth();break
    case 'startMonth':draft.start=value;updateDay();close();break
    case 'color':draft.color=colors[n];updateColor();break
    case 'pickIcon':
      sheet('Payment icon','<div class="pickgrid iconGrid">'+Object.keys(paths).slice(0,16).map(k=>btn('icon:'+k,k,icon(k,25),k===draft.icon?'chosen':'')).join('')+'</div>')
      break
    case 'icon':draft.icon=value;updateColor();close();break
    case 'autopay':
      draft.autopay=!draft.autopay
      target.setAttribute('aria-checked',draft.autopay)
      break
    case 'switch':
      draft.enabled=!draft.enabled;updateAlerts()
      if(draft.enabled)page.scrollTo(0,page.scrollHeight)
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
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')goBack()
  if(screen==='home' && calendar && overlay.hidden && ['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    changeMonth(shift(month,e.key==='ArrowLeft'?-1:1))
  }
})
function fitAmount(){
  const amount=$('.sheet .money')
  if(!amount)return
  amount.style.removeProperty('font-size')
  if(amount.scrollWidth>amount.clientWidth && amount.clientWidth>0){
    const size=parseFloat(getComputedStyle(amount).fontSize)
    amount.style.setProperty('font-size',Math.floor(size*amount.clientWidth/amount.scrollWidth)+'px','important')
  }
}
function adjustLayout(){
  const probe=document.createElement('span')
  probe.style.cssText='position:fixed;visibility:hidden;white-space:nowrap'
  probe.textContent='0000000000'
  document.body.appendChild(probe)
  const large=probe.getBoundingClientRect().width>Math.min(116,innerWidth*.32)
  probe.remove()
  document.documentElement.classList.toggle('large',large)
  for(const row of document.querySelectorAll('.item')){
    row.classList.toggle('wide',large || row.querySelector('.price').firstChild.textContent.length>10)
  }
  fitAmount()
  if(screen==='edit')revealColor()
  if(document.activeElement.tagName==='INPUT')document.activeElement.scrollIntoView({block:'center'})
}
window.addEventListener('resize',adjustLayout)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)onInboxChanged()})
document.fonts.ready.then(adjustLayout)
setInterval(()=>{if(dayNumber(new Date())!==lastToday)onWake()},60000)
home()
