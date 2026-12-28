/**
 * ========================================================
 * EVENT HORIZON AI - 3D INTERACTIVE TILT & PARALLAX ENGINE
 * Adds real-time 3D perspective, mouse-driven rotation,
 * layered translateZ depth, and dynamic specular glass glare.
 * ========================================================
 */

export class Tilt3DEngine {
  constructor() {
    this.elements = [];
    this.init();
  }

  init() {
    this.bindHoverElements();
    // Observe DOM additions (e.g. dynamically loaded source cards)
    const observer = new MutationObserver(() => this.bindHoverElements());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  bindHoverElements() {
    const targets = document.querySelectorAll(
      '.search-bar-container, .cascade-monitor-card, .synthesis-card, .source-card, .followups-card, .modal-window'
    );

    targets.forEach((el) => {
      if (el.dataset.tiltBound) return;
      el.dataset.tiltBound = 'true';

      // Setup 3D transform container styles
      el.style.transformStyle = 'preserve-3d';
      el.style.transition = 'transform 0.15s ease-out, box-shadow 0.25s ease';

      // Inject dynamic specular glare reflection layer if not present
      if (!el.querySelector('.glass-glare')) {
        const glare = document.createElement('div');
        glare.className = 'glass-glare';
        el.appendChild(glare);
      }

      const onMouseMove = (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const maxTilt = el.classList.contains('source-card') ? 12 : 6;
        const rotateX = ((centerY - y) / centerY) * maxTilt;
        const rotateY = ((x - centerX) / centerX) * maxTilt;

        el.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(8px)`;

        // Update specular glass glare light position
        const glare = el.querySelector('.glass-glare');
        if (glare) {
          const percentX = (x / rect.width) * 100;
          const percentY = (y / rect.height) * 100;
          glare.style.background = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.05) 40%, transparent 75%)`;
          glare.style.opacity = '1';
        }
      };

      const onMouseLeave = () => {
        el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
        const glare = el.querySelector('.glass-glare');
        if (glare) {
          glare.style.opacity = '0';
        }
      };

      el.addEventListener('mousemove', onMouseMove);
      el.addEventListener('mouseleave', onMouseLeave);
    });
  }
}
