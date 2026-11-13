// Niva Aura — UI enhancements (works with Bootstrap 5)
document.addEventListener('DOMContentLoaded', () => {
    // Reveal-on-scroll
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });
        revealEls.forEach((el) => io.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    }

    // Back-to-top button
    const topBtn = document.createElement('button');
    topBtn.className = 'back-to-top';
    topBtn.id = 'backToTopBtn';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.innerHTML = '<i class="bi bi-arrow-up"></i>';
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(topBtn);

    // Header shadow + back-to-top visibility
    const header = document.querySelector('.header');
    const onScroll = () => {
        const y = window.scrollY;
        if (header) header.classList.toggle('is-scrolled', y > 10);
        topBtn.classList.toggle('show', y > 500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Newsletter form → Bootstrap toast
    const form = document.getElementById('newsletterForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            form.reset();
            showToast('✨ Thank you! You’re on the Niva Aura list.');
        });
    }
});

function showToast(message) {
    let wrap = document.getElementById('toastWrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'toastWrap';
        wrap.className = 'toast-container position-fixed bottom-0 start-50 translate-middle-x p-3';
        wrap.style.zIndex = 3000;
        document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast align-items-center text-bg-dark border-0 shadow-lg';
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="d-flex"><div class="toast-body fw-semibold">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
    wrap.appendChild(el);
    if (window.bootstrap) {
        const t = new bootstrap.Toast(el, { delay: 3500 });
        el.addEventListener('hidden.bs.toast', () => el.remove());
        t.show();
    } else {
        setTimeout(() => el.remove(), 3500);
    }
}
