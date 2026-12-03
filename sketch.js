// 宣告 Three.js 渲染器與透視攝影機變數
let renderer; // Three.js WebGL 渲染器
let camera; // Three.js 透視攝影機

// 攝影機軌道與視角控制參數
let camAzimuth = Math.PI / 4; // 水平方位角（預設 45 度，位於右上方）
let camElevation = Math.PI / 4; // 垂直俯仰角（預設 45 度往下看）
let viewSize = 36; // 縮放視圖大小（透過滑鼠滾輪調整此數值來縮放）

// 滑鼠拖曳旋轉狀態追蹤變數
let isDragging = false; // 記錄滑鼠左鍵是否正在按住拖曳
let prevMouseX = 0; // 記錄上一幀的滑鼠 X 座標

// p5.js 初始化函式（程式啟動時執行一次）
function setup() {
  // 建立與視窗同寬高的 p5.js 畫布（用於接收滑鼠事件）
  let cnv = createCanvas(windowWidth, windowHeight);
  // 將 p5 畫布設為絕對定位並透明，覆蓋在上方以攔截滑鼠互動
  cnv.position(0, 0);
  cnv.style('z-index', '10');

  // 初始化 Three.js WebGL 渲染器並開啟抗鋸齒
  renderer = new THREE.WebGLRenderer({ antialias: true });
  // 設定渲染器輸出尺寸為整個瀏覽器視窗
  renderer.setSize(windowWidth, windowHeight);
  // 設定裝置像素比，讓高解析度螢幕畫面更清晰
  renderer.setPixelRatio(window.devicePixelRatio);
  // 啟用渲染器的陰影貼圖功能
  renderer.shadowMap.enabled = true;
  // 設定陰影類型為 PCFSoftShadowMap，產生柔和邊緣的陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 將渲染器的 DOM 元素定位在底層並加入網頁中
  renderer.domElement.style.position = 'fixed';
  renderer.domElement.style.top = '0';
  renderer.domElement.style.left = '0';
  renderer.domElement.style.zIndex = '1';
  document.body.appendChild(renderer.domElement);

  // 建立 Three.js 透視攝影機（初始視角 45 度，長寬比，近裁剪面 0.1，遠裁剪面 500）
  camera = new THREE.PerspectiveCamera(45, windowWidth / windowHeight, 0.1, 500);

  // 呼叫 scene.js 中的函式建立 3D 場景與所有物件
  initScene();
  // 根據初始角度與 viewSize 更新一次攝影機位置
  updateCameraTransform();
}

// p5.js 繪圖迴圈（每秒執行約 60 次）
function draw() {
  // 清除 p5.js 透明覆蓋層的畫面
  clear();

  // 1. 滑鼠游標上下移動控制攝影機視角（FOV 由 50 度到 20 度）
  // 將滑鼠 Y 座標（0 在最上方，height 在最下方）線性映射為 50 度到 20 度
  let mappedFov = map(mouseY, 0, height, 50, 20, true);
  // 使用線性插值（lerp）讓視角變化更加平滑自然
  camera.fov = lerp(camera.fov, mappedFov, 0.12);
  // 變更透視攝影機的 fov 後，必須呼叫此函式重新計算投影矩陣
  camera.updateProjectionMatrix();

  // 2. 更新場景中所有走路與騎腳踏車的角色位置及櫻花花瓣飄落動畫
  updateScene(millis() / 1000);

  // 3. 更新攝影機的 3D 空間座標與注視點
  updateCameraTransform();

  // 4. 使用 Three.js 渲染器繪製整個 3D 場景
  renderer.render(scene, camera);
}

// 計算並更新透視攝影機在 3D 空間中的位置
function updateCameraTransform() {
  // 根據 viewSize 與目前的視角（FOV）換算攝影機距離目標點的半徑，實現透過 viewSize 縮放
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const radius = viewSize / (2 * Math.tan(fovRad / 2));

  // 使用球座標公式計算攝影機相對於場景中心點的 X、Y、Z 座標
  const camX = radius * Math.cos(camElevation) * Math.sin(camAzimuth);
  const camY = radius * Math.sin(camElevation);
  const camZ = radius * Math.cos(camElevation) * Math.cos(camAzimuth);

  // 設定攝影機的位置
  camera.position.set(camX, camY, camZ);
  // 讓攝影機始終朝向三個平台之間的中央區域 (-2, 0, -2)
  camera.lookAt(-2, 0, -2);
}

// p5.js 滑鼠按下事件：當按下滑鼠左鍵時啟動旋轉模式
function mousePressed() {
  // 檢查是否為滑鼠左鍵（LEFT）
  if (mouseButton === LEFT) {
    // 標記開始拖曳
    isDragging = true;
    // 記錄按下瞬間的滑鼠水平位置
    prevMouseX = mouseX;
  }
}

// p5.js 滑鼠拖曳事件：按住左鍵水平移動時旋轉攝影機角度
function mouseDragged() {
  // 確認處於左鍵拖曳狀態
  if (isDragging) {
    // 計算滑鼠水平移動的距離差值
    let deltaX = mouseX - prevMouseX;
    // 根據滑鼠移動距離調整攝影機的水平方位角
    camAzimuth -= deltaX * 0.008;
    // 更新上一幀的滑鼠 X 座標
    prevMouseX = mouseX;
  }
}

// p5.js 滑鼠放開事件：結束旋轉狀態
function mouseReleased() {
  // 取消拖曳標記
  isDragging = false;
}

// p5.js 滑鼠滾輪事件：改變 viewSize 來達成場景縮放
function mouseWheel(event) {
  // 根據滾輪滾動方向增減 viewSize 數值
  viewSize += event.delta * 0.025;
  // 限制 viewSize 的最小與最大值，避免縮放過大或過小導致穿模
  viewSize = constrain(viewSize, 12, 85);
  // 回傳 false 防止瀏覽器頁面跟著上下捲動
  return false;
}

// p5.js 視窗大小改變事件：自動調整畫布與攝影機比例
function windowResized() {
  // 調整 p5.js 畫布尺寸
  resizeCanvas(windowWidth, windowHeight);
  // 更新 Three.js 攝影機的長寬比
  camera.aspect = windowWidth / windowHeight;
  // 重新計算攝影機投影矩陣
  camera.updateProjectionMatrix();
  // 調整 Three.js 渲染器尺寸
  renderer.setSize(windowWidth, windowHeight);
}