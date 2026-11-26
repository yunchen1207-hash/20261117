let bgImage; // 儲存背景圖片 bg/3.png
let bgOffsetX = 0; // 記錄背景水平捲動偏移量（負值代表背景往左移動）
let characterSprite; // 儲存角色一的精靈圖
let walkSprite; // 儲存角色一的走路精靈圖
let magicSprite; // 儲存角色一的施法精靈圖
let magicEffectSprite; // 儲存角色一的魔法特效精靈圖

let char2StopSprite; // 儲存角色二的站立精靈圖（2/stop/stop.png）
let char2ActionSprite; // 儲存角色二的動作精靈圖（2/action/action.png）

let characterX; // 儲存角色一目前的水平中心位置
let isWalking = false; // 記錄角色是否已切換為走路動畫
let facingDirection = 1; // 記錄角色朝向（1 為右，-1 為左）
let isCasting = false; // 記錄角色是否正在播放施法動畫
let magicStartFrame = 0; // 記錄施法動畫開始時的畫面計數
let magicDirection = 1; // 記錄施法時鎖定的方向
let spaceIsDown = false; // 記錄空白鍵是否已按住以避免重複觸發
let activeEffects = []; // 儲存目前畫面上飛行中的魔法特效

// 數學問答與回饋特效狀態
let quizActive = false; // 是否正在顯示數學題目視窗
let quizCompletedThisApproach = false; // 本次靠近是否已完成作答
let wasNearChar2 = false; // 上一影格是否靠近角色二
let currentQuiz = null; // 儲存目前題目 { question, options, answer }
let quizButtons = []; // 儲存四個選項按鈕的座標與尺寸

let feedbackEffectType = null; // 'fireworks' | 'lightning' | null
let feedbackEndTime = 0; // 特效結束時間戳記（millis）
let fireworkParticles = []; // 煙火粒子陣列
let lastFireworkBurst = 0; // 上次煙火施放時間
let lightningBolts = []; // 閃電路徑陣列
let lastLightningTime = 0; // 上次閃電產生時間

const frameCountInSprite = 10; // 設定精靈圖包含的影格數
const frameWidth = 139.5; // 設定每個影格的寬度（1395 除以 10）
const frameHeight = 196; // 設定每個影格的高度
const walkFrameCount = 9; // 設定走路精靈圖包含的影格數
const walkFrameWidth = 1246 / walkFrameCount; // 計算走路動畫每格的寬度
const walkFrameHeight = 198; // 設定走路動畫每格的高度
const magicFrameCount = 4; // 設定施法精靈圖包含的影格數
const magicFrameWidth = 1039 / magicFrameCount; // 計算施法動畫每格的寬度
const magicFrameHeight = 146; // 設定施法動畫每格的高度
const effectFrameCount = 5; // 設定魔法特效精靈圖包含的影格數
const effectFrameWidth = 740 / effectFrameCount; // 計算魔法特效每格的寬度
const effectFrameHeight = 19; // 設定魔法特效每格的高度

const char2StopFrameCount = 8; // 角色二站立精靈圖影格數
const char2StopFrameWidth = 699 / char2StopFrameCount; // 角色二站立每格寬度（全寬 699）
const char2StopFrameHeight = 190; // 角色二站立每格高度（高 190）

const char2ActionFrameCount = 10; // 角色二動作精靈圖影格數
const char2ActionFrameWidth = 1775 / char2ActionFrameCount; // 角色二動作每格寬度（全寬 1775）
const char2ActionFrameHeight = 177; // 角色二動作每格高度（高 177）

const framesPerStep = 8; // 設定動畫每隔幾個畫面更新一格

function preload() { // 在畫布建立前載入圖片資源
  bgImage = loadImage("bg/3.png"); // 載入背景圖片 bg/3.png
  characterSprite = loadImage("1/stop/stop.png"); // 載入角色一的十格精靈圖
  walkSprite = loadImage("1/walk/walk.png"); // 載入角色一的九格走路精靈圖
  magicSprite = loadImage("1/magic/magic.png"); // 載入角色一的四格施法精靈圖
  magicEffectSprite = loadImage("1/magic_effect/magic_effect.png"); // 載入五格魔法特效精靈圖

  char2StopSprite = loadImage("2/stop/stop.png"); // 載入角色二八格站立精靈圖
  char2ActionSprite = loadImage("2/action/action.png"); // 載入角色二十格動作精靈圖
} // 結束圖片載入函式

function setup() { // 初始化畫布與繪圖模式
  createCanvas(windowWidth, windowHeight); // 建立符合視窗尺寸的畫布
  imageMode(CENTER); // 讓座標代表影格的中心點
  characterX = (width * 2) / 3; // 將角色初始位置設在畫布寬度的三分之二處
  frameRate(60); // 將動畫更新速率設定為每秒六十格
} // 結束初始化函式

function generateMathQuiz() { // 產生一題隨機加法選擇題與四個選項
  const a = floor(random(1, 50));
  const b = floor(random(1, 50));
  const answer = a + b;
  const optionsSet = new Set([answer]);

  while (optionsSet.size < 4) {
    const offset = random([-10, -5, -3, -2, -1, 1, 2, 3, 5, 10]);
    const wrong = answer + offset;
    if (wrong > 0) {
      optionsSet.add(wrong);
    }
  }

  const options = shuffle(Array.from(optionsSet));
  return {
    question: `${a} + ${b} = ?`,
    options,
    answer
  };
}

function triggerFeedbackEffect(type) { // 啟動 3 秒答對煙火或答錯閃電特效
  feedbackEffectType = type;
  feedbackEndTime = millis() + 3000;
  fireworkParticles = [];
  lightningBolts = [];
  lastFireworkBurst = 0;
  lastLightningTime = 0;
}

function spawnFireworkBurst(x, y) { // 在指定座標產生一朵煙火粒子
  const palette = [
    [255, 89, 94],
    [255, 202, 58],
    [138, 201, 38],
    [25, 130, 196],
    [106, 76, 147],
    [255, 150, 200]
  ];
  const baseColor = random(palette);
  const count = 48;
  for (let i = 0; i < count; i++) {
    const angle = (TWO_PI * i) / count + random(-0.08, 0.08);
    const speed = random(2.5, 8.5);
    fireworkParticles.push({
      x,
      y,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      alpha: 255,
      size: random(4, 8),
      color: baseColor
    });
  }
}

function createLightningBolt() { // 產生一道從天而降的鋸齒閃電
  const startX = random(width * 0.15, width * 0.85);
  let currX = startX;
  let currY = 0;
  const points = [{ x: currX, y: currY }];
  const segments = 14;
  const stepY = (height * 0.88) / segments;

  for (let i = 0; i < segments; i++) {
    currX += random(-45, 45);
    currY += stepY + random(-10, 15);
    points.push({ x: currX, y: currY });
  }

  lightningBolts.push({
    points,
    alpha: 255,
    thickness: random(3, 6)
  });
}

function draw() { // 每個畫面更新一次背景與角色
  background("#87CEEB"); // 預設底色避免圖片載入前空白

  // 計算單張背景圖片依畫布高度等比例縮放後的寬度（確保至少與畫布同寬以完整覆蓋畫面）
  const bgAspect = bgImage && bgImage.height > 0 ? bgImage.width / bgImage.height : 1;
  const singleBgWidth = max(width, height * bgAspect);
  const singleBgHeight = height;

  // 計算三張背景串接後的可捲動範圍
  const minBgOffset = width - singleBgWidth * 2;
  const maxBgOffset = singleBgWidth;
  const anchorX = (width * 2) / 3; // 角色在捲動模式下的基準水平位置

  const movingRight = keyIsDown(RIGHT_ARROW); // 檢查右方向鍵目前是否按住
  const movingLeft = keyIsDown(LEFT_ARROW); // 檢查左方向鍵目前是否按住
  isWalking = movingRight || movingLeft; // 沒有按住左右鍵時切回站立動畫
  const movementStep = constrain(width * 0.004, 2, 8); // 依畫布寬度計算適合不同裝置的移動速度

  // 維持角色高度為畫布高度的 1/3，寬度依原圖寬高比等比例縮放
  const characterScale = (height / 3) / frameHeight;
  const characterWidth = frameWidth * characterScale; // 計算角色基本顯示寬度
  const characterHeight = height / 3;

  if (movingRight) { // 按住右方向鍵
    isWalking = true; // 切換至走路動畫
    facingDirection = 1; // 設定角色朝向右方
    if (characterX < anchorX) {
      // 若角色先前因碰到最左邊界而往左移動，先讓角色走回基準點再捲動背景
      characterX = min(anchorX, characterX + movementStep);
    } else if (bgOffsetX > minBgOffset) {
      // 背景尚未到達最右邊，背景往左移動
      bgOffsetX = max(minBgOffset, bgOffsetX - movementStep);
    } else {
      // 背景已到達最右邊，暫停背景捲動並改為角色向右移動
      characterX += movementStep; // 讓角色向右移動
    }
  } else if (movingLeft) { // 按住左方向鍵
    isWalking = true; // 切換至走路動畫
    facingDirection = -1; // 設定角色朝向左方
    if (characterX > anchorX) {
      // 若角色先前因碰到最右邊界而往右移動，先讓角色走回基準點再捲動背景
      characterX = max(anchorX, characterX - movementStep);
    } else if (bgOffsetX < maxBgOffset) {
      // 背景尚未到達最左邊，背景往右移動
      bgOffsetX = min(maxBgOffset, bgOffsetX + movementStep);
    } else {
      // 背景已到達最左邊，暫停背景捲動並改為角色向左移動
      characterX -= movementStep; // 讓角色向左移動
    }
  }

  // 限制角色中心避免超出畫布左右邊界
  characterX = constrain(characterX, characterWidth / 2, width - characterWidth / 2);

  // 若正在播放閃電特效，加入輕微畫面震動
  push();
  if (feedbackEffectType === "lightning" && millis() < feedbackEndTime) {
    translate(random(-6, 6), random(-4, 4));
  }

  // 繪製三張左右串接的背景圖片（i = -1 為最左邊背景圖，0 為中間，1 為右邊）
  if (bgImage) {
    push();
    imageMode(CORNER); // 背景使用左上角座標對齊無縫串接
    for (let i = -1; i <= 1; i++) {
      const drawX = bgOffsetX + i * singleBgWidth;
      image(bgImage, drawX, 0, singleBgWidth, singleBgHeight);
    }
    pop();
  }

  // 角色二位於最左邊背景圖（i = -1）的中間
  const leftmostBgCenterX = bgOffsetX - singleBgWidth * 0.5;
  const char2X = leftmostBgCenterX;

  // 判斷角色一是否接近角色二，並決定角色二動畫與轉向
  const distanceToChar2 = abs(characterX - char2X);
  const proximityThreshold = max(characterWidth, singleBgWidth * 0.18); // 靠近判定距離
  const isNearChar2 = distanceToChar2 <= proximityThreshold;

  // 偵測靠近與離開狀態變化，控制數學題目方框顯示
  if (isNearChar2 && !wasNearChar2) {
    quizCompletedThisApproach = false;
    currentQuiz = generateMathQuiz();
    quizActive = true;
  } else if (!isNearChar2) {
    quizActive = false;
    quizCompletedThisApproach = false;
  }
  wasNearChar2 = isNearChar2;

  // 角色一在角色二左邊時轉向（-1 為面向左，1 為面向右）
  const char2Facing = characterX < char2X ? -1 : 1;

  const char2ActiveSprite = isNearChar2 ? char2ActionSprite : char2StopSprite;
  const char2ActiveFrameCount = isNearChar2 ? char2ActionFrameCount : char2StopFrameCount;
  const char2ActiveFrameWidth = isNearChar2 ? char2ActionFrameWidth : char2StopFrameWidth;
  const char2ActiveFrameHeight = isNearChar2 ? char2ActionFrameHeight : char2StopFrameHeight;

  const char2Scale = (height / 3) / char2ActiveFrameHeight;
  const char2DisplayWidth = char2ActiveFrameWidth * char2Scale;
  const char2DisplayHeight = char2ActiveFrameHeight * char2Scale;
  const char2Y = height - char2DisplayHeight / 2;
  const char2FrameIndex = floor(frameCount / framesPerStep) % char2ActiveFrameCount;
  const char2SourceX = char2FrameIndex * char2ActiveFrameWidth;

  if (char2ActiveSprite) {
    push();
    translate(char2X, char2Y);
    scale(char2Facing, 1);
    image(
      char2ActiveSprite,
      0,
      0,
      char2DisplayWidth,
      char2DisplayHeight,
      char2SourceX,
      0,
      char2ActiveFrameWidth,
      char2ActiveFrameHeight
    );
    pop();
  }

  if (isCasting && frameCount - magicStartFrame >= magicFrameCount * framesPerStep) { // 檢查施法動畫是否已完整播放一次
    isCasting = false; // 結束施法動畫並恢復一般角色動作
    activeEffects.push({ x: characterX + magicDirection * characterWidth / 2, y: height - characterHeight * 0.58, direction: magicDirection }); // 在角色前方建立朝施法方向飛行的特效
  } // 結束施法動畫完成判斷

  const activeSprite = isCasting ? magicSprite : isWalking ? walkSprite : characterSprite; // 根據角色狀態選擇施法、走路或站立精靈圖
  const activeFrameCount = isCasting ? magicFrameCount : isWalking ? walkFrameCount : frameCountInSprite; // 取得目前精靈圖的影格總數
  const activeFrameWidth = isCasting ? magicFrameWidth : isWalking ? walkFrameWidth : frameWidth; // 取得目前精靈圖每格的寬度
  const activeFrameHeight = isCasting ? magicFrameHeight : isWalking ? walkFrameHeight : frameHeight; // 取得目前精靈圖每格的高度
  const elapsedMagicFrames = frameCount - magicStartFrame; // 計算施法動畫已播放的畫面數
  const frameIndex = isCasting ? floor(elapsedMagicFrames / framesPerStep) : floor(frameCount / framesPerStep) % activeFrameCount; // 計算目前要顯示的精靈影格
  const sourceX = frameIndex * activeFrameWidth; // 計算目前影格在精靈圖中的水平起點
  const activeWidth = activeFrameWidth * characterScale; // 計算目前角色影格的顯示寬度
  const activeHeight = activeFrameHeight * characterScale; // 計算目前角色影格的顯示高度
  const characterY = height - activeHeight / 2; // 將目前角色影格底部對齊畫布底部

  push(); // 暫存目前的繪圖座標轉換狀態
  translate(characterX, characterY); // 將繪圖原點移至角色中心
  scale(isCasting ? magicDirection : facingDirection, 1); // 依施法或角色朝向決定是否水平翻轉
  image(activeSprite, 0, 0, activeWidth, activeHeight, sourceX, 0, activeFrameWidth, activeFrameHeight); // 裁切並繪製目前角色影格
  pop(); // 還原繪圖座標轉換狀態

  const effectScale = characterScale; // 使用角色縮放倍率讓特效適應不同畫布
  const effectWidth = effectFrameWidth * effectScale; // 計算特效影格的顯示寬度
  const effectHeight = effectFrameHeight * effectScale; // 計算特效影格的顯示高度
  const effectSpeed = max(6, width * 0.008); // 依畫布寬度計算特效飛行速度
  for (let effectIndex = activeEffects.length - 1; effectIndex >= 0; effectIndex--) { // 由後往前更新所有飛行中的特效
    const effect = activeEffects[effectIndex]; // 取得目前更新的特效資料
    effect.x += effect.direction * effectSpeed; // 依特效方向更新水平位置
    if (effect.x > width || effect.x < 0) { // 判斷特效是否已抵達畫布左右邊緣
      activeEffects.splice(effectIndex, 1); // 移除已飛出畫布的特效
      continue; // 略過已移除特效的繪製
    } // 結束特效邊界判斷
    const effectFrameIndex = floor(frameCount / framesPerStep) % effectFrameCount; // 計算特效目前播放的影格
    push(); // 暫存目前的繪圖座標轉換狀態
    translate(effect.x, effect.y); // 將繪圖原點移至特效中心
    scale(effect.direction, 1); // 依飛行方向翻轉特效影格
    image(magicEffectSprite, 0, 0, effectWidth, effectHeight, effectFrameIndex * effectFrameWidth, 0, effectFrameWidth, effectFrameHeight); // 裁切並繪製目前特效影格
    pop(); // 還原繪圖座標轉換狀態
  } // 結束飛行中特效更新迴圈

  pop(); // 結束震動位移群組

  // 繪製答對（煙火）或答錯（閃電）三秒特效
  drawFeedbackEffects();

  // 當角色一接近角色二且尚未作答時，顯示上方黃色數學題目方框
  if (quizActive && !quizCompletedThisApproach && currentQuiz) {
    drawMathQuizBox();
  }
} // 結束繪圖函式

function drawMathQuizBox() { // 繪製上方中央透明黃色方框與四個選項按鈕
  const boxW = width / 3;
  const boxH = height / 2;
  const boxX = width / 2 - boxW / 2; // 方框水平置中對準畫布中間
  const boxY = 20; // 方框上方靠近畫布上方

  push();
  rectMode(CORNER);

  // 透明度為 90 的黃色方框
  fill(255, 235, 59, 90);
  stroke(230, 180, 0, 200);
  strokeWeight(3);
  rect(boxX, boxY, boxW, boxH, 16);

  // 標題與數學加法題目文字
  noStroke();
  fill(35, 35, 35);
  textAlign(CENTER, CENTER);
  textSize(constrain(boxW * 0.06, 16, 26));
  text("數學加法挑戰", width / 2, boxY + boxH * 0.14);

  textStyle(BOLD);
  textSize(constrain(boxW * 0.11, 24, 48));
  text(currentQuiz.question, width / 2, boxY + boxH * 0.32);
  textStyle(NORMAL);

  // 四個選項按鈕（2x2 網格排列於方框下半部）
  quizButtons = [];
  const cols = 2;
  const rows = 2;
  const paddingX = boxW * 0.1;
  const gapX = boxW * 0.08;
  const gapY = boxH * 0.06;
  const areaTop = boxY + boxH * 0.48;
  const areaHeight = boxH * 0.44;
  const btnW = (boxW - paddingX * 2 - gapX) / cols;
  const btnH = (areaHeight - gapY) / rows;

  for (let i = 0; i < currentQuiz.options.length; i++) {
    const col = i % cols;
    const row = floor(i / cols);
    const btnX = boxX + paddingX + col * (btnW + gapX);
    const btnY = areaTop + row * (btnH + gapY);
    const optionValue = currentQuiz.options[i];

    const isHover =
      mouseX >= btnX &&
      mouseX <= btnX + btnW &&
      mouseY >= btnY &&
      mouseY <= btnY + btnH;

    // 按鈕底色與懸停效果
    fill(isHover ? color(255, 255, 255, 245) : color(255, 255, 255, 205));
    stroke(80, 80, 80, 180);
    strokeWeight(2);
    rect(btnX, btnY, btnW, btnH, 10);

    // 按鈕文字
    noStroke();
    fill(20, 20, 20);
    textSize(constrain(btnH * 0.42, 18, 32));
    text(optionValue, btnX + btnW / 2, btnY + btnH / 2);

    quizButtons.push({
      x: btnX,
      y: btnY,
      w: btnW,
      h: btnH,
      value: optionValue
    });
  }
  pop();
}

function drawFeedbackEffects() { // 繪製三秒煙火與閃電特效
  if (!feedbackEffectType) return;

  const now = millis();
  if (now >= feedbackEndTime && fireworkParticles.length === 0 && lightningBolts.length === 0) {
    feedbackEffectType = null;
    return;
  }

  if (feedbackEffectType === "fireworks") {
    // 3 秒內持續施放煙火
    if (now < feedbackEndTime && now - lastFireworkBurst > 350) {
      spawnFireworkBurst(random(width * 0.2, width * 0.8), random(height * 0.15, height * 0.55));
      lastFireworkBurst = now;
    }

    push();
    noStroke();
    for (let i = fireworkParticles.length - 1; i >= 0; i--) {
      const p = fireworkParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12; // 重力下墜效果
      p.vx *= 0.98;
      p.alpha -= 4.5;

      if (p.alpha <= 0) {
        fireworkParticles.splice(i, 1);
        continue;
      }

      fill(p.color[0], p.color[1], p.color[2], p.alpha);
      circle(p.x, p.y, p.size);
    }

    if (now < feedbackEndTime) {
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(constrain(width * 0.04, 28, 56));
      fill(255, 240, 80, 240);
      stroke(180, 90, 0, 220);
      strokeWeight(4);
      text("答對了！太棒了！", width / 2, height * 0.18);
    }
    pop();
  } else if (feedbackEffectType === "lightning") {
    // 3 秒內持續產生閃電與閃光
    if (now < feedbackEndTime && now - lastLightningTime > 260) {
      createLightningBolt();
      if (random() < 0.5) createLightningBolt();
      lastLightningTime = now;
    }

    push();
    // 陰暗雷雨氛圍遮罩
    if (now < feedbackEndTime) {
      rectMode(CORNER);
      noStroke();
      fill(20, 25, 45, 95);
      rect(0, 0, width, height);
    }

    for (let i = lightningBolts.length - 1; i >= 0; i--) {
      const bolt = lightningBolts[i];
      bolt.alpha -= 18;
      if (bolt.alpha <= 0) {
        lightningBolts.splice(i, 1);
        continue;
      }

      // 閃電外發光
      noFill();
      stroke(140, 200, 255, bolt.alpha * 0.5);
      strokeWeight(bolt.thickness * 3);
      beginShape();
      for (const pt of bolt.points) vertex(pt.x, pt.y);
      endShape();

      // 閃電核心亮白光束
      stroke(255, 255, 255, bolt.alpha);
      strokeWeight(bolt.thickness);
      beginShape();
      for (const pt of bolt.points) vertex(pt.x, pt.y);
      endShape();
    }

    if (now < feedbackEndTime) {
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(constrain(width * 0.04, 28, 56));
      fill(255, 100, 100, 240);
      stroke(60, 0, 0, 220);
      strokeWeight(4);
      text("答錯囉！再試一次！", width / 2, height * 0.18);
    }
    pop();
  }
}

function mousePressed() { // 偵測點擊選項按鈕作答
  if (!quizActive || quizCompletedThisApproach || !currentQuiz) return;

  for (const btn of quizButtons) {
    if (
      mouseX >= btn.x &&
      mouseX <= btn.x + btn.w &&
      mouseY >= btn.y &&
      mouseY <= btn.y + btn.h
    ) {
      quizCompletedThisApproach = true;
      quizActive = false;

      if (btn.value === currentQuiz.answer) {
        triggerFeedbackEffect("fireworks"); // 答對觸發 3 秒煙火
      } else {
        triggerFeedbackEffect("lightning"); // 答錯觸發 3 秒閃電
      }
      break;
    }
  }
}

function keyPressed() { // 按下方向鍵時切換角色狀態與朝向
  if (keyCode === RIGHT_ARROW) { // 判斷是否按下右方向鍵
    isWalking = true; // 啟用走路動畫
    facingDirection = 1; // 讓角色面向右方
    return false; // 防止方向鍵捲動網頁
  } // 結束右方向鍵判斷
  if (keyCode === LEFT_ARROW) { // 判斷是否按下左方向鍵
    isWalking = true; // 啟用走路動畫
    facingDirection = -1; // 讓角色面向左方
    return false; // 防止方向鍵捲動網頁
  } // 結束左方向鍵判斷
  if (keyCode === 32) { // 判斷是否按下空白鍵
    if (!spaceIsDown && !isCasting) { // 僅在空白鍵新按下且角色未施法時觸發
      isCasting = true; // 開始播放施法動畫
      magicStartFrame = frameCount; // 記錄施法動畫的起始畫面
      magicDirection = facingDirection; // 鎖定施法當下角色面向
    } // 結束施法啟動判斷
    spaceIsDown = true; // 記錄空白鍵已按住以避免連續觸發
    return false; // 防止空白鍵捲動網頁
  } // 結束空白鍵判斷
} // 結束按鍵事件處理函式

function keyReleased() { // 鍵盤按鍵放開時更新按鍵狀態
  if (keyCode === 32) { // 判斷放開的是否為空白鍵
    spaceIsDown = false; // 允許下次按空白鍵重新施法
  } // 結束空白鍵放開判斷
} // 結束按鍵放開事件處理函式

function windowResized() { // 視窗尺寸改變時重新調整畫布
  resizeCanvas(windowWidth, windowHeight); // 將畫布同步為新的視窗尺寸
  characterX = constrain(characterX, 1, width - 1); // 將角色位置限制在縮放後畫布內
} // 結束視窗縮放處理函式