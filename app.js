 (async () => {
  'use strict';
  if (window.SP_BOOTSTRAP) await window.SP_BOOTSTRAP;
  // Live content wins over the built-in copy, whichever finished loading first.
  const live = window.SP_LIVE;
  const source = live?.site || window.INSTITUTE_DATA;
  const data = {...source,courses:source.courses.filter(course => course.published !== false)};
  for (const item of live?.enrollment || []) {
    const shift = data.courses.find(course => course.id === item.course)?.shifts.find(s => s.id === item.shift);
    if (shift) shift.enrolled = item.enrolled;
  }
  const site = data.site;
  const schedule = window.SkillPointSchedule;
  const assignments = schedule.resolveAssignments(data);
  const main = document.querySelector('#main');
  const courseDialog = document.querySelector('#course-dialog');
  const admissionDialog = document.querySelector('#admission-dialog');
  const nav = document.querySelector('#primary-nav');
  const paths = {
    'arrow-right':'<path d="M4 12h15M13 6l6 6-6 6"/>',
    'undo':'<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
    'arrow-left':'<path d="M20 12H5m6-6-6 6 6 6"/>',
    'arrow-up-right':'<path d="M7 17 17 7M8 7h9v9"/>',
    'pause':'<path d="M9 5v14M15 5v14"/>',
    'play':'<path d="m8 5 11 7-11 7z"/>',
    'book':'<path d="M3 5.5c3.6-.9 6.5-.3 9 1.8 2.5-2.1 5.4-2.7 9-1.8v13c-3.6-.9-6.5-.3-9 1.8-2.5-2.1-5.4-2.7-9-1.8zM12 7.3v13"/>',
    'layers':'<path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    'users':'<path d="M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 20v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    'teacher':'<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M16 5h5v9h-3"/>',
    'clock':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    'spark':'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2z"/>',
    'calendar':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
    'menu':'<path d="M3 6h18M3 12h18M3 18h18"/>',
    'close':'<path d="m6 6 12 12M18 6 6 18"/>',
    'check':'<path d="m4 12 5 5L20 6"/>',
    'image':'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 16-5-5L5 21"/>',
    'pin':'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
    'phone':'<path d="M7 3h3l1.5 5-2.3 2a15 15 0 0 0 4.8 4.8l2-2.3 5 1.5v3c0 2-1.6 4-4 4C10 20 4 14 3 7c0-2 2-4 4-4z"/>',
    'chat':'<path d="M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.8-5A9 9 0 1 1 21 11z"/><path d="M8 11h8"/>',
    'instagram':'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    'facebook':'<path d="M14 21v-8h3l.5-4H14V7c0-1.2.4-2 2-2h2V2.5a20 20 0 0 0-3-.3c-3.1 0-5 1.9-5 5.2V9H7v4h3v8"/>'
  };
  const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  const ic = name => '<span data-icon="' + name + '">' + icon(name) + '</span>';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const courseTeachers = course => Array.isArray(course.teachers) ? course.teachers : course.teacher ? [course.teacher] : [];
  const shiftTeachers = (shift,course) => schedule.confirmedTeachers(shift,course,data,assignments);
  const allCourseTeachers = course => [...new Set(course.shifts.flatMap(shift => shiftTeachers(shift,course)))];
  const peopleFor = ids => ids.map(id => data.faculty.find(person => person.id === id)).filter(Boolean);
  const teacherNames = ids => peopleFor(ids).map(person => person.name).join(', ') || 'To be announced';
  function shiftInstructorNames(shift,course) {
    const ids = shiftTeachers(shift,course);
    const main = schedule.priority(course).main;
    return peopleFor(ids).map(person => person.name +
      (schedule.usesPriority(course) && person.id !== main ? ' (substitute)' : '')).join(', ') || 'To be announced';
  }
  function clockLabel(value) {
    if (!/^\d{2}:\d{2}$/.test(value || '')) return '';
    const [hour,minute] = value.split(':').map(Number);
    return (hour % 12 || 12) + ':' + String(minute).padStart(2,'0') + (hour < 12 ? ' AM' : ' PM');
  }
  function shiftTime(shift) {
    if (shift.tba) return 'Shift to be announced';
    if (!/^\d{2}:\d{2}$/.test(shift.start || '')) return shift.time || '';
    const [hour,minute] = shift.start.split(':').map(Number);
    const end = (hour * 60 + minute + (site.operations?.classMinutes || 60)) % 1440;
    const endClock = String(Math.floor(end / 60)).padStart(2,'0') + ':' + String(end % 60).padStart(2,'0');
    return clockLabel(shift.start) + ' – ' + clockLabel(endClock);
  }
  const shiftLabel = shift => shiftTime(shift) || (/^Shift\s+\d+$/i.test(shift.name || '') ? 'Shift to be announced' : shift.name) || 'Shift to be announced';
  function operationsInfo() {
    const hours = site.operations;
    if (!hours) return '';
    const items = [
      ['clock','Opening hours',[clockLabel(hours.opens),clockLabel(hours.closes)].filter(Boolean).join(' – ')],
      ['calendar','Weekly schedule',hours.days || (hours.daysPerWeek ? hours.daysPerWeek + ' days a week' : 'Days to be announced')],
      ['book','Class length',hours.classMinutes ? hours.classMinutes + ' minutes per class' : 'To be announced']
    ];
    return '<section class="operations-info" aria-label="Institute hours and class information">' +
      items.map(([symbol,label,value]) => '<div class="operations-item">' + icon(symbol) + '<div><strong>' + esc(label) +
        '</strong><span>' + esc(value) + '</span></div></div>').join('') +
      '<p class="operations-note">Classes run on operating days. Check each course for its available shifts.</p></section>';
  }
  const courseFor = id => data.courses.find(course => course.id === id);
  const totalFor = course => course.shifts.length && course.shifts.every(s => Number.isFinite(s.enrolled)) ? course.shifts.reduce((n, s) => n + s.enrolled, 0) : null;
  const isFull = shift => Number.isFinite(shift.capacity) && Number.isFinite(shift.enrolled) && shift.enrolled >= shift.capacity;
  const allShifts = data.courses.flatMap(course => course.shifts.map(shift => ({course, shift}))).sort(schedule.sortClasses);
  const alphabeticalCourses = [...data.courses].sort(schedule.sortCourses);
  const contact = data.contact;
  const locationLabel = [contact.locationName,contact.address].filter(Boolean).join(', ');
  const webUrl = value => /^https:\/\//i.test(value || '') ? value : '';
  const mapsUrl = webUrl(contact.mapsUrl) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(contact.mapsQuery || locationLabel);
  const phoneUrl = 'tel:' + contact.phone.replace(/[^\d+]/g,'');
  const whatsappUrl = 'https://wa.me/' + contact.whatsapp.replace(/\D/g,'').replace(/^00/,'').replace(/^0/,'92');
  const socialAnchors = [['instagram','Instagram'],['facebook','Facebook']].filter(([key]) => webUrl(contact[key]))
    .map(([key,label]) => [key,label,webUrl(contact[key])]);
  const slides = site.heroSlides;
  const themeProperties = {ink:'--ink',accent:'--accent',gold:'--gold',paper:'--paper',cream:'--cream'};
  Object.entries(themeProperties).forEach(([key,property]) => {
    if (/^#[0-9a-f]{6}$/i.test(site.theme?.[key] || '')) document.documentElement.style.setProperty(property,site.theme[key]);
  });
  document.querySelector('.brand-mark').src = site.logoMark;
  document.querySelector('.brand').setAttribute('aria-label',site.name + ' home');
  document.querySelector('.brand-name').innerHTML = esc(site.brandLead) + ' <span>' + esc(site.brandAccent) + '</span><small>' + esc(site.brandSub) + '</small>';
  document.querySelector('.footer-brand img').src = site.logoFull;
  document.querySelector('.footer-brand img').alt = site.name;
  document.querySelector('.footer-brand').setAttribute('aria-label',site.name + ' home');
  document.querySelector('#footer-text').textContent = site.footerText;
  document.querySelector('#footer-name').textContent = site.name;
  document.querySelector('.header-apply').hidden = !site.admissionsOpen;
  let slideIndex = 0;
  let slideTimer;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let currentRoute = '';
  let serverAvailable = false;
  let serverCheck = Promise.resolve();

  if (location.protocol === 'http:' || location.protocol === 'https:') {
    serverCheck = fetch(window.SP_CONFIG.apiBase+'/api/status',{headers:{apikey:window.SP_CONFIG.publishableKey}}).then(r => r.ok ? r.json() : null)
      .then(status => { serverAvailable = status?.service === 'skill-point-admissions'; })
      .catch(() => { serverAvailable = false; });
  }

  // Only people signed in to the dashboard get a link to it. The dashboard itself always asks the server for permission.
  async function showDashboardLink() {
    let session = null;
    try { session = JSON.parse(localStorage.getItem('sp_session') || 'null'); } catch { }
    const active = Number(localStorage.getItem('sp_last_active'));
    if (!session?.access_token || !active || Date.now() - active > 60 * 60 * 1000) return;
    if (session.expires_at * 1000 > Date.now()) {
      const response = await fetch(window.SP_CONFIG.apiBase + '/api/admin/session',
        {headers:{apikey:window.SP_CONFIG.publishableKey,Authorization:'Bearer ' + session.access_token}}).catch(() => null);
      if (!response?.ok) return;
    }
    const link = document.createElement('a');
    link.className = 'dashboard-link';
    link.href = 'admin.html';
    link.textContent = 'Dashboard';
    nav.append(link);
  }

  const eyebrow = (text, name = 'spark') => '<div class="eyebrow">' + icon(name) + esc(text) + '</div>';
  const heading = (kicker, title, description, link) =>
    '<div class="section-heading"><div>' + eyebrow(kicker) + '<h2>' + esc(title) + '</h2><p>' + esc(description) + '</p></div>' +
    (link ? '<a class="text-link" href="#' + link[0] + '">' + esc(link[1]) + icon('arrow-right') + '</a>' : '') + '</div>';
  const pageHeading = (kicker, title, description) =>
    '<div class="page-heading">' + eyebrow(kicker) + '<h1>' + esc(title) + '</h1><p>' + esc(description) + '</p></div>';

  // Letters stand in for teachers without a photo.
  const monogram = person => '<span class="avatar avatar-letter" aria-hidden="true">' +
    esc((person.name || '').replace(/^(miss|sir|mr|mrs|ms|dr)\.?\s+/i,'').charAt(0).toUpperCase()) + '</span>';
  function courseCard(course) {
    const teachers = peopleFor(allCourseTeachers(course));
    const teacher = teachers[0] || {};
    const instructorLabel = teachers.length === 1 && schedule.usesPriority(course) && teacher.id !== schedule.priority(course).main ?
      'Substitute instructor' : teachers.length > 1 ? 'Instructors' : 'Instructor';
    const total = totalFor(course);
    const shiftText = !course.shifts.length ? 'No shifts available' : course.shifts.some(s => s.tba) ? 'Schedule TBA' :
      course.shifts.length + (course.shifts.length === 1 ? ' shift available' : ' shifts available');
    return '<article class="course-card" data-card="' + esc(course.id) + '">' +
      '<div class="course-image"><img src="' + esc(course.image) + '" alt="" loading="lazy"><span class="category-tag">' + esc(course.category) + '</span></div>' +
      '<div class="course-body"><h3>' + esc(course.name) + '</h3><p>' + esc(course.description) + '</p>' +
      '<div class="course-meta"><span class="meta-item">' + icon('clock') + esc(shiftText) + '</span>' +
      (course.duration ? '<span class="meta-item">' + icon('calendar') + esc(course.duration) + '</span>' : '') +
      (total === null ? '' : '<span class="meta-item">' + icon('users') + total + ' enrolled</span>') + '</div>' +
      '<div class="card-bottom">' + (teacher.image ? '<img class="avatar" src="' + esc(teacher.image) + '" alt="" loading="lazy">' :
        teacher.name ? monogram(teacher) : '<span class="avatar avatar-placeholder">' + icon('teacher') + '</span>') +
      '<div><div class="teacher-label">' + instructorLabel + '</div><div class="teacher-name">' + esc(teacherNames(allCourseTeachers(course))) + '</div></div>' +
      '<button class="round-link" type="button" data-course="' + esc(course.id) + '" aria-label="View ' + esc(course.name) + ' details">' + icon('arrow-right') + '</button></div></div></article>';
  }
  function facultyCard(person) {
    return '<article class="faculty-card">' + (person.image ? '<img src="' + esc(person.image) + '" alt="" loading="lazy">' :
      monogram(person)) + '<div><h3>' + esc(person.name) +
      '</h3><p>' + esc(person.subject) + '</p>' +
      (currentRoute === 'faculty' && person.bio ? '<p>' + esc(person.bio) + '</p>' : '') +
      (data.courses.some(c => allCourseTeachers(c).includes(person.id)) ? '<button class="text-link" type="button" data-teacher="' + esc(person.id) +
        '" aria-label="View courses by ' + esc(person.name) + '">View courses ' + icon('arrow-right') + '</button>' : '') + '</div></article>';
  }
  function home() {
    const show = key => site.sections?.[key] !== false;
    const copy = site.homeCopy || {};
    const confirmedShifts = allShifts.filter(item => !item.shift.tba);
    const totals = data.courses.map(totalFor);
    const stats = confirmedShifts.length ? [
      ['book',data.courses.length,'Available courses'],
      ['calendar',new Set(confirmedShifts.map(item => item.shift.start || item.shift.name)).size || 'TBA','Shifts'],
      ['teacher',data.faculty.length || 'TBA','Instructors'],
      ...(totals.includes(null) ? [] : [['users',totals.reduce((n,v) => n + v,0),'Enrolled students']])
    ] : [
      ['book',data.courses.length,'Available courses'],
      ['layers',new Set(data.courses.map(c => c.category)).size,'Study areas'],
      courseFor('sqa')?.formats?.length ? ['check',courseFor('sqa').formats.length,'SQA testing formats'] :
        ['teacher',data.faculty.length || 'TBA','Instructors'],
      ['phone','WhatsApp','Contact ' + site.shortName]
    ];
    return '<section class="hero"><div class="container hero-inner">' +
      '<div class="hero-copy"><div class="eyebrow"><span class="eyebrow-line"></span>' + esc(site.heroEyebrow) + '</div>' +
      '<h1>' + esc(site.heroTitle) + '<em>' + esc(site.heroHighlight) + '</em></h1>' +
      '<p class="hero-description">' + esc(site.heroDescription) + '</p>' +
      '<div class="button-row"><a class="button button-dark" href="#courses">Explore courses ' + icon('arrow-right') + '</a>' +
      '<a class="button button-link" href="#schedule">View class schedule ' + icon('arrow-up-right') + '</a></div>' +
      '<div class="interests"><p id="interests-label">I want to learn</p><div role="group" aria-labelledby="interests-label">' +
      [...new Set(data.courses.map(c => c.category))].map(name => '<button class="chip" type="button" data-interest="' + esc(name) + '">' + esc(name) + '</button>').join('') +
      '</div></div></div>' +
      '<div class="hero-visual"><div class="hero-photo" id="hero-photo"></div></div></div></section>' +
      '<section class="stats-band" aria-label="Institute at a glance"><div class="container stats-grid">' +
      stats.map(([name,value,label]) => {
        const contents = '<div class="stat-icon">' + icon(name) + '</div><div><div class="stat-value">' +
          esc(value) + '</div><div class="stat-label">' + esc(label) + '</div></div>';
        return name === 'phone' ? '<a class="stat" href="' + esc(whatsappUrl) + '" target="_blank" rel="noopener noreferrer">' + contents + '</a>' :
          '<a class="stat" href="#' + ({calendar:'schedule',teacher:'faculty'}[name] || 'courses') + '">' + contents + '</a>';
      }).join('') + '</div></section>' + (window.SP_SCENE?.html(courseFor,icon('arrow-right')) || '') + labSection() + '<div class="container">' + operationsInfo() + '</div>' +
      (show('featured') ? '<section class="section"><div class="container">' +
      heading('Our programs',copy.featuredTitle || 'Featured courses',copy.featuredDescription || 'Explore popular programs and find the right class for you.',['courses','View all courses']) +
      '<div class="course-grid">' + site.featuredCourses.map(courseFor).filter(Boolean).map(courseCard).join('') + '</div></div></section>' : '') +
      (show('faculty') ? '<section class="section"><div class="container">' +
      heading('Our educators',copy.facultyTitle || 'Meet the faculty',copy.facultyDescription || 'Get to know the instructors who guide your learning.',['faculty','View all faculty']) +
      (data.faculty.length ? '<div class="faculty-grid">' + data.faculty.slice(0,3).map(facultyCard).join('') + '</div>' :
        '<div class="empty-state">Instructor profiles will be added when confirmed.</div>') + '</div></section>' : '') +
      (show('admissionsBanner') && site.admissionsOpen ? '<section class="section"><div class="container"><div class="admission-banner"><div><h2>' + esc(copy.admissionsTitle || 'Ready to get started?') + '</h2>' +
      '<p>' + esc(copy.admissionsDescription || 'Choose a course to submit your admission application.') + '</p></div>' +
      '<button class="button button-accent" data-action="apply">Apply for admission ' + icon('arrow-right') + '</button></div></div></section>' : '') +
      (show('contact') ? '<section class="section"><div class="container">' + heading('Get in touch',copy.contactTitle || 'Contact ' + site.shortName,copy.contactDescription || 'Call, message, or find us on Google Maps.',['contact','Contact details']) +
      contactCards() + '</div></section>' : '');
  }
  // A small web page the visitor edits on the homepage. The preview frame cannot run scripts.
  const labStart = '<style>\n  body { background: #f6f3e9; }\n  h1 { color: #102740; }\n</style>\n\n<h1>Hello, world!</h1>\n<p>This is my first web page.</p>\n';
  const labHeadings = ['I made this!','Welcome to my shop','My name in code'];
  const labColors = [['#102740','#f1cf63'],['#dfb53a','#102740'],['#fffefa','#876600']];
  const labTasks = [['heading','Change the heading'],['colors','Change the colors'],['button','Add a button'],['list','Add a list']];
  const labFind = {heading:/<h1[^>]*>([\s\S]*?)<\/h1>/i,colors:/<style>[\s\S]*?<\/style>/i,button:/<button[\s\S]*?(<\/button>|$)\n?/gi,list:/<ul[\s\S]*?(<\/ul>|$)\n?/gi};
  const labStyle = labStart.match(labFind.colors)[0];
  const lab = {code:labStart,undo:[],turn:{heading:0,colors:0},timer:0,typedAt:0};
  // A task is on when the code shows it, so ticks stay right after undo and typing by hand.
  function labOn(task) {
    const found = lab.code.match(labFind[task]);
    if (!found) return false;
    if (task === 'heading') return lab.code.match(labFind.heading)[1].trim() !== 'Hello, world!';
    return task === 'colors' ? found[0] !== labStyle : true;
  }
  function labSection() {
    const course = courseFor('web-development');
    if (!course) return '';
    return '<section class="lab" aria-labelledby="lab-title"><div class="container lab-inner"><div class="lab-intro">' + eyebrow('Try it now') +
      '<h2 id="lab-title">Build a web page in one minute</h2><p>Tap a task and watch the code type itself. Tap it again to take it back, or edit the code yourself.</p>' +
      '<div class="lab-tasks" role="group" aria-label="Tasks">' + labTasks.map(([id,label]) => '<button type="button" data-lab="' + id + '"><span>' + icon('check') + '</span>' + label + '</button>').join('') + '</div>' +
      '<p class="lab-status" role="status"></p><div class="lab-links">' +
      '<button class="text-link" type="button" data-course="' + esc(course.id) + '">See the ' + esc(course.name) + ' course ' + icon('arrow-right') + '</button></div></div>' +
      '<div class="lab-stage"><div class="lab-window lab-code"><div class="lab-bar"><i></i><i></i><i></i><label for="lab-code">index.html</label><div class="lab-tools"><button type="button" data-lab="undo" aria-label="Undo last change" disabled>' + icon('undo') + 'Undo</button><button type="button" data-lab="reset" aria-label="Reset the page" disabled>Reset</button></div></div>' +
      '<textarea id="lab-code" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea></div>' +
      '<div class="lab-window lab-page"><div class="lab-bar"><i></i><i></i><i></i><span>Your page</span></div>' +
      '<iframe id="lab-page" title="Preview of your web page" sandbox="allow-same-origin" srcdoc="&lt;!doctype html&gt;&lt;body&gt;"></iframe></div></div></div></section>';
  }
  const labBase = '<style>body{margin:0;padding:22px;font:16px/1.5 Manrope,Arial,sans-serif;color:#526174;overflow-wrap:anywhere}h1{font-size:32px;line-height:1.1;letter-spacing:-.04em;margin:0 0 10px}p{margin:0 0 14px}ul{margin:0 0 14px;padding-left:20px}img{max-width:100%}button{margin:0 0 19px;padding:9px 15px;border:2px solid #102740;border-radius:8px;background:#dfb53a;color:#102740;font:inherit;font-weight:700;cursor:pointer;box-shadow:0 5px 0 #102740;transition:transform .22s .09s,box-shadow .22s .09s;-webkit-tap-highlight-color:transparent}button:hover{background:#ecc65a}button:active{transform:translateY(5px);box-shadow:0 0 0 #102740;transition:none}</style>';
  function showLab() {
    const code = document.querySelector('#lab-code');
    if (!code) return;
    if (code.value !== lab.code) code.value = lab.code;
    const page = document.querySelector('#lab-page').contentDocument;
    if (page?.body) page.body.innerHTML = labBase + lab.code;
    const done = labTasks.filter(([id]) => labOn(id)).length;
    document.querySelectorAll('.lab-tasks [data-lab]').forEach(el => { const on = labOn(el.dataset.lab); el.classList.toggle('done',on); el.setAttribute('aria-pressed',on); });
    document.querySelector('[data-lab="undo"]').disabled = !lab.undo.length;
    document.querySelector('[data-lab="reset"]').disabled = lab.code === labStart;
    document.querySelector('.lab-status').textContent = done === labTasks.length ? 'All four done. You just built a web page.' :
      done ? done + ' of ' + labTasks.length + ' tasks done' : '';
  }
  // Replaces one part of the code, a letter at a time.
  function typeLab(start,end,text) {
    clearTimeout(lab.timer);
    const before = lab.code.slice(0,start), after = lab.code.slice(end);
    let shown = motionPreference.matches ? text.length : 0;
    const step = () => {
      shown = Math.min(text.length,shown + (text.length > 40 ? 3 : 1));
      lab.code = before + text.slice(0,shown) + after;
      showLab();
      const code = document.querySelector('#lab-code');
      if (code && shown < text.length) lab.timer = setTimeout(step,28);
      else lab.code = before + text + after;
      if (code && !after.trim()) code.scrollTop = code.scrollHeight;
    };
    step();
  }
  function runLab(task) {
    if (lab.finish) { clearTimeout(lab.timer); lab.finish(); }
    const show = code => { clearTimeout(lab.timer); Object.assign(lab,{code,finish:null,typedAt:0}); showLab(); };
    if (task === 'undo') { if (lab.undo.length) show(lab.undo.pop()); return; }
    if (task === 'reset' && lab.code === labStart) return;
    lab.undo.push(lab.code);
    lab.typedAt = 0;
    if (task === 'reset') return show(labStart);
    const on = labOn(task);
    if (on && (task === 'button' || task === 'list')) return show(lab.code.replace(labFind[task],''));
    const put = (start,end,text) => {
      const final = lab.code.slice(0,start) + text + lab.code.slice(end);
      lab.finish = () => { lab.code = final; lab.finish = null; };
      typeLab(start,end,text);
    };
    const add = text => put(lab.code.length,lab.code.length,(lab.code.endsWith('\n') || !lab.code ? '' : '\n') + text + '\n');
    if (task === 'heading') {
      const text = on ? 'Hello, world!' : labHeadings[lab.turn.heading++ % labHeadings.length];
      const found = labFind.heading.exec(lab.code);
      if (!found) add('<h1>' + text + '</h1>');
      else { const start = found.index + found[0].indexOf('>') + 1; put(start,start + found[1].length,text); }
    } else if (task === 'colors') {
      const [background,heading] = on ? [] : labColors[lab.turn.colors++ % labColors.length];
      const text = on ? labStyle : '<style>\n  body { background: ' + background + '; color: ' + (background === '#102740' ? '#fffefa' : '#102740') + '; }\n  h1 { color: ' + heading + '; }\n</style>';
      const found = labFind.colors.exec(lab.code);
      if (found) put(found.index,found.index + found[0].length,text); else put(0,0,text + '\n');
    } else if (task === 'button') add('<button>Click me</button>');
    else add('<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n  <li>JavaScript</li>\n</ul>');
  }
  function startLab() {
    const page = document.querySelector('#lab-page');
    if (!page) return;
    page.addEventListener('load',showLab);
    showLab();
  }
  function scheduleSlide() {
    clearTimeout(slideTimer);
    if (!document.querySelector('#hero-photo') || slides.length < 2 || document.hidden) return;
    slideTimer = setTimeout(() => {
      slideIndex = (slideIndex + 1) % slides.length;
      updateSlide();
    }, Math.max(3,Math.min(30,Number(site.slideshowSeconds) || 6)) * 1000);
  }
  function updateSlide() {
    const target = document.querySelector('#hero-photo');
    if (!target) return;
    if (!slides.length) {
      target.innerHTML = '<div class="photo-caption"><span class="caption-icon">' + icon('image') + '</span><strong>' + esc(site.shortName) + '</strong></div>';
      return;
    }
    if (!target.querySelector('.slide-image')) {
      target.setAttribute('role','region');
      target.setAttribute('aria-label','Homepage slideshow');
      target.innerHTML = '<img class="slide-image" alt="">' +
        '<div class="photo-caption"><span class="caption-icon">' + icon('users') + '</span><div><strong></strong><small></small></div></div>' +
        (slides.length > 1 ? '<span class="slide-count" aria-hidden="true"></span>' : '');
    }
    const slide = slides[slideIndex];
    const image = target.querySelector('.slide-image');
    if (image.getAttribute('src') !== slide.image) {
      image.src = slide.image;
      image.classList.remove('slide-enter');
      void image.offsetWidth;
      image.classList.add('slide-enter');
    }
    image.alt = slide.alt || '';
    target.querySelector('.photo-caption strong').textContent = slide.title;
    target.querySelector('.photo-caption small').textContent = slide.caption;
    if (target.querySelector('.slide-count')) {
      target.querySelector('.slide-count').textContent = (slideIndex + 1) + ' / ' + slides.length;
    }
    scheduleSlide();
  }
  // One tap instead of opening a list. The hidden input holds the choice for the filter functions.
  function filterChips(id,label,all,options) {
    const chip = (value,text) => '<button type="button" class="chip" data-chip="' + id + '" data-value="' + esc(value) + '" aria-pressed="' + (value === '') + '">' + esc(text) + '</button>';
    return '<div class="chips" role="group" aria-label="' + esc(label) + '"><input type="hidden" id="' + id + '" value="">' + chip('',all) + options.map(o => chip(o,o)).join('') + '</div>';
  }
  function setFilter(id,value) {
    document.querySelector('#' + id).value = value;
    document.querySelectorAll('[data-chip="' + id + '"]').forEach(chip => chip.setAttribute('aria-pressed',String(chip.dataset.value === value)));
  }
  let teacherToShow = '';
  let categoryToShow = '';
  function coursesPage() {
    const categories = [...new Set(data.courses.map(c => c.category))];
    const shifts = [...new Set(allShifts.filter(item => !item.shift.tba).map(item => shiftLabel(item.shift)))];
    const instructors = [...data.faculty].sort((a,b) => a.name.localeCompare(b.name));
    return '<section class="page-area"><div class="container">' + pageHeading('Our programs','Course catalog','Search programs and compare instructors, class shifts, and enrollment.') +
      filterChips('category-filter','Category','All categories',categories) +
      '<div class="filter-bar"><div class="field"><label for="course-search">Search courses</label><input id="course-search" type="search" placeholder="Course or instructor"></div>' +
      '<div class="field"><label for="shift-filter">Shifts</label><select id="shift-filter"><option value="">All shifts</option>' +
      shifts.map(s => '<option>' + esc(s) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="instructor-filter">Instructor</label><select id="instructor-filter"><option value="">All instructors</option>' +
      instructors.map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>').join('') + '</select></div></div>' +
      '<div class="result-bar"><p class="result-count" id="course-count" role="status"></p><button class="text-link" type="button" data-action="clear-filters" hidden>Clear filters</button></div><div class="course-grid" id="course-results"></div></div></section>';
  }
  function filterCourses() {
    const search = document.querySelector('#course-search');
    if (!search) return;
    const query = search.value.trim().toLowerCase();
    const category = document.querySelector('#category-filter').value;
    const shift = document.querySelector('#shift-filter').value;
    const instructor = document.querySelector('#instructor-filter').value;
    const found = alphabeticalCourses.filter(c => (!query || (c.name + ' ' + c.description + ' ' + teacherNames(courseTeachers(c)) + ' ' +
      c.shifts.map(s => teacherNames(shiftTeachers(s,c))).join(' ')).toLowerCase().includes(query)) &&
      (!category || c.category === category) && (!shift || c.shifts.some(s => shiftLabel(s) === shift)) &&
      (!instructor || c.shifts.some(s => (!shift || shiftLabel(s) === shift) && shiftTeachers(s,c).includes(instructor))));
    document.querySelector('#course-count').textContent = found.length + (found.length === 1 ? ' course' : ' courses');
    document.querySelector('[data-action="clear-filters"]').hidden = !(query || category || shift || instructor);
    document.querySelector('#course-results').innerHTML = found.length ? found.map(courseCard).join('') : '<div class="empty-state">No courses match your filters. Try a different search.</div>';
  }
  function schedulePage() {
    const shifts = [...new Set(allShifts.filter(item => !item.shift.tba).map(item => shiftLabel(item.shift)))];
    return '<section class="page-area"><div class="container">' + pageHeading('Shifts','Class schedule','Compare days, instructors, and available places for each shift.') +
      operationsInfo() +
      '<div class="filter-bar"><div class="field"><label for="schedule-course">Course</label><select id="schedule-course"><option value="">All courses</option>' +
      alphabeticalCourses.map(c => '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
      '</div>' + filterChips('schedule-shift','Shifts','All shifts',shifts) +
      '<div class="schedule-list" id="schedule-results"></div></div></section>';
  }
  function filterSchedule() {
    const courseSelect = document.querySelector('#schedule-course');
    if (!courseSelect) return;
    const shift = document.querySelector('#schedule-shift').value;
    const found = allShifts.filter(item => (!courseSelect.value || item.course.id === courseSelect.value) && (!shift || shiftLabel(item.shift) === shift));
    const row = ({course,shift}) =>
      '<article class="schedule-row"><div><small>Course</small><h3>' + esc(course.name) + '</h3></div>' +
      '<div><small>Days</small><span>' +
      (shift.tba ? 'To be announced' : esc(shift.days || 'Days to be announced')) + '</span></div>' +
      '<div><small>Instructors</small><span>' + esc(shiftInstructorNames(shift,course)) + '</span>' +
      (Number.isFinite(shift.enrolled) ? '<small>' + shift.enrolled + (Number.isFinite(shift.capacity) ? ' / ' + shift.capacity : '') + ' enrolled</small>' : '') + '</div>' +
      '<button class="button button-outline" type="button" data-apply-course="' + esc(course.id) + '" data-shift-id="' + esc(shift.id) + '"' +
      (isFull(shift) ? ' disabled>Full' : '>Apply ' + icon('arrow-right')) + '</button></article>';
    // One closed dropdown per class time; it opens by itself when only one time is left.
    const times = [...new Set(found.map(item => shiftLabel(item.shift)))];
    document.querySelector('#schedule-results').innerHTML = times.map(time => {
      const items = found.filter(item => shiftLabel(item.shift) === time);
      const count = new Set(items.map(item => item.course.id)).size;
      return '<details class="schedule-group"' + (times.length === 1 ? ' open' : '') + '><summary><h2>' + esc(time) + '</h2><span>' +
        (courseSelect.value ? esc(items[0].course.name) : count + (count === 1 ? ' course' : ' courses')) + '</span></summary>' +
        items.map(row).join('') + '</details>';
    }).join('') || '<div class="empty-state">No class shifts are available for this selection.</div>';
  }
  function facultyPage() {
    return '<section class="page-area faculty-full"><div class="container">' + pageHeading('Our educators','Faculty','Meet the instructors behind our courses.') +
      (data.faculty.length ? '<div class="faculty-grid">' + data.faculty.map(facultyCard).join('') + '</div>' :
        '<div class="empty-state">Instructor profiles will be added when confirmed.</div>') + '</div></section>';
  }
  function socialLinks() {
    return '<div class="social-links">' + socialAnchors.map(([key,label,url]) =>
      '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + icon(key) + ' ' + label + '</a>').join('') + '</div>';
  }
  function contactCards() {
    return '<div class="contact-grid"><div class="contact-card"><div class="contact-icon">' + icon('phone') + '</div>' +
      '<div><h3>Phone & WhatsApp</h3><a class="contact-number" href="' + esc(phoneUrl) + '">' + esc(contact.phone) + '</a>' +
      '<a class="text-link" href="' + esc(whatsappUrl) + '" target="_blank" rel="noopener noreferrer">' + icon('chat') + ' Message on WhatsApp</a></div></div>' +
      '<div class="contact-card"><div class="contact-icon">' + icon('pin') + '</div><div><h3>Visit us</h3><p>' + esc(locationLabel) + '</p>' +
      '<a class="text-link" href="' + esc(mapsUrl) + '" target="_blank" rel="noopener noreferrer">Find on Google Maps ' + icon('arrow-up-right') + '</a></div></div>' +
      '<div class="contact-card"><div class="contact-icon">' + icon('instagram') + '</div><div><h3>Follow ' + esc(site.shortName) + '</h3><p>' +
      (contact.socialHandle ? '@' + esc(contact.socialHandle.replace(/^@/,'')) : '') + '</p>' + socialLinks() + '</div></div></div>';
  }
  function contactPage() {
    return '<section class="page-area"><div class="container">' + pageHeading('Get in touch','Contact ' + site.shortName,'Reach out for course information or admission support.') +
      operationsInfo() + contactCards() + '<div class="map-panel"><div class="map-pin">' + icon('pin') + '</div><div><h2>Find our location</h2><p>' +
      esc(locationLabel) + '</p><a class="button button-dark" href="' + esc(mapsUrl) + '" target="_blank" rel="noopener noreferrer">Open Google Maps ' +
      icon('arrow-up-right') + '</a><small>' + (contact.mapsUrl ? 'Opens the institute’s map pin.' : 'Searches Google Maps for the provided address.') +
      '</small></div></div></div></section>';
  }
  const pages = {home,courses:coursesPage,schedule:schedulePage,faculty:facultyPage,contact:contactPage};
  function renderRoute() {
    const requested = location.hash.slice(1);
    if (requested === 'main') { main.focus(); return; }
    const route = Object.hasOwn(pages, requested) ? requested : 'home';
    clearTimeout(slideTimer);
    currentRoute = route;
    main.innerHTML = pages[route]();
    document.querySelectorAll('[data-route]').forEach(a => {
      if (a.dataset.route === route) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    document.title = (route === 'home' ? site.name + ' | ' + site.heroTitle + ' ' + site.heroHighlight :
      ({courses:'Course catalog',schedule:'Class schedule',faculty:'Faculty',contact:'Contact'}[route] + ' | ' + site.name));
    nav.classList.remove('open');
    document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');
    document.querySelector('.menu-toggle').setAttribute('aria-label','Open navigation');
    if (route === 'home') { updateSlide(); startLab(); window.SP_SCENE?.start(); }
    if (route === 'courses') {
      if (teacherToShow) document.querySelector('#instructor-filter').value = teacherToShow;
      if (categoryToShow) setFilter('category-filter',categoryToShow);
      teacherToShow = categoryToShow = '';
      filterCourses();
    }
    if (route === 'schedule') filterSchedule();
    window.scrollTo({top:0,behavior:'instant'});
  }
  const closeButton = '<button class="close-button" type="button" data-close aria-label="Close dialog">' + icon('close') + '</button>';
  function openCourse(id) {
    const course = courseFor(id);
    if (!course) return;
    courseDialog.innerHTML = '<img class="dialog-photo" src="' + esc(course.image) + '" alt=""><div class="dialog-content">' +
      '<div class="dialog-top"><div>' + eyebrow(course.category) + '<h2 id="course-dialog-title">' + esc(course.name) + '</h2>' +
      '<p>' + esc(course.duration || 'Course duration TBA') + ' · Instructors ' + esc(teacherNames(allCourseTeachers(course))) + '</p></div>' + closeButton + '</div>' +
      (site.operations?.classMinutes ? '<p>Each class lasts ' + esc(site.operations.classMinutes) + ' minutes.</p>' : '') +
      '<p>' + esc(course.description) + '</p>' + (course.formats?.length ? '<p><strong>Topics</strong> · ' + esc(course.formats.join(', ')) + '</p>' : '') +
      '<h3>Available shifts</h3><div class="shift-list">' +
      (course.shifts.length ? [...course.shifts].sort((a,b) => (schedule.minutes(a.start) ?? Infinity) - (schedule.minutes(b.start) ?? Infinity)).map(s => '<div class="shift-option"><div><strong>' + esc(shiftLabel(s)) + '</strong>' +
        (s.tba ? '<small>Shift details and enrollment are pending confirmation.</small>' :
          '<small>' + esc(s.days || 'Days to be announced') + '</small><small>' + esc(shiftInstructorNames(s,course)) + '</small>' +
          (Number.isFinite(s.enrolled) ? '<small>' + s.enrolled + (Number.isFinite(s.capacity) ? ' of ' + s.capacity : '') + ' enrolled</small>' : '')) +
        '</div><button class="button button-dark" type="button" data-apply-course="' +
        esc(course.id) + '" data-shift-id="' + esc(s.id) + '"' + (isFull(s) ? ' disabled>Full' : !site.admissionsOpen ? ' disabled>Closed' : '>Apply ' + icon('arrow-right')) + '</button></div>').join('') :
        '<p>No shifts are currently available.</p>') +
      '</div></div>';
    courseDialog.showModal();
  }
  function shiftOptions(courseId, selected) {
    const course = courseFor(courseId);
    if (course && !course.shifts.length) return '<option value="">No shifts available</option>';
    if (course?.shifts.length === 1 && course.shifts[0].tba) {
      return '<option value="' + esc(course.shifts[0].id) + '" selected>To be announced</option>';
    }
    return '<option value="">Select a shift</option>' + (course ? [...course.shifts].sort((a,b) => (schedule.minutes(a.start) ?? Infinity) - (schedule.minutes(b.start) ?? Infinity)).map(s =>
      '<option value="' + esc(s.id) + '"' + (s.id === selected ? ' selected' : '') + (isFull(s) ? ' disabled' : '') + '>' +
      esc([shiftLabel(s),s.days].filter(Boolean).join(' · ')) + '</option>').join('') : '');
  }
  function updateShiftPreference(courseId) {
    const field = admissionDialog.querySelector('#preferred-shift-field');
    if (field) field.hidden = !courseFor(courseId)?.shifts.some(s => s.tba);
  }
  // Kept while the page is open, so closing the form by accident loses nothing.
  const applicant = {name:'',email:'',phone:''};
  queueMicrotask(() => Object.assign(applicant,readProfile()));
  function openAdmission(courseId = '', shiftId = '') {
    if (!site.admissionsOpen) return;
    if (courseDialog.open) courseDialog.close();
    admissionDialog.innerHTML = '<div class="dialog-content"><div class="dialog-top"><div>' + eyebrow('Admissions') +
      '<h2 id="admission-title">Apply for admission</h2><p>Choose your class and share your contact details.</p></div>' + closeButton + '</div>' +
      '<form id="admission-form"><div class="form-grid">' +
      '<div class="field full"><label for="app-name">Full name</label><input id="app-name" name="name" autocomplete="name" maxlength="100" value="' + esc(applicant.name) + '" required></div>' +
      '<div class="field"><label for="app-email">Email address</label><input id="app-email" name="email" type="email" autocomplete="email" maxlength="160" value="' + esc(applicant.email) + '" required></div>' +
      '<div class="field"><label for="app-phone">Student WhatsApp number</label><input id="app-phone" name="phone" type="tel" autocomplete="tel" maxlength="40" value="' + esc(applicant.phone) + '" required></div>' +
      '<div class="field full"><label for="app-course">Course</label><select id="app-course" name="course" required><option value="">Select a course</option>' +
      alphabeticalCourses.map(c => '<option value="' + esc(c.id) + '"' + (c.id === courseId ? ' selected' : '') + (!c.shifts.length ? ' disabled' : '') + '>' + esc(c.name + (!c.shifts.length ? ' · No shifts available' : '')) + '</option>').join('') + '</select></div>' +
      '<div class="field full"><label for="app-shift">Shift</label><select id="app-shift" name="shift" required>' + shiftOptions(courseId,shiftId) + '</select></div>' +
      '<div class="field full" id="preferred-shift-field" hidden><label for="preferred-shift">Preferred shift (optional)</label>' +
      '<select id="preferred-shift" name="preferredShift"><option value="">No preference</option><option>Morning</option><option>Evening</option></select></div>' +
      '<div class="field full"><label class="consent"><input type="checkbox" name="consent" required> I agree to share these details with the institute for my application.</label></div></div>' +
      '<p class="form-note">After submitting, WhatsApp opens with your message ready. Press send there to share it with us.</p><p class="form-error" role="alert"></p>' +
      '<button class="button button-dark" type="submit">Submit application ' + icon('arrow-right') + '</button></form></div>';
    admissionDialog.showModal();
    updateShiftPreference(courseId);
    serverCheck.then(() => {
      const note = admissionDialog.querySelector('.form-note');
      if (note && !serverAvailable) note.textContent = 'Preview mode: the form is saved on this device. Share the prepared WhatsApp message to reach the institute.';
    });
  }
  function admissionMessage(draft) {
    return [
      'Hello Skill Point Institute, I would like to apply for admission.',
      'Name: ' + draft.name,
      'Course: ' + draft.course,
      'Shift: ' + draft.time,
      draft.days ? 'Days: ' + draft.days : '',
      draft.preferred ? 'Preferred shift: ' + draft.preferred : '',
      'Application reference: ' + draft.reference
    ].filter(Boolean).join('\n');
  }
  const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  // Phones open the WhatsApp app, computers open WhatsApp Web. WhatsApp always leaves the final send to the person.
  function whatsappChat(message) {
    const number = whatsappUrl.split('/').pop();
    return isPhone ? whatsappUrl + '?text=' + encodeURIComponent(message) :
      'https://web.whatsapp.com/send?phone=' + number + '&text=' + encodeURIComponent(message);
  }
  async function submitAdmission(form) {
    const values = Object.fromEntries(new FormData(form));
    const course = courseFor(values.course);
    const shift = course?.shifts.find(s => s.id === values.shift);
    const error = form.querySelector('.form-error');
    if (!course || !shift || isFull(shift)) {
      error.textContent = 'Please select an available course and shift.';
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Submitting…';
    error.textContent = '';
    // Opened during the click so that the browser does not block it. Phones switch to the app from this page instead.
    const chatTab = isPhone ? null : window.open('about:blank','_blank');
    if (chatTab) { chatTab.opener = null; chatTab.document.title = 'Opening WhatsApp'; chatTab.document.body.textContent = 'Opening WhatsApp...'; }
    try {
      await serverCheck;
      let reference;
      if (serverAvailable) {
        const response = await fetch(window.SP_CONFIG.apiBase+'/api/applications',{method:'POST',headers:{'Content-Type':'application/json','apikey':window.SP_CONFIG.publishableKey},body:JSON.stringify(values)});
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Unable to submit your application. Please try again.');
        reference = result.reference;
      } else {
        reference = 'LOCAL-' + Date.now().toString(36).toUpperCase();
        const stored = JSON.parse(localStorage.getItem('skill-point-applications') || localStorage.getItem('northstar-applications') || '[]');
        stored.push({...values,reference,submittedAt:new Date().toISOString(),status:'pending'});
        localStorage.setItem('skill-point-applications',JSON.stringify(stored));
      }
      Object.assign(applicant,readProfile());
      const chat = whatsappChat(admissionMessage({name:values.name.trim(),course:course.name,time:shiftLabel(shift),days:shift.days || '',
        preferred:values.preferredShift || '',reference}));
      admissionDialog.innerHTML = '<div class="dialog-content"><div class="dialog-top"><div></div>' + closeButton + '</div>' +
        '<div class="success-box"><span class="caption-icon">' + icon('check') + '</span><h2 id="admission-title">Application ' +
        (serverAvailable ? 'submitted' : 'saved locally') + '</h2><p>' + esc(course.name) + ' · ' + esc(shiftLabel(shift)) +
        '</p><p>Reference: <strong>' + esc(reference) + '</strong></p><p>' +
        (serverAvailable ? 'The institute can now review your application.' : 'Send the WhatsApp message to share your application with the institute.') +
        '</p><p>Press send in WhatsApp to share your message. If WhatsApp did not open, use this button.</p><a class="button button-dark" href="' + esc(chat) + '" target="_blank" rel="noopener noreferrer">Open WhatsApp ' + icon('arrow-up-right') + '</a></div></div>';
      (chatTab || window).location.href = chat;
    } catch (err) {
      if (chatTab) chatTab.close();
      error.textContent = err.message || 'Unable to submit your application. Please try again.';
      submit.disabled = false;
      submit.innerHTML = 'Submit application ' + icon('arrow-right');
    }
  }

  // --- Sign in, required once on each device, with a name and email or with Google. People invited by the Owner
  // are then asked for their password. Student details stay on the device and fill the admission form.
  const signinDialog = document.querySelector('#signin-dialog');
  const PROFILE_KEY = 'sp_student';
  function readProfile() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch { }
    return {name:String(p?.name || ''),email:String(p?.email || ''),phone:String(p?.phone || ''),team:Boolean(p?.team)};
  }
  function saveProfile(profile) {
    localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
    Object.assign(applicant,profile);
    showSigninLink();
    signinDialog.close();
  }
  function showSigninLink() {
    nav.querySelector('.signin-link')?.remove();
    if (nav.querySelector('.dashboard-link')) return;
    const p = readProfile(), name = p.team ? '' : p.name.trim().split(/\s+/)[0];
    nav.insertAdjacentHTML('beforeend','<button class="signin-link" type="button" data-action="signin">' + esc(name ? 'Hi, ' + name.slice(0,14) : 'Sign in') + '</button>');
  }
  const GOOGLE_LOGO = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const signinInput = (label,attributes) => '<div class="field"><label for="signin-' + attributes.name + '">' + label + '</label><input id="signin-' + attributes.name + '" ' +
    Object.entries(attributes).map(([key,value]) => key + '="' + esc(value) + '"').join(' ') + '></div>';
  function openSignin(step = 'start',email = '',name = '') {
    const p = readProfile(), known = Boolean(p.email);
    const submit = label => '<p class="form-error" role="alert"></p><p class="signin-done" role="status"></p><button class="button button-dark" type="submit">' + label + ' ' + icon('arrow-right') + '</button>';
    const back = '<button class="text-link" type="button" data-action="signin-back">Use a different email</button>';
    const [title,note,fields] = {
      start:['Sign in','Welcome to Skill Point Institute.',
        signinInput('Full name',{name:'name',autocomplete:'name',maxlength:100,required:''}) +
        signinInput('Email address',{name:'email',type:'email',autocomplete:'email',maxlength:160,required:''}) + submit('Continue') +
        '<div class="signin-or">or</div><button class="google-button" type="button" data-action="google">' + GOOGLE_LOGO + ' Continue with Google</button>'],
      student:['Your details','These fill your admission form for you. They stay on this device until you apply.',
        signinInput('Full name',{name:'name',autocomplete:'name',maxlength:100,value:p.name,required:''}) +
        signinInput('WhatsApp number (optional)',{name:'phone',type:'tel',autocomplete:'tel',maxlength:40,value:p.phone}) + submit('Save details') +
        '<button class="text-link" type="button" data-action="forget-me">Sign out of this device</button>'],
      team:['Welcome back','Enter your password to see your dashboard.',
        signinInput('Password',{name:'password',type:'password',autocomplete:'current-password',maxlength:200,required:''}) + submit('Sign in') +
        '<button class="text-link" type="button" data-action="signin-link">Email me a sign-in link instead</button>' + back]
    }[step];
    signinDialog.innerHTML = '<div class="dialog-content"><div class="dialog-top"><div><h2 id="signin-title">' + title + '</h2>' + (email ? '<p>' + esc(email) + '</p>' : '') + '</div>' +
      (known ? closeButton : '') + '</div><form id="signin-form" data-step="' + step + '" data-email="' + esc(email) + '" data-name="' + esc(name) + '"><p class="signin-note">' + note + '</p>' + fields + '</form></div>';
    if (!signinDialog.open) signinDialog.showModal();
    signinDialog.querySelector('input').focus();
  }
  async function signinPost(url,body) {
    const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',apikey:window.SP_CONFIG.publishableKey},body:JSON.stringify(body)})
      .catch(() => { throw new Error('Could not reach the server. Check your internet connection.'); });
    return {status:response.status,ok:response.ok,data:await response.json().catch(() => ({}))};
  }
  function saveSession(s) {
    localStorage.setItem('sp_last_active',String(Date.now()));
    localStorage.setItem('sp_session',JSON.stringify({access_token:s.access_token,refresh_token:s.refresh_token || '',
      expires_at:Number(s.expires_at) || Math.floor(Date.now() / 1000) + (Number(s.expires_in) || 3600)}));
  }
  const signinError = message => { const el = signinDialog.querySelector('.form-error'); if (el) el.textContent = message; };
  async function startGoogle(button) {
    const {supabaseUrl,publishableKey} = window.SP_CONFIG;
    button.disabled = true;
    signinError('');
    const settings = await fetch(supabaseUrl + '/auth/v1/settings',{headers:{apikey:publishableKey}}).then(r => r.json()).catch(() => null);
    if (!settings?.external?.google) {
      signinError(settings ? 'Google sign-in is not ready yet. Please use your name and email.' : 'Could not reach the server. Check your internet connection.');
      button.disabled = false;
      return;
    }
    sessionStorage.setItem('sp_google','1');
    location.href = supabaseUrl + '/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=' + encodeURIComponent(location.origin + location.pathname);
  }
  // Google sends people back with the sign-in in the address. It counts only if this tab asked for it.
  async function finishGoogle(params) {
    const token = params.get('access_token');
    if (!token) return 'Google sign-in was not completed. Please try again.';
    const {supabaseUrl,publishableKey} = window.SP_CONFIG;
    const user = await fetch(supabaseUrl + '/auth/v1/user',{headers:{apikey:publishableKey,Authorization:'Bearer ' + token}}).then(r => r.ok ? r.json() : null).catch(() => null);
    if (!user?.email) return 'Google sign-in was not completed. Please try again.';
    saveSession(Object.fromEntries(params));
    await showDashboardLink();
    const team = Boolean(nav.querySelector('.dashboard-link'));
    // Students need no dashboard session; their name and email are enough.
    if (!team) ['sp_session','sp_last_active'].forEach(key => localStorage.removeItem(key));
    saveProfile({...readProfile(),name:String(user.user_metadata?.full_name || user.user_metadata?.name || ''),email:user.email,team});
    return '';
  }
  async function submitSignin(form) {
    const {supabaseUrl,apiBase} = window.SP_CONFIG, {step} = form.dataset;
    const button = form.querySelector('[type="submit"]'), error = form.querySelector('.form-error');
    if (form.elements.name && form.elements.name.value.trim().length < 2) { error.textContent = 'Please enter your name.'; return; }
    if (step === 'student') {
      const name = form.elements.name.value.trim();
      saveProfile({name,email:form.dataset.email,phone:form.elements.phone.value.trim()});
      return;
    }
    button.disabled = true;
    error.textContent = '';
    try {
      if (step === 'start') {
        const name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
        // If the server cannot answer, the visitor still gets in as a student.
        const check = await signinPost(apiBase + '/api/access/check',{email}).catch(() => null);
        if (check?.data.team) openSignin('team',email,name);
        else saveProfile({name,email,phone:''});
        return;
      }
      const email = form.dataset.email, login = {email,password:form.elements.password.value};
      // The person's own password first, then the website password: the same order as the dashboard.
      let result = await signinPost(supabaseUrl + '/auth/v1/token?grant_type=password',login);
      if (result.status === 400) result = await signinPost(apiBase + '/api/access/login',login);
      if (!result.ok) throw new Error(result.data.error || result.data.msg || 'Could not sign in. Please try again.');
      saveSession(result.data);
      await showDashboardLink();
      saveProfile({...readProfile(),name:form.dataset.name || readProfile().name,email,team:true});
    } catch (e) { error.textContent = e.message; }
    finally { button.disabled = false; }
  }
  async function emailSigninLink(button) {
    const form = button.form, error = form.querySelector('.form-error'), done = form.querySelector('.signin-done');
    button.disabled = true;
    error.textContent = done.textContent = '';
    try {
      const result = await signinPost(window.SP_CONFIG.supabaseUrl + '/auth/v1/otp?redirect_to=' + encodeURIComponent(new URL('admin.html',location.href).href),{email:form.dataset.email,create_user:false});
      if (!result.ok) throw new Error(result.data.msg || 'The email could not be sent. Please try again in a minute.');
      done.textContent = 'Check your email and open the link. It takes you to your dashboard.';
    } catch (e) { error.textContent = e.message; button.disabled = false; }
  }
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  document.querySelector('#footer-contact').innerHTML =
    '<a href="' + esc(phoneUrl) + '">' + icon('phone') + ' ' + esc(contact.phone) + '</a>' +
    '<a href="' + esc(mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + icon('pin') + ' ' + esc(locationLabel) + '</a>' +
    '<a href="' + esc(whatsappUrl) + '" target="_blank" rel="noopener noreferrer">' + icon('chat') + ' WhatsApp</a>' +
    socialAnchors.map(([key,label,url]) => '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + icon(key) + ' ' + label + '</a>').join('');
  document.querySelector('#year').textContent = new Date().getFullYear();
  document.addEventListener('click', event => {
    const el = event.target.closest('button,a');
    if (!el) {
      const card = event.target.closest('.course-card');
      if (card && !String(getSelection())) openCourse(card.dataset.card);
      return;
    }
    if (el.hasAttribute('data-close')) { el.closest('dialog')?.close(); return; }
    if (el.dataset.action === 'menu') {
      const open = nav.classList.toggle('open');
      el.setAttribute('aria-expanded',String(open));
      el.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
    } else if (el.dataset.action === 'apply') openAdmission();
    else if (el.dataset.action === 'signin') { const p = readProfile(); openSignin(p.team ? 'team' : p.email ? 'student' : 'start',p.email); }
    else if (el.dataset.action === 'google') startGoogle(el);
    else if (el.dataset.action === 'signin-back') openSignin();
    else if (el.dataset.action === 'signin-link') emailSigninLink(el);
    else if (el.dataset.action === 'forget-me') {
      localStorage.removeItem(PROFILE_KEY);
      Object.assign(applicant,readProfile());
      showSigninLink();
      openSignin();
    }
    else if (el.dataset.action === 'clear-filters') {
      ['course-search','shift-filter','instructor-filter'].forEach(id => { document.querySelector('#' + id).value = ''; });
      setFilter('category-filter','');
      filterCourses();
      document.querySelector('#course-search').focus();
    } else if (el.dataset.chip) {
      setFilter(el.dataset.chip,el.dataset.value);
      if (el.dataset.chip === 'category-filter') filterCourses(); else filterSchedule();
    } else if (el.dataset.teacher) { teacherToShow = el.dataset.teacher; location.hash = 'courses'; }
    else if (el.dataset.interest) { categoryToShow = el.dataset.interest; location.hash = 'courses'; }
    else if (el.dataset.lab) runLab(el.dataset.lab);
    else if (el.dataset.course) openCourse(el.dataset.course);
    else if (el.dataset.applyCourse) openAdmission(el.dataset.applyCourse,el.dataset.shiftId);
    else if (el.matches('[data-route]')) {
      nav.classList.remove('open');
      const toggle = document.querySelector('.menu-toggle');
      toggle.setAttribute('aria-expanded','false');
      toggle.setAttribute('aria-label','Open navigation');
    }
  });
  let courseSearchTimer;
  document.addEventListener('input', event => {
    if (event.target.closest('#admission-form') && Object.hasOwn(applicant,event.target.name)) applicant[event.target.name] = event.target.value;
    if (event.target.id === 'lab-code') {
      // One undo step for each burst of typing.
      if (Date.now() - lab.typedAt > 1000) lab.undo.push(lab.code);
      clearTimeout(lab.timer);
      Object.assign(lab,{code:event.target.value,finish:null,typedAt:Date.now()});
      showLab();
    }
    if (event.target.id === 'course-search') {
      clearTimeout(courseSearchTimer);
      courseSearchTimer = setTimeout(filterCourses,100);
    }
  });
  document.addEventListener('change', event => {
    if (['shift-filter','instructor-filter'].includes(event.target.id)) filterCourses();
    if (event.target.id === 'schedule-course') filterSchedule();
    if (event.target.id === 'app-course') {
      document.querySelector('#app-shift').innerHTML = shiftOptions(event.target.value,'');
      updateShiftPreference(event.target.value);
    }
  });
  document.addEventListener('submit', event => {
    if (event.target.id === 'admission-form') { event.preventDefault(); submitAdmission(event.target); }
    if (event.target.id === 'signin-form') { event.preventDefault(); submitSignin(event.target); }
  });
  // Signing in is required, so the Escape key does not get past it.
  signinDialog.addEventListener('cancel',event => { if (!readProfile().email) event.preventDefault(); });
  signinDialog.addEventListener('close',() => { if (!readProfile().email && !nav.querySelector('.dashboard-link')) openSignin(); });
  [courseDialog,admissionDialog].forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
  window.addEventListener('hashchange',renderRoute);
  document.addEventListener('visibilitychange',scheduleSlide);
  document.body.classList.toggle('admissions-closed',!site.admissionsOpen);
  document.body.insertAdjacentHTML('beforeend','<a class="chat-button" href="' + esc(whatsappUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp">' +
    icon('chat') + '<span>WhatsApp</span></a>');
  const returned = new URLSearchParams(location.hash.slice(1));
  const fromGoogle = (returned.has('access_token') || returned.has('error')) && sessionStorage.getItem('sp_google');
  sessionStorage.removeItem('sp_google');
  if (fromGoogle) history.replaceState(null,'',location.pathname);
  renderRoute();
  showSigninLink();
  (fromGoogle ? finishGoogle(returned) : showDashboardLink()).then(problem => {
    showSigninLink();
    if (nav.querySelector('.dashboard-link') || readProfile().email) return;
    document.querySelector('dialog[open]')?.close();
    openSignin();
    if (problem) signinError(problem);
  });
})();

