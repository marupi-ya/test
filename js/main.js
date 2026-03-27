/* ===== HAMBURGER MENU ===== */
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');

if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    nav.classList.toggle('open');
  });

  // Close menu when a link is clicked
  nav.querySelectorAll('.nav__link').forEach(link => {
    link.addEventListener('click', () => nav.classList.remove('open'));
  });
}

/* ===== SCROLL TO TOP ===== */
const scrollTopBtn = document.getElementById('scrollTop');

if (scrollTopBtn) {
  window.addEventListener('scroll', () => {
    scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
  });

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ===== MATERIAL TABS ===== */
const tabBtns = document.querySelectorAll('.tab-btn[data-tab]');
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    // Placeholder: filter logic can be wired here
  });
});

/* ===== SUBJECT PAGE FILTER TABS ===== */
const filterBtns = document.querySelectorAll('.tab-btn[data-filter]');
if (filterBtns.length > 0) {
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;
      const cards = document.querySelectorAll('.material-card[data-filter]');

      cards.forEach(card => {
        if (filter === 'all') {
          card.style.display = 'flex';
        } else {
          const cardFilters = card.dataset.filter || '';
          card.style.display = cardFilters.includes(filter) ? 'flex' : 'none';
        }
      });
    });
  });
}

/* ===== FAQ TOGGLE ===== */
function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  const isOpen = item.classList.contains('open');

  // Close all
  document.querySelectorAll('.faq-item').forEach(el => el.classList.remove('open'));

  // Open clicked if it was closed
  if (!isOpen) item.classList.add('open');
}

/* ===== DOWNLOAD HANDLER ===== */
function handleDownload(event, materialId) {
  event.preventDefault();
  showToast('📥 準備中です。もうしばらくお待ちください！');
}

/* ===== NEWSLETTER ===== */
function handleNewsletterSubmit(event) {
  event.preventDefault();
  const input = event.target.querySelector('input[type="email"]');
  showToast('✅ 登録ありがとうございます！新着教材をお知らせします。');
  input.value = '';
}

/* ===== JUKU FORM ===== */
function handleJukuForm(event) {
  event.preventDefault();
  const form = event.target;
  form.innerHTML = `
    <div style="text-align:center; padding:40px 20px;">
      <div style="font-size:4rem; margin-bottom:16px;">🎉</div>
      <h3 style="font-size:1.4rem; color:var(--primary); margin-bottom:12px;">お申し込みありがとうございます！</h3>
      <p style="color:var(--text-muted); line-height:1.8;">
        1〜2営業日以内に担当者よりご連絡いたします。<br>
        しばらくお待ちください。
      </p>
      <a href="index.html" class="btn btn--primary" style="margin-top:24px;">トップページへ戻る</a>
    </div>
  `;
}

/* ===== TOAST NOTIFICATION ===== */
function showToast(message) {
  // Remove existing toast
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 80px;
    left: 50%;
    transform: translateX(-50%) translateY(20px);
    background: #1f2937;
    color: #fff;
    padding: 12px 24px;
    border-radius: 50px;
    font-size: 0.9rem;
    font-weight: 500;
    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
    opacity: 0;
    transition: all 0.3s;
    z-index: 9999;
    white-space: nowrap;
    max-width: 90vw;
    text-align: center;
  `;

  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ===== SMOOTH SCROLL FOR ANCHOR LINKS ===== */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

/* ===== ANIMATE ON SCROLL ===== */
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -40px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

document.querySelectorAll('.feature-card, .subject-card, .material-card, .testimonial-card, .plan-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  observer.observe(el);
});
