import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  createIcons,
  Music,
  Sparkles,
  Move3d,
  Flame,
  Compass,
  MousePointerClick,
  Snowflake,
  Download,
  Shuffle,
  Send,
  Orbit,
  VolumeX,
  Volume2,
  CloudSnow,
  X,
} from 'lucide';
import { SceneManager } from './scene/SceneManager.js';
import { FestiveAudio } from './audio/musicBox.js';
import { downloadGreetingCard } from './ui/greetingCard.js';

gsap.registerPlugin(ScrollTrigger);

const USED_ICONS = {
  Music,
  Sparkles,
  Move3d,
  Flame,
  Compass,
  MousePointerClick,
  Snowflake,
  Download,
  Shuffle,
  Send,
  Orbit,
  VolumeX,
  Volume2,
  CloudSnow,
  X,
};

// Render Lucide icons (tree-shaken)
createIcons({ icons: USED_ICONS });

const BLESSINGS = [
  {
    title: 'An Lành & Rực Rỡ Như Ánh Sao Đêm',
    text: 'Chúc bạn một mùa Giáng Sinh thật ấm áp bên những người thương yêu, mọi dự định năm mới đều tỏa sáng và tràn đầy phép màu.',
  },
  {
    title: 'Hạnh Phúc Ngọt Ngào Giữa Đêm Đông',
    text: 'Nguyện chúc từng bông tuyết rơi mang theo niềm vui bất ngờ, sức khỏe dồi dào và những khoảnh khắc bình yên nhất đến với bạn.',
  },
  {
    title: 'Vạn Sự Hanh Thông, Rạng Rỡ 2027',
    text: 'Cầu mong ánh sáng Bắc Cực Quang soi lối cho mọi ước mơ của bạn trở thành hiện thực — thật bản lĩnh, thăng hoa và trọn vẹn.',
  },
  {
    title: 'Phép Màu Nhỏ Dành Riêng Cho Bạn',
    text: 'Giữa nhịp sống vội vã, mong bạn có một đêm Noël thật chậm, thật ấm với tách cacao nóng, tiếng nhạc chuông và nụ cười rạng rỡ.',
  },
  {
    title: 'Ấm Áp Yêu Thương, Trọn Vẹn Bình An',
    text: 'Món quà quý giá nhất của Giáng Sinh là sự bình an trong tim. Chúc bạn và gia đình luôn ngập tràn tiếng cười và yêu thương!',
  },
  {
    title: 'Chạm Tới Mọi Đỉnh Cao Mới',
    text: 'Khép lại 2026 thật tự hào và mở ra chương mới đầy cảm hứng. Chúc bạn một Giáng Sinh diệu kỳ và một năm mới đại thắng!',
  },
];

// Toast Helper
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

// Initialize Procedural Audio
const audio = new FestiveAudio();

// Initialize 3D WebGL Scene
const canvas = document.getElementById('webgl-canvas');
const sceneManager = new SceneManager(canvas, {
  onGiftClick(giftId) {
    audio.playSparkleChime();
    selectBlessing(giftId % BLESSINGS.length, false);
    showToast('🎁 Bạn vừa mở một hộp quà 3D bí mật!');
  },
  onMagicClick() {
    audio.playSparkleChime();
  },
  onFireworkExplode() {
    audio.playFireworkPop();
  },
});

// Preloader smooth finish (hero stays crisp & immediately visible once preloader lifts)
const preloader = document.getElementById('preloader');
const preloaderBar = document.getElementById('preloader-progress');
requestAnimationFrame(() => {
  preloaderBar.style.width = '100%';
});
setTimeout(() => {
  preloader.classList.add('hidden');
}, 420);

// Custom Cursor Glow
const cursorGlow = document.getElementById('cursor-glow');
window.addEventListener('pointermove', (e) => {
  cursorGlow.style.left = `${e.clientX}px`;
  cursorGlow.style.top = `${e.clientY}px`;
}, { passive: true });

// Scroll-linked 3D Camera Flight
function updateScrollProgress() {
  const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  const progress = window.scrollY / maxScroll;
  sceneManager.setScrollProgress(progress);
}
window.addEventListener('scroll', updateScrollProgress, { passive: true });
updateScrollProgress();

// GSAP Scroll Reveals for Editorial Panels
document.querySelectorAll('.reveal-block').forEach((el) => {
  gsap.from(el, {
    y: 42,
    opacity: 0,
    duration: 0.9,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: el,
      start: 'top 82%',
      once: true,
    },
  });
});

// Live Countdown to Christmas Day (25/12/2026 00:00:00 local)
const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMins = document.getElementById('cd-mins');
const cdSecs = document.getElementById('cd-secs');
const cdLabel = document.getElementById('countdown-label');

function updateCountdown() {
  const now = new Date();
  let target = new Date(now.getFullYear(), 11, 25, 0, 0, 0);

  // If it's currently Christmas Day (Dec 25)
  if (now.getMonth() === 11 && now.getDate() === 25) {
    cdLabel.textContent = '🎄 Chúc Mừng Giáng Sinh 2026 — Đêm An Lành Đã Đến!';
    cdDays.textContent = '25';
    cdHours.textContent = '12';
    cdMins.textContent = '20';
    cdSecs.textContent = '26';
    return;
  }

  // If past Dec 25, count down to next year's Christmas
  if (now > target) {
    target = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
    cdLabel.textContent = `Đếm ngược tới Giáng Sinh ${target.getFullYear()}`;
  }

  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  cdDays.textContent = String(days).padStart(2, '0');
  cdHours.textContent = String(hours).padStart(2, '0');
  cdMins.textContent = String(mins).padStart(2, '0');
  cdSecs.textContent = String(secs).padStart(2, '0');
}
updateCountdown();
setInterval(updateCountdown, 1000);

// Audio Controls (Navbar + HUD Dock)
const navAudioBtn = document.getElementById('nav-audio-btn');
const dockAudioBtn = document.getElementById('dock-audio');

function syncAudioUI(playing) {
  navAudioBtn.classList.toggle('active', playing);
  dockAudioBtn.classList.toggle('active', playing);
  navAudioBtn.querySelector('span').textContent = playing ? 'Đang Phát' : 'Nhạc Hộp';
  dockAudioBtn.innerHTML = `<i data-lucide="${playing ? 'volume-2' : 'volume-x'}"></i>`;
  createIcons({ icons: USED_ICONS, nameAttr: 'data-lucide' });
}

function handleToggleAudio() {
  const playing = audio.toggleMusic();
  syncAudioUI(playing);
  showToast(playing ? '🎵 Đang phát Nhạc Hộp Đêm Thánh Vô Cùng' : '🔇 Đã tạm tắt nhạc hộp');
}
navAudioBtn.addEventListener('click', handleToggleAudio);
dockAudioBtn.addEventListener('click', handleToggleAudio);

// Lighting Theme Switcher
const themeButtons = document.querySelectorAll('.theme-card');
themeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const themeKey = btn.dataset.theme;
    themeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    sceneManager.setTheme(themeKey);
    audio.playSparkleChime();
    showToast(`✨ Đã chuyển ánh sáng: ${btn.querySelector('strong').textContent}`);
  });
});

// Snow Intensity Controls
const snowModes = ['light', 'normal', 'blizzard'];
const snowLabels = { light: 'Nhẹ Nhàng', normal: 'Mơ Màng', blizzard: 'Bão Tuyết ❄️' };
let snowIdx = 1;
const snowSegBtns = document.querySelectorAll('#snow-mode-group .seg-btn');
const dockSnowBtn = document.getElementById('dock-snow');

function applySnowMode(mode) {
  snowIdx = snowModes.indexOf(mode);
  sceneManager.setSnowMode(mode);
  snowSegBtns.forEach((b) => b.classList.toggle('active', b.dataset.snow === mode));
  dockSnowBtn.classList.toggle('active', mode === 'blizzard');
  showToast(`❄️ Chế độ tuyết rơi: ${snowLabels[mode]}`);
}

snowSegBtns.forEach((btn) => {
  btn.addEventListener('click', () => applySnowMode(btn.dataset.snow));
});
dockSnowBtn.addEventListener('click', () => {
  const next = snowModes[(snowIdx + 1) % snowModes.length];
  applySnowMode(next);
});

// Interactive 3D Gifts & Blessings
const blessingTitle = document.getElementById('blessing-title');
const blessingText = document.getElementById('blessing-text');
const cardTitleInput = document.getElementById('card-title-input');
const cardMsgInput = document.getElementById('card-msg-input');
let currentBlessingIdx = 0;

function selectBlessing(idx, trigger3D = true) {
  currentBlessingIdx = idx % BLESSINGS.length;
  const item = BLESSINGS[currentBlessingIdx];
  blessingTitle.textContent = item.title;
  blessingText.textContent = item.text;
  cardTitleInput.value = item.title;
  cardMsgInput.value = item.text;

  gsap.fromTo(
    '#featured-blessing',
    { scale: 0.96, opacity: 0.7 },
    { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.6)' }
  );
  if (trigger3D) {
    sceneManager.triggerGiftSparkle(idx);
    audio.playSparkleChime();
  }
}

document.querySelectorAll('.gift-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = Number(btn.dataset.gift);
    selectBlessing(id, true);
    showToast(`🎁 Đã mở ${btn.textContent.trim()}!`);
  });
});

document.getElementById('random-gift-btn').addEventListener('click', () => {
  const next = (currentBlessingIdx + 1 + Math.floor(Math.random() * 3)) % BLESSINGS.length;
  selectBlessing(next, true);
});

// Greeting Card Modal & PNG Download
const cardModal = document.getElementById('card-modal');
document.getElementById('open-card-modal-btn').addEventListener('click', () => {
  cardModal.classList.add('open');
  cardModal.setAttribute('aria-hidden', 'false');
});
document.getElementById('close-card-modal').addEventListener('click', () => {
  cardModal.classList.remove('open');
  cardModal.setAttribute('aria-hidden', 'true');
});
cardModal.addEventListener('click', (e) => {
  if (e.target === cardModal) {
    cardModal.classList.remove('open');
    cardModal.setAttribute('aria-hidden', 'true');
  }
});

document.getElementById('download-card-btn').addEventListener('click', () => {
  const title = cardTitleInput.value.trim() || 'Merry Christmas 2026';
  const message = cardMsgInput.value.trim() || 'Chúc bạn một mùa Giáng Sinh an lành!';
  const sender = document.getElementById('card-sender-input').value.trim() || 'Lumière Noël 2026';
  downloadGreetingCard({ title, message, sender });
  audio.playWishLaunch();
  showToast('🎨 Đã tải thiệp Giáng Sinh PNG chất lượng cao!');
});

// Wish Lantern Launcher
const wishForm = document.getElementById('wish-form');
const wishChips = document.getElementById('wish-chips');
const wishCounter = document.getElementById('wish-counter');
let lanternCount = 8;

wishForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('wish-name').value.trim() || 'Người bạn đêm đông';
  const text = document.getElementById('wish-input').value.trim();
  if (!text) return;

  sceneManager.launchWishLantern(text);
  audio.ensureContext();
  audio.playWishLaunch();

  lanternCount += 1;
  wishCounter.textContent = `${lanternCount} đèn lồng`;

  const pill = document.createElement('span');
  pill.className = 'wish-pill';
  pill.textContent = `🏮 ${text} — ${name}`;
  wishChips.prepend(pill);

  document.getElementById('wish-input').value = '';
  showToast('🏮 Đèn lồng ước nguyện 3D của bạn đang bay lên bầu trời!');
});

// Fireworks Triggers
function triggerFireworks(salvoCount = 4) {
  audio.ensureContext();
  sceneManager.launchFireworksSalvo(salvoCount);
  showToast('🎆 Pháo hoa Giáng Sinh 3D rực sáng bầu trời!');
}
document.getElementById('nav-firework-btn').addEventListener('click', () => triggerFireworks(4));
document.getElementById('dock-firework').addEventListener('click', () => triggerFireworks(3));
document.getElementById('finale-firework-btn').addEventListener('click', () => triggerFireworks(6));

// Free Explore 360° Mode Toggle
const dockExploreBtn = document.getElementById('dock-explore');
let isExploreMode = false;

function setExploreMode(enabled) {
  isExploreMode = enabled;
  document.body.classList.toggle('explore-mode', enabled);
  dockExploreBtn.classList.toggle('active', enabled);
  sceneManager.setFreeExplore(enabled);
  showToast(enabled ? '🧭 Đã bật chế độ xoay 3D tự do 360°' : '✨ Đã quay lại chế độ dẫn chuyện');
}

dockExploreBtn.addEventListener('click', () => setExploreMode(!isExploreMode));
document.getElementById('hero-explore-btn').addEventListener('click', () => setExploreMode(true));
document.getElementById('finale-explore-btn').addEventListener('click', () => setExploreMode(true));
document.getElementById('exit-explore-btn').addEventListener('click', () => setExploreMode(false));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isExploreMode) setExploreMode(false);
});
