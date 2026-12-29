const $=s=>document.querySelector(s), main=$('main'), faces=['🦊','🐼','🐸','🐯','🐨','🐙']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const goaBadges = [
 {id:'First Blood',name:'Borem!',icon:'☀',hint:'Ace the first campaign question'},
 {id:'Getting Started',name:'Poi & Chai',icon:'🥖',hint:'Finish Level 1'},
 {id:'Sharpshooter',name:'Bebinca Boss',icon:'🍰',hint:'Perfect full level'},
 {id:'Unstoppable',name:'Feni Fire',icon:'🔥',hint:'10 in a row in campaign'},
 {id:'Halfway Hero',name:'Halfway to Anjuna',icon:'🏖️',hint:'Finish half the questions'},
 {id:'Comeback King',name:'Vindaloo Comeback',icon:'🌶️',hint:'Recover 10 different mistakes'},
 {id:'The Scholar',name:'Susegad Scholar',icon:'🥥',hint:'Finish the campaign'},
 {id:'Final Boss Slayer',name:'Urrak Patrao',icon:'🏆',hint:'Score 90% on Final Boss'}
]
const badgeName=id=>goaBadges.find(b=>b.id===id)?.name||id
let db,bank=[],player,face=0,room,timer,toastTimer,busy=false,screen=0
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'0%', sum=list=>list.reduce((v,e)=>v+e.xp,0)
const ranked=()=>player.events.filter(e=>e.ranked)
function notify(message){let el=$('aside');el.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',5500)}
function show(html){
 screen++;clearInterval(timer)
 if(room){db.removeChannel(room);room=null}
 main.innerHTML=html;main.focus();window.scrollTo(0,0)
}
for(let key of ['dusk','still','sound']){
 let input=$('#'+key)
 input.checked=localStorage[key]==='1'||(key==='still'&&!localStorage[key]&&matchMedia('(prefers-reduced-motion: reduce)').matches)
 input.onchange=()=>{localStorage[key]=+input.checked;document.body.classList.toggle(key,input.checked)}
 input.onchange()
}
function chime(ok){
 if(!$('#sound').checked||!window.AudioContext)return
 let c=new AudioContext(),o=c.createOscillator(),v=c.createGain()
 o.frequency.value=ok?690:210;v.gain.value=.06;v.gain.exponentialRampToValueAtTime(.001,c.currentTime+.21)
 o.connect(v).connect(c.destination);o.start();o.stop(c.currentTime+.22);o.onended=()=>c.close()
}
async function task(fn){
 if(busy)return
 if(!db)return notify('Connect Supabase in js/supabase-config.js first.')
 busy=true;document.body.classList.add('busy')
 try{await fn()}catch(e){notify(e.message||String(e))}
 finally{busy=false;document.body.classList.remove('busy')}
}
async function play(action,payload={}){
 let {data,error}=await db.rpc('play',{action,payload})
 if(error)throw error
 return data
}
let recoveryMode=false,authReady=false,account=null
const redirectURL=()=>new URL('./',window.location.href).href
function home(){
 if(recoveryMode)return recoveryScreen()
 if(!db)return welcome()
 task(restoreAccount)
}
function landing(form){
 show(`<div class="landing"><section class="intro"><div class="tag">CMA FINAL &nbsp; / &nbsp; 8 PAPERS</div><h1>the susegad<br><em>study.</em></h1><p>A little sunshine, a little study. Pick a paper, take ten questions at a time and compete with friends.</p>
 <div class="goa-line" aria-hidden="true"><span>☀</span><span>~ ~ ~</span><span>GOA</span></div></section>${form}</div>
 ${db?'':'<p>Setup required • Add your project URL and public key in js/supabase-config.js.</p>'}`)
}
function welcome(mode='login',message=''){
 account=null;player=null;recoveryMode=false
 const signup=mode==='signup',reset=mode==='reset',resend=mode==='resend'
 const heading=signup?'Create your account':reset?'Reset your password':resend?'Resend confirmation':'Welcome back, Patrao!'
 landing(`<form class="card auth-card" onsubmit="submitAuth(event,'${mode}')"><small>${signup?'JOIN THE CREW':'SUSEGAD ACCOUNT'}</small><h2>${heading}</h2>
 ${message?`<p class="auth-message" role="status">${esc(message)}</p>`:''}
 <label for="auth-email">Email address</label><input id="auth-email" type="email" required maxlength="254" placeholder="you@example.com" autocomplete="email">
 ${reset||resend?'':`<label for="auth-password">Password</label><input id="auth-password" type="password" required ${signup?'minlength="8"':''} autocomplete="${signup?'new-password':'current-password'}" placeholder="${signup?'At least 8 characters':'Your password'}">`}
 ${signup?`<label for="auth-confirm">Confirm password</label><input id="auth-confirm" type="password" required minlength="8" autocomplete="new-password" placeholder="Repeat password">`:''}
 <button class="primary">${signup?'Create account →':reset?'Send reset email':resend?'Resend email':'Sign in →'}</button>
 ${mode==='login'?'<button type="button" onclick="welcome(\'signup\')">Create an account</button><div class="auth-links"><button type="button" onclick="welcome(\'reset\')">Forgot password?</button><button type="button" onclick="welcome(\'resend\')">Resend confirmation</button></div>':'<button type="button" onclick="welcome()">Back to sign in</button>'}
 <p class="hint">${signup?'Confirm your email to activate your account.':reset||resend?'Check your inbox and spam folder.':'Your progress follows your account across devices.'} Your email is not displayed on the leaderboard.</p></form>`)
}
async function ensure(){
 let {data,error}=await db.auth.getSession()
 if(error)throw error
 return data.session
}
async function restoreAccount(){
 let session=await ensure()
 if(session&&(session.user.is_anonymous||!session.user.email)){
   // Old browser-only accounts must never enter the email edition.
   const {error}=await db.auth.signOut({scope:'local'})
   if(error)throw error
   session=null
 }
 if(!session)return welcome()
 account=session.user
 if(recoveryMode)return recoveryScreen()
 paper=0;bank=all
 player=await play('state')
 if(player)hub();else profileSetup()
}
function submitAuth(e,mode){
 e.preventDefault()
 const email=$('#auth-email').value.trim()
 const password=$('#auth-password')?.value
 if(mode==='signup'&&password!==$('#auth-confirm').value)return notify('Passwords do not match.')
 task(async()=>{
   let result
   if(mode==='signup'){
     result=await db.auth.signUp({email,password,options:{emailRedirectTo:redirectURL()}})
     if(result.error)throw result.error
     if(!result.data.session)return welcome('login','Check your email for the confirmation link, then sign in.')
   }else if(mode==='reset'){
     result=await db.auth.resetPasswordForEmail(email,{redirectTo:redirectURL()})
     if(result.error)throw result.error
     return welcome('login','If the account exists, a password reset link has been sent.')
   }else if(mode==='resend'){
     result=await db.auth.resend({type:'signup',email,options:{emailRedirectTo:redirectURL()}})
     if(result.error)throw result.error
     return welcome('login','If eligible, a confirmation email has been sent.')
   }else{
     result=await db.auth.signInWithPassword({email,password})
     if(result.error)throw result.error
   }
   await restoreAccount()
 })
}
function profileSetup(){
 landing(`<form class="card auth-card" onsubmit="join(event)"><small>PLAYER SETUP</small><h2>Choose your player</h2>
 <label for="nickname">Display name</label><input id="nickname" required maxlength="24" placeholder="Enter a name" autocomplete="nickname">
 <label>Pick an avatar</label><div class="faces">${faces.map((f,i)=>`<button type="button" aria-pressed="${face===i}" onclick="pick(${i})">${f}</button>`).join('')}</div>
 <button class="primary">Start studying →</button><button type="button" onclick="logout()">Sign out</button>
 <p class="hint">Only your nickname and avatar appear in rankings.</p></form>`)
}
function pick(i){face=i;document.querySelectorAll('.faces button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
function join(e){
 e.preventDefault();let name=$('#nickname').value.trim()
 if(!name)return notify('Enter a display name.')
 task(async()=>{
   const session=await ensure()
   if(!session||session.user.is_anonymous||!session.user.email)return welcome()
   paper=0;bank=all;player=await play('state')||await play('join',{name,face});hub()
 })
}
function logout(){
 task(async()=>{
   const {error}=await db.auth.signOut({scope:'local'})
   if(error)throw error
   account=null;player=null;paper=0;bank=all;recoveryMode=false;welcome()
 })
}
function recoveryScreen(){
 landing(`<form class="card auth-card" onsubmit="updatePassword(event)"><small>ACCOUNT RECOVERY</small><h2>Choose a new password</h2><label for="new-password">New password</label><input id="new-password" type="password" minlength="8" required autocomplete="new-password"><label for="confirm-password">Confirm password</label><input id="confirm-password" type="password" minlength="8" required autocomplete="new-password"><button class="primary">Save new password</button><button type="button" onclick="logout()">Cancel and sign out</button></form>`)
}
function updatePassword(e){
 e.preventDefault()
 const password=$('#new-password').value
 if(password!==$('#confirm-password').value)return notify('Passwords do not match.')
 task(async()=>{
   if(!recoveryMode||!await ensure())throw Error('Request a new password reset link.')
   const {error}=await db.auth.updateUser({password})
   if(error)throw error
   recoveryMode=false
   await restoreAccount()
   notify('Password updated.')
 })
}
function hub(){
 if(!paper)return subjects()
 let list=ranked(),n=list.length,levels=Math.ceil(bank.length/10),current=Math.min(levels,1+Math.floor(n/10)),done=n===bank.length
 let saved=player.runs.find(r=>r.paper===paper&&r.mode!=='Campaign'&&r.pos<r.ids.length)
 show(`<button onclick="choose(0)">← Subjects</button><h2>Paper ${label(paper)} · ${esc(title(paper))}</h2><div class="row"><h2>${faces[player.face]} ${esc(player.name)}</h2><button onclick="dashboard()">My stats ↗</button></div>
 <section class="card banner"><small>CAMPAIGN &nbsp; / &nbsp; ${sum(list)} XP</small><h2>${done?'Campaign complete':'Level '+current+' · '+esc(bank[n].topic)}</h2><progress max="${bank.length}" value="${n}"></progress><p>${n} of ${bank.length} questions • ${pct(n,bank.length)} complete</p>
 <button class="primary" onclick="${done?"start('Final Boss')":"start('Campaign',"+current+")"}">${done?'Challenge the Final Boss':n?'Resume campaign →':'Play Level 1 →'}</button></section>
 <h3>Training</h3><div class="grid">${['Mistake Vault','Quick Practice','Final Boss'].map((m,i)=>`<button ${i===2&&!done?'disabled':''} onclick="start('${m}')">${m}<small>${[vault().length+' to revisit','10 random questions',done?'30 questions':'Finish campaign to unlock'][i]}</small></button>`).join('')}</div>
 ${saved?`<button onclick="round(player.runs.find(r=>r.id==='${saved.id}'))">Resume ${saved.mode} · ${saved.pos}/${saved.ids.length}</button>`:''}
 <h3>Campaign levels</h3><div class="levels">${Array.from({length:levels},(_,i)=>{
 let l=i+1,end=Math.min(l*10,bank.length)
 return `<button ${l>current?'disabled':''} onclick="start('${n>=end?'Replay':'Campaign'}',${l})">Level ${l}<small>${n>=end?'✓ Replay':l===current?'Play':'Locked'} · ${end-i*10} Q</small></button>`}).join('')}</div><button onclick="logout()">Sign out</button>`)
}
window.addEventListener('load',async()=>{
 try{
   let res=await fetch('data/questions.json')
   if(!res.ok)throw Error('Question bank could not load.')
   all=bank=await res.json();papers=[...new Set(all.map(q=>q.paper))];byId=Object.fromEntries(all.map(q=>[q.id,q]))
   const url=new URL(window.location.href)
   const hash=new URLSearchParams(url.hash.slice(1))
   const linkError=hash.has('error')||url.searchParams.has('error')
   if(linkError)history.replaceState(null,'',redirectURL())
   if(!PROJECT_URL||!PUBLIC_KEY)return welcome()
   db=supabase.createClient(PROJECT_URL,PUBLIC_KEY)
   db.auth.onAuthStateChange((event,session)=>{
     // Do not call Supabase async APIs inside this callback.
     if(event==='PASSWORD_RECOVERY'){
       recoveryMode=true
       if(authReady)recoveryScreen()
     }else if(event==='SIGNED_OUT'&&authReady&&!busy){
       setTimeout(()=>welcome(),0)
     }
   })
   if(linkError){
     authReady=true
     return welcome('login','That email link expired or is invalid. Request a new one.')
   }
   await restoreAccount()
   authReady=true
 }catch(e){authReady=true;welcome('login','Setup or connection error. '+e.message)}
})

let paper=0,all=[],papers=[],byId={}
const label=p=>p===20?'20A':String(p)
const title=p=>all.find(q=>q.paper===p)?.subject||'All subjects'
function choose(p){
 task(async()=>{
 const next=await play('state',{paper:p})
 paper=p;player=next;bank=p?all.filter(q=>q.paper===p):all
 hub()
 })
}
function subjects(){
 let stats=player.overview||[],n=stats.reduce((s,x)=>s+x.attempts,0),xp=stats.reduce((s,x)=>s+x.xp,0)
 let saved=player.runs.find(r=>r.paper===0&&r.pos<r.ids.length)
 show(`<div class="row"><b>${faces[player.face]} &nbsp; ${esc(player.name)}</b><button onclick="logout()">Sign out</button></div>
 <div class="shelf"><small>CMA FINAL &nbsp; / &nbsp; ${xp.toLocaleString()} XP</small><h1>Pick your <em>paper.</em></h1>
 <p>${n} of ${all.length.toLocaleString()} cards complete · ${pct(n,all.length)} overall</p>
 <progress max="${all.length}" value="${n}"></progress></div>
 <div class="books">${papers.map((p,i)=>{
 const a=stats.find(x=>x.paper===p)||{attempts:0,xp:0},total=all.filter(q=>q.paper===p).length
 return `<button class="book" onclick="choose(${p})" style="--accent:${['#007d78','#a64a32','#397140','#a36508'][i%4]}"><small>PAPER ${label(p)} <span>↗</span></small><h3>${esc(title(p))}</h3><div>${Math.ceil(total/10)} levels · ${a.attempts}/${total} complete</div><progress max="${total}" value="${a.attempts}"></progress>${a.xp} XP · ${a.scored?pct(a.hits,a.scored)+' accuracy':'Start studying'}</button>`
 }).join('')}</div>
 <h3>Across all subjects</h3><div class="grid"><button onclick="start('Mixed Practice')">Mixed Practice<small>10 unlocked questions</small></button><button ${n===all.length?'':'disabled'} onclick="start('Ultimate Boss')">Ultimate Boss<small>${n===all.length?'30 questions':'Complete all 8 subjects'}</small></button><button onclick="leader()">Global rankings ↗</button></div>
 ${saved?`<button onclick="round(player.runs.find(r=>r.id==='${saved.id}'))">Resume ${saved.mode}</button>`:''}`)
}
