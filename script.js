gsap.registerPlugin(ScrollTrigger);

// ─────────────────────────────────────────
// SECTION 3: PINNED BOTTLE + TEXT SCROLL
// ─────────────────────────────────────────

// Pin the bottle while copy blocks scroll past
gsap.to(".pinned-bottle", {
  scrollTrigger: {
    trigger: ".feature-section",
    pin: ".feature-center",
    scrub: 1,
    start: "top top",
    end: "bottom bottom",
  }
});

// Animate each copy block: fade in → stay → fade out
gsap.utils.toArray(".feature-copy").forEach((copy, i) => {
  // Fade in
  gsap.fromTo(copy,
    { opacity: 0, y: 40 },
    {
      opacity: 1,
      y: 0,
      scrollTrigger: {
        trigger: copy,
        start: "top 75%",
        end: "top 40%",
        scrub: 1,
      }
    }
  );

  // Fade out
  gsap.to(copy, {
    opacity: 0,
    y: -40,
    scrollTrigger: {
      trigger: copy,
      start: "bottom 50%",
      end: "bottom 20%",
      scrub: 1,
    }
  });
});


// ─────────────────────────────────────────
// SECTION 4: DARK UVC GLOW FADE IN
// ─────────────────────────────────────────

gsap.fromTo(".glow-bottle",
  { opacity: 0, scale: 0.85, filter: "blur(10px)" },
  {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    duration: 1,
    scrollTrigger: {
      trigger: ".glow-section",
      start: "top 70%",
      end: "top 20%",
      scrub: 1,
    }
  }
);

// Glow section background color shift on scroll
gsap.to(".glow-section", {
  backgroundColor: "#0d0020",
  scrollTrigger: {
    trigger: ".glow-section",
    start: "top 80%",
    end: "top 0%",
    scrub: 1,
  }
});


// ─────────────────────────────────────────
// SECTION 5: HORIZONTAL PRODUCT SCROLL
// ─────────────────────────────────────────

const cards = gsap.utils.toArray(".product-card");

gsap.to(".product-scroll-container", {
  x: () => -(document.querySelector(".product-scroll-container").scrollWidth - window.innerWidth + 60),
  ease: "none",
  scrollTrigger: {
    trigger: ".product-scroll-section",
    pin: true,
    scrub: 1,
    start: "top top",
    end: () => "+=" + (document.querySelector(".product-scroll-container").scrollWidth - window.innerWidth + 60),
    invalidateOnRefresh: true,
  }
});


// ─────────────────────────────────────────
// SECTION 6: LOTTIE ANIMATION
// ─────────────────────────────────────────

lottie.loadAnimation({
  container: document.getElementById("lottie-container"),
  path: "./assets/animations/bottle.json",
  renderer: "svg",
  loop: true,
  autoplay: true,
});


// ─────────────────────────────────────────
// NAVBAR: Hide on scroll down, show on up
// ─────────────────────────────────────────

let lastScroll = 0;
window.addEventListener("scroll", () => {
  const current = window.scrollY;
  const nav = document.querySelector(".navbar");
  if (current > lastScroll && current > 80) {
    nav.style.transform = "translateY(-100%)";
  } else {
    nav.style.transform = "translateY(0)";
  }
  lastScroll = current;
});

// ─────────────────────────────────────────
// SECTION 4: WEBGL GLOW CANVAS
// ─────────────────────────────────────────

const canvas = document.getElementById("glow-canvas");
const gl = canvas.getContext("webgl");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

const vertexShaderSrc = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentShaderSrc = `
  precision mediump float;
  uniform float u_time;
  uniform float u_scroll;
  uniform vec2 u_resolution;

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    vec2 center = vec2(0.5, 0.5);
    float dist = distance(uv, center);

    // Purple to blue shift based on scroll
    vec3 purple = vec3(0.48, 0.12, 1.0);
    vec3 blue   = vec3(0.1,  0.4,  1.0);
    vec3 color  = mix(purple, blue, u_scroll);

    // Pulsing glow
    float glow = 0.12 / dist * (0.6 + 0.2 * sin(u_time * 1.5));
    float alpha = glow * (1.0 - smoothstep(0.3, 0.9, dist));

    gl_FragColor = vec4(color * glow, alpha * 0.6);
  }
`;

function createShader(type, src) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return shader;
}

const program = gl.createProgram();
gl.attachShader(program, createShader(gl.VERTEX_SHADER, vertexShaderSrc));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fragmentShaderSrc));
gl.linkProgram(program);
gl.useProgram(program);

// Full screen quad
const positions = new Float32Array([-1,-1, 1,-1, -1,1, 1,1]);
const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

const posLoc = gl.getAttribLocation(program, "a_position");
gl.enableVertexAttribArray(posLoc);
gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

// Uniforms
const uTime       = gl.getUniformLocation(program, "u_time");
const uScroll     = gl.getUniformLocation(program, "u_scroll");
const uResolution = gl.getUniformLocation(program, "u_resolution");

// Blending for transparent glow
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

let scrollProgress = 0;

ScrollTrigger.create({
  trigger: ".glow-section",
  start: "top bottom",
  end: "bottom top",
  onUpdate: (self) => {
    scrollProgress = self.progress;
  }
});

function render(time) {
  time *= 0.001;
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(uTime, time);
  gl.uniform1f(uScroll, scrollProgress);
  gl.uniform2f(uResolution, canvas.width, canvas.height);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

gsap.fromTo("#lottie-container",
  { opacity: 0, y: 60 },
  {
    opacity: 1,
    y: 0,
    duration: 1,
    scrollTrigger: {
      trigger: ".lottie-section",
      start: "top 70%",
      end: "top 30%",
      scrub: 1,
    }
  }
);

// ─────────────────────────────────────────
// SECTION 7: FOOTER ANIMATIONS
// ─────────────────────────────────────────

// Heading fade in from bottom
gsap.fromTo(".footer h2",
  { opacity: 0, y: 80 },
  {
    opacity: 1,
    y: 0,
    duration: 1,
    scrollTrigger: {
      trigger: ".footer",
      start: "top 75%",
      end: "top 40%",
      scrub: 1,
    }
  }
);

// CTA button pop in
gsap.fromTo(".cta-btn",
  { opacity: 0, scale: 0.8 },
  {
    opacity: 1,
    scale: 1,
    duration: 0.8,
    scrollTrigger: {
      trigger: ".footer",
      start: "top 60%",
      end: "top 30%",
      scrub: 1,
    }
  }
);