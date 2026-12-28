// Homepage scroll scene: five classes finish one web page as the visitor scrolls. The shop and its prices are made up.
(() => {
  'use strict';
  // Course id, title, sentence, code that types itself.
  const steps = [
    ['english','English Language','The words come first. A customer should read the page once and know what to do.',
      'Spelling  corrected\nGrammar   corrected\nMeaning   clear'],
    ['graphic','Graphic Designing','Now it has a colour, a wheel, and a name you can read from across 60 Feet Road.',
      'paint   #c8321f\ntyre    #1e1b19\nchrome  #f1efea\nname    15% of the page width'],
    ['web-development','Web Development','The poster becomes a page, with a menu, prices, and a button that does something.',
      '<header>\n  <h1>Bring it before noon</h1>\n  <a href="/book">Book a repair</a>\n</header>\n<table id="prices">…</table>'],
    ['accounting','Computerized Accounting','Real numbers replace “ask at shop”, and the total is worked out, not guessed.',
      'B2  Oil change            900\nB3  Brake shoes           650\nB4  Chain and sprocket  3,200\nB5  =SUM(B2:B4)         4,750'],
    ['sqa','Software Quality Assurance','Somebody tries it on a small phone and finds the button nobody could read.',
      'Test      book from a small phone\nExpected  whole button on screen\nFound     cut off on the right\nFix       width: 100%\nRetest    pass']
  ];
  const windows = [[0,.2],[.2,.4],[.4,.61],[.61,.8],[.8,1]];
  const clamp = v => Math.min(1,Math.max(0,v));
  const range = (v,a,b) => clamp((v - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t), settle = t => 1 - (1 - t) ** 3;
  const spokes = Array.from({length:36},(_,i) => {
    const a = i * Math.PI / 18, o = a + (i % 2 ? .42 : -.42);
    return 'M' + [14 * Math.cos(a),14 * Math.sin(a)].map(n => n.toFixed(2)).join(' ') + 'L' + [70 * Math.cos(o),70 * Math.sin(o)].map(n => n.toFixed(2)).join(' ');
  }).join('');
  const wheel = '<svg viewBox="-100 -100 200 200"><g class="sc-wheel" fill="none"><circle r="86" stroke="#1e1b19" stroke-width="22"/><circle r="97.5" stroke="#1e1b19" stroke-width="4" stroke-dasharray="7 3.2"/>' +
    '<circle r="72" stroke="#f1efea" stroke-width="4"/><path d="' + spokes + '" stroke="#f1efea" stroke-width=".9"/><circle r="30" stroke="#1e1b19" stroke-width="7" stroke-dasharray="9 2.8"/><circle r="15" fill="#f1efea"/><circle r="5" fill="#1e1b19"/></g></svg>';
  const fix = (tag,wrong,right) => '<' + tag + ' class="sc-fix"><span><del>' + wrong + '</del></span><ins>' + right + '</ins></' + tag + '>';
  const row = (name,price) => '<div><span>' + name + '</span><i><span class="sc-ask">Ask at shop</span><span class="sc-num">' + price + '</span></i></div>';

  // hasCourse(id): only published courses get a button.
  function html(hasCourse,arrow) {
    const code = text => text.replace(/&/g,'&amp;').replace(/</g,'&lt;');
    return '<section class="sc" aria-labelledby="sc-title"><div class="container sc-intro"><h2 id="sc-title">Watch five classes finish one web page</h2>' +
      '<p>A made-up repair shop wrote this page on its own. Keep scrolling and see what our courses do to it.</p></div>' +
      '<div class="sc-stage"><div class="sc-pin"><div class="container sc-in"><div class="sc-notes">' +
      steps.map(([id,title,text,typed]) => '<article class="sc-note"><h3>' + title + '</h3><p>' + text + '</p><pre aria-hidden="true">' + code(typed) + '</pre>' +
        (hasCourse(id) ? '<button class="text-link" type="button" data-course="' + id + '">See this course ' + arrow + '</button>' : '') + '</article>').join('') +
      '</div><div class="sc-win" aria-hidden="true"><div class="sc-bar"><span>rafiq-works.example</span><b class="sc-by"></b></div><div class="sc-page">' +
      '<div class="sc-layer sc-raw">' + fix('h4','Rafiq motor cycle work\'s','Rafiq Motorcycle Works') + fix('p','We are doing repairing of all bikes','We repair every motorcycle') +
      fix('p','Come fast your bike will ready in same day','Bring it before noon, ride it home the same day') + '</div>' +
      '<div class="sc-layer sc-poster">' + wheel + '<b>Rafiq<br>Motorcycle<br>Works</b><p>Bring it before noon, ride it home the same day</p></div>' +
      '<div class="sc-layer sc-site"><div class="sc-nav"><span>Rafiq Motorcycle Works</span><span><span>Repairs</span><span>Prices</span><span>Book</span></span></div>' +
      '<div class="sc-lead">' + wheel + '<strong>Bring it before noon</strong><span class="sc-book">Book a repair</span></div>' +
      '<div class="sc-bill">' + row('Oil change','900') + row('Brake shoes','650') + row('Chain and sprocket','3,200') + '<div><span>Total in rupees</span><i class="sc-total"></i></div></div></div>' +
      '<div class="sc-scan"></div></div></div>' +
      '<div class="sc-phone" aria-hidden="true">' + wheel + '<strong>Bring it before noon</strong><span>Book a repair</span></div></div></div></div></section>';
  }

  function start() {
    const root = document.querySelector('.sc');
    if (!root) return;
    const one = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
    const stage = one('.sc-stage'), pin = one('.sc-pin'), poster = one('.sc-poster'), site = one('.sc-site'), scan = one('.sc-scan');
    const phone = one('.sc-phone'), tap = one('.sc-phone>span'), total = one('.sc-total'), by = one('.sc-by');
    const notes = all('.sc-note'), fixes = all('.sc-fix'), asks = all('.sc-ask'), nums = all('.sc-num'), wheels = all('.sc-wheel'), rows = all('.sc-bill>div');
    const codes = notes.map(note => note.querySelector('pre'));
    const calm = matchMedia('(prefers-reduced-motion:reduce)');
    const wipe = (el,k) => { el.style.clipPath = 'inset(0 0 ' + (1 - k) * 100 + '% 0)'; el.style.visibility = k ? 'visible' : 'hidden'; };
    const work = (p,i) => { const [a,b] = windows[i]; return range(p,a + (b - a) * .1,a + (b - a) * .74); };
    function draw(p) {
      // The WhatsApp button would sit on the page's total, so it steps aside while the scene plays.
      stage.classList.toggle('sc-on',p > 0 && p < 1);
      const now = steps[Math.max(0,windows.findIndex(([,b]) => p < b || b === 1))][1];
      if (by.textContent !== now) by.textContent = now;
      notes.forEach((note,i) => {
        const [a,b] = windows[i], w = b - a;
        const shown = (i ? range(p,a,a + w * .1) : 1) * (i < 4 ? 1 - range(p,b - w * .08,b) : 1);
        note.style.opacity = shown;
        note.style.setProperty('--in',i ? settle(range(p,a,a + w * .14)) : 1);
        note.style.visibility = shown ? 'visible' : 'hidden';
        const text = steps[i][3].slice(0,Math.round(steps[i][3].length * range(p,a + w * .08,a + w * .7)));
        if (codes[i].textContent !== text) codes[i].textContent = text;
      });
      fixes.forEach((el,i) => el.style.setProperty('--k',range(work(p,0),i / fixes.length,(i + 1) / fixes.length)));
      const paint = smooth(work(p,1)), build = smooth(work(p,2));
      wipe(poster,build < 1 ? paint : 0); wipe(site,build);
      const line = paint > 0 && paint < 1 ? paint : build > 0 && build < 1 ? build : 0;
      scan.style.opacity = line ? 1 : 0; scan.style.top = line * 100 + '%';
      const bill = work(p,3) * 4;
      nums.forEach((el,i) => { el.style.opacity = range(bill,i + .3,i + .5); asks[i].style.opacity = 1 - range(bill,i + .05,i + .25); });
      // The total grows with every price, so the adding up is visible.
      const sum = [900,650,3200].reduce((n,price,i) => n + price * settle(range(bill,i + .3,i + .9)),0);
      total.textContent = sum ? Math.round(sum).toLocaleString('en-US') : '';
      const counting = p > windows[3][0] + .012 && p < windows[4][0];
      site.classList.toggle('sc-counting',counting);
      rows.forEach((el,i) => { el.classList.toggle('sc-now',counting && Math.min(3,Math.floor(bill)) === i); el.classList.toggle('sc-done',counting && bill >= i + .3); });
      const test = work(p,4), arrive = settle(range(test,0,.3)), fixed = smooth(range(test,.66,.86));
      phone.style.opacity = arrive ? 1 : 0;
      phone.style.transform = 'translate3d(0,' + (1 - arrive) * 110 + '%,0)';
      tap.style.transform = 'translateX(' + (1 - fixed) * 46 + '%)';
      tap.style.outlineColor = test > .4 && test < .98 ? (fixed < 1 ? '#ffd84a' : '#7fd6a0') : 'transparent';
      wheels.forEach(el => el.setAttribute('transform','rotate(' + (p * 300).toFixed(2) + ')'));
    }
    let current = -1;
    (function loop() {
      if (!root.isConnected) return; // another page opened
      const top = parseFloat(getComputedStyle(pin).top) || 0, box = stage.getBoundingClientRect();
      const target = clamp((top - box.top) / (box.height - pin.offsetHeight));
      const next = current < 0 || calm.matches || Math.abs(target - current) < .0002 ? target : current + (target - current) * .14;
      if (next !== current) draw(current = next);
      requestAnimationFrame(loop);
    })();
  }
  window.SP_SCENE = {html,start};
})();
