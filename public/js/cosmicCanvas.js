/**
 * ========================================================
 * EVENT HORIZON AI - 3D VOLUMETRIC COSMIC CANVAS
 * Real 3D Spatial Vector Mathematics & Perspective Projection:
 * 1. 3D Kerr Black Hole with 3D Tilted Accretion Torus
 * 2. 3D Solar Corona with Volumetric Plasma Eruptions
 * Dynamic 3D Camera Rotation reacting to user pointer
 * ========================================================
 */

export class CosmicCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.theme = document.body.getAttribute('data-theme') || 'blackhole';
    this.particles = [];
    this.numParticles = 320;
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight * 0.38, targetRotX: 0.45, targetRotY: 0 };
    this.cameraRot = { x: 0.45, y: 0 };
    this.animationFrameId = null;
    this.time = 0;

    this.initCanvas();
    this.init3DParticles();
    this.bindEvents();
    this.start();
  }

  initCanvas() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * window.devicePixelRatio;
    this.canvas.height = this.height * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    this.cx = this.width / 2;
    this.cy = this.height * 0.38; // Position behind search bar
  }

  setTheme(theme) {
    this.theme = theme;
    this.init3DParticles();
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.initCanvas();
    });

    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      // Mouse offsets 3D camera angles
      this.mouse.targetRotX = 0.45 + ((e.clientY - this.cy) / this.height) * 0.4;
      this.mouse.targetRotY = ((e.clientX - this.cx) / this.width) * 0.55;
    });
  }

  init3DParticles() {
    this.particles = [];
    const isSun = this.theme === 'sun';

    for (let i = 0; i < this.numParticles; i++) {
      if (isSun) {
        // 3D Spherical coordinates for solar convective plasma
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const radius = 65 + Math.random() * 220;
        this.particles.push({
          theta,
          phi,
          radius,
          baseRadius: radius,
          radialSpeed: 0.3 + Math.random() * 0.8,
          orbitSpeed: 0.005 + Math.random() * 0.01,
          size: 1.2 + Math.random() * 3.5,
          alpha: 0.25 + Math.random() * 0.75,
          hue: 20 + Math.random() * 35, // amber to bright gold
          phase: Math.random() * Math.PI * 2
        });
      } else {
        // 3D Accretion Disk around Black Hole
        const angle = Math.random() * Math.PI * 2;
        const radius = 70 + Math.pow(Math.random(), 1.7) * 340;
        const speed = (0.42 / Math.sqrt(radius)) * (Math.random() > 0.04 ? 1 : -1);
        // Vertical dispersion (accretion disk thickness)
        const yOffset = (Math.random() - 0.5) * (radius * 0.12);
        this.particles.push({
          angle,
          radius,
          yOffset,
          speed,
          size: 0.9 + Math.random() * 2.8,
          alpha: 0.25 + Math.random() * 0.75,
          hue: Math.random() > 0.55 ? 182 + Math.random() * 18 : 272 + Math.random() * 38 // Cyan or Violet
        });
      }
    }
  }

  render() {
    this.time += 0.018;

    // Smooth camera rotation interpolation (LERP)
    this.cameraRot.x += (this.mouse.targetRotX - this.cameraRot.x) * 0.06;
    this.cameraRot.y += (this.mouse.targetRotY - this.cameraRot.y) * 0.06;

    this.ctx.clearRect(0, 0, this.width, this.height);

    if (this.theme === 'sun') {
      this.render3DSun();
    } else {
      this.render3DBlackHole();
    }

    this.animationFrameId = requestAnimationFrame(() => this.render());
  }

  /**
   * Projects 3D (x, y, z) into screen 2D (projX, projY, scale, depthZ)
   */
  project3D(x, y, z) {
    const cosY = Math.cos(this.cameraRot.y);
    const sinY = Math.sin(this.cameraRot.y);
    const cosX = Math.cos(this.cameraRot.x);
    const sinX = Math.sin(this.cameraRot.x);

    // Rotate around Y axis
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;

    // Rotate around X axis
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const cameraDist = 580;
    const fov = 460;
    const scale = fov / (cameraDist + z2);

    return {
      x: this.cx + x1 * scale,
      y: this.cy + y2 * scale,
      scale: Math.max(0.1, scale),
      z: z2
    };
  }

  render3DBlackHole() {
    const { ctx, cx, cy, time } = this;
    const coreRadius = 55;

    // 1. Gravitational Lensing Outer Volumetric Glow
    const lensGrad = ctx.createRadialGradient(cx, cy, coreRadius * 0.6, cx, cy, coreRadius * 4.8);
    lensGrad.addColorStop(0, 'rgba(0, 223, 216, 0.28)');
    lensGrad.addColorStop(0.35, 'rgba(121, 40, 202, 0.18)');
    lensGrad.addColorStop(0.75, 'rgba(14, 14, 32, 0.06)');
    lensGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius * 4.8, 0, Math.PI * 2);
    ctx.fill();

    // 2. Compute 3D positions of Accretion Disk particles
    const projectedParticles = [];
    for (const p of this.particles) {
      p.angle += p.speed;

      // 3D coordinates on inclined accretion disk plane
      const pX = Math.cos(p.angle) * p.radius;
      const pY = p.yOffset + Math.sin(p.angle * 2 + time) * 6; // subtle vertical wave
      const pZ = Math.sin(p.angle) * p.radius;

      const proj = this.project3D(pX, pY, pZ);

      // Relativistic Doppler boosting: particles moving toward viewer appear brighter
      const doppler = Math.sin(p.angle - this.cameraRot.y);
      const bright = Math.min(1, Math.max(0.15, p.alpha + doppler * 0.35));

      projectedParticles.push({
        ...proj,
        size: p.size * proj.scale,
        alpha: bright,
        hue: p.hue
      });
    }

    // Sort particles by Z depth (Painter's algorithm: draw far particles first)
    projectedParticles.sort((a, b) => b.z - a.z);

    // Draw background particles (behind black hole center, z > 0)
    for (const p of projectedParticles) {
      if (p.z > 0) {
        ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${p.alpha * 0.75})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, p.size), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Central Event Horizon 3D Sphere & Photon Sphere (z = 0)
    // Photon Sphere Outer Ring
    ctx.save();
    ctx.shadowColor = '#00dfd8';
    ctx.shadowBlur = 30;
    ctx.strokeStyle = 'rgba(0, 223, 216, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Secondary Violet Ring
    ctx.save();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3D Void Core (The Singularity)
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreRadius);
    coreGrad.addColorStop(0, '#010103');
    coreGrad.addColorStop(0.85, '#040409');
    coreGrad.addColorStop(1, '#00dfd8');

    ctx.save();
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw foreground particles (in front of black hole center, z <= 0)
    for (const p of projectedParticles) {
      if (p.z <= 0) {
        ctx.fillStyle = `hsla(${p.hue}, 95%, 72%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * 1.15), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  render3DSun() {
    const { ctx, cx, cy, time } = this;
    const coreRadius = 60;

    // 1. 3D Solar Corona Outer Volumetric Atmosphere
    const coronaGrad = ctx.createRadialGradient(cx, cy, coreRadius * 0.7, cx, cy, coreRadius * 5.2);
    coronaGrad.addColorStop(0, 'rgba(255, 240, 160, 0.58)');
    coronaGrad.addColorStop(0.28, 'rgba(245, 158, 11, 0.38)');
    coronaGrad.addColorStop(0.6, 'rgba(239, 68, 68, 0.2)');
    coronaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = coronaGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius * 5.2, 0, Math.PI * 2);
    ctx.fill();

    // 2. 3D Prominence Magnetic Arcs (curving loops in 3D)
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const arcAngle = (i * Math.PI) / 3.5 + time * 0.06;
      const arcHeight = 35 + Math.sin(time * 2 + i) * 22;

      // Start, control point, end in 3D
      const s3D = { x: Math.cos(arcAngle) * coreRadius, y: Math.sin(arcAngle) * coreRadius, z: 0 };
      const cp3D = {
        x: Math.cos(arcAngle) * (coreRadius + arcHeight * 1.8),
        y: Math.sin(arcAngle) * (coreRadius + arcHeight * 1.8),
        z: Math.sin(time + i) * 35
      };
      const e3D = { x: Math.cos(arcAngle + 0.35) * coreRadius, y: Math.sin(arcAngle + 0.35) * coreRadius, z: 0 };

      const sp = this.project3D(s3D.x, s3D.y, s3D.z);
      const cp = this.project3D(cp3D.x, cp3D.y, cp3D.z);
      const ep = this.project3D(e3D.x, e3D.y, e3D.z);

      ctx.strokeStyle = `rgba(251, 191, 36, ${0.4 + Math.sin(time * 3 + i) * 0.25})`;
      ctx.lineWidth = 2.8 * cp.scale;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.quadraticCurveTo(cp.x, cp.y, ep.x, ep.y);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 3D Eruptive Plasma Particles
    const projected = [];
    for (const p of this.particles) {
      p.theta += p.orbitSpeed;
      p.radius += p.radialSpeed;
      if (p.radius > 320) {
        p.radius = coreRadius + Math.random() * 15;
      }

      // Convert spherical (theta, phi, radius) to Cartesian (x, y, z)
      const pX = p.radius * Math.sin(p.phi) * Math.cos(p.theta);
      const pY = p.radius * Math.sin(p.phi) * Math.sin(p.theta);
      const pZ = p.radius * Math.cos(p.phi);

      const proj = this.project3D(pX, pY, pZ);
      projected.push({
        ...proj,
        size: p.size * proj.scale,
        alpha: p.alpha,
        hue: p.hue
      });
    }

    // Sort by depth
    projected.sort((a, b) => b.z - a.z);

    // Draw background solar particles
    for (const p of projected) {
      if (p.z > 0) {
        ctx.fillStyle = `hsla(${p.hue}, 95%, 60%, ${p.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, p.size), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Incandescent 3D Solar Core Disc
    const sunGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreRadius);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.3, '#fef08a');
    sunGrad.addColorStop(0.65, '#f59e0b');
    sunGrad.addColorStop(0.9, '#f97316');
    sunGrad.addColorStop(1, '#dc2626');

    ctx.save();
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 40;
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw foreground solar particles
    for (const p of projected) {
      if (p.z <= 0) {
        ctx.fillStyle = `hsla(${p.hue}, 100%, 72%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.1, p.size * 1.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  start() {
    if (!this.animationFrameId) {
      this.render();
    }
  }

  stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
}
