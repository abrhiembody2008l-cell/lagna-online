'use strict';
// لجنة الثانوية أونلاين - سيرفر من غير أي مكتبات: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const EXAM_SECONDS = Number(process.env.EXAM_SECONDS) || 300;
const MAX_STUDENTS = 8, MAX_PROCTORS = 3, NQ = 8;

// صوت: STUN مجاني، ولو عندك TURN حطه في متغيرات البيئة
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
if (process.env.TURN_URL) ICE.push({ urls: process.env.TURN_URL, username: process.env.TURN_USER, credential: process.env.TURN_PASS });

// أول إجابة هي الصح (الإجابات الصح عمرها ما بتتبعت للمتصفح قبل آخر الامتحان)
const BANK = {
 'عربي': [['جمع كلمة «قلم»','أقلام','قلمات','قلوم','مقالم'],['مضاد «السخاء»','البخل','الكرم','الجود','العطاء'],['إعراب الفاعل','مرفوع','منصوب','مجرور','مجزوم'],['شاعر لُقب بأمير الشعراء','أحمد شوقي','حافظ إبراهيم','المتنبي','البارودي'],['«كان» تدخل على الجملة الاسمية فـ','ترفع المبتدأ وتنصب الخبر','تنصب المبتدأ وترفع الخبر','تنصب الاثنين','تجر الخبر'],['مؤلف «الأيام»','طه حسين','نجيب محفوظ','العقاد','توفيق الحكيم'],['«محمدٌ كالأسد» أسلوب','تشبيه','استعارة','كناية','جناس'],['المفعول به يكون','منصوباً','مرفوعاً','مجروراً','ساكناً دائماً'],['مفرد «أفئدة»','فؤاد','فائدة','فأد','وفد'],['مؤلف «الثلاثية»','نجيب محفوظ','طه حسين','يوسف إدريس','المنفلوطي']],
 'إنجليزي': [['She ___ to school every day.','goes','go','going','gone'],['The past of "teach" is','taught','teached','thought','teach'],['If it rains, I ___ at home.','will stay','stayed','would stay','staying'],['Opposite of "ancient"','modern','old','antique','past'],['He has lived here ___ 2015.','since','for','from','at'],['The letter ___ yesterday.','was sent','sent','is sending','has send'],['I am interested ___ science.','in','on','at','of'],['Plural of "child"','children','childs','childes','childrens'],['A person who designs buildings is','an architect','a pharmacist','a pilot','a lawyer'],['They ___ TV when I arrived.','were watching','are watching','watch','have watched']],
 'فيزياء': [['وحدة قياس القوة','نيوتن','جول','وات','باسكال'],['قانون أوم','ج = ت × م','ج = ت ÷ م','م = ج × ت','ت = ج × م'],['وحدة المقاومة الكهربية','الأوم','الفولت','الأمبير','الكولوم'],['سرعة الضوء في الفراغ تقريباً','٣×١٠⁸ م/ث','٣×١٠⁵ م/ث','٣٤٠ م/ث','٣×١٠¹⁰ م/ث'],['الأميتر يوصل في الدائرة على','التوالي','التوازي','أي وضع','خارج الدائرة'],['وحدة القدرة','الوات','الجول','النيوتن','الهرتز'],['وحدة التردد','الهرتز','المتر','الثانية','التسلا'],['الصوت لا ينتقل في','الفراغ','الماء','الحديد','الهواء'],['المحول الكهربي يعمل على','التيار المتردد','التيار المستمر','البطارية فقط','المجال الثابت'],['عند توصيل مقاومات على التوازي فإن المقاومة الكلية','تقل','تزيد','لا تتغير','تتضاعف']],
 'كيمياء': [['الرمز الكيميائي للحديد','Fe','H','F','Ir'],['الصيغة الكيميائية للماء','H₂O','CO₂','H₂O₂','NaCl'],['الأس الهيدروجيني للمحلول المتعادل عند ٢٥°','٧','صفر','١٤','١'],['العدد الذري للكربون','٦','١٢','٨','١٤'],['ملح الطعام هو','NaCl','KCl','CaCO₃','NaOH'],['أكثر الغازات في الهواء الجوي','النيتروجين','الأكسجين','ثاني أكسيد الكربون','الأرجون'],['الحمض يحول ورقة عباد الشمس إلى','الأحمر','الأزرق','الأخضر','الأصفر'],['أبسط الألكانات','الميثان','الإيثان','البروبان','الإيثين'],['فقد الإلكترونات يسمى','أكسدة','اختزال','تعادل','ترسيب'],['الرمز الكيميائي للذهب','Au','Ag','Go','Gd']],
 'تاريخ': [['الحملة الفرنسية على مصر بدأت سنة','١٧٩٨','١٨٠٥','١٨٨٢','١٧٨٩'],['تولى محمد علي حكم مصر سنة','١٨٠٥','١٧٩٨','١٨١١','١٨٤٨'],['ثورة ١٩١٩ كان زعيمها','سعد زغلول','أحمد عرابي','مصطفى كامل','محمد فريد'],['افتتاح قناة السويس','١٨٦٩','١٨٥٩','١٩٥٦','١٨٨٢'],['تأميم قناة السويس','١٩٥٦','١٩٥٢','١٩٦٧','١٩٥٤'],['حرب أكتوبر المجيدة','١٩٧٣','١٩٦٧','١٩٥٦','١٩٨٢'],['الاحتلال البريطاني لمصر','١٨٨٢','١٨٧٩','١٩١٤','١٧٩٨'],['فك رموز حجر رشيد','شامبليون','نابليون','كارتر','مارييت'],['قائد معركة حطين','صلاح الدين','قطز','بيبرس','محمد الفاتح'],['أول رئيس لجمهورية مصر','محمد نجيب','جمال عبد الناصر','أنور السادات','سعد زغلول']],
};
const SUBJECTS = Object.keys(BANK);
// أماكن الديسكات (لازم تطابق index.html)
const SEATS = [[-1.2,0],[1.2,0],[-3.6,0],[3.6,0],[-1.2,2.6],[1.2,2.6],[-3.6,2.6],[3.6,2.6]];

const rooms = new Map();
let nextId = 1;

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ---------- WebSocket ---------- */
function frame(op, payload) {
  const n = payload.length;
  let head;
  if (n < 126) head = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, payload]);
}
function send(c, msg) { if (c && !c.sock.destroyed) c.sock.write(frame(1, Buffer.from(JSON.stringify(msg)))); }
function broadcast(room, msg, except) { for (const c of room.players.values()) if (c !== except) send(c, msg); }

function onData(c, chunk) {
  c.buf = Buffer.concat([c.buf, chunk]);
  while (c.buf.length >= 2) {
    const b0 = c.buf[0], b1 = c.buf[1], op = b0 & 15;
    let len = b1 & 127, off = 2;
    if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (c.buf.length < 10) return; len = Number(c.buf.readBigUInt64BE(2)); off = 10; }
    if (!(b1 & 128) || len > 65536) return c.sock.destroy();
    if (c.buf.length < off + 4 + len) return;
    const mask = c.buf.subarray(off, off + 4);
    const data = Buffer.from(c.buf.subarray(off + 4, off + 4 + len));
    for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
    c.buf = c.buf.subarray(off + 4 + len);
    c.alive = Date.now();
    if (op === 8) return c.sock.end();
    if (op === 9) { c.sock.write(frame(10, data)); continue; }
    if (op === 10) continue;
    if (op !== 1 && op !== 0) continue;
    c.parts.push(data);
    c.size += data.length;
    if (c.size > 65536) return c.sock.destroy();
    if (!(b0 & 128)) continue;
    const text = Buffer.concat(c.parts).toString('utf8');
    c.parts = []; c.size = 0;
    try { const m = JSON.parse(text); if (m && typeof m === 'object') handle(c, m); }
    catch (e) { console.error('bad message', e.message); }
  }
}

/* ---------- الغرف ---------- */
const publicPlayer = p => ({ id: p.id, name: p.name, role: p.role, seat: p.seat, x: p.x, z: p.z, ry: p.ry, stand: p.stand, act: p.act, out: p.out, mic: p.mic });
const roomInfo = r => ({ t: 'room', code: r.code, pub: r.pub, host: r.host, phase: r.phase, subject: r.subject, countdown: r.countdown, players: [...r.players.values()].map(publicPlayer) });
const update = r => broadcast(r, roomInfo(r));
const count = (r, role) => [...r.players.values()].filter(p => p.role === role).length;
const hasSpace = (r, role) => count(r, role) < (role === 'proctor' ? MAX_PROCTORS : MAX_STUDENTS);

function newRoom(pub) {
  let code;
  do code = String(crypto.randomInt(1000, 10000)); while (rooms.has(code));
  const r = { code, pub, players: new Map(), host: 0, phase: 'lobby', subject: SUBJECTS[0], countdown: 0, time: 0, qs: [] };
  rooms.set(code, r);
  return r;
}

function join(c, m) {
  if (c.room) return;
  c.name = String(m.name || '').replace(/[\u0000-\u001f‪-‮]/g, '').trim().slice(0, 16) || 'طالب';
  c.role = m.role === 'proctor' ? 'proctor' : 'student';
  let r;
  if (m.mode === 'create') r = newRoom(false);
  else if (m.mode === 'random') r = [...rooms.values()].find(x => x.pub && x.phase === 'lobby' && hasSpace(x, c.role)) || newRoom(true);
  else r = rooms.get(String(m.code || ''));
  if (!r) return send(c, { t: 'error', text: 'مفيش لجنة بالكود ده' });
  if (r.phase !== 'lobby') return send(c, { t: 'error', text: 'اللجنة دي بدأت الامتحان خلاص' });
  if (!hasSpace(r, c.role)) return send(c, { t: 'error', text: c.role === 'proctor' ? 'المراقبين كملوا، ادخل طالب' : 'الطلبة كملوا، ادخل مراقب' });
  Object.assign(c, { room: r, seat: -1, x: 0, z: 4.6, ry: 0, stand: true, act: '', out: '', mic: false });
  const peers = [...r.players.keys()];
  r.players.set(c.id, c);
  if (!r.host) r.host = c.id;
  send(c, { t: 'joined', id: c.id, ice: ICE, peers, subjects: SUBJECTS });
  update(r);
}

function leave(c) {
  const r = c.room;
  if (!r) return;
  c.room = null;
  r.players.delete(c.id);
  if (!r.players.size) { rooms.delete(r.code); return; }
  if (r.host === c.id) r.host = r.players.keys().next().value;
  broadcast(r, { t: 'left', id: c.id });
  update(r);
  if (r.phase === 'exam') checkEnd(r);
}

function start(r) {
  if (r.phase !== 'lobby' || !count(r, 'student') || !count(r, 'proctor')) return false;
  r.phase = 'exam';
  r.countdown = 0;
  r.time = EXAM_SECONDS;
  r.qs = shuffle(BANK[r.subject].slice()).slice(0, NQ).map(q => { const order = shuffle([0, 1, 2, 3]); return { q: q[0], o: order.map(i => q[i + 1]), a: order.indexOf(0) }; });
  let seat = 0, pr = 0;
  for (const p of r.players.values()) {
    Object.assign(p, { out: '', act: '', actSince: 0, lastCheat: 0, answers: Array(NQ).fill(-1), caught: 0, wrong: 0 });
    if (p.role === 'student') {
      p.seat = seat++; [p.x, p.z] = SEATS[p.seat]; p.stand = false; p.ry = 0;
      p.inv = { slip: 4, ear: 4, pass: 2 };
    } else {
      p.seat = -1; p.x = [0, -2.4, 2.4][pr++]; p.z = -4.4; p.stand = true; p.ry = Math.PI;
      p.inv = { search: 3, scan: 3 };
    }
  }
  update(r);
  for (const p of r.players.values()) send(p, { t: 'start', time: r.time, inv: p.inv, players: [...r.players.values()].map(publicPlayer), questions: r.qs.map(q => ({ q: q.q, o: q.o })) });
  return true;
}

function eliminate(r, s, by, why) {
  s.out = why; s.act = ''; by.caught++;
  broadcast(r, { t: 'caught', id: s.id, by: by.id, why });
  update(r);
  checkEnd(r);
}

function checkEnd(r) {
  if (r.phase !== 'exam') return;
  const students = [...r.players.values()].filter(p => p.role === 'student');
  if (!students.some(p => !p.out && !p.done) || !count(r, 'proctor')) finish(r);
}

function finish(r) {
  if (r.phase !== 'exam') return;
  r.phase = 'lobby';
  const results = [...r.players.values()].map(p => ({
    id: p.id, name: p.name, role: p.role, out: p.out, caught: p.caught, wrong: p.wrong,
    score: p.role === 'student' ? (p.out ? 0 : r.qs.reduce((s, q, i) => s + (p.answers[i] === q.a ? 1 : 0), 0)) : p.caught * 3 - p.wrong,
  })).sort((a, b) => b.score - a.score);
  for (const p of r.players.values()) { p.done = false; p.out = ''; p.act = ''; p.seat = -1; }
  broadcast(r, { t: 'end', results, total: NQ, key: r.qs.map(q => q.a) });
  update(r);
}

/* ---------- الأفعال ---------- */
const HOLD = { slip: 2.5, ear: 3.2, peek: 2.2 };

function reveal(p, q, k, source) { send(p, { t: 'hint', q, k, source, inv: p.inv }); }

function peekTarget(r, p) {
  let best = null;
  for (const o of r.players.values()) {
    if (o === p || o.role !== 'student' || o.stand || o.out) continue;
    const d = dist(p, o);
    if (d < 2.6 && (!best || d < dist(p, best))) best = o;
  }
  return best;
}

function handle(c, m) {
  if (m.t === 'join') return join(c, m);
  const r = c.room;
  if (!r) return;
  const playing = r.phase === 'exam' && !c.out && !c.done;
  const student = playing && c.role === 'student';
  switch (m.t) {
    case 'leave': return leave(c);
    case 'rtc': { // تمرير إشارات الصوت بين اللاعبين
      const to = r.players.get(m.to);
      if (to) send(to, { t: 'rtc', from: c.id, data: m.data });
      return;
    }
    case 'mic': c.mic = !!m.on; return update(r);
    case 'subject':
      if (c.id === r.host && r.phase === 'lobby' && SUBJECTS.includes(m.s)) { r.subject = m.s; update(r); }
      return;
    case 'start':
      if (c.id === r.host && !start(r)) send(c, { t: 'error', text: 'لازم على الأقل طالب ومراقب' });
      return;
    case 'role':
      if (r.phase === 'lobby') {
        const role = m.role === 'proctor' ? 'proctor' : 'student';
        if (role !== c.role && hasSpace(r, role)) { c.role = role; update(r); }
      }
      return;
    case 'move': {
      if (r.phase !== 'exam' || c.out) return;
      const x = Number(m.x), z = Number(m.z), ry = Number(m.ry);
      if (![x, z, ry].every(Number.isFinite)) return;
      c.x = Math.max(-5.6, Math.min(5.6, x));
      c.z = Math.max(-6.4, Math.min(5.2, z));
      c.ry = ry;
      c.stand = c.role === 'proctor' || !!m.stand || dist(c, { x: SEATS[c.seat][0], z: SEATS[c.seat][1] }) > 0.3;
      broadcast(r, { t: 'pos', id: c.id, x: c.x, z: c.z, ry: c.ry, stand: c.stand }, c);
      return;
    }
    case 'answer':
      if (student && !c.stand && m.q >= 0 && m.q < NQ && Number.isInteger(m.q) && [0, 1, 2, 3].includes(m.k)) c.answers[m.q] = m.k;
      return;
    case 'submit':
      if (student) { c.done = true; c.act = ''; update(r); checkEnd(r); }
      return;
    case 'act': {
      if (!student) return;
      const a = HOLD[m.a] ? m.a : '';
      if (a && a !== 'peek' && !c.inv[a]) return;
      if (a === 'peek' && !peekTarget(r, c)) return send(c, { t: 'note', text: 'قرّب من زميل قاعد عشان تبص في ورقته' });
      if (!a && c.act) c.lastCheat = Date.now();
      c.act = a; c.actSince = Date.now();
      c.actQ = Number.isInteger(m.q) && m.q >= 0 && m.q < NQ ? m.q : 0;
      broadcast(r, { t: 'actor', id: c.id, act: a });
      return;
    }
    case 'pass': { // ورقة لزميل فيها إجابتك على السؤال الحالي
      if (!student || !c.inv.pass || !Number.isInteger(m.q) || !(c.answers[m.q] >= 0)) return send(c, { t: 'note', text: 'جاوب السؤال الأول عشان تبعته في ورقة' });
      const to = peekTarget(r, c);
      if (!to) return send(c, { t: 'note', text: 'مفيش زميل قريب منك' });
      c.inv.pass--; c.lastCheat = Date.now();
      broadcast(r, { t: 'throw', from: c.id, to: to.id });
      send(c, { t: 'inv', inv: c.inv });
      reveal(to, m.q, c.answers[m.q], 'ورقة من ' + c.name);
      return;
    }
    case 'accuse': case 'search': case 'scan': {
      if (!playing || c.role !== 'proctor') return;
      const s = r.players.get(m.id);
      if (!s || s.role !== 'student' || s.out || s.done) return;
      const reach = m.t === 'accuse' ? 6 : 2.2;
      if (dist(c, s) > reach) return send(c, { t: 'note', text: 'قرّب منه أكتر' });
      const cheating = s.act || Date.now() - s.lastCheat < 2000;
      if (m.t === 'accuse') {
        if (cheating) return eliminate(r, s, c, 'اتقفش متلبس');
        c.wrong++;
        broadcast(r, { t: 'false', by: c.id, id: s.id, wrong: c.wrong });
        if (c.wrong >= 3) { c.out = 'اتحول للتحقيق بسبب ظلم الطلبة'; broadcast(r, { t: 'caught', id: c.id, by: c.id, why: c.out }); update(r); if (![...r.players.values()].some(p => p.role === 'proctor' && !p.out)) finish(r); }
        return;
      }
      if (!c.inv[m.t]) return send(c, { t: 'note', text: 'خلصت المرات المسموحة' });
      c.inv[m.t]--;
      send(c, { t: 'inv', inv: c.inv });
      send(s, { t: 'note', text: m.t === 'search' ? c.name + ' بيفتشك!' : c.name + ' بيعدي عليك بجهاز الكشف!' });
      if (m.t === 'scan') {
        if (s.act === 'ear') return eliminate(r, s, c, 'جهاز الكشف صفّر على السماعة');
        return send(c, { t: 'note', text: 'الجهاز ساكت' });
      }
      // التفتيش يلاقي البرشام لو لسه معاه، بنسبة
      if (s.inv.slip > 0 && crypto.randomInt(100) < 45) return eliminate(r, s, c, 'التفتيش طلّع برشامة من جيبه');
      return send(c, { t: 'note', text: 'التفتيش مطلعش حاجة' });
    }
  }
}

setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    if (r.phase === 'exam') {
      r.time -= 0.25;
      for (const p of r.players.values()) {
        if (p.role !== 'student' || !p.act || p.out || p.done) continue;
        if (now - p.actSince < HOLD[p.act] * 1000) continue;
        const q = p.actQ;
        if (p.act === 'peek') {
          const o = peekTarget(r, p);
          if (o && o.answers[q] >= 0) reveal(p, q, o.answers[q], 'ورقة ' + o.name);
          else send(p, { t: 'note', text: 'زميلك لسه مجاوبش السؤال ده' });
        } else if (p.inv[p.act] > 0) {
          p.inv[p.act]--;
          let k = r.qs[q].a;
          if (p.act === 'ear' && crypto.randomInt(100) < 15) k = (k + 1 + crypto.randomInt(3)) % 4;
          reveal(p, q, k, p.act === 'slip' ? 'البرشامة' : 'السماعة');
        }
        p.act = ''; p.lastCheat = now;
        broadcast(r, { t: 'actor', id: p.id, act: '' });
      }
      if (r.time % 1 === 0) broadcast(r, { t: 'time', time: r.time });
      if (r.time <= 0) finish(r);
    } else if (r.pub) { // اللجان العشوائية بتبدأ لوحدها
      const ready = count(r, 'student') && count(r, 'proctor');
      const before = Math.ceil(r.countdown);
      if (!ready) r.countdown = 0;
      else if (!r.countdown) r.countdown = 30;
      else r.countdown -= 0.25;
      if (ready && r.countdown <= 0) { r.subject = SUBJECTS[crypto.randomInt(SUBJECTS.length)]; start(r); }
      else if (Math.ceil(r.countdown) !== before) update(r);
    }
  }
}, 250);

/* ---------- HTTP ---------- */
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/' || url === '/index.html') {
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
      if (err) { res.writeHead(500); return res.end('index.html missing'); }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
      res.end(data);
    });
  } else { res.writeHead(404); res.end(); }
});

server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (req.url !== '/ws' || !key) return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);
  const c = { id: nextId++, sock, buf: Buffer.alloc(0), parts: [], size: 0, alive: Date.now(), room: null };
  const ping = setInterval(() => { if (Date.now() - c.alive > 60000) sock.destroy(); else sock.write(frame(9, Buffer.alloc(0))); }, 20000);
  sock.on('data', d => onData(c, d));
  sock.on('error', () => {});
  sock.on('close', () => { clearInterval(ping); leave(c); });
});

server.listen(PORT, () => console.log('اللجنة شغالة على http://localhost:' + PORT));
