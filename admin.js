(() => {
  'use strict';
  const paths = {
    overview:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    book:'<path d="M3 5.5c3.6-.9 6.5-.3 9 1.8 2.5-2.1 5.4-2.7 9-1.8v13c-3.6-.9-6.5-.3-9 1.8-2.5-2.1-5.4-2.7-9-1.8zM12 7.3v13"/>',
    users:'<path d="M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 20v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    clipboard:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h6"/>',
    image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 16-5-5L5 21"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
    external:'<path d="M7 17 17 7M8 7h9v9"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    edit:'<path d="m4 20 4-.8L20 7l-3-3L5 16zM14 7l3 3"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6m4-6v6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    chat:'<path d="M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.8-5A9 9 0 1 1 21 11z"/><path d="M8 11h8"/>',
    phone:'<path d="M7 3h3l1.5 5-2.3 2a15 15 0 0 0 4.8 4.8l2-2.3 5 1.5v3c0 2-1.6 4-4 4C10 20 4 14 3 7c0-2 2-4 4-4z"/>',
    back:'<path d="M20 12H5m6-6-6 6 6 6"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  const assetUrl = value => /^https?:\/\//i.test(String(value || '')) ? String(value) : new URL(String(value || '').replace(/^\/+/,''), new URL('.', location.href)).href;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const schedule = window.SkillPointSchedule;
  const uid = prefix => prefix + '-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
  const workspace = document.querySelector('#workspace');
  const loginPanel=document.querySelector('#login-panel'), adminShell=document.querySelector('#admin-shell');
  const loginForm=document.querySelector('#login-form'), setupForm=document.querySelector('#setup-password-form');
  const loginError=document.querySelector('#login-error'), loginMessage=document.querySelector('#login-message');
  const SESSION_KEY='sp_session';
  localStorage.removeItem('sp_access_token');
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)||'null'); } catch { return null; }
  }
  function saveSession(data) {
    const expires=Number(data.expires_at)||Math.floor(Date.now()/1000)+(Number(data.expires_in)||3600);
    markActive();
    localStorage.setItem(SESSION_KEY,JSON.stringify({access_token:data.access_token,refresh_token:data.refresh_token||'',expires_at:expires}));
  }
  const clearSession=()=>{localStorage.removeItem(SESSION_KEY);localStorage.removeItem(ACTIVE_KEY);};
  // Signs out after an hour without activity, shared by every open tab.
  const ACTIVE_KEY='sp_last_active', IDLE_LIMIT=60*60*1000;
  const markActive=()=>localStorage.setItem(ACTIVE_KEY,String(Date.now()));
  const isIdle=()=>{const last=Number(localStorage.getItem(ACTIVE_KEY));return Boolean(last)&&Date.now()-last>IDLE_LIMIT;};
  let lastMark=0;
  function trackActivity() {
    if(!readSession()||Date.now()-lastMark<15000)return;
    if(isIdle()){expireIdle();return;}
    lastMark=Date.now();
    markActive();
  }
  function expireIdle() {
    const session=readSession();
    clearSession();
    resetState();
    showLogin('You were signed out after an hour without activity.');
    if(session)authRequest('logout?scope=local','POST',null,session.access_token).catch(()=>{});
  }
  ['pointerdown','keydown'].forEach(type=>document.addEventListener(type,trackActivity,true));
  setInterval(()=>{if(readSession()&&isIdle())expireIdle();},30000);
  function passwordProblem(value) {
    return value.length<8?'Use at least 8 characters.':'';
  }
  function requestError(message,status) { const error=new Error(message); error.status=status; return error; }
  async function authRequest(path,method,body,token) {
    let response;
    try {
      response=await fetch(window.SP_CONFIG.supabaseUrl+'/auth/v1/'+path,{method,headers:{'Content-Type':'application/json',
        apikey:window.SP_CONFIG.publishableKey,...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
    } catch { throw requestError('Could not reach the server. Check your internet connection.',0); }
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw requestError(result.msg||result.error_description||result.message||'The request could not be completed.',response.status);
    return result;
  }
  let refreshing=null;
  // Returns a valid token, renewing it shortly before it expires.
  async function accessToken() {
    const session=readSession();
    if(!session)return '';
    if(!session.refresh_token||session.expires_at*1000-Date.now()>60000)return session.access_token;
    refreshing=refreshing||authRequest('token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token}).then(saveSession).catch(error=>{
      if([400,401,403].includes(error.status)&&readSession()?.refresh_token===session.refresh_token)clearSession();
      else if(!readSession()||readSession().refresh_token===session.refresh_token)throw error;
    }).finally(()=>{refreshing=null;});
    await refreshing;
    return readSession()?.access_token||'';
  }
  function showLogin(message='') {
    if(dialog.open)dialog.close();
    document.querySelector('#login-heading').textContent='Sign in';
    loginError.textContent=message;
    loginMessage.textContent='';
    loginForm.hidden=false;
    setupForm.hidden=true;
    loginPanel.hidden=false;
    adminShell.hidden=true;
  }
  function showPasswordSetup(title) {
    document.querySelector('#login-heading').textContent=title;
    loginForm.hidden=true;
    setupForm.hidden=false;
    loginPanel.hidden=false;
    adminShell.hidden=true;
  }
  async function startAdmin() {
    if(!readSession()){showLogin();return;}
    if(isIdle()){expireIdle();return;}
    markActive();
    try {
      const session=await api('/api/admin/session');
      state.role=session.role||'admin';
      state.email=session.email||'';
    } catch(error) {
      if(error.status===403)clearSession();
      showLogin(error.message);
      return;
    }
    loginPanel.hidden=true;
    adminShell.hidden=false;
    document.querySelectorAll('[data-view]').forEach(link=>{link.hidden=!allowedViews().includes(link.dataset.view);});
    document.querySelector('#signed-in-as').textContent=state.email||'Signed in';
    document.querySelector('#user-initial').textContent=(state.email[0]||'S').toUpperCase();
    document.querySelector('#user-role').textContent=isOwner()?'Owner':'Admin';
    try {
      await Promise.all([loadSite(),loadMedia(),...(isOwner()?[loadApplications(),loadAdminUsers()]:[])]);
      // The email about a new request opens straight on that request.
      if(linkSignIn&&state.accessRequests.length)history.replaceState(null,'','#admin');
      render();
    } catch(error) {
      workspace.innerHTML='<div class="empty">Dashboard could not load. '+esc(error.message)+'</div>';
    }
  }
  function resetState() {
    Object.assign(state,{site:null,enrollment:[],applications:[],media:[],adminUsers:[],accessRequests:[],passwordSet:false,role:'admin',email:'',settingsDraft:null});
    workspace.innerHTML='<div class="loading">Loading dashboard...</div>';
  }
  async function signOut() {
    if(state.settingsDraft&&!confirm('Sign out and discard your unsaved settings?'))return;
    const session=readSession();
    clearSession();
    resetState();
    showLogin();
    if(session)await authRequest('logout?scope=local','POST',null,session.access_token).catch(()=>{});
  }
  const authParams=new URLSearchParams(location.hash.slice(1));
  const inviteType=authParams.get('type');
  const linkError=authParams.get('error_code')?(authParams.get('error_code')==='otp_expired'?
    'This email link has expired or was already used. Ask for a new one, or use "Forgot password?".':
    authParams.get('error_description')||'This email link could not be used.'):'';
  const linkSignIn=Boolean(authParams.get('access_token')&&['invite','magiclink','recovery','signup'].includes(inviteType));
  const authSetupRequired=linkSignIn&&inviteType==='recovery';
  if(linkSignIn)saveSession({access_token:authParams.get('access_token'),refresh_token:authParams.get('refresh_token'),
    expires_at:authParams.get('expires_at'),expires_in:authParams.get('expires_in')});
  if(linkSignIn||linkError)history.replaceState(null,'',location.pathname+location.search);
  loginForm.addEventListener('submit',async event=>{
    event.preventDefault();
    const submit=loginForm.querySelector('[type="submit"]');
    loginError.textContent=loginMessage.textContent='';
    submit.disabled=true;
    try {
      const email=loginForm.email.value.trim(), password=loginForm.password.value;
      // The person's own password first, then the dashboard password shared by the Owner.
      const session=await authRequest('token?grant_type=password','POST',{email,password}).catch(error=>{
        if(error.status!==400)throw error;
        return send('/api/access/login','POST',{email,password});
      });
      if(session.pending){
        loginForm.password.value='';
        loginMessage.textContent='Your request was sent to the Owner. Once it is approved, sign in here again with the same email and password.';
        return;
      }
      saveSession(session);
      loginForm.reset();
      await startAdmin();
    } catch(error) { loginError.textContent=error.message; }
    finally { submit.disabled=false; }
  });
  document.querySelector('#forgot-password').addEventListener('click',async event=>{
    const button=event.currentTarget;
    loginError.textContent=loginMessage.textContent='';
    if(!loginForm.email.value.trim()||!loginForm.email.checkValidity()){loginError.textContent='Enter your email address first.';loginForm.email.focus();return;}
    button.disabled=true;
    try {
      await authRequest('recover?redirect_to='+encodeURIComponent(location.origin+location.pathname),'POST',{email:loginForm.email.value.trim()});
      loginMessage.textContent='If this email has an account, a password link is on its way.';
    } catch(error) { loginError.textContent=error.message; }
    finally { button.disabled=false; }
  });
  setupForm.addEventListener('submit',async event=>{
    event.preventDefault();
    const error=document.querySelector('#setup-password-error');
    error.textContent='';
    const problem=passwordProblem(setupForm.password.value);
    if(problem){error.textContent=problem;return;}
    if(setupForm.password.value!==setupForm.confirmPassword.value){error.textContent='Passwords do not match.';return;}
    try {
      await authRequest('user','PUT',{password:setupForm.password.value},await accessToken());
      setupForm.reset();
      setupForm.hidden=true;
      await startAdmin();
    } catch(e) { error.textContent=e.message; }
  });
  document.querySelector('#sign-out').addEventListener('click',signOut);
  document.querySelector('#change-password').addEventListener('click',()=>{
    if(!isOwner()){changeOwnPassword();return;}
    if(location.hash!=='#admin'){history.pushState(null,'','#admin');render();}
    const form=document.querySelector('#access-password-form');
    form.scrollIntoView({block:'center'});
    form.password.focus({preventScroll:true});
  });
  function changeOwnPassword(){
    showEditor('password','',editorHead('Change my own password','This is only for '+state.email+'. The website password for your team is under People & access. Use at least 8 characters.')+'<form id="password-form"><div class="field-grid">'+
      field('Current password','currentPassword','','password',true,'required autocomplete="current-password"')+
      field('New password','password','','password',true,'required minlength="8" autocomplete="new-password"')+
      field('Confirm new password','confirmPassword','','password',true,'required minlength="8" autocomplete="new-password"')+
      '</div><p class="hint">Other devices signed in to this account will be signed out.</p>'+editorActions('Save password')+'</form>');
  }
  async function submitPassword(form) {
    const problem=passwordProblem(form.password.value);
    if(problem){formError(problem);return;}
    if(form.password.value!==form.confirmPassword.value){formError('Passwords do not match.');return;}
    try {
      // Signing in again proves that the person at the keyboard knows the current password.
      saveSession(await authRequest('token?grant_type=password','POST',{email:state.email,password:form.currentPassword.value}).catch(error=>{
        throw error.status===400?requestError('The current password is not correct.',400):error;
      }));
      const token=await accessToken();
      await authRequest('user','PUT',{password:form.password.value},token);
      await authRequest('logout?scope=others','POST',null,token).catch(()=>{});
      dialog.close();
      notice('Password changed.');
    } catch(error) { formError(error.message); }
  }
  const dialog = document.querySelector('#editor');
  const names = {overview:'Overview',courses:'Courses & shifts',faculty:'Faculty',applications:'Admissions',photos:'Homepage slides',settings:'Website settings',admin:'People & access'};
  const state = {site:null,enrollment:[],applications:[],media:[],adminUsers:[],accessRequests:[],passwordSet:false,role:'admin',email:'',view:'overview',courseSearch:'',courseFilter:'all',appFilter:'all',appSearch:'',settingsTab:'branding',settingsDraft:null};
  const isOwner = () => state.role === 'owner';
  // Matches the server's rules, which are the ones that protect the data.
  const allowedViews = () => isOwner() ? Object.keys(names) : ['overview','courses'];
  let editor = null;
  let dirty = false;
  let noticeTimer;
  let courseSearchTimer;
  let busy = false;
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  async function api(path, options = {}) {
    const token = await accessToken();
    let response;
    try {
      response = await fetch(window.SP_CONFIG.apiBase+path,{...options,headers:{'Content-Type':'application/json',
        'apikey':window.SP_CONFIG.publishableKey,...(token ? {Authorization:'Bearer '+token} : {}),...(options.headers || {})}});
    } catch { throw requestError('Could not reach the server. Check your internet connection.',0); }
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) {
      clearSession();
      showLogin('Your session has ended. Please sign in again.');
      throw requestError('Your session has ended. Please sign in again.',401);
    }
    if (!response.ok) throw requestError(result.error || 'The request could not be completed.',response.status);
    return result;
  }
  const send = (path,method,value) => api(path,{method,body:JSON.stringify(value)});
  function notice(message,problem = false,undo = null) {
    const el = document.querySelector('#notice');
    el.textContent = message;
    el.className = 'notice visible' + (problem ? ' problem' : '');
    if (undo) {
      const undoButton = document.createElement('button');
      undoButton.type = 'button';
      undoButton.textContent = 'Undo';
      undoButton.addEventListener('click',() => { el.className = 'notice'; undo(); });
      el.append(undoButton);
    }
    // A popover stays visible above an open editor.
    if (el.showPopover) { el.popover = 'manual'; if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); }
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { el.className = 'notice'; },undo ? 9000 : 4200);
  }
  async function loadSite() {
    const result = await api('/api/admin/site');
    state.site = result.site;
    state.version = result.version || '';
    state.assignments = schedule.resolveAssignments(state.site);
    state.enrollment = result.enrollment || [];
  }
  async function loadApplications() {
    state.applications = (await api('/api/admin/applications')).applications || [];
  }
  const builtInImages = ['study-group','lecture','discussion','computer','learning','workshop','studio','accounting','english','library','group','building',
    'teacher-1','teacher-2','teacher-3','teacher-4','teacher-5','teacher-6'].map(name => 'assets/' + name + '.jpg')
    .concat(['web-development','graphic-designing','software-testing','cit','dit','accounting','commerce','computer-science','english','arabic','school-tuition'].map(name => 'assets/cover-' + name + '.jpg'))
    .concat('assets/skill-point-mark-yellow.png','assets/skill-point-logo-yellow.png','assets/skill-point-mark.png','assets/skill-point-logo.png');
  async function loadMedia() { state.media = [...((await api('/api/admin/media')).files || []),...builtInImages]; }
  async function loadAdminUsers() {
    const result = await api('/api/admin/users');
    state.adminUsers = result.users || [];
    state.accessRequests = result.requests || [];
    state.passwordSet = Boolean(result.passwordSet);
  }
  async function declineRequest(email) {
    try {
      await api('/api/admin/requests/'+encodeURIComponent(email),{method:'DELETE'});
      await loadAdminUsers();
      render();
      notice('Request declined.');
    } catch(e) { notice(e.message,true); }
  }
  async function submitAccessPassword(form) {
    try {
      await send('/api/admin/access-password','PUT',{password:form.password.value});
      state.passwordSet=true;
      render();
      notice('Website password saved. Admins can use it now.');
    } catch(e) { notice(e.message,true); }
  }
  async function inviteAdmin(form) {
    try {
      const result=await send('/api/admin/users','POST',{email:form.email.value.trim(),role:form.role.value});
      await loadAdminUsers();
      form.reset();
      render();
      notice(result.message||'Access updated.');
    } catch(e) { notice(e.message,true); }
  }
  async function changeAdminRole(email,role) {
    try {
      const result=await send('/api/admin/users','POST',{email,role});
      await loadAdminUsers();
      render();
      notice(result.message||'Access updated.');
    } catch(e) { notice(e.message,true); }
  }
  async function removeAdmin(email) {
    if(!confirm('Remove admin access for '+email+'?'))return;
    try {
      await api('/api/admin/users/'+encodeURIComponent(email),{method:'DELETE'});
      await loadAdminUsers();
      render();
      notice('Admin access removed.');
    } catch(e) { notice(e.message,true); }
  }
  function instructor(id) { return state.site.faculty.find(p => p.id === id)?.name || 'To be announced'; }
  const courseTeacherIds = c => Array.isArray(c.teachers) ? c.teachers : c.teacher ? [c.teacher] : [];
  const shiftTeacherIds = (s,c) => Array.isArray(s.teachers) ? s.teachers : s.teacher ? [s.teacher] : courseTeacherIds(c);
  const courseRoster = c => { const p = schedule.priority(c); return [p.main,...p.substitutes].filter(Boolean); };
  const assignedToCourse = (c,id) => courseRoster(c).includes(id);
  const instructorNames = ids => ids.map(instructor).join(', ') || 'To be announced';
  const checkedIds = (root,name) => [...root.querySelectorAll('input[name="' + name + '"]:checked')].map(el => el.value);
  const weekDays = [['Mon','Monday'],['Tue','Tuesday'],['Wed','Wednesday'],['Thu','Thursday'],
    ['Fri','Friday'],['Sat','Saturday'],['Sun','Sunday']];
  const regularDays = weekDays.slice(0,6).map(([short]) => short);
  function parseDays(value) {
    const text = Array.isArray(value) ? value.join(', ') : String(value || '');
    if (/\b(daily|every day)\b/i.test(text)) return weekDays.map(([short]) => short);
    if (/\bweekdays?\b/i.test(text)) return regularDays.slice(0,5);
    if (/\bweekends?\b/i.test(text)) return ['Sat','Sun'];
    const matches = [...text.matchAll(/\b(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs(?:day)?|r)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi)];
    if (!matches.length) return null;
    const selected = new Set();
    matches.forEach((match,i) => {
      const index = weekDays.findIndex(([short]) => short.toLowerCase() === match[0].slice(0,3).toLowerCase());
      selected.add(index);
      if (i) {
        const previous = matches[i-1];
        const between = text.slice(previous.index + previous[0].length,match.index);
        if (/^\s*(?:-|–|—|to|through)\s*$/i.test(between)) {
          let from = weekDays.findIndex(([short]) => short.toLowerCase() === previous[0].slice(0,3).toLowerCase());
          while (from !== index) { from = (from + 1) % 7; selected.add(from); }
        }
      }
    });
    return weekDays.filter((_,i) => selected.has(i)).map(([short]) => short);
  }
  function clockMinutes(value) {
    if (!/^\d{2}:\d{2}$/.test(value || '')) return null;
    const [h,m] = value.split(':').map(Number);
    return h * 60 + m;
  }
  function clockLabel(minutes) {
    const n = ((minutes % 1440) + 1440) % 1440, h = Math.floor(n / 60), m = n % 60;
    return (h % 12 || 12) + ':' + String(m).padStart(2,'0') + (h < 12 ? ' AM' : ' PM');
  }
  function timeRange(start,minutes) {
    const n = clockMinutes(start);
    return n === null ? '' : clockLabel(n) + ' – ' + clockLabel(n + minutes);
  }
  function shiftDisplay(shift) {
    if (shift.tba) return 'Shift to be announced';
    return timeRange(shift.start,state.site.site.operations?.classMinutes || 60) || shift.time ||
      (/^Shift\s+\d+$/i.test(shift.name || '') ? 'Shift to be announced' : shift.name) || 'Shift to be announced';
  }
  function applicationShiftDisplay(application) {
    const shift = state.site.courses.find(c => c.id === application.course)?.shifts.find(s => s.id === application.shift);
    if (shift) return shiftDisplay(shift);
    return /^Shift\s+\d+$/i.test(application.shiftName || '') ? 'Shift unavailable' : application.shiftName || 'Shift unavailable';
  }
  function availabilityText(person) {
    return (person.availability || []).map(a =>
      [a.days,a.start && a.end ? timeRange(a.start,clockMinutes(a.end) - clockMinutes(a.start)) : ''].filter(Boolean).join(' · ')
    ).filter(Boolean).join(' / ') || 'Availability to be announced';
  }
  function slotFor(course,slot) {
    const existing = course?.shifts.find(s => s.start === slot.start);
    return {...slot, ...existing, start:slot.start, tba:false,
      days:existing?.days || state.site.site.operations?.days || null};
  }
  function instructorOptions(excluded = []) {
    return [...state.site.faculty].filter(p => !excluded.includes(p.id))
      .sort((a,b) => a.name.localeCompare(b.name)).map(p => [p.id,p.name]);
  }
  function substituteRows(ids) {
    return ids.map((id,index) => '<li class="substitute-row"><input type="hidden" name="substitute-instructor" value="' + esc(id) + '">' +
      '<span class="substitute-rank">' + (index + 1) + '</span><strong>' + esc(instructor(id)) + '</strong><div class="substitute-actions">' +
      '<button type="button" class="btn btn-sm" data-action="substitute-up" data-id="' + index + '" aria-label="Move ' + esc(instructor(id)) + ' up"' + (index === 0 ? ' disabled' : '') + '>↑</button>' +
      '<button type="button" class="btn btn-sm" data-action="substitute-down" data-id="' + index + '" aria-label="Move ' + esc(instructor(id)) + ' down"' + (index === ids.length - 1 ? ' disabled' : '') + '>↓</button>' +
      button('Remove','remove-substitute',String(index),'btn-sm btn-danger') + '</div></li>').join('');
  }
  function priorityEditor(course) {
    const p = schedule.priority(course);
    return '<section class="priority-editor"><h3>Course instructors</h3>' +
      '<p class="hint">The main instructor is used when available. Substitutes are checked in the order below.</p>' +
      '<div class="field-grid">' + selectField('Main instructor','main-instructor',p.main,[['','Select an instructor'],...instructorOptions()],true) +
      selectField('Add substitute','add-substitute','',[['','Select a substitute'],...instructorOptions([p.main,...p.substitutes])],true) + '</div>' +
      button('Add substitute','add-substitute','','btn-sm','plus') +
      '<ol class="substitute-list">' + substituteRows(p.substitutes) + '</ol></section>';
  }
  function readPriority(form) {
    const main = form.querySelector('[name="main-instructor"]').value;
    const substitutes = [...form.querySelectorAll('[name="substitute-instructor"]')].map(el => el.value).filter(id => id !== main);
    return {main,substitutes:[...new Set(substitutes)]};
  }
  function refreshPriority(form,ids) {
    const main = form.querySelector('[name="main-instructor"]').value;
    const list = [...new Set((ids || readPriority(form).substitutes).filter(id => id !== main))];
    form.querySelector('.substitute-list').innerHTML = substituteRows(list);
    form.querySelector('[name="add-substitute"]').innerHTML = '<option value="">Select a substitute</option>' +
      instructorOptions([main,...list]).map(([id,name]) => '<option value="' + esc(id) + '">' + esc(name) + '</option>').join('');
  }
  function slotGrid(course) {
    const rows = schedule.slots.map(base => {
      const existing = course.shifts.find(s => s.start === base.start);
      return '<div class="slot-row" data-slot="' + esc(base.id) + '"><label class="check"><input type="checkbox" name="slot-enabled" value="' +
        esc(base.id) + '"' + (existing ? ' checked' : '') + '> ' + esc(base.name) + '</label>' +
        '<div><small data-slot-note></small></div></div>';
    }).join('');
    return '<section class="slot-editor"><div class="slot-editor-head"><h3>Shifts</h3>' +
      '<label class="check"><input type="checkbox" name="all-slots"> All shifts</label></div>' +
      '<p class="hint">Choose the shifts offered for this course. The available instructor is selected automatically.</p>' +
      '<div class="slot-list">' + rows + '</div>' +
      '<p class="hint">Shifts removed from a course are hidden from new applications. Existing applications are retained.</p></section>';
  }
  function refreshSlots(form) {
    if (!form) return;
    const course = state.site.courses.find(c => c.id === editor?.id) || {id:editor?.id,name:'New course',shifts:[]};
    const p = readPriority(form);
    const rows = [...form.querySelectorAll('[data-slot]')];
    const shifts = rows.filter(row => row.querySelector('[name="slot-enabled"]').checked)
      .map(row => slotFor(course,schedule.slots.find(s => s.id === row.dataset.slot)));
    const name = form.querySelector('[name="name"]')?.value.trim() || course.name || 'New course';
    const draft = {...course,name,published:true,mainInstructor:p.main || null,substituteInstructors:p.substitutes,shifts};
    const preview = {...state.site,courses:[...state.site.courses.filter(c => c.id !== course.id),draft]};
    const assignments = schedule.resolveAssignments(preview);
    rows.forEach(row => {
      const enabled = row.querySelector('[name="slot-enabled"]');
      const shift = shifts.find(s => s.id === row.dataset.slot);
      const id = shift && assignments.get(shift)?.[0];
      row.querySelector('[data-slot-note]').textContent = !enabled.checked ? '' : id ?
        instructor(id) + (id === p.main ? ' · Main instructor' : ' · Substitute') : 'No available instructor';
    });
    const all = form.querySelector('[name="all-slots"]');
    all.checked = rows.every(row => row.querySelector('[name="slot-enabled"]').checked);
    all.indeterminate = !all.checked && rows.some(row => row.querySelector('[name="slot-enabled"]').checked);
  }
  function courseName(id) { return state.site.courses.find(c => c.id === id)?.name || id || 'Removed course'; }
  function enrolled(course,shift) { return state.enrollment.find(e => e.course === course && e.shift === shift)?.enrolled ?? null; }
  function button(label,action,id = '',style = '',symbol = '') {
    return '<button type="button" class="btn ' + style + '" data-action="' + action + '" data-id="' + esc(id) + '">' +
      (symbol ? icon(symbol) : '') + esc(label) + '</button>';
  }
  function pageHead(kicker,title,description,action = '') {
    return '<div class="page-head"><div><div class="kicker">' + esc(kicker) + '</div><h1>' + esc(title) + '</h1><p>' +
      esc(description) + '</p></div>' + action + '</div>';
  }
  const empty = message => '<div class="empty">' + esc(message) + '</div>';
  const tag = (text,style = '') => '<span class="tag ' + style + '">' + esc(text) + '</span>';
  function statusTag(status) {
    return tag(status ? status[0].toUpperCase() + status.slice(1) : 'Pending',
      status === 'approved' ? 'tag-green' : status === 'rejected' ? 'tag-red' : '');
  }
  function dateText(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  }
  function overview() {
    const courses = state.site.courses;
    const shifts = courses.flatMap(c => c.shifts.map(s => ({course:c,shift:s})));
    const pending = state.applications.filter(a => a.status === 'pending').length;
    const known = shifts.map(x => enrolled(x.course.id,x.shift.id));
    const review = courses.filter(needsReview).length;
    const metrics = [
      ['book',courses.length,'Courses','courses'],
      ['calendar',shifts.filter(x => !x.shift.tba).length,'Scheduled shifts','courses'],
      ['users',state.site.faculty.length,'Instructors','faculty'],
      isOwner() ? ['clipboard',pending,'Pending applications','applications'] : ['settings',review,'Courses to review','courses']
    ];
    const recent = state.applications.slice(0,4);
    const open = state.site.site.admissionsOpen;
    return '<div class="welcome"><div class="kicker">' + (isOwner() ? 'Owner' : 'Admin') + ' workspace</div><h1>Welcome to ' + esc(state.site.site.name) +
      '</h1><p>' + (isOwner() ? 'Manage the information students see on your website and review incoming applications.' :
        'Keep courses and shifts up to date for students.') + '</p><div class="welcome-actions">' +
      button('Add course','add-course','','btn-gold','plus') +
      (isOwner() ? button('Add instructor','add-person','','','plus') + button('Add slide','add-photo','','','plus') : '') + '</div></div>' +
      '<div class="metrics">' + metrics.map(([symbol,value,label,view]) => {
        const contents = '<span class="metric-icon">' + icon(symbol) + '</span><span class="metric-value">' + value + '</span><span class="metric-label">' + esc(label) + '</span>';
        return allowedViews().includes(view) ? '<a class="metric" href="#' + view + '">' + contents + '</a>' : '<div class="metric">' + contents + '</div>';
      }).join('') + '</div>' +
      (isOwner() ? '<section class="panel switch-panel"><div><h2>Admissions are ' + (open ? 'open' : 'closed') + '</h2><p>' +
        (open ? 'Students can apply from the website.' : 'The apply buttons are hidden on the website.') + '</p></div>' +
        '<label class="check switch"><input type="checkbox" data-toggle-admissions' + (open ? ' checked' : '') + '> Accept applications</label></section>' : '') +
      todoPanel() +
      (!isOwner() ? '<section class="panel"><div class="panel-head"><div><h2>Your access</h2><p>You can add, edit and remove courses, choose their shifts and assign instructors. ' +
        'An Owner manages everything else.</p></div></div></section>' : '<section class="panel"><div class="panel-head"><div><h2>Recent applications</h2><p>' +
      (known.some(n => n !== null) ? known.reduce((a,b) => a + (b || 0),0) + ' known enrolled students across current shifts.' : 'Applications appear here when students submit them.') +
      '</p></div><a class="btn btn-sm" href="#applications">View all ' + icon('arrow') + '</a></div>' +
      (recent.length ? '<div class="list">' + recent.map(a => '<div class="item-row"><div class="row-main"><h3>' + esc(a.name) +
        '</h3><p>' + esc(a.courseName || courseName(a.course)) + ' \u00b7 ' + esc(dateText(a.submittedAt)) + '</p></div>' + statusTag(a.status) +
        '</div>').join('') + '</div>' : empty('No applications yet.')) + '</section>');
  }
  // What still needs a decision, each with the button that opens the right editor.
  function todoPanel() {
    const items = [];
    const plural = (n,word) => n + ' ' + word + (n === 1 ? '' : 's');
    if (isOwner()) {
      const pending = state.applications.filter(a => a.status === 'pending').length;
      if (pending) items.push([plural(pending,'application') + ' to review','Approve or reject, or assign another class.','<a class="btn btn-sm" href="#applications">Review</a>']);
      state.site.faculty.filter(p => !(p.availability || []).length).forEach(p => items.push([p.name + ' has no timings',
        'Add the days and hours this instructor can teach.',button('Add timings','add-timings',p.id,'btn-sm')]));
    }
    const review = state.site.courses.filter(needsReview).sort(schedule.sortCourses);
    review.slice(0,4).forEach(c => {
      const open = c.shifts.filter(s => !state.assignments.get(s)?.length).length;
      items.push([c.name + (open ? ': ' + plural(open,'shift') + ' without an instructor' : ': check the instructors'),
        'Choose another instructor or remove the shift.',button('Fix shifts','manage-shifts',c.id,'btn-sm')]);
    });
    if (review.length > 4) items.push([plural(review.length - 4,'more course') + ' to check','See every course with an open shift.',button('Show all','show-review','','btn-sm')]);
    return '<section class="panel"><div class="panel-head"><div><h2>To do</h2><p>' +
      (items.length ? 'These items need your attention.' : 'Everything is up to date.') + '</p></div></div>' +
      (items.length ? '<ul class="todo-list">' + items.map(([title,text,action]) => '<li><div><strong>' + esc(title) + '</strong><span>' + esc(text) +
        '</span></div>' + action + '</li>').join('') + '</ul>' : '') + '</section>';
  }
  function needsReview(c) {
    return schedule.usesPriority(c) ? c.published !== false && courseRoster(c).length > 0 && c.shifts.some(s => !state.assignments.get(s)?.length) :
      c.shifts.some(s => shiftTeacherIds(s,c).length > schedule.confirmedTeachers(s,c,state.site,state.assignments).length);
  }
  function courseRows() {
    const query = state.courseSearch.toLowerCase().trim();
    const courses = state.site.courses.filter(c => (!query || (c.name + ' ' + c.category).toLowerCase().includes(query)) &&
      courseFilters[state.courseFilter](c)).sort(schedule.sortCourses);
    return courses.length ? courses.map(c => {
      const count = c.shifts.filter(s => !s.tba).length;
      const confirmed = [...new Set(c.shifts.flatMap(s => schedule.confirmedTeachers(s,c,state.site,state.assignments)))];
      const review = needsReview(c);
      const priority = schedule.priority(c);
      const instructorSummary = schedule.usesPriority(c) ?
        'Main: ' + instructor(priority.main) + (priority.substitutes.length ? ' · ' + priority.substitutes.length + (priority.substitutes.length === 1 ? ' substitute' : ' substitutes') : '') :
        instructorNames(confirmed);
      return '<article class="item-row"><img class="thumb" src="' + esc(assetUrl(c.image || 'assets/computer.jpg')) + '" alt="">' +
        '<div class="row-main"><h3>' + esc(c.name) + '</h3><p>' + esc(c.category) + ' · ' + esc(instructorSummary) +
        ' · ' + (count ? count + ' scheduled shift' + (count === 1 ? '' : 's') : c.shifts.length ? 'Schedule TBA' : 'No shifts') + '</p><div class="tags">' +
        (state.site.site.featuredCourses.includes(c.id) ? tag('Featured') : '') +
        (review ? tag('Review shift assignments','tag-gray') : '') +
        '</div><label class="check switch"><input type="checkbox" data-toggle-course="' + esc(c.id) + '"' + (c.published === false ? '' : ' checked') +
        '> Visible to students<span class="sr-only">: ' + esc(c.name) + '</span></label></div><div class="actions">' +
        button('Edit','edit-course',c.id,'btn-sm','edit') + button('Shifts','manage-shifts',c.id,'btn-sm','calendar') +
        button('Remove','delete-course',c.id,'btn-sm btn-danger','trash') +
        '</div></article>';
    }).join('') : empty(state.site.courses.length ? 'No matching courses.' : 'Add your first course to get started.');
  }
  const courseFilters = {all:() => true,visible:c => c.published !== false,hidden:c => c.published === false,review:needsReview};
  function chips(label,action,options,current) {
    return '<div class="chips" role="group" aria-label="' + esc(label) + '">' + options.map(([id,text,count]) =>
      '<button type="button" class="chip" data-action="' + action + '" data-id="' + esc(id) + '" aria-pressed="' + (id === current) + '">' + esc(text) +
      (count === undefined ? '' : ' <span>' + count + '</span>') + '</button>').join('') + '</div>';
  }
  function pressChip(el) {
    el.parentElement.querySelectorAll('.chip').forEach(chip => chip.setAttribute('aria-pressed',String(chip === el)));
  }
  function coursesPage() {
    return pageHead('Academic programs','Courses & shifts','Choose shifts and assign available instructors.',
      button('Add course','add-course','','btn-primary','plus')) +
      '<div class="toolbar"><input class="search" type="search" id="course-search" placeholder="Search courses" aria-label="Search courses" value="' +
      esc(state.courseSearch) + '">' + chips('Filter courses','course-filter',[['all','All'],['visible','Visible'],['hidden','Hidden'],['review','To review']]
        .map(([id,text]) => [id,text,state.site.courses.filter(courseFilters[id]).length]),state.courseFilter) +
      '</div><div class="list" id="course-list">' + courseRows() + '</div>';
  }
  function facultyPage() {
    return pageHead('Teaching team','Faculty','Manage instructor profiles and assign them to courses or shifts.',
      button('Add instructor','add-person','','btn-primary','plus')) +
      (state.site.faculty.length ? '<div class="people-grid">' + state.site.faculty.map(p =>
        '<article class="person-card">' + (p.image ? '<img src="' + esc(assetUrl(p.image)) + '" alt="">' : '') +
        '<h3>' + esc(p.name) + '</h3><p>' + esc(p.subject) + '</p><p>' +
        ((p.availability || []).length ? esc(availabilityText(p)) : tag('No timings yet')) +
        '</p><p>' + esc(state.site.courses.filter(c => assignedToCourse(c,p.id)).map(c => c.name).join(', ') || 'No courses assigned') + '</p><div class="actions">' +
        ((p.availability || []).length ? '' : button('Add timings','add-timings',p.id,'btn-sm btn-primary','calendar')) +
        button('Edit','edit-person',p.id,'btn-sm','edit') + button('Remove','delete-person',p.id,'btn-sm btn-danger','trash') +
        '</div></article>').join('') + '</div>' : empty('No instructor profiles yet. Add an instructor to assign them to a course.'));
  }
  function applicationRows() {
    const query = state.appSearch.toLowerCase().trim();
    const apps = state.applications.filter(a => (state.appFilter === 'all' || a.status === state.appFilter) &&
      (!query || [a.name,a.email,a.phone,a.reference,a.courseName || courseName(a.course)].join(' ').toLowerCase().includes(query)));
    if (!apps.length) return empty('No applications in this view.');
    return apps.map(a => '<article class="item-row"><div class="row-main"><h3>' + esc(a.name) + ' ' + statusTag(a.status) +
      '</h3><p>' + esc(a.courseName || courseName(a.course)) + ' · ' + esc(applicationShiftDisplay(a)) + '</p><p>' +
      esc(a.email) + ' · ' + esc(a.phone) + '</p><p>' + esc(a.reference) + ' · ' + esc(dateText(a.submittedAt)) +
      (a.preferredShift ? ' · Prefers ' + esc(a.preferredShift) : '') + '</p></div><div class="actions">' +
      '<a class="btn btn-sm" href="' + esc(studentChat(a)) + '" target="_blank" rel="noopener noreferrer">' + icon('chat') + 'WhatsApp</a>' +
      '<a class="btn btn-sm" href="tel:' + esc(String(a.phone || '').replace(/[^\d+]/g,'')) + '">' + icon('phone') + 'Call</a>' +
      (a.status === 'pending' ? button('Assign class','assign',a.reference,'btn-sm') +
        button('Approve','approve',a.reference,'btn-sm btn-primary','check') +
        button('Reject','reject',a.reference,'btn-sm btn-danger') : button('Return to pending','pending',a.reference,'btn-sm')) +
      '</div></article>').join('');
  }
  function studentChat(a) {
    const number = String(a.phone || '').replace(/\D/g,'').replace(/^00/,'').replace(/^0/,'92');
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent('Hello ' + a.name + ', this is ' + state.site.site.name +
      ' about your application ' + a.reference + ' for ' + (a.courseName || courseName(a.course)) + '.');
  }
  function applicationsPage() {
    return pageHead('Student applications','Admissions','Review submitted applications and update their status.') +
      '<div class="toolbar"><input class="search" type="search" id="app-search" placeholder="Search name, phone or course" aria-label="Search applications" value="' +
      esc(state.appSearch) + '">' + chips('Filter applications','app-filter',[['all','All'],['pending','Pending'],['approved','Approved'],['rejected','Rejected']]
        .map(([id,text]) => [id,text,state.applications.filter(a => id === 'all' || a.status === id).length]),state.appFilter) +
      '</div><div class="list" id="application-list">' + applicationRows() + '</div>';
  }
  function photosPage() {
    const items = state.site.site.heroSlides;
    return pageHead('Visual content','Homepage slides','Manage the images shown in the homepage slideshow.',
      button('Add slide','add-photo','','btn-primary','plus')) +
      '<form id="slide-speed-form" class="settings-card"><h2>Slideshow speed</h2><p>Choose how long each homepage photo stays visible.</p>' +
      '<div class="speed-control"><label for="slide-speed">Seconds per photo</label><input id="slide-speed" name="seconds" type="range" min="3" max="30" step="1" value="' +
      esc(state.site.site.slideshowSeconds || 6) + '"><output id="slide-speed-value" for="slide-speed">' +
      esc(state.site.site.slideshowSeconds || 6) + ' seconds</output><button class="btn btn-primary" type="submit">Save speed</button></div></form>' +
      (items.length ? '<div class="photo-grid">' + items.map((p,i) => '<article class="photo-card"><img src="' + esc(assetUrl(p.image)) +
        '" alt=""><span class="photo-order">' + (i + 1) + '</span><div><h3>' + esc(p.title) + '</h3><p>' + esc(p.caption) + '</p><div class="actions">' +
        '<button type="button" class="btn btn-sm" data-action="slide-back" data-id="' + i + '" aria-label="Move ' + esc(p.title) + ' earlier"' + (i === 0 ? ' disabled' : '') + '>' + icon('back') + '</button>' +
        '<button type="button" class="btn btn-sm" data-action="slide-next" data-id="' + i + '" aria-label="Move ' + esc(p.title) + ' later"' + (i === items.length - 1 ? ' disabled' : '') + '>' + icon('arrow') + '</button>' +
        button('Edit','edit-photo',i,'btn-sm','edit') + button('Remove','delete-photo',i,'btn-sm btn-danger','trash') +
        '</div></div></article>').join('') + '</div>' : empty('No photos added yet.'));
  }
  function field(label,name,value = '',type = 'text',full = false,extra = '') {
    const control = type === 'textarea' ? '<textarea name="' + esc(name) + '" ' + extra + '>' + esc(value) + '</textarea>' :
      '<input type="' + esc(type) + '" name="' + esc(name) + '" value="' + esc(value) + '" ' + extra + '>';
    return '<label class="field' + (full ? ' full' : '') + '"><span class="field-label">' + esc(label) + '</span>' + control + '</label>';
  }
  function check(label,name,value) {
    return '<label class="check switch full"><input type="checkbox" name="' + esc(name) + '"' + (value ? ' checked' : '') + '> ' + esc(label) + '</label>';
  }
  function selectField(label,name,value,options,full = false) {
    return '<label class="field' + (full ? ' full' : '') + '"><span class="field-label">' + esc(label) + '</span><select name="' + esc(name) + '">' +
      options.map(([id,text]) => '<option value="' + esc(id) + '"' + (String(value ?? '') === String(id) ? ' selected' : '') + '>' +
        esc(text) + '</option>').join('') + '</select></label>';
  }
  function choices(label,name,items,selected = []) {
    return '<fieldset class="choice-list full"><legend>' + esc(label) + '</legend>' +
      (items.length ? items.map(([id,text]) => '<label class="check"><input type="checkbox" name="' + esc(name) + '" value="' + esc(id) + '"' +
        (selected.includes(id) ? ' checked' : '') + '> ' + esc(text) + '</label>').join('') : '<p class="hint">Add entries in the dashboard first.</p>') + '</fieldset>';
  }
  function mapShareUrl(value) {
    try {
      const url = new URL(String(value || '').trim());
      const host = url.hostname.toLowerCase();
      const google = /^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|(?:co|com)\.[a-z]{2})$/.test(host);
      const maps = (host === 'maps.app.goo.gl' && url.pathname.length > 1) ||
        (host === 'goo.gl' && /^\/maps\//i.test(url.pathname)) ||
        (google && (host.startsWith('maps.') || /^\/maps(?:\/|$)/i.test(url.pathname)));
      return url.protocol === 'https:' && maps ? url.href : '';
    } catch { return ''; }
  }
  function mapSearchUrl(contact) {
    const query = contact.mapsQuery || [contact.locationName,contact.address].filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query || '');
  }
  function updateMapLinks(form) {
    const val = name => formValue(form,name);
    const pin = mapShareUrl(val('mapsUrl'));
    const link = form.querySelector('[data-map-pin]');
    link.hidden = !pin;
    if (pin) link.href = pin;
    form.querySelector('[data-map-search]').href = mapSearchUrl({mapsQuery:val('mapsQuery'),locationName:val('locationName'),address:val('address')});
  }
  function mediaTiles(files,value) {
    return files.map(f => '<button type="button" class="media-tile" data-media="' + esc(f) + '" aria-pressed="' + (f === value) + '" aria-label="' +
      esc(f ? f.split('/').pop() : 'No image') + '">' + (f ? '<img src="' + esc(assetUrl(f)) + '" alt="" loading="lazy">' : 'No image') + '</button>').join('');
  }
  function mediaPicker(label,name,value) {
    const files = ['',...new Set([value,...state.media].filter(Boolean))];
    return '<div class="field"><span class="field-label">' + esc(label) + '</span><div class="media-picker' + (name.startsWith('logo') ? ' media-logo' : '') + '">' +
      (value ? '<img class="media-preview" src="' + esc(assetUrl(value)) + '" alt="">' : '<img class="media-preview" alt="" hidden>') +
      '<select name="' + esc(name) + '" data-media-select hidden>' +
      files.map(f => '<option value="' + esc(f) + '"' + (f === (value || '') ? ' selected' : '') + '>' + esc(f) + '</option>').join('') +
      '</select><details class="media-library"><summary>Choose from saved images</summary><div class="media-grid" role="group" aria-label="' + esc(label) + '">' +
      mediaTiles(files,value || '') + '</div></details><label class="upload">' + icon('upload') + ' Upload image<input type="file" accept="image/jpeg,image/png,image/webp" data-upload></label>' +
      '<small>JPG, PNG or WebP, up to 5 MB.</small></div></div>';
  }
  function heroPreview(s) {
    const color = (key,fallback) => /^#[0-9a-f]{6}$/i.test(s.theme?.[key] || '') ? s.theme[key] : fallback;
    return '<div style="background:' + color('cream','#f6f3e9') + ';color:' + color('ink','#102740') + '"><small style="color:' + color('accent','#876600') + '">' +
      esc(s.heroEyebrow) + '</small><strong>' + esc(s.heroTitle) + ' <em style="color:' + color('gold','#dfb53a') + '">' + esc(s.heroHighlight) + '</em></strong><p>' +
      esc(s.heroDescription) + '</p><span style="background:' + color('gold','#dfb53a') + '">Apply for admission</span></div>';
  }
  const settingsTabs = [['branding','Branding'],['homepage','Homepage'],['admissions','Admissions & hours'],['contact','Contact'],['location','Location'],['colors','Colors']];
  function showSettingsTab(id) {
    state.settingsTab = id;
    document.querySelectorAll('[data-tab-panel]').forEach(panel => { panel.hidden = panel.dataset.tabPanel !== id; });
    document.querySelectorAll('.settings-tabs .chip').forEach(chip => chip.setAttribute('aria-pressed',String(chip.dataset.id === id)));
  }
  function updateSettingsDraft(form) {
    state.settingsDraft = readSettings(form);
    updateMapLinks(form);
    form.querySelectorAll('[data-hero-preview]').forEach(el => { el.innerHTML = heroPreview(state.settingsDraft.site); });
    form.querySelector('.save-bar').classList.add('dirty');
    form.querySelector('#save-state').textContent = 'You have unsaved changes';
    form.querySelector('[data-action="discard-settings"]').hidden = false;
  }
  function settingsPage() {
    const draft = state.settingsDraft || {site:state.site.site,contact:state.site.contact};
    const s = draft.site, c = draft.contact;
    const panel = (id,html) => '<div data-tab-panel="' + id + '"' + (state.settingsTab === id ? '' : ' hidden') + '>' + html + '</div>';
    const card = (title,text,html) => '<section class="settings-card"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + html + '</section>';
    const grid = html => '<div class="field-grid">' + html + '</div>';
    const preview = '<div class="hero-preview" data-hero-preview aria-hidden="true">' + heroPreview(s) + '</div>';
    const dirty = Boolean(state.settingsDraft);
    return pageHead('Site configuration','Website settings','Choose a section, make your changes, then save once.') +
      '<div class="settings-tabs">' + chips('Settings sections','settings-tab',settingsTabs,state.settingsTab) + '</div>' +
      '<form id="settings-form" novalidate>' +
      panel('branding',card('Institute identity','Names and logos appear across the public website.',grid(
        field('Institute name','name',s.name,'text',true,'required maxlength="100"') +
        field('Short name','shortName',s.shortName,'text',true,'required maxlength="60"') +
        field('Brand first part','brandLead',s.brandLead,'text',false,'required maxlength="24"') +
        field('Brand accent part','brandAccent',s.brandAccent,'text',false,'maxlength="24"') +
        field('Brand subtitle','brandSub',s.brandSub,'text',true,'maxlength="30"') +
        mediaPicker('Header logo','logoMark',s.logoMark) + mediaPicker('Footer logo','logoFull',s.logoFull)))) +
      panel('homepage',card('Introduction','The first thing visitors read. The preview updates as you type.',preview + grid(
        field('Welcome label','heroEyebrow',s.heroEyebrow,'text',true,'required') +
        field('Main heading','heroTitle',s.heroTitle,'text',false,'required') +
        field('Highlighted heading','heroHighlight',s.heroHighlight,'text',false,'required') +
        field('Introduction','heroDescription',s.heroDescription,'textarea',true,'required') +
        field('Footer message','footerText',s.footerText,'text',true))) +
        card('Homepage sections','Turn a section off to hide it, or change its heading and description.',
          [['Featured courses','featured','featured'],['Faculty','faculty','faculty'],['Admission banner','admissionsBanner','admissions'],['Contact details','contact','contact']]
            .map(([label,section,key]) => '<div class="section-row">' + check(label,'section-' + section,s.sections?.[section] !== false) + grid(
              field('Heading','copy-' + key + 'Title',s.homeCopy?.[key + 'Title'],'text',true,'aria-label="' + label + ' heading"') +
              field('Description','copy-' + key + 'Description',s.homeCopy?.[key + 'Description'],'text',true,'aria-label="' + label + ' description"')) + '</div>').join(''))) +
      panel('admissions',card('Admissions','When this is off, the apply buttons are hidden on the website.',check('Accept admission applications','admissionsOpen',s.admissionsOpen)) +
        card('Institute hours & classes','These details appear on the website. Leave specific operating days blank until confirmed.',grid(
          field('Opening time','op-opens',s.operations?.opens,'time',false,'required') +
          field('Closing time','op-closes',s.operations?.closes,'time',false,'required') +
          field('Days per week','op-daysPerWeek',s.operations?.daysPerWeek,'number',false,'required min="1" max="7"') +
          field('Operating days (optional)','op-days',s.operations?.days,'text',false,'placeholder="Enter confirmed days"') +
          '<p class="hint full">There are seven one-hour shifts from 3:00 PM to 10:00 PM.</p>'))) +
      panel('contact',card('Contact details','These details appear on the contact page and footer.',grid(
        field('Phone','phone',c.phone,'tel',false,'required') + field('WhatsApp number with country code','whatsapp',c.whatsapp,'text',false,'required') +
        field('Social handle','socialHandle',c.socialHandle,'text',true) +
        field('Instagram link','instagram',c.instagram,'url',false) + field('Facebook link','facebook',c.facebook,'url',false)))) +
      panel('location',card('Location & Google Maps','Set the name and address shown on the website. To add a pin, open Google Maps, select the place, choose Share, then paste its link below.',grid(
        field('Location name','locationName',c.locationName,'text',true,'required') +
        field('Street address','address',c.address,'textarea',true,'required') +
        field('Google Maps search or plus code (optional)','mapsQuery',c.mapsQuery,'text',true) +
        field('Google Maps share link','mapsUrl',c.mapsUrl,'url',true)) +
        '<div class="actions map-actions"><a class="btn" data-map-search href="' + esc(mapSearchUrl(c)) + '" target="_blank" rel="noopener noreferrer">Open Google Maps search ' + icon('external') + '</a>' +
        '<a class="btn" data-map-pin href="' + esc(mapShareUrl(c.mapsUrl)) + '" target="_blank" rel="noopener noreferrer"' + (mapShareUrl(c.mapsUrl) ? '' : ' hidden') + '>Open pin ' + icon('external') + '</a></div>')) +
      panel('colors',card('Website colors','Choose the colors used by the public website.',preview + grid(
        [['Ink','ink'],['Accent text','accent'],['Gold buttons and heading highlight','gold'],['Page background','paper'],['Section background','cream']]
          .map(([label,key]) => field(label,'theme-' + key,s.theme[key],'color')).join('')))) +
      '<div class="save-bar' + (dirty ? ' dirty' : '') + '"><div><strong id="save-state">' + (dirty ? 'You have unsaved changes' : 'All changes saved') + '</strong>' +
      '<p class="error" id="settings-error" role="alert"></p></div><div class="actions">' +
      '<button type="button" class="btn" data-action="discard-settings"' + (dirty ? '' : ' hidden') + '>Discard</button>' +
      '<button class="btn btn-primary" type="submit">' + icon('check') + ' Save settings</button></div></div></form>';
  }
  function adminSettingsPage() {
    const rows=state.adminUsers.map(user=>{
      const own=user.email.toLowerCase()===state.email.toLowerCase();
      const actions=own?'<span class="hint">Your account</span>':
        (user.role==='owner'?button('Set Admin','set-admin-role',user.email,'btn-sm'):button('Make Owner','set-owner-role',user.email,'btn-sm'))+
        button('Remove access','remove-admin',user.email,'btn-sm btn-danger');
      return '<article class="item-row"><div class="row-main"><h3>'+esc(user.email)+'</h3><p>'+tag(user.role==='owner'?'Owner':'Admin')+'</p></div><div class="actions">'+actions+'</div></article>';
    }).join('');
    const requests=state.accessRequests.map(item=>'<article class="item-row"><div class="row-main"><h3>'+esc(item.email)+'</h3><p>Asked on '+esc(new Date(item.requested_at).toLocaleString())+'</p></div><div class="actions">'+
      button('Allow as Admin','allow-request',item.email,'btn-sm btn-primary')+button('Decline','decline-request',item.email,'btn-sm btn-danger')+'</div></article>').join('');
    return pageHead('Access control','People & access','Choose who can open this dashboard and what they can change.')+
      (requests?'<section class="panel"><div class="panel-head"><div><h2>Waiting for your approval</h2><p>These people know the website password but have no access yet. Allow only the ones you recognize.</p></div></div><div class="list">'+requests+'</div></section>':'')+
      '<form id="access-password-form" class="settings-card"><h2>Website password for your team</h2><p>'+(state.passwordSet?'The website password is set. Saving a new one replaces it.':'<strong>Not set yet, so nobody can use it to sign in.</strong>')+
      ' Admins sign in with their own email and this password. When a new email uses it, you get an email and the request waits here for you. Owners always use their own password.</p><div class="field-grid">'+
      field('New website password','password','','text',false,'required minlength="8" maxlength="200" autocomplete="off" spellcheck="false"')+
      '</div><p class="hint">At least 8 characters. It cannot be the same as your own password.</p>'+
      '<div class="form-actions"><button class="btn btn-primary" type="submit">'+icon('check')+' Save website password</button>'+button('Change my own Owner password','own-password','','')+'</div></form>'+
      '<form id="admin-access-form" class="settings-card"><h2>Invite or update access</h2><p>The person receives an email link that opens this dashboard directly. No password is needed. Later, Admins can use the website password, and Owners can set their own with "Forgot password?".</p><div class="field-grid">'+
      field('Email address','email','','email',false,'required autocomplete="email"')+
      selectField('Access level','role','admin',[['admin','Admin: courses and shifts only'],['owner','Owner: full control']])+
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">'+icon('plus')+' Send invitation</button></div></form>'+
      '<section class="panel"><div class="panel-head"><div><h2>People with access</h2><p>Owners control everything. Admins can change courses and shifts only.</p></div></div>'+
      (rows?'<div class="list">'+rows+'</div>':empty('No admin accounts yet.'))+'</section>';
  }
  function render() {
    if (!state.site) return;
    const requested = location.hash.slice(1) || 'overview';
    const view = allowedViews().includes(requested) ? requested : 'overview';
    const moved = view !== state.view;
    state.view = view;
    document.querySelector('#crumb-current').textContent = names[state.view];
    document.querySelector('#brand-name').textContent = state.site.site.shortName;
    document.title = names[state.view] + ' | ' + state.site.site.name;
    document.querySelectorAll('[data-view]').forEach(a => {
      if (a.dataset.view === state.view) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    const pending = state.applications.filter(a => a.status === 'pending').length;
    const badge = document.querySelector('#pending-badge');
    badge.hidden = !pending;
    badge.textContent = pending;
    const accessBadge = document.querySelector('#access-badge');
    accessBadge.hidden = !state.accessRequests.length;
    accessBadge.textContent = state.accessRequests.length;
    workspace.innerHTML = ({overview,courses:coursesPage,faculty:facultyPage,applications:applicationsPage,photos:photosPage,settings:settingsPage,admin:adminSettingsPage}[state.view])();
    if (moved) window.scrollTo(0,0);
    const sideNav = document.querySelector('.side-nav');
    sideNav.scrollLeft = sideNav.querySelector('[aria-current="page"]').offsetLeft - 16;
  }
  function showEditor(kind,id,html) {
    editor = {kind,id};
    dirty = false;
    dialog.innerHTML = '<div class="dialog-body">' + html + '</div>';
    if (kind === 'course' || kind === 'shifts') refreshSlots(dialog.querySelector('form'));
    if (!dialog.open) dialog.showModal();
  }
  function closeEditor() {
    if (dirty && !confirm('Close without saving your changes?')) return;
    dirty = false;
    dialog.close();
  }
  function editorHead(title,description = '') {
    return '<div class="dialog-head"><div><div class="kicker">Editor</div><h2 id="editor-title">' + esc(title) + '</h2>' +
      (description ? '<p>' + esc(description) + '</p>' : '') + '</div><button class="btn close" type="button" data-action="close" aria-label="Close">' +
      icon('close') + '</button></div>';
  }
  function editorActions(label) {
    return '<div class="editor-foot"><p class="error" id="editor-error" role="alert"></p><div class="form-actions">' +
      button('Cancel','close') + '<button class="btn btn-primary" type="submit">' + icon('check') + ' ' + esc(label) + '</button></div></div>';
  }
  function openShifts(id) {
    const course = state.site.courses.find(c => c.id === id);
    if (!course) return;
    showEditor('shifts',id,editorHead('Shifts','Choose shifts and instructors for ' + course.name + '.') +
      '<form id="shift-form">' + priorityEditor(course) +
      slotGrid(course) + editorActions('Save shifts') + '</form>');
  }
  function openCourse(id = '') {
    const c = state.site.courses.find(x => x.id === id) ||
      {id:uid('course'),name:'',category:'',description:'',duration:'4 months',image:'assets/computer.jpg',teachers:[],formats:[],
        shifts:schedule.slots.map(s => ({...s,teachers:[]}))};
    showEditor('course',c.id,editorHead(id ? 'Edit course' : 'Add course') +
      '<form id="course-form"><div class="field-grid">' +
      field('Course name','name',c.name,'text',true,'required maxlength="100"') +
      field('Category','category',c.category,'text',false,'required maxlength="60"') +
      field('Duration','duration',c.duration,'text',false,'placeholder="e.g. 4 months"') +
      field('Description','description',c.description,'textarea',true,'required') +
      '</div>' + priorityEditor(c) + '<div class="field-grid">' +
      (isOwner() ? check('Feature on homepage','featured',state.site.site.featuredCourses.includes(c.id)) : '') +
      check('Visible to students','published',c.published !== false) +
      mediaPicker('Course image','image',c.image) + '</div><div class="divider"></div>' +
      slotGrid(c) + editorActions('Save course') + '</form>');
  }
  function availabilityBlock(slot = {}) {
    const days = parseDays(slot.days) || regularDays;
    return '<div class="shift-block" data-availability><div class="shift-head"><strong>Availability</strong>' +
      button('Remove','remove-availability','','btn-sm btn-danger','trash') + '</div><div class="field-grid">' +
      '<fieldset class="choice-list day-checklist full"><legend>Available days</legend>' +
      weekDays.map(([short,name]) => '<label class="check"><input type="checkbox" name="availability-day" value="' + short + '"' +
        (days.includes(short) ? ' checked' : '') + '> ' + esc(name + (short === 'Sun' ? ' (optional)' : '')) + '</label>').join('') + '</fieldset>' +
      field('From','availability-start',slot.start,'time',false,'required') +
      field('Until','availability-end',slot.end,'time',false,'required') + '</div></div>';
  }
  function openPerson(id = '') {
    const p = state.site.faculty.find(x => x.id === id) || {id:uid('teacher'),name:'',subject:'',bio:'',image:'',availability:[]};
    const assigned = state.site.courses.filter(c => assignedToCourse(c,p.id)).map(c => c.id);
    showEditor('person',p.id,editorHead(id ? 'Edit instructor' : 'Add instructor') +
      '<form id="person-form"><div class="field-grid">' + field('Name','name',p.name,'text',true,'required') +
      field('Subject or title','subject',p.subject,'text',true,'required') + field('Biography','bio',p.bio,'textarea',true) +
      mediaPicker('Profile photo','image',p.image) +
      choices('Assigned courses','person-courses',state.site.courses.map(c => [c.id,c.name]),assigned) +
      '</div><div class="divider"></div><h3 class="section-title">Availability</h3>' +
      '<p class="hint">Select available days and times. Sunday is optional. Class choices update when availability changes.</p><div id="availability-list">' +
      (p.availability || []).map(availabilityBlock).join('') + '</div>' +
      button('Add availability','add-availability','','btn-sm','plus') + editorActions('Save instructor') + '</form>');
  }
  function openTimings(id) {
    openPerson(id);
    const list = dialog.querySelector('#availability-list');
    if (!list.children.length) addAvailability(list);
    list.scrollIntoView({block:'center'});
  }
  // Starts with the full teaching day, which is quicker to trim than to type.
  function addAvailability(list) {
    list.insertAdjacentHTML('beforeend',availabilityBlock({start:schedule.slots[0].start,end:'22:00'}));
    dirty = true;
  }
  async function toggleCourse(id,visible) {
    const next = clone(state.site);
    const course = next.courses.find(c => c.id === id);
    course.published = visible;
    if (!await saveSite(next,course.name + (visible ? ' is visible to students.' : ' is hidden from students.'),false)) render();
    document.querySelector('[data-toggle-course="' + CSS.escape(id) + '"]')?.focus();
  }
  async function toggleAdmissions(open) {
    const next = clone(state.site);
    next.site.admissionsOpen = open;
    if (await saveSite(next,open ? 'Admissions are open.' : 'Admissions are closed.',false)) {
      if (state.settingsDraft) state.settingsDraft.site.admissionsOpen = open;
    } else render();
    document.querySelector('[data-toggle-admissions]')?.focus();
  }
  async function moveSlide(index,step) {
    const next = clone(state.site), items = photoItems(next), target = index + step;
    if (!items[index] || !items[target]) return;
    [items[index],items[target]] = [items[target],items[index]];
    if (await saveSite(next,'Slide order saved.',false)) {
      const same = document.querySelector('[data-action="' + (step < 0 ? 'slide-back' : 'slide-next') + '"][data-id="' + target + '"]');
      (same?.disabled ? same.parentElement.querySelector('button:not(:disabled)') : same)?.focus();
    }
  }
  async function updateApplication(reference,status) {
    const app = state.applications.find(a => a.reference === reference);
    if (!app || busy) return;
    const previous = app.status;
    busy = true;
    try {
      await send('/api/admin/applications/' + encodeURIComponent(reference),'POST',{status});
      await Promise.all([loadApplications(),loadSite()]);
      render();
      notice(app.name + (status === 'pending' ? ' is pending again.' : ' ' + status + '.'),false,() => updateApplication(reference,previous));
    } catch (error) { notice(error.message,true); }
    finally { busy = false; }
  }
  function photoItems(site = state.site) { return site.site.heroSlides; }
  function openPhoto(index = '') {
    const p = index === '' ? {title:'',caption:'',alt:'',image:'assets/study-group.jpg'} : photoItems()[Number(index)];
    if (!p) return;
    showEditor('photo',index,editorHead(index === '' ? 'Add slide' : 'Edit slide') +
      '<form id="photo-form"><div class="field-grid">' + field('Title','title',p.title,'text',true,'required') +
      field('Caption','caption',p.caption,'text',true) + field('Image description','alt',p.alt || p.caption,'text',true) +
      mediaPicker('Slide image','image',p.image) + '</div>' + editorActions('Save slide') + '</form>');
  }
  function assignmentShifts(courseId,selected = '') {
    const course = state.site.courses.find(c => c.id === courseId);
    return (course?.shifts || []).map(s => '<option value="' + esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + '>' +
      esc([shiftDisplay(s),s.days].filter(Boolean).join(' · ')) + '</option>').join('');
  }
  function openAssignment(reference) {
    const app = state.applications.find(a => a.reference === reference);
    if (!app) return;
    if (!state.site.courses.length) { notice('Add a course before assigning a class.',true); return; }
    const courseId = state.site.courses.some(c => c.id === app.course) ? app.course : state.site.courses[0].id;
    showEditor('assignment',reference,editorHead('Assign class','Choose a course and shift for this pending application.') +
      '<form id="assignment-form"><div class="field-grid">' +
      selectField('Course','course',courseId,state.site.courses.map(c => [c.id,c.name]),true) +
      '<label class="field full"><span class="field-label">Shift</span><select name="shift" required>' +
      assignmentShifts(courseId,app.shift) + '</select></label></div>' + editorActions('Save assignment') + '</form>');
  }
  function confirmAction(title,message,action,id,label) {
    showEditor('confirm',id,editorHead(title) + '<p class="subtle">' + esc(message) + '</p><div class="form-actions">' +
      button('Cancel','close') + '<button class="btn btn-danger" type="button" data-action="confirm" data-next="' + esc(action) +
      '" data-id="' + esc(id) + '">' + esc(label) + '</button></div><p class="error" id="editor-error" role="alert"></p>');
  }
  function formError(message) {
    const el = dialog.open ? dialog.querySelector('#editor-error') : document.querySelector('#settings-error');
    if (el) el.textContent = message;
    else notice(message,true);
  }
  async function saveSite(next,message,close = true) {
    if (busy) { notice('Still saving. Try again in a moment.',true); return false; }
    busy = true;
    try {
      await send('/api/admin/site?version=' + encodeURIComponent(state.version || ''),'PUT',next);
      await loadSite();
      if (close && dialog.open) dialog.close();
      render();
      notice(message);
      return true;
    } catch (error) { formError(error.message); return false; }
    finally { busy = false; }
  }
  const formValue = (form,name) => String(new FormData(form).get(name) || '').trim();
  function readSlots(form) {
    const course = state.site.courses.find(c => c.id === editor.id) || {id:editor.id,shifts:[]};
    const result = [];
    for (const row of form.querySelectorAll('[data-slot]')) {
      if (!row.querySelector('[name="slot-enabled"]').checked) continue;
      const base = schedule.slots.find(s => s.id === row.dataset.slot);
      const slot = slotFor(course,base);
      result.push({...slot, name:base.name, time:base.time, teacher:null, teachers:[]});
    }
    return result;
  }
  function applyPriority(course,p) {
    course.mainInstructor = p.main || null;
    course.substituteInstructors = p.substitutes;
    course.teachers = [p.main,...p.substitutes].filter(Boolean);
    course.teacher = null;
  }
  function validPriority(form) {
    const p = readPriority(form);
    if (!p.main && p.substitutes.length) {
      formError('Select a main instructor before adding substitutes.');
      return null;
    }
    return p;
  }
  async function submitShifts() {
    const form = dialog.querySelector('#shift-form');
    const p = validPriority(form);
    if (!p) return;
    const shifts = readSlots(form);
    if (!shifts) return;
    const next = clone(state.site);
    const course = next.courses.find(c => c.id === editor.id);
    if (!course) return;
    course.shifts = shifts;
    applyPriority(course,p);
    await saveSite(next,'Shifts saved.');
  }
  async function submitCourse(form) {
    const val = name => formValue(form,name);
    const p = validPriority(form);
    if (!p) return;
    const shifts = readSlots(form);
    if (!shifts) return;
    const next = clone(state.site);
    const existing = next.courses.find(x => x.id === editor.id);
    const c = {...existing,id:editor.id,name:val('name'),category:val('category'),description:val('description'),
      published:form.querySelector('[name="published"]').checked,
      duration:val('duration') || null,image:val('image') || 'assets/computer.jpg',
      teacher:null,formats:existing?.formats || [],shifts};
    applyPriority(c,p);
    const index = next.courses.findIndex(x => x.id === c.id);
    if (index < 0) next.courses.push(c); else next.courses[index] = c;
    const featured = form.querySelector('[name="featured"]');
    if (!featured) { /* Only an Owner chooses homepage courses. */ }
    else if (!featured.checked) next.site.featuredCourses = next.site.featuredCourses.filter(id => id !== c.id);
    else if (!next.site.featuredCourses.includes(c.id)) next.site.featuredCourses.push(c.id);
    await saveSite(next,'Course saved.');
  }
  async function submitPerson(form) {
    const val = name => formValue(form,name);
    const availability = [...form.querySelectorAll('[data-availability]')].map(block => ({
      days:checkedIds(block,'availability-day').join(', '),
      start:block.querySelector('[name="availability-start"]').value,
      end:block.querySelector('[name="availability-end"]').value
    }));
    if (availability.some(a => !a.days)) { formError('Select at least one day for each availability window.'); return; }
    if (availability.some(a => clockMinutes(a.start) === null || clockMinutes(a.end) === null ||
      clockMinutes(a.end) <= clockMinutes(a.start))) { formError('Each availability window must end after it starts.'); return; }
    const next = clone(state.site);
    const person = {id:editor.id,name:val('name'),subject:val('subject'),bio:val('bio'),image:val('image'),availability};
    const index = next.faculty.findIndex(p => p.id === person.id);
    if (index < 0) next.faculty.push(person); else next.faculty[index] = person;
    const selected = checkedIds(form,'person-courses');
    next.courses.forEach(c => {
      if (selected.includes(c.id)) {
        if (!assignedToCourse(c,person.id)) {
          if (schedule.usesPriority(c)) {
            const p = schedule.priority(c);
            if (!p.main) p.main = person.id; else p.substitutes.push(person.id);
            applyPriority(c,p);
          } else {
            c.shifts.forEach(s => { if (!Array.isArray(s.teachers) && !s.teacher) s.teachers = [...shiftTeacherIds(s,c)]; });
            c.teachers = [...courseTeacherIds(c),person.id];
            c.teacher = null;
          }
        }
      } else removeTeacher(c,person.id);
    });
    await saveSite(next,'Instructor saved.');
  }
  function removeTeacher(course,id) {
    if (schedule.usesPriority(course)) {
      const p = schedule.priority(course);
      p.substitutes = p.substitutes.filter(x => x !== id);
      if (p.main === id) p.main = p.substitutes.shift() || '';
      applyPriority(course,p);
    } else {
      course.teachers = courseTeacherIds(course).filter(x => x !== id);
      course.teacher = null;
    }
    course.shifts.forEach(s => {
      if (Array.isArray(s.teachers)) s.teachers = s.teachers.filter(x => x !== id);
      if (s.teacher === id) { s.teacher = null; s.teachers = []; }
    });
  }
  async function submitPhoto(form) {
    const val = name => formValue(form,name);
    if (!val('image')) { formError('Choose a photo.'); return; }
    const next = clone(state.site);
    const items = photoItems(next);
    const p = {title:val('title'),caption:val('caption'),alt:val('alt'),image:val('image')};
    if (editor.id === '') items.push(p); else items[Number(editor.id)] = p;
    await saveSite(next,'Photo saved.');
  }
  async function submitAssignment(form) {
    if (busy) return;
    const course = formValue(form,'course'), shift = formValue(form,'shift');
    if (!course || !shift) { formError('Choose a course and shift.'); return; }
    busy = true;
    try {
      await send('/api/admin/applications/' + encodeURIComponent(editor.id),'POST',{course,shift});
      await loadApplications();
      dialog.close();
      render();
      notice('Class assignment saved.');
    } catch (error) { formError(error.message); }
    finally { busy = false; }
  }
  function readSettings(form) {
    const val = name => formValue(form,name);
    const site = {...state.site.site};
    ['name','shortName','brandLead','brandAccent','brandSub','logoMark','logoFull','heroEyebrow','heroTitle','heroHighlight','heroDescription','footerText']
      .forEach(key => { site[key] = val(key); });
    site.admissionsOpen = form.querySelector('[name="admissionsOpen"]').checked;
    site.operations = {
      opens:val('op-opens'),closes:val('op-closes'),days:val('op-days'),
      daysPerWeek:Number(val('op-daysPerWeek')) || null,classMinutes:60
    };
    site.sections = {...site.sections};
    ['featured','faculty','admissionsBanner','contact'].forEach(key => {
      site.sections[key] = form.querySelector('[name="section-' + key + '"]').checked;
    });
    site.homeCopy = {...site.homeCopy};
    ['featured','faculty','admissions','contact'].forEach(key => {
      ['Title','Description'].forEach(part => { site.homeCopy[key + part] = val('copy-' + key + part); });
    });
    site.theme = {...site.theme};
    ['ink','accent','gold','paper','cream'].forEach(key => { site.theme[key] = val('theme-' + key); });
    const contact = {...state.site.contact};
    ['phone','whatsapp','locationName','address','mapsQuery','mapsUrl','socialHandle','instagram','facebook'].forEach(key => { contact[key] = val(key); });
    return {site,contact};
  }
  async function submitSettings(form) {
    const invalid = [...form.elements].find(el => el.willValidate && !el.checkValidity());
    if (invalid) {
      showSettingsTab(invalid.closest('[data-tab-panel]').dataset.tabPanel);
      invalid.reportValidity();
      return;
    }
    const draft = readSettings(form);
    if (clockMinutes(draft.site.operations.closes) <= clockMinutes(draft.site.operations.opens)) {
      showSettingsTab('admissions');
      formError('Closing time must be after opening time.'); return;
    }
    if (draft.contact.mapsUrl && !mapShareUrl(draft.contact.mapsUrl)) {
      showSettingsTab('location');
      formError('Paste a Google Maps share link, or leave the link blank to use the search.'); return;
    }
    const next = clone(state.site);
    next.site = draft.site;
    next.contact = draft.contact;
    const previous = state.settingsDraft;
    state.settingsDraft = null;
    if (!await saveSite(next,'Website settings saved.',false)) state.settingsDraft = previous || draft;
  }
  async function uploadImage(input) {
    const file = input.files[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      notice('Choose a JPG, PNG or WebP image up to 5 MB.',true); input.value = ''; return;
    }
    const picker = input.closest('.media-picker');
    try {
      const data = await new Promise((resolve,reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(new Error('Could not read the image.'));
        reader.readAsDataURL(file);
      });
      const result = await send('/api/admin/media','POST',{type:file.type,data});
      state.media.push(result.path);
      const select = picker.querySelector('select');
      select.add(new Option(file.name,result.path,true,true));
      const tiles = picker.querySelector('.media-grid');
      tiles.querySelectorAll('.media-tile').forEach(tile => tile.setAttribute('aria-pressed','false'));
      tiles.firstElementChild.insertAdjacentHTML('afterend',mediaTiles([result.path],result.path));
      const image = picker.querySelector('img');
      image.src = assetUrl(result.path);
      image.hidden = false;
      const settings = input.closest('#settings-form');
      if (settings) updateSettingsDraft(settings);
      else dirty = true;
      notice('Image uploaded. Save to publish it.');
    } catch (error) { notice(error.message,true); }
    input.value = '';
  }
  async function performConfirmed(action,id) {
    const next = clone(state.site);
    if (action === 'delete-course') {
      next.courses = next.courses.filter(c => c.id !== id);
      next.site.featuredCourses = next.site.featuredCourses.filter(x => x !== id);
    } else if (action === 'delete-person') {
      next.faculty = next.faculty.filter(p => p.id !== id);
      next.courses.forEach(c => removeTeacher(c,id));
    } else if (action === 'delete-photo') photoItems(next).splice(Number(id),1);
    await saveSite(next,'Item removed.');
  }
  document.addEventListener('click',async event => {
    const el = event.target.closest('[data-action]');
    if (!el || !state.site) return;
    const action = el.dataset.action, id = el.dataset.id || '';
    if (action === 'close') { closeEditor(); return; }
    if (action === 'course-filter') { state.courseFilter = id; pressChip(el); document.querySelector('#course-list').innerHTML = courseRows(); return; }
    if (action === 'app-filter') { state.appFilter = id; pressChip(el); document.querySelector('#application-list').innerHTML = applicationRows(); return; }
    if (action === 'settings-tab') { showSettingsTab(id); return; }
    if (action === 'show-review') { state.courseFilter = 'review'; state.courseSearch = ''; location.hash = 'courses'; return; }
    if (action === 'discard-settings') {
      if (!confirm('Discard your unsaved settings?')) return;
      state.settingsDraft = null;
      render();
      return;
    }
    if (action === 'add-timings') { openTimings(id); return; }
    if (action === 'slide-back' || action === 'slide-next') { await moveSlide(Number(id),action === 'slide-back' ? -1 : 1); return; }
    if (action === 'add-course') openCourse();
    else if (action === 'edit-course') openCourse(id);
    else if (action === 'manage-shifts') openShifts(id);
    else if (action === 'add-person') openPerson();
    else if (action === 'edit-person') openPerson(id);
    else if (action === 'add-photo') openPhoto();
    else if (action === 'edit-photo') openPhoto(id);
    else if (action === 'assign') openAssignment(id);
    else if (['add-substitute','remove-substitute','substitute-up','substitute-down'].includes(action)) {
      const form = el.closest('form');
      const p = readPriority(form);
      const ids = [...p.substitutes];
      const index = Number(id);
      if (action === 'add-substitute') {
        const selected = form.querySelector('[name="add-substitute"]').value;
        if (!selected || selected === p.main || ids.includes(selected)) return;
        ids.push(selected);
      } else if (action === 'remove-substitute') ids.splice(index,1);
      else {
        const target = index + (action === 'substitute-up' ? -1 : 1);
        if (target < 0 || target >= ids.length) return;
        [ids[index],ids[target]] = [ids[target],ids[index]];
      }
      dirty = true;
      refreshPriority(form,ids);
      refreshSlots(form);
      if (action === 'substitute-up' || action === 'substitute-down') {
        const moved = action === 'substitute-up' ? index - 1 : index + 1;
        const row = form.querySelectorAll('.substitute-row')[moved];
        const next = row?.querySelector('[data-action="' + action + '"]:not(:disabled)') || row?.querySelector('button:not(:disabled)');
        (next || form.querySelector('[name="add-substitute"]')).focus();
      } else form.querySelector('[name="add-substitute"]').focus();
    }
    else if (action === 'delete-course') {
      confirmAction('Remove course?','This removes the course and its shifts from the website. Existing applications are retained.','delete-course',id,'Remove course');
    } else if (action === 'delete-person') {
      confirmAction('Remove instructor?','This removes the profile and clears its course and shift assignments.','delete-person',id,'Remove instructor');
    } else if (action === 'delete-photo') {
      confirmAction('Remove slide?','This removes the image from the homepage slideshow.','delete-photo',id,'Remove slide');
    } else if (['approve','reject','pending'].includes(action)) {
      await updateApplication(id,action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'pending');
    } else if (action === 'set-admin-role') await changeAdminRole(id,'admin');
    else if (action === 'set-owner-role') await changeAdminRole(id,'owner');
    else if (action === 'remove-admin') await removeAdmin(id);
    else if (action === 'own-password') changeOwnPassword();
    else if (action === 'allow-request') await changeAdminRole(id,'admin');
    else if (action === 'decline-request') await declineRequest(id);
    else if (action === 'confirm') await performConfirmed(el.dataset.next,id);
    else if (action === 'add-availability') {
      addAvailability(dialog.querySelector('#availability-list'));
    } else if (action === 'remove-availability') {
      el.closest('[data-availability]').remove();
      dirty = true;
    }
  });
  document.addEventListener('click',event => {
    const tile = event.target.closest('[data-media]');
    if (!tile) return;
    const select = tile.closest('.media-picker').querySelector('select');
    select.value = tile.dataset.media;
    select.dispatchEvent(new Event('change',{bubbles:true}));
  });
  document.addEventListener('input',event => {
    if (dialog.contains(event.target)) dirty = true;
    if (event.target.id === 'app-search') {
      state.appSearch = event.target.value;
      document.querySelector('#application-list').innerHTML = applicationRows();
    }
    if (event.target.matches('#course-form [name="name"]')) refreshSlots(event.target.closest('form'));
    if (event.target.id === 'slide-speed') document.querySelector('#slide-speed-value').textContent = event.target.value + ' seconds';
    if (event.target.id === 'course-search') {
      state.courseSearch = event.target.value;
      clearTimeout(courseSearchTimer);
      courseSearchTimer = setTimeout(() => {
        const list = document.querySelector('#course-list');
        if (list && state.view === 'courses') list.innerHTML = courseRows();
      },100);
    }
    const form = event.target.closest('#settings-form');
    if (form) updateSettingsDraft(form);
  });
  document.addEventListener('change',event => {
    const el = event.target;
    if (el.id === 'show-password') { loginForm.password.type = el.checked ? 'text' : 'password'; return; }
    if (el.matches('[data-toggle-course]')) { toggleCourse(el.dataset.toggleCourse,el.checked); return; }
    if (el.matches('[data-toggle-admissions]')) { toggleAdmissions(el.checked); return; }
    if (dialog.contains(el)) dirty = true;
    const slotForm = el.closest('#course-form, #shift-form');
    if (slotForm && ['all-slots','slot-enabled','main-instructor'].includes(el.name)) {
      if (el.name === 'all-slots') slotForm.querySelectorAll('[name="slot-enabled"]').forEach(box => { box.checked = el.checked; });
      if (el.name === 'main-instructor') refreshPriority(slotForm);
      refreshSlots(slotForm);
    }
    if (el.matches('[data-upload]')) { uploadImage(el); return; }
    if (el.matches('[data-media-select]')) {
      const image = el.closest('.media-picker').querySelector('img');
      image.hidden = !el.value;
      if (el.value) image.src = assetUrl(el.value);
      el.closest('.media-picker').querySelectorAll('.media-tile').forEach(tile => tile.setAttribute('aria-pressed',String(tile.dataset.media === el.value)));
    }
    if (el.matches('#assignment-form [name="course"]')) {
      dialog.querySelector('[name="shift"]').innerHTML = assignmentShifts(el.value);
    }
    const form = el.closest('#settings-form');
    if (form) updateSettingsDraft(form);
  });
  document.addEventListener('submit',event => {
    const form = event.target;
    if (!['course-form','shift-form','person-form','photo-form','settings-form','assignment-form','slide-speed-form','admin-access-form','access-password-form','password-form'].includes(form.id)) return;
    event.preventDefault();
    const handlers = {'admin-access-form':inviteAdmin,'access-password-form':submitAccessPassword,'password-form':submitPassword,'course-form':submitCourse,'shift-form':submitShifts,'person-form':submitPerson,
      'photo-form':submitPhoto,'settings-form':submitSettings,'assignment-form':submitAssignment,'slide-speed-form':submitSpeed};
    whileSaving(event.submitter || form.querySelector('[type="submit"]'),() => handlers[form.id](form));
  });
  function submitSpeed(form) {
    const next = clone(state.site);
    next.site.slideshowSeconds = Math.max(3,Math.min(30,Number(formValue(form,'seconds')) || 6));
    return saveSite(next,'Slideshow speed saved.',false);
  }
  // Shows progress on the pressed button and prevents a second press.
  async function whileSaving(control,task) {
    const label = control.innerHTML;
    control.disabled = true;
    control.textContent = 'Saving...';
    try { await task(); }
    finally { control.disabled = false; control.innerHTML = label; }
  }
  dialog.addEventListener('cancel',event => {
    if (event.target !== dialog) return;
    event.preventDefault();
    closeEditor();
  });
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeEditor();
  });
  window.addEventListener('beforeunload',event => {
    if (state.settingsDraft) { event.preventDefault(); event.returnValue = ''; }
  });
  window.addEventListener('hashchange',() => {
    if (location.hash === '#workspace') { workspace.focus(); return; }
    render();
    // Shows requests that arrived after the dashboard was opened.
    if (location.hash === '#admin' && isOwner() && readSession()) loadAdminUsers().then(render).catch(() => {});
  });
  if(authSetupRequired) showPasswordSetup('Reset your admin password');
  else if(linkError) showLogin(linkError);
  else startAdmin();
})();

