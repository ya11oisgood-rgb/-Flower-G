// ============================================================
// 🌸 夢幻花園 — 升級版
// 新增：
//   1. 點擊 / 觸控長出新花
//   2. 每朵花慢慢自轉（rot 每幀遞增）
//   3. iOS 點擊啟動畫面（解決 AudioContext 限制）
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
let started      = false; // 是否已通過啟動畫面

// ── setup ─────────────────────────────────────────────────
function setup() {
  createCanvas(windowWidth, windowHeight);

  bgBuffer = createGraphics(windowWidth, windowHeight);
  drawDreamBackground(bgBuffer);

  let types = ['daisy','daisy','poppy','poppy','cornflower','cornflower','blob','blob','blob'];
  for (let i = 0; i < FLOWER_COUNT; i++) {
    let yPos    = random(height * 0.18, height);
    let sizeMap = map(yPos, height * 0.18, height, 8, 100);
    flowers.push(makeFlower(random(types), yPos, sizeMap));
  }
  flowers.sort((a, b) => a.y - b.y);
}

// ── draw ──────────────────────────────────────────────────
function draw() {
  image(bgBuffer, 0, 0);

  // 啟動畫面（點擊前）
  if (!started) {
    drawStartScreen();
    return;
  }

  let rawVolume = useFallback
    ? abs(sin(frameCount * 0.04)) * 0.15
    : (micReady ? mic.getLevel() : 0);
  smoothVolume = lerp(smoothVolume, rawVolume, SMOOTH_FACTOR);

  for (let f of flowers) {
    // 每朵花自轉（速度各異）
    f.rot += f.rotSpeed;

    let swing       = sin(frameCount * f.speed + f.angleOffset) * SWING_AMOUNT;
    let bloom       = smoothVolume * VOLUME_MULTIPLIER * f.audioSensitivity;
    let currentSize = f.baseSize + bloom;
    drawFlower(f, currentSize, swing);
  }
}

// ── 啟動畫面 ──────────────────────────────────────────────
function drawStartScreen() {
  // 半透明白色遮罩
  fill(255, 255, 255, 160);
  noStroke();
  rect(0, 0, width, height);

  // 文字
  textAlign(CENTER, CENTER);
  textSize(22);
  fill(180, 100, 120);
  noStroke();
  text('🌸 點擊開始，讓花園聆聽你的聲音', width / 2, height / 2);
  textSize(14);
  fill(160, 120, 130);
  text('tap to start', width / 2, height / 2 + 38);
}

// ── 點擊：啟動麥克風 或 長出新花 ─────────────────────────
function mousePressed() {
  if (!started) {
    started = true;
    userStartAudio().then(() => {
      mic = new p5.AudioIn();
      mic.start(
        () => { micReady = true; },
        () => { useFallback = MIC_FALLBACK; }
      );
    });
    return;
  }

  // 在點擊位置長出一朵新花，並按 Y 重新排序
  let types = ['daisy','poppy','cornflower','blob'];
  let newFlower = makeFlower(random(types), mouseY, map(mouseY, 0, height, 8, 100));
  newFlower.x = mouseX;
  flowers.push(newFlower);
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
    rotSpeed:         random(-0.004, 0.004), // 自轉速度（正負決定方向）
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

// ── 繪製分派 ──────────────────────────────────────────────
function drawFlower(f, s, swing) {
  push();
  translate(f.x + swing, f.y);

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

  drawingContext.shadowBlur = 0;
  pop();
}

// ── 雛菊 ──────────────────────────────────────────────────
function drawDaisy(f, s) {
  let [r, g, b] = f.color;
  let pc = f.petalCount;

  drawingContext.shadowBlur  = s * 2.2;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.55)`;

  push();
  rotate(f.rot);
  fill(r, g, b, 210);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    ellipse(s * 0.52, 0, s * 0.18, s * 0.65);
  }
  fill(255, 255, 255, 90);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    ellipse(s * 0.32, 0, s * 0.1, s * 0.38);
  }
  pop();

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

  drawingContext.shadowBlur  = s * 2.5;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.6)`;

  push();
  rotate(f.rot);
  for (let i = 0; i < pc; i++) {
    rotate(TWO_PI / pc);
    fill(r, g, b, 215);
    ellipse(s * 0.38, 0, s * 0.85, s * 0.78);
    fill(min(r+70,255), min(g+50,255), min(b+50,255), 90);
    ellipse(s * 0.28, 0, s * 0.42, s * 0.36);
  }
  pop();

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
    ellipse(0,         0,        s * 0.18, s * 0.48);
    ellipse( s * 0.1, -s * 0.1, s * 0.12, s * 0.28);
    ellipse( s * 0.1,  s * 0.1, s * 0.12, s * 0.28);
    pop();
  }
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

  drawingContext.shadowBlur  = s * 3.5;
  drawingContext.shadowColor = `rgba(${r},${g},${b},0.7)`;

  for (let i = 5; i > 0; i--) {
    let alpha = map(i, 5, 1, 18, 140);
    let sc    = map(i, 5, 1, 2.8, 0.55);
    fill(r, g, b, alpha);
    ellipse(0, 0, s * sc * random(0.92, 1.08), s * sc * random(0.88, 1.06));
  }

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