// ============================================================
// 🌸 夢幻花園 — 朦朧光暈版
// 花型：雛菊、罌粟花、矢車菊、光暈球
// 朦朧感來源：shadowBlur + 多層半透明橢圓雙管齊下
// ============================================================

const FLOWER_COUNT      = 38;
const VOLUME_MULTIPLIER = 200;
const SMOOTH_FACTOR     = 0.1;
const SWING_AMOUNT      = 30;
const MIC_FALLBACK      = true;

let mic;
let flowers      = [];
let bgBuffer;
let smoothVolume = 0;
let micReady     = false;
let useFallback  = false;

// ── setup ─────────────────────────────────────────────────
function setup() {
  createCanvas(windowWidth, windowHeight);

  bgBuffer = createGraphics(windowWidth, windowHeight);
  drawDreamBackground(bgBuffer);

  userStartAudio();
  mic = new p5.AudioIn();
  mic.start(
    () => { micReady = true; },
    () => { useFallback = MIC_FALLBACK; }
  );

  let types = ['daisy','daisy','poppy','poppy','cornflower','cornflower','blob','blob','blob'];

  for (let i = 0; i < FLOWER_COUNT; i++) {
    let yPos    = random(height * 0.18, height);
    let sizeMap = map(yPos, height * 0.18, height, 8, 100);
    let type    = random(types);
    flowers.push(makeFlower(type, yPos, sizeMap));
  }

  flowers.sort((a, b) => a.y - b.y);
}

// ── 花型工廠 ──────────────────────────────────────────────
function makeFlower(type, yPos, sizeMap) {
  let base = {
    x:                random(-20, width + 20),
    y:                yPos,
    baseSize:         sizeMap,
    speed:            random(0.02, 0.05),
    angleOffset:      random(TWO_PI),
    audioSensitivity: random(1.5, 3.5),
    type:             type,
    rot:              random(TWO_PI),
  };

  if (type === 'daisy') {
    base.petalCount = floor(random(12, 20));
    base.color      = random([[255,255,255],[255,240,240],[220,240,255],[255,250,210]]);
    base.coreColor  = random([[255,210,0],[255,180,0],[255,150,0]]);

  } else if (type === 'poppy') {
    base.petalCount = floor(random(4, 6));
    base.color      = random([[220,40,40],[200,30,60],[255,80,30],[240,60,80]]);
    base.coreColor  = [30, 20, 10];

  } else if (type === 'cornflower') {
    base.petalCount = floor(random(10, 16));
    base.color      = random([[50,80,220],[100,60,210],[60,160,240],[180,80,200]]);
    base.coreColor  = [200, 220, 255];

  } else if (type === 'blob') {
    base.color = random([
      [255,160,190],[200,170,240],[255,220,230],
      [160,200,255],[255,230,130],[180,230,180]
    ]);
  }

  return base;
}

// ── draw ──────────────────────────────────────────────────
function draw() {
  image(bgBuffer, 0, 0);

  let rawVolume = useFallback
    ? abs(sin(frameCount * 0.04)) * 0.15
    : (micReady ? mic.getLevel() : 0);
  smoothVolume = lerp(smoothVolume, rawVolume, SMOOTH_FACTOR);

  for (let f of flowers) {
    let swing       = sin(frameCount * f.speed + f.angleOffset) * SWING_AMOUNT;
    let bloom       = smoothVolume * VOLUME_MULTIPLIER * f.audioSensitivity;
    let currentSize = f.baseSize + bloom;
    drawFlower(f, currentSize, swing);
  }
}

// ── 繪製分派 ──────────────────────────────────────────────
function drawFlower(f, s, swing) {
  push();
  translate(f.x + swing, f.y);

  // 花莖（blob 不需要）
  if (f.type !== 'blob') {
    let stemH = height - f.y;
    stroke(80, 150, 100, 80);
    strokeWeight(1.5);
    noFill();
    bezier(0, 0, swing * 0.3, stemH * 0.3, swing * 0.6, stemH * 0.6, 0, stemH);
  }

  noStroke();

  if      (f.type === 'daisy')      drawDaisy(f, s);
  else if (f.type === 'poppy')      drawPoppy(f, s);
  else if (f.type === 'cornflower') drawCornflower(f, s);
  else if (f.type === 'blob')       drawBlob(f, s);

  // 每次 pop 前重置 shadowBlur，避免影響其他繪製
  drawingContext.shadowBlur = 0;
  pop();
}

// ── 雛菊 ──────────────────────────────────────────────────
function drawDaisy(f, s) {
  let [r, g, b] = f.color;
  let pc = f.petalCount;

  // 噴槍光暈
  drawingContext.shadowBlur  = s * 2.2;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.55)`;

  push();
  rotate(f.rot);

  // 外層花瓣
  fill(r, g, b, 210);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    ellipse(s * 0.52, 0, s * 0.18, s * 0.65);
  }

  // 內層半透明白，增加朦朧層次
  fill(255, 255, 255, 90);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    ellipse(s * 0.32, 0, s * 0.1, s * 0.38);
  }
  pop();

  // 花蕊光暈
  let [cr, cg, cb] = f.coreColor;
  drawingContext.shadowBlur  = s * 0.6;
  drawingContext.shadowColor = `rgba(${cr},${cg},${cb},0.9)`;
  fill(cr, cg, cb, 110);
  ellipse(0, 0, s * 0.42);
  fill(cr, cg, cb);
  ellipse(0, 0, s * 0.28);
  fill(160, 100, 0);
  ellipse(0, 0, s * 0.12);
}

// ── 罌粟花 ────────────────────────────────────────────────
function drawPoppy(f, s) {
  let [r, g, b] = f.color;
  let pc = f.petalCount;

  // 噴槍光暈
  drawingContext.shadowBlur  = s * 2.5;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.6)`;

  push();
  rotate(f.rot);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    // 圓潤大花瓣
    fill(r, g, b, 215);
    ellipse(s * 0.38, 0, s * 0.85, s * 0.78);
    // 花瓣內側亮紋（朦朧感來源之一）
    fill(min(r+70,255), min(g+50,255), min(b+50,255), 90);
    ellipse(s * 0.28, 0, s * 0.42, s * 0.36);
  }
  pop();

  // 花蕊
  let [cr, cg, cb] = f.coreColor;
  drawingContext.shadowBlur  = s * 0.3;
  drawingContext.shadowColor = `rgba(80,180,80,0.7)`;
  fill(cr, cg, cb, 200);
  ellipse(0, 0, s * 0.28);
  fill(20, 60, 20);
  ellipse(0, 0, s * 0.16);
  fill(255, 255, 255, 150);
  ellipse(-s * 0.04, -s * 0.04, s * 0.07);
}

// ── 矢車菊 ────────────────────────────────────────────────
function drawCornflower(f, s) {
  let [r, g, b] = f.color;
  let pc = f.petalCount;

  drawingContext.shadowBlur  = s * 2.0;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.55)`;

  push();
  rotate(f.rot);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    fill(r, g, b, 195);
    push();
    translate(s * 0.4, 0);
    ellipse(0,        0,        s * 0.18, s * 0.48);
    ellipse( s * 0.1, -s * 0.1, s * 0.12, s * 0.28);
    ellipse( s * 0.1,  s * 0.1, s * 0.12, s * 0.28);
    pop();
  }
  // 內層白色半透明增加霧感
  fill(255, 255, 255, 70);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    ellipse(s * 0.28, 0, s * 0.09, s * 0.28);
  }
  pop();

  let [cr, cg, cb] = f.coreColor;
  drawingContext.shadowBlur  = s * 0.5;
  drawingContext.shadowColor = `rgba(${cr},${cg},${cb},0.8)`;
  fill(cr, cg, cb, 190);
  ellipse(0, 0, s * 0.3);
  fill(255, 255, 255, 210);
  ellipse(0, 0, s * 0.15);
}

// ── 朦朧光暈球 ────────────────────────────────────────────
function drawBlob(f, s) {
  let [r, g, b] = f.color;

  // shadowBlur 是朦朧球的靈魂
  drawingContext.shadowBlur  = s * 3.5;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.7)`;

  // 多層漸褪橢圓，完全複製原版噴槍質感
  for (let i = 5; i > 0; i--) {
    let alpha = map(i, 5, 1, 18, 140);
    let sc    = map(i, 5, 1, 2.8, 0.55);
    fill(r, g, b, alpha);
    ellipse(0, 0, s * sc * random(0.92, 1.08), s * sc * random(0.88, 1.06));
  }

  // 核心亮點
  drawingContext.shadowBlur = s * 0.8;
  fill(min(r+90,255), min(g+90,255), min(b+90,255), 190);
  ellipse(0, 0, s * 0.38);
  fill(255, 255, 255, 130);
  ellipse(-s * 0.07, -s * 0.07, s * 0.16);
}

// ── 背景（離屏，只畫一次）────────────────────────────────
function drawDreamBackground(g) {
  for (let i = 0; i < g.height; i++) {
    let inter = map(i, 0, g.height, 0, 1);
    let c;
    if (inter < 0.4) {
      c = lerpColor(color(165,205,245), color(255,185,200), map(inter,0,0.4,0,1));
    } else if (inter < 0.7) {
      c = lerpColor(color(255,185,200), color(255,235,175), map(inter,0.4,0.7,0,1));
    } else {
      c = lerpColor(color(255,235,175), color(110,185,125), map(inter,0.7,1,0,1));
    }
    g.stroke(c);
    g.line(0, i, g.width, i);
  }
}

// ── 視窗大小改變時重繪 ────────────────────────────────────
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  bgBuffer = createGraphics(windowWidth, windowHeight);
  drawDreamBackground(bgBuffer);
}