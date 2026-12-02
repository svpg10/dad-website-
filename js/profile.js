/* Profile page: running head, career line, client notes, contents overlay and the console. */
(() => {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => document.querySelector('.curtain')?.remove(), 1300);
  const ptr = { x: -1, y: -1, sx: -1, sy: -1, live: false };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.live = e.pointerType !== 'touch'; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.live = false; });

  /* ---------- running head, progress, reveal ---------- */
  const head = document.querySelector('.head .now'), prog = document.querySelector('.progress');
  const chapters = [...document.querySelectorAll('[data-title]')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in', 'seen');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.rv, .row').forEach(el => io.observe(el));

  /* ---------- the path: a packet travels down the line as you read ---------- */
  const rowsBox = document.querySelector('.rows'), packet = rowsBox.querySelector('.packet'), trail = rowsBox.querySelector('.trail');
  const rows = [...rowsBox.querySelectorAll('.row')];
  function pathProgress() {
    const r = rowsBox.getBoundingClientRect();
    const y = Math.min(r.height, Math.max(0, innerHeight * 0.6 - r.top));
    packet.style.transform = `translateY(${y - 5}px)`;
    trail.style.height = y + 'px';
    rows.forEach(row => row.classList.toggle('passed', row.offsetTop + 38 <= y));
  }
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    let title = 'A profile';
    for (const c of chapters) if (c.getBoundingClientRect().top < innerHeight * 0.35) title = c.dataset.title;
    if (head.textContent !== title) head.innerHTML = '<b>' + title + '</b>';
    pathProgress();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- contents ---------- */
  const toc = document.getElementById('toc'), btn = document.querySelector('.contents-btn');
  const setToc = open => {
    toc.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) toc.querySelector('a').focus({ preventScroll: true }); else btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => setToc(true));
  toc.querySelector('.close').addEventListener('click', () => setToc(false));
  toc.querySelectorAll('ol a').forEach(a => a.addEventListener('click', () => setToc(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && toc.classList.contains('open')) setToc(false); });

  /* ---------- clients: a note follows the cursor (or opens inline on touch) ---------- */
  const NOTES = {
    nec: ['NEC Japan', 'The CLI and a traffic-management device for the UX router, testing of the UX-SS router, and the design of an SNMPv3 project.'],
    alu: ['Alcatel-Lucent, now Nokia', 'Several releases of ISAM LANX, EBCU, FTTU and WTD, with L2/L3 switch enhancements.'],
    jnpr: ['Juniper', 'Development and maintenance of JUNOSe, the operating system of its E-series routers.'],
    orcl: ['Oracle', 'One of the Tier-1 clients he has delivered for.'],
    hp: ['HP', 'One of the Tier-1 clients he has delivered for.'],
  };
  const peek = document.querySelector('.peek'), pk = peek.querySelector('b'), pp = peek.querySelector('p');
  const inline = document.querySelector('.peek-inline');
  const nameBtns = [...document.querySelectorAll('.names button')];
  const narrow = matchMedia('(max-width:700px)');
  let peekOn = false;
  nameBtns.forEach(b => {
    const [t, d] = NOTES[b.dataset.k];
    b.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      pk.textContent = t; pp.textContent = d;
      if (!peekOn) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
      peekOn = true; peek.classList.add('on');
    });
    b.addEventListener('pointerleave', () => { peekOn = false; peek.classList.remove('on'); });
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      nameBtns.forEach(o => o.setAttribute('aria-expanded', 'false'));
      b.setAttribute('aria-expanded', open);
      inline.innerHTML = open ? `<b class="mono" style="display:block;color:var(--accent);margin-bottom:4px">${t}</b>${d}` : '';
      inline.classList.toggle('on', open && narrow.matches);
    });
  });
  function movePeek() {
    if (!peekOn) return;
    ptr.sx += (ptr.x - ptr.sx) * (REDUCE ? 1 : 0.2); ptr.sy += (ptr.y - ptr.sy) * (REDUCE ? 1 : 0.2);
    const x = Math.min(innerWidth - 320, ptr.sx + 22), y = Math.min(innerHeight - 150, ptr.sy + 22);
    peek.style.transform = `translate3d(${x}px,${y}px,0)`;
  }

  /* ---------- the console ---------- */
  const screen = document.querySelector('.console .screen'), out = screen.querySelector('.out'), input = screen.querySelector('input');
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CMDS = {
    'help': () => [
      '<span class="dim">Commands</span>',
      '  show skills       the three skills people endorse most',
      '  show expertise    everything else, grouped',
      '  show career       the path, one line per role',
      '  show education    degrees and schools',
      '  whoami            the short version',
      '  ping gupta        how to reach him',
      '  clear             clear the screen',
      '<span class="dim">Tab completes. The up arrow brings back the last command.</span>'],
    'show skills': () => [
      '<span class="dim">Top skills, as endorsed on LinkedIn</span>',
      '  <span class="hi">1</span>  Digital Signal Processors',
      '  <span class="hi">2</span>  L2TP',
      '  <span class="hi">3</span>  VLAN'],
    'show expertise': () => [
      '<span class="dim">Expertise, grouped by layer</span>',
      '  <span class="hi">switching </span>  L2/L3 switching · VLAN · L2TP · data centre',
      '  <span class="hi">access    </span>  vOLT · SDN · white-box NOS',
      '  <span class="hi">silicon   </span>  Broadcom · Marvell · Realtek ASICs',
      '  <span class="hi">management</span>  SNMPv3 · router CLI · traffic management',
      '  <span class="hi">delivery  </span>  program · release &amp; config · capacity &amp; budget',
      '              escalations · testing &amp; lab management'],
    'show career': () => [
      '<span class="dim">Year   Role                                Company</span>',
      '  <span class="hi">2017</span>   Director Engineering                Capgemini Engineering',
      '  <span class="hi">2011</span>   Senior Engineering Project Manager  Aricent Group',
      '  <span class="hi">2006</span>   Engineering Project Manager         Aricent Group',
      '  <span class="hi">2004</span>   Technical Lead                      Aricent',
      '  <span class="hi">2002</span>   Senior Software Engineer            Aricent',
      '  <span class="hi">2001</span>   Software Engineer                   Aricent',
      '  <span class="hi">2000</span>   Software Engineer                   TCS'],
    'show education': () => [
      '  <span class="hi">1998–2000</span>  M.Tech, Electrical    IIT Roorkee',
      '  <span class="hi">1994–1998</span>  B.Tech, EEE           KSRM College of Engineering',
      '  <span class="hi">1992–1994</span>  Intermediate, MPC     Rathnam College',
      '  <span class="hi">1991–1992</span>  Class X               Chaitanya School'],
    'whoami': () => [
      'S Venkata Siva Prasad Gupta',
      'Director Engineering, Capgemini Engineering. Greater Chennai Area.',
      '<span class="dim">26 years in networking and datacom, starting at TCS in 2000.</span>'],
    'ping gupta': () => [
      'PING gupta (linkedin.com/in/venkatasivagupta)',
      '<span class="dim">The fastest route is a LinkedIn message:</span>',
      '  <a href="https://www.linkedin.com/in/venkatasivagupta" target="_blank" rel="noopener">linkedin.com/in/venkatasivagupta ↗</a>'],
  };
  const ALIAS = { 'show skills endorsed': 'show skills', 'skills': 'show skills', 'expertise': 'show expertise', 'career': 'show career', 'show path': 'show career',
    'education': 'show education', 'ping': 'ping gupta', 'contact': 'ping gupta', '?': 'help', 'ls': 'help' };
  const names = [...Object.keys(CMDS), 'clear'];
  const history = []; let hIdx = 0, busy = false;

  function print(html) { out.insertAdjacentHTML('beforeend', html + '\n'); screen.scrollTop = screen.scrollHeight; }
  function run(raw) {
    const cmd = raw.trim().toLowerCase().replace(/\s+/g, ' ');
    print('<span class="p">gupta#</span> ' + esc(raw));
    if (!cmd) return;
    history.push(raw); hIdx = history.length;
    if (cmd === 'clear') { out.innerHTML = ''; return; }
    const key = CMDS[cmd] ? cmd : ALIAS[cmd];
    if (!key) {
      const at = Math.max(0, raw.search(/\S/));
      print(' '.repeat(7 + at) + '<span class="err">^</span>');
      print('<span class="err">% Invalid input detected at \'^\' marker.</span>  <span class="dim">Type help.</span>');
      return;
    }
    CMDS[key]().forEach(l => print(l));
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function typeAndRun(cmd) {
    busy = true; input.disabled = true;
    if (!REDUCE) { for (let i = 1; i <= cmd.length; i++) { input.value = cmd.slice(0, i); await sleep(38 + Math.random() * 40); } await sleep(220); }
    input.value = ''; run(cmd);
    busy = false; input.disabled = false;
  }
  let booted = false;
  async function boot() {
    if (booted) return; booted = true;
    print('<span class="dim">Connected. Type help for commands.</span>');
    await sleep(REDUCE ? 0 : 500);
    await typeAndRun('show skills');
    await sleep(REDUCE ? 0 : 700);
    await typeAndRun('show expertise');
  }
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { boot(); o.disconnect(); } }), { threshold: 0.35 }).observe(screen);
  screen.addEventListener('click', e => { if (e.target.tagName !== 'A' && !getSelection().toString()) input.focus({ preventScroll: true }); });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const v = input.value; input.value = ''; run(v); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const v = input.value.toLowerCase(); const m = names.filter(n => n.startsWith(v));
      if (m.length === 1) input.value = m[0];
      else if (m.length > 1) { print('<span class="p">gupta#</span> ' + esc(input.value)); print('<span class="dim">' + m.join('   ') + '</span>'); }
    }
    else if (e.key === 'ArrowUp') { if (hIdx > 0) { hIdx--; input.value = history[hIdx]; } e.preventDefault(); }
    else if (e.key === 'ArrowDown') { if (hIdx < history.length) { hIdx++; input.value = history[hIdx] || ''; } e.preventDefault(); }
  });
  document.querySelectorAll('.sugg button').forEach(b => b.addEventListener('click', () => { if (!busy) typeAndRun(b.dataset.cmd); }));

  function loop() { movePeek(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();
