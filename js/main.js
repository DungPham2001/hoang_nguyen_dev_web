const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('#year').textContent = new Date().getFullYear();

/* Hiện dần khi cuộn */
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('is-visible');
      reveal.unobserve(target);
    });
  }, { threshold: 0.1 });
  $$('.reveal').forEach((el) => reveal.observe(el));
}

/* Menu mobile */
const menuButton = $('.menu-btn');
const nav = $('.nav');
const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
};
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

/* Cột ảnh chuyên mục: mở rộng khi rê chuột, bấm hoặc dùng bàn phím */
const panels = $$('.panel');
const openPanel = (panel) => panels.forEach((p) => {
  p.classList.toggle('is-on', p === panel);
  p.setAttribute('aria-pressed', String(p === panel));
});
panels.forEach((panel) => ['pointerenter', 'focus', 'click'].forEach((type) =>
  panel.addEventListener(type, () => openPanel(panel))));

/* Trò chơi: nghe và gõ lại giai điệu */
if ($('#play')) {
  const stones = $$('.pads button');
  const notes = [261.6, 293.7, 329.6, 392, 440]; // thang âm ngũ cung
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let sequence = [];
  let step = 0;
  let listening = false;
  let audio;

  // localStorage có thể bị chặn nên bọc try/catch
  let best = 0;
  try { best = Number(localStorage.getItem('hnd-melody')) || 0; } catch { /* bỏ qua */ }
  $('#best').textContent = best;

  const ring = (i) => {
    stones[i].classList.add('is-lit');
    setTimeout(() => stones[i].classList.remove('is-lit'), 320);
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = notes[i];
    gain.gain.setValueAtTime(0.25, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.5);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.5);
  };

  // AudioContext chỉ được mở sau khi người dùng bấm
  const wake = () => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!audio && Context) audio = new Context();
    audio?.resume();
  };

  const nextRound = async () => {
    listening = false;
    sequence.push(Math.floor(Math.random() * stones.length));
    step = 0;
    $('#msg').textContent = `Vòng ${sequence.length}: lắng nghe nhé…`;
    await wait(700);
    for (const i of sequence) {
      ring(i);
      await wait(550);
    }
    listening = true;
    $('#msg').textContent = 'Đến lượt bạn!';
  };

  $('#play').addEventListener('click', () => {
    wake();
    sequence = [];
    $('#play').disabled = true;
    nextRound();
  });

  stones.forEach((stone, i) => stone.addEventListener('click', () => {
    wake();
    ring(i);
    if (!listening) return;

    if (i !== sequence[step]) {
      listening = false;
      $('#msg').textContent = `Lạc nhịp rồi! Bạn qua được ${sequence.length - 1} vòng.`;
      $('#play').disabled = false;
      $('#play').textContent = 'Chơi lại';
      return;
    }
    if (++step < sequence.length) return;

    if (sequence.length > best) {
      best = sequence.length;
      $('#best').textContent = best;
      try { localStorage.setItem('hnd-melody', best); } catch { /* bỏ qua */ }
    }
    nextRound();
  }));
}

/* Sao chép email */
$('#copy')?.addEventListener('click', async (e) => {
  const button = e.currentTarget;
  try {
    await navigator.clipboard.writeText(button.dataset.mail);
    button.textContent = 'Đã chép ✓';
  } catch {
    button.textContent = 'Không chép được';
  }
  setTimeout(() => { button.textContent = 'Sao chép'; }, 2000);
});

/* Form liên hệ: mở ứng dụng email */
$('#form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const subject = encodeURIComponent(data.get('subject'));
  const body = encodeURIComponent(`${data.get('message')}\n\n${data.get('name')}`);
  location.href = `mailto:${e.target.dataset.mail}?subject=${subject}&body=${body}`;
});
