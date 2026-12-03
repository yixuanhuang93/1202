// 宣告全域變數以供 sketch.js 存取場景與動態物件
let scene; // Three.js 場景物件
let dynamicAgents = []; // 存放所有會移動的路人與腳踏車騎士陣列
let sakuraPetals; // 存放空中飄落的粉色櫻花花瓣粒子系統物件
let petalVelocities = []; // 存放每片櫻花花瓣的獨立飄落速度與擺動相位參數

// 初始化整個 3D 場景的主函式
function initScene() {
  // 建立一個新的 Three.js 場景
  scene = new THREE.Scene();
  // 設定場景背景顏色為淡藍色（淡水河岸晴空色調）
  scene.background = new THREE.Color(0xbbe6f5);
  // 加入淡藍色距離霧氣，讓遠處水面自然融合
  scene.fog = new THREE.FogExp2(0xbbe6f5, 0.008);

  // 呼叫各個模組建構函式
  setupLights(); // 設定環境光與產生柔和陰影的平行光
  createWater(); // 建立淡藍色水面
  createPlatformsAndBridges(); // 建立三塊黃黑斜條紋方形平台與黃色欄杆橋樑
  populateProps(); // 在三座平台上蓋滿淡水老街特色店家、粉色櫻花樹、長椅與路燈
  createMovingPeople(); // 建立逛街的路人與騎腳踏車的人
  createSakuraPetals(); // 建立空中緩緩飄落的粉色櫻花花瓣粒子系統
}

// 設定場景燈光與柔和陰影
function setupLights() {
  // 建立半球光，模擬天空藍光與淡藍水面反射光，提亮暗部
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x87ceeb, 0.68);
  // 設定半球光位於場景正上方
  hemiLight.position.set(0, 50, 0);
  // 將半球光加入場景
  scene.add(hemiLight);

  // 建立平行光模擬淡水午後暖金色陽光，用來產生陰影
  const dirLight = new THREE.DirectionalLight(0xffedd5, 0.9);
  // 設定光源從右上方照射
  dirLight.position.set(25, 45, 25);
  // 開啟平行光投射陰影的功能
  dirLight.castShadow = true;

  // 設定陰影貼圖解析度為 2048x2048，讓陰影邊緣細膩
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  // 設定陰影攝影機的涵蓋範圍，確保三個平台都在陰影區內
  const d = 38;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  // 設定陰影攝影機的近裁剪面與遠裁剪面
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 120;
  // 微調陰影偏移量，避免表面產生條紋雜訊
  dirLight.shadow.bias = -0.0005;
  // 設定柔和陰影的模糊半徑（搭配 PCFSoftShadowMap 使用）
  dirLight.shadow.radius = 4;

  // 將平行光加入場景
  scene.add(dirLight);
}

// 建立淡藍色水面
function createWater() {
  // 建立一個巨大的平面幾何體作為淡水河面
  const waterGeo = new THREE.PlaneGeometry(300, 300);
  // 使用標準網格材質，設定淡藍色與微弱水波反光質感
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x74ccf4, // 淡藍色水體
    roughness: 0.25, // 較低粗糙度呈現水面波光
    metalness: 0.1 // 些微金屬感增加反射層次
  });
  // 組合幾何體與材質建立水面網格
  const water = new THREE.Mesh(waterGeo, waterMat);
  // 將平面繞 X 軸旋轉 -90 度使其水平放置
  water.rotation.x = -Math.PI / 2;
  // 設定水面高度略低於平台頂面
  water.position.y = -0.5;
  // 允許水面接收物體投射下來的陰影
  water.receiveShadow = true;
  // 將水面加入場景
  scene.add(water);
}

// 動態繪製平台側面黃黑斜條紋材質的輔助函式
function createHazardStripeTexture() {
  // 建立一個 HTML5 Canvas 畫布用來繪製貼圖
  const canvas = document.createElement('canvas');
  // 設定貼圖寬度為 128 像素
  canvas.width = 128;
  // 設定貼圖高度為 128 像素
  canvas.height = 128;
  // 取得 2D 繪圖環境
  const ctx = canvas.getContext('2d');

  // 先將整個畫布填滿亮黃色
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);

  // 設定斜條紋顏色為深炭黑色
  ctx.fillStyle = '#1e293b';
  // 透過迴圈繪製多條 45 度傾斜的黑色平行四邊形條紋
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath(); // 開始新路徑
    ctx.moveTo(i, 0); // 左上點
    ctx.lineTo(i + 16, 0); // 右上點
    ctx.lineTo(i - 16, 128); // 右下點
    ctx.lineTo(i - 32, 128); // 左下點
    ctx.closePath(); // 封閉路徑
    ctx.fill(); // 填滿黑色
  }

  // 將 Canvas 轉換為 Three.js 貼圖物件
  const texture = new THREE.CanvasTexture(canvas);
  // 設定水平方向重複平鋪
  texture.wrapS = THREE.RepeatWrapping;
  // 設定垂直方向重複平鋪
  texture.wrapT = THREE.RepeatWrapping;
  // 設定貼圖在平台側面重複的次數，保持條紋比例
  texture.repeat.set(8, 1);
  // 回傳製作完成的斜條紋貼圖
  return texture;
}

// 建立單一浮動方形平台的函式
function createSinglePlatform(x, z, size) {
  // 取得黃黑斜條紋貼圖
  const stripeTex = createHazardStripeTexture();
  // 建立平台側面的黃黑斜條紋材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 });
  // 建立平台頂面的淡米灰石板材質（模擬淡水老街石板步道）
  const topMat = new THREE.MeshStandardMaterial({ color: 0xebe5dc, roughness: 0.85 });
  // 建立平台底面的深色材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x334155 });

  // 依照 BoxGeometry 六個面的順序（右、左、上、下、前、後）分配材質
  const materials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
  // 建立方形平台幾何體（寬度 size，高度 1.2，深度 size）
  const geo = new THREE.BoxGeometry(size, 1.2, size);
  // 建立平台網格物件
  const platform = new THREE.Mesh(geo, materials);
  // 設定平台座標，使頂面剛好位於 y = 0 的高度
  platform.position.set(x, -0.6, z);
  // 開啟接收陰影
  platform.receiveShadow = true;
  // 開啟投射陰影
  platform.castShadow = true;
  // 將平台加入場景
  scene.add(platform);
}

// 建立帶有黃色欄杆的連接橋樑
function createBridge(x1, z1, x2, z2, width) {
  // 建立一個群組來收納橋面與兩側欄杆
  const bridgeGroup = new THREE.Group();
  // 計算起點到終點的 X 軸差值
  const dx = x2 - x1;
  // 計算起點到終點的 Z 軸差值
  const dz = z2 - z1;
  // 使用畢氏定理計算橋樑總長度
  const length = Math.sqrt(dx * dx + dz * dz);
  // 計算橋樑的旋轉角度（繞 Y 軸）
  const angle = Math.atan2(dx, dz);

  // 建立橋面木板/混凝土幾何體
  const deckGeo = new THREE.BoxGeometry(width, 0.3, length);
  // 設定橋面為暖灰色
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc7, roughness: 0.7 });
  // 建立橋面網格
  const deck = new THREE.Mesh(deckGeo, deckMat);
  // 設定橋面高度與平台齊平
  deck.position.y = -0.15;
  // 橋面接收與投射陰影
  deck.receiveShadow = true;
  deck.castShadow = true;
  // 將橋面加入橋樑群組
  bridgeGroup.add(deck);

  // 建立黃色欄杆的統一材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  // 計算左右兩側欄杆的 X 軸偏移位置
  const sideOffsets = [-width / 2 + 0.15, width / 2 - 0.15];

  // 分別為左右兩側建立欄杆扶手與支柱
  sideOffsets.forEach((offsetX) => {
    // 建立上方水平橫桿幾何體
    const topRailGeo = new THREE.BoxGeometry(0.12, 0.12, length);
    // 建立橫桿網格
    const topRail = new THREE.Mesh(topRailGeo, railMat);
    // 設定橫桿高度在橋面上方 0.9 單位處
    topRail.position.set(offsetX, 0.9, 0);
    // 開啟陰影
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    // 加入群組
    bridgeGroup.add(topRail);

    // 計算需要放置幾根垂直欄杆支柱
    const postCount = Math.floor(length / 1.5);
    // 建立單根垂直支柱幾何體
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8);
    // 使用迴圈沿著橋樑長度等距放置垂直支柱
    for (let i = 0; i <= postCount; i++) {
      // 計算每根支柱在 Z 軸上的相對位置
      const posZ = -length / 2 + (length / postCount) * i;
      // 建立支柱網格
      const post = new THREE.Mesh(postGeo, railMat);
      // 設定支柱位置
      post.position.set(offsetX, 0.45, posZ);
      // 開啟陰影
      post.castShadow = true;
      // 加入群組
      bridgeGroup.add(post);
    }
  });

  // 將整個橋樑群組移動到兩平台的中點位置
  bridgeGroup.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
  // 旋轉橋樑使其對準兩個平台
  bridgeGroup.rotation.y = angle;
  // 將橋樑加入場景
  scene.add(bridgeGroup);
}

// 建立三塊方形平台與連接它們的橋樑
function createPlatformsAndBridges() {
  // 平台 1（左上方主平台 - 淡水阿給與鐵蛋魚酥老街）：中心 (-11, -11)，邊長 14
  createSinglePlatform(-11, -11, 14);
  // 平台 2（右上方平台 - 阿媽酸梅湯與古早味現烤蛋糕街）：中心 (11, -11)，邊長 14
  createSinglePlatform(11, -11, 14);
  // 平台 3（左下方平台 - 渡船頭巨無霸霜淇淋與花枝丸街）：中心 (-11, 11)，邊長 14
  createSinglePlatform(-11, 11, 14);

  // 建立平台 1 與平台 2 之間的水平橋樑（連接 (-4, -11) 到 (4, -11)）
  createBridge(-4, -11, 4, -11, 3.2);
  // 建立平台 1 與平台 3 之間的垂直橋樑（連接 (-11, -4) 到 (-11, 4)）
  createBridge(-11, -4, -11, 4, 3.2);
}

// 建立粉色多邊形櫻花樹（圓柱樹幹 + 三顆大小不同的粉色多面體球）
function createPolygonTree(x, z, pinkStyle) {
  // 建立樹木群組
  const treeGroup = new THREE.Group();

  // 建立圓柱體樹幹幾何體（上細下粗，8邊形低多邊形風格）
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 1.8, 8);
  // 設定樹幹為深櫻木棕色材質
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.9 });
  // 建立樹幹網格
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  // 設定樹幹高度使其底部貼齊地面
  trunk.position.y = 0.9;
  // 開啟樹幹陰影
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  // 將樹幹加入樹木群組
  treeGroup.add(trunk);

  // 依據 pinkStyle 切換三種不同的櫻花粉色調組合
  const palettes = [
    [0xf472b6, 0xfbcfe8, 0xf9a8d4], // 組合 0：經典吉野櫻粉
    [0xf9a8d4, 0xfce7f3, 0xec4899], // 組合 1：淺雪櫻粉混桃紅
    [0xec4899, 0xf472b6, 0xfda4af]  // 組合 2：濃郁山櫻桃粉
  ];
  const chosenColors = palettes[pinkStyle % palettes.length];

  // 定義三顆大小不同、位置錯落的多面體球（IcosahedronGeometry 二十面體）
  const crownSpecs = [
    { radius: 1.15, x: 0, y: 2.3, z: 0, color: chosenColors[0] }, // 第一顆：主樹冠（最大）
    { radius: 0.85, x: 0.65, y: 1.95, z: 0.45, color: chosenColors[1] }, // 第二顆：側邊樹冠（中型）
    { radius: 0.7, x: -0.55, y: 2.1, z: -0.45, color: chosenColors[2] } // 第三顆：點綴樹冠（最小）
  ];

  // 透過迴圈建立這三顆粉色多面體球並加入樹木群組
  crownSpecs.forEach((spec) => {
    // 使用平面著色（flatShading）強調多面體的幾何切面質感
    const leafMat = new THREE.MeshStandardMaterial({
      color: spec.color, // 設定樹冠顏色
      roughness: 0.65, // 柔和霧面質感
      flatShading: true // 啟用低多邊形平面著色
    });
    // 建立正二十面體幾何體
    const crownGeo = new THREE.IcosahedronGeometry(spec.radius, 0);
    // 建立樹冠網格
    const crown = new THREE.Mesh(crownGeo, leafMat);
    // 設定相對位置與隨機旋轉角
    crown.position.set(spec.x, spec.y, spec.z);
    crown.rotation.set(Math.random(), Math.random(), Math.random());
    // 開啟樹冠投射與接收陰影
    crown.castShadow = true;
    crown.receiveShadow = true;
    // 加入樹木群組
    treeGroup.add(crown);
  });

  // 設定整棵粉色櫻花樹在平台上的座標
  treeGroup.position.set(x, 0, z);
  // 將樹木加入場景
  scene.add(treeGroup);
}

// 建立公園長椅（使用方塊與圓柱拼湊）
function createBench(x, z, rotY) {
  // 建立長椅群組
  const benchGroup = new THREE.Group();
  // 原木椅面材質
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
  // 鑄鐵黑椅腳材質
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

  // 椅面方塊
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.65), woodMat);
  seat.position.set(0, 0.45, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  benchGroup.add(seat);

  // 椅背方塊
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.1), woodMat);
  back.position.set(0, 0.75, -0.28);
  back.rotation.x = -0.15;
  back.castShadow = true;
  back.receiveShadow = true;
  benchGroup.add(back);

  // 四根圓柱椅腳
  const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8);
  [
    [-0.75, 0.225, 0.22],
    [0.75, 0.225, 0.22],
    [-0.75, 0.225, -0.22],
    [0.75, 0.225, -0.22]
  ].forEach((pos) => {
    const leg = new THREE.Mesh(legGeo, metalMat);
    leg.position.set(pos[0], pos[1], pos[2]);
    leg.castShadow = true;
    benchGroup.add(leg);
  });

  // 設定長椅位置與旋轉角並加入場景
  benchGroup.position.set(x, 0, z);
  benchGroup.rotation.y = rotY;
  scene.add(benchGroup);
}

// 建立路燈（圓柱燈柱 + 發光球體燈罩）
function createStreetLamp(x, z) {
  // 建立路燈群組
  const lampGroup = new THREE.Group();
  // 復古墨綠色鑄鐵燈柱材質
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.4 });
  // 暖黃色自發光燈泡材質
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.85
  });

  // 圓柱底座
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.3, 12), poleMat);
  base.position.y = 0.15;
  base.castShadow = true;
  lampGroup.add(base);

  // 圓柱燈桿
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 12), poleMat);
  pole.position.y = 1.6;
  pole.castShadow = true;
  lampGroup.add(pole);

  // 頂部球體燈罩
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), bulbMat);
  bulb.position.y = 3.35;
  lampGroup.add(bulb);

  // 設定路燈位置並加入場景
  lampGroup.position.set(x, 0, z);
  scene.add(lampGroup);
}

// 通用老街店面招牌貼圖產生器（可自訂店名、副標、底色與邊框色）
function createShopSignTexture(title, subtitle, bgColor, borderColor, textColor) {
  // 建立 HTML5 Canvas 畫布
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // 填滿招牌底色
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 繪製外框
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // 繪製主店名
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.font = 'bold 60px "Microsoft JhengHei", sans-serif';
  ctx.fillText(title, canvas.width / 2, 62);

  // 繪製副標題（招牌商品）
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 28px "Microsoft JhengHei", sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 120);

  // 回傳生成的 Three.js 貼圖
  return new THREE.CanvasTexture(canvas);
}

// 【店家 1】淡水老牌阿給・魚丸湯（平台 1 主店）
function createTamsuiAgeiShop(x, z, rotY) {
  const shopGroup = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

  // 店面主體方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.7, 3.2), wallMat);
  body.position.set(0, 1.35, -0.3);
  body.castShadow = true;
  body.receiveShadow = true;
  shopGroup.add(body);

  // 紅磚底座方塊
  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.65, 3.3), brickMat);
  baseTrim.position.set(0, 0.325, -0.3);
  baseTrim.castShadow = true;
  shopGroup.add(baseTrim);

  // 屋頂方塊
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.25, 3.6), roofMat);
  roof.position.set(0, 2.8, -0.3);
  roof.castShadow = true;
  shopGroup.add(roof);

  // 紅白相間遮雨棚（方塊陣列）
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  for (let i = 0; i < 8; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.1, 1.2),
      i % 2 === 0 ? redMat : whiteMat
    );
    slat.position.set(-1.925 + i * 0.55, 2.3, 1.8);
    slat.rotation.x = 0.28;
    slat.castShadow = true;
    shopGroup.add(slat);
  }

  // 橫式招牌方塊：「淡水老牌阿給」
  const signTex = createShopSignTexture(
    '淡水老牌阿給',
    '魚丸湯 ・ 炒冬粉 ・ 特調甜辣醬',
    '#fef08a',
    '#dc2626',
    '#b91c1c'
  );
  const backMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
  const frontMat = new THREE.MeshStandardMaterial({ map: signTex });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.05, 0.2),
    [backMat, backMat, backMat, backMat, frontMat, backMat]
  );
  sign.position.set(0, 3.45, 1.2);
  sign.castShadow = true;
  shopGroup.add(sign);

  // 不鏽鋼料理台方塊
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.9), steelMat);
  counter.position.set(-0.7, 0.45, 1.75);
  counter.castShadow = true;
  shopGroup.add(counter);

  // 三層竹蒸籠（圓柱）
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xd97706 });
  for (let t = 0; t < 3; t++) {
    const steamer = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.17, 16), bambooMat);
    steamer.position.set(-1.25, 0.98 + t * 0.17, 1.75);
    steamer.castShadow = true;
    shopGroup.add(steamer);
  }

  // 敞開蒸籠內的阿給（油豆腐方塊 + 魚漿球體）
  const tofuMat = new THREE.MeshStandardMaterial({ color: 0xea580c });
  const pasteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
  [[-0.45, 1.68], [-0.25, 1.68], [-0.45, 1.85], [-0.25, 1.85]].forEach((off) => {
    const tofu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.14), tofuMat);
    tofu.position.set(off[0], 0.96, off[1]);
    shopGroup.add(tofu);
    const paste = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pasteMat);
    paste.position.set(off[0], 1.03, off[1]);
    shopGroup.add(paste);
  });

  // 門前木桌與兩張紅色小圓凳
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x92400e });
  const stoolMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.75), tableMat);
  tableTop.position.set(1.35, 0.62, 2.0);
  tableTop.castShadow = true;
  shopGroup.add(tableTop);

  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 10), steelMat);
  tableLeg.position.set(1.35, 0.31, 2.0);
  shopGroup.add(tableLeg);

  [0.85, 1.85].forEach((sx) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.4, 12), stoolMat);
    stool.position.set(sx, 0.2, 2.0);
    stool.castShadow = true;
    shopGroup.add(stool);
  });

  shopGroup.position.set(x, 0, z);
  shopGroup.rotation.y = rotY;
  scene.add(shopGroup);
}

// 【店家 2】阿婆鐵蛋・許義魚酥名產老店（平台 1 側邊店面）
function createIronEggFishCrispShop(x, z, rotY) {
  const shopGroup = new THREE.Group();
  const redBrickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
  const woodWallMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  // 店面建築方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 2.8), woodWallMat);
  body.position.set(0, 1.3, -0.2);
  body.castShadow = true;
  body.receiveShadow = true;
  shopGroup.add(body);

  // 紅磚門柱方塊
  [-1.75, 1.75].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.6, 2.9), redBrickMat);
    pillar.position.set(px, 1.3, -0.2);
    pillar.castShadow = true;
    shopGroup.add(pillar);
  });

  // 屋頂方塊
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.2), roofMat);
  roof.position.set(0, 2.7, -0.2);
  roof.castShadow = true;
  shopGroup.add(roof);

  // 招牌：「阿婆鐵蛋・老街魚酥」
  const signTex = createShopSignTexture(
    '阿婆鐵蛋・魚酥',
    '淡水伴手禮 ・ 蝦酥 ・ 滷鳥蛋',
    '#fee2e2',
    '#991b1b',
    '#7f1d1d'
  );
  const backMat = new THREE.MeshStandardMaterial({ color: 0x991b1b });
  const frontMat = new THREE.MeshStandardMaterial({ map: signTex });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.95, 0.2),
    [backMat, backMat, backMat, backMat, frontMat, backMat]
  );
  sign.position.set(0, 3.25, 1.15);
  sign.castShadow = true;
  shopGroup.add(sign);

  // 商品展示櫃台（方塊）
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.85, 0.85), counterMat);
  counter.position.set(0, 0.425, 1.35);
  counter.castShadow = true;
  shopGroup.add(counter);

  // 左側展示：竹籃與黑金發亮的鐵蛋（圓柱籃 + 多顆深褐球體）
  const basketMat = new THREE.MeshStandardMaterial({ color: 0xd97706 });
  const ironEggMat = new THREE.MeshStandardMaterial({ color: 0x1c1008, roughness: 0.25 });
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.14, 14), basketMat);
  basket.position.set(-0.85, 0.9, 1.35);
  shopGroup.add(basket);

  for (let i = 0; i < 8; i++) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), ironEggMat);
    const angle = (i / 8) * Math.PI * 2;
    egg.position.set(-0.85 + Math.cos(angle) * 0.16, 0.98, 1.35 + Math.sin(angle) * 0.16);
    shopGroup.add(egg);
  }

  // 右側展示：堆成小山的金黃色「淡水魚酥」包裝圓筒（圓柱）
  const crispMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  [0.15, 0.55, 0.95].forEach((cx, idx) => {
    const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 12), crispMat);
    pack.position.set(cx, 1.06, 1.3 + (idx % 2) * 0.1);
    pack.castShadow = true;
    shopGroup.add(pack);
  });

  shopGroup.position.set(x, 0, z);
  shopGroup.rotation.y = rotY;
  scene.add(shopGroup);
}

// 【店家 3】阿媽的酸梅湯・古早味飲品鋪（平台 2 左側店面）
function createPlumJuiceShop(x, z, rotY) {
  const shopGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.75 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.65 });

  // 店面主體方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 2.8), creamWallMat);
  body.position.set(0, 1.3, -0.2);
  body.castShadow = true;
  body.receiveShadow = true;
  shopGroup.add(body);

  // 深綠色古早味屋簷方塊
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 3.3), tileRoofMat);
  roof.position.set(0, 2.7, -0.1);
  roof.castShadow = true;
  shopGroup.add(roof);

  // 招牌：「阿媽的酸梅湯」
  const signTex = createShopSignTexture(
    '阿媽的酸梅湯',
    '土窯古法熬煮 ・ 桂花烏梅汁',
    '#dcfce7',
    '#15803d',
    '#14532d'
  );
  const backMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
  const frontMat = new THREE.MeshStandardMaterial({ map: signTex });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.95, 0.2),
    [backMat, backMat, backMat, backMat, frontMat, backMat]
  );
  sign.position.set(0, 3.25, 1.15);
  sign.castShadow = true;
  shopGroup.add(sign);

  // 兩盞喜氣紅燈籠（球體）
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.5
  });
  [-1.65, 1.65].forEach((lx) => {
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), lanternMat);
    lantern.position.set(lx, 2.35, 1.45);
    shopGroup.add(lantern);
  });

  // 木造吧台方塊
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.85), woodMat);
  counter.position.set(0, 0.45, 1.35);
  counter.castShadow = true;
  shopGroup.add(counter);

  // 吧台上的大古早味酸梅湯陶甕（球體）
  const jarMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.4 });
  const jarBody = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), jarMat);
  jarBody.position.set(-0.7, 1.2, 1.35);
  jarBody.castShadow = true;
  shopGroup.add(jarBody);

  // 飲料杯（圓柱）
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xfef08a });
  [0.3, 0.65, 1.0].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.22, 10), cupMat);
    cup.position.set(cx, 1.01, 1.35);
    shopGroup.add(cup);
  });

  shopGroup.position.set(x, 0, z);
  shopGroup.rotation.y = rotY;
  scene.add(shopGroup);
}

// 【店家 4】源味古早味現烤蛋糕（平台 2 右側店面）
function createCastellaCakeShop(x, z, rotY) {
  const shopGroup = new THREE.Group();
  const warmOrangeMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.75 });
  const brownTrimMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65 });

  // 店面主體方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 2.8), warmOrangeMat);
  body.position.set(0, 1.3, -0.2);
  body.castShadow = true;
  body.receiveShadow = true;
  shopGroup.add(body);

  // 屋頂方塊
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.2), brownTrimMat);
  roof.position.set(0, 2.7, -0.2);
  roof.castShadow = true;
  shopGroup.add(roof);

  // 招牌：「古早味現烤蛋糕」
  const signTex = createShopSignTexture(
    '古早味現烤蛋糕',
    '原味黃金 ・ 爆漿起司 ・ 濃郁黑糖',
    '#fef3c7',
    '#d97706',
    '#92400e'
  );
  const backMat = new THREE.MeshStandardMaterial({ color: 0xd97706 });
  const frontMat = new THREE.MeshStandardMaterial({ map: signTex });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.95, 0.2),
    [backMat, backMat, backMat, backMat, frontMat, backMat]
  );
  sign.position.set(0, 3.25, 1.15);
  sign.castShadow = true;
  shopGroup.add(sign);

  // 木質展示台（方塊）
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.9), brownTrimMat);
  table.position.set(0, 0.425, 1.35);
  table.castShadow = true;
  shopGroup.add(table);

  // 剛出爐的厚切古早味現烤蛋糕（金黃蛋糕體 + 深焦糖烤色頂層方塊）
  const cakeBodyMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.8 });
  const cakeTopMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
  [-0.85, 0, 0.85].forEach((kx) => {
    const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.52), cakeBodyMat);
    sponge.position.set(kx, 0.97, 1.35);
    sponge.castShadow = true;
    shopGroup.add(sponge);

    const crust = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.52), cakeTopMat);
    crust.position.set(kx, 1.11, 1.35);
    shopGroup.add(crust);
  });

  shopGroup.position.set(x, 0, z);
  shopGroup.rotation.y = rotY;
  scene.add(shopGroup);
}

// 【店家 5】淡水巨無霸霜淇淋・花枝丸攤（平台 3 渡船頭街口名店）
function createGiantIceCreamShop(x, z, rotY) {
  const shopGroup = new THREE.Group();
  const skyBlueMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.7 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });

  // 店面主體方塊
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 2.8), skyBlueMat);
  body.position.set(0, 1.3, -0.2);
  body.castShadow = true;
  body.receiveShadow = true;
  shopGroup.add(body);

  // 藍色屋頂方塊
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.2), blueTrimMat);
  roof.position.set(0, 2.7, -0.2);
  roof.castShadow = true;
  shopGroup.add(roof);

  // 招牌：「巨無霸霜淇淋」
  const signTex = createShopSignTexture(
    '巨無霸霜淇淋',
    '淡水老街打卡 ・ 澎湖炸花枝丸',
    '#e0f2fe',
    '#0284c7',
    '#0369a1'
  );
  const backMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
  const frontMat = new THREE.MeshStandardMaterial({ map: signTex });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.95, 0.2),
    [backMat, backMat, backMat, backMat, frontMat, backMat]
  );
  sign.position.set(0, 3.25, 1.15);
  sign.castShadow = true;
  shopGroup.add(sign);

  // 攤位吧台（方塊）
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.88, 0.85), blueTrimMat);
  counter.position.set(0, 0.44, 1.35);
  counter.castShadow = true;
  shopGroup.add(counter);

  // 攤位上的炸花枝丸串（三顆金黃球體花枝丸）
  const fishBallMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.6 });
  [-0.5, 0.1, 0.7].forEach((bx) => {
    for (let b = 0; b < 3; b++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), fishBallMat);
      ball.position.set(bx, 0.98 + b * 0.16, 1.35);
      shopGroup.add(ball);
    }
  });

  // 店門口招牌地標：「超大支雙色巨無霸霜淇淋模型」（圓柱甜筒 + 層層球體冰淇淋）
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
  const vanillaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const strawberryMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 });

  // 甜筒底座（上寬下窄圓柱）
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.08, 0.95, 14), coneMat);
  cone.position.set(2.25, 0.48, 1.35);
  cone.castShadow = true;
  shopGroup.add(cone);

  // 層層堆高的雙色霜淇淋球體
  const swirlSpecs = [
    { r: 0.34, y: 1.05, mat: vanillaMat },
    { r: 0.29, y: 1.38, mat: strawberryMat },
    { r: 0.24, y: 1.66, mat: vanillaMat },
    { r: 0.18, y: 1.9, mat: strawberryMat },
    { r: 0.11, y: 2.08, mat: vanillaMat }
  ];
  swirlSpecs.forEach((sw) => {
    const scoop = new THREE.Mesh(new THREE.SphereGeometry(sw.r, 14, 14), sw.mat);
    scoop.position.set(2.25, sw.y, 1.35);
    scoop.castShadow = true;
    shopGroup.add(scoop);
  });

  shopGroup.position.set(x, 0, z);
  shopGroup.rotation.y = rotY;
  scene.add(shopGroup);
}

// 在三塊平台上配置所有淡水老街店家、粉色櫻花樹、長椅與路燈
function populateProps() {
  // --- 平台 1（左上方主平台，中心 -11, -11）：淡水阿給 + 阿婆鐵蛋魚酥街 ---
  createTamsuiAgeiShop(-11.5, -14.2, 0);               // 「淡水老牌阿給」
  createIronEggFishCrispShop(-15.2, -8.5, Math.PI / 2); // 「阿婆鐵蛋・魚酥」
  createPolygonTree(-16.2, -15.5, 0);                  // 粉色多邊形櫻花樹
  createPolygonTree(-6.2, -15.5, 1);                   // 淺粉櫻花樹
  createStreetLamp(-6.0, -8.2);                        // 靠近橋頭路燈
  createStreetLamp(-15.8, -12.8);                      // 左側路燈

  // --- 平台 2（右上方平台，中心 11, -11）：阿媽酸梅湯 + 古早味現烤蛋糕街 ---
  createPlumJuiceShop(8.5, -14.2, 0);                  // 「阿媽的酸梅湯」
  createCastellaCakeShop(13.8, -14.2, 0);              // 「古早味現烤蛋糕」
  createPolygonTree(16.2, -6.5, 2);                    // 桃粉多邊形櫻花樹
  createPolygonTree(6.8, -6.5, 0);                     // 櫻花粉多邊形樹
  createBench(11.5, -6.2, Math.PI);                    // 街邊休息長椅
  createStreetLamp(6.0, -14.2);                        // 橋頭路燈
  createStreetLamp(15.8, -10.5);                       // 右側路燈

  // --- 平台 3（左下方平台，中心 -11, 11）：巨無霸霜淇淋・花枝丸街 ---
  createGiantIceCreamShop(-11.2, 14.2, Math.PI);       // 「巨無霸霜淇淋・花枝丸」
  createPolygonTree(-16.0, 15.5, 1);                   // 淺粉多邊形櫻花樹
  createPolygonTree(-6.2, 15.5, 2);                    // 桃粉多邊形櫻花樹
  createPolygonTree(-16.0, 6.8, 0);                    // 吉野櫻粉色樹
  createBench(-6.2, 10.5, -Math.PI / 2);               // 街邊觀景長椅
  createStreetLamp(-14.2, 6.0);                        // 橋頭路燈
  createStreetLamp(-6.2, 7.2);                         // 街口路燈
}

// 建立逛老街的路人模型（方塊身體 + 球體頭部 + 圓柱四肢）
function createWalkerMesh(shirtColor) {
  const group = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a });

  // 球體頭部
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skinMat);
  head.position.y = 1.45;
  head.castShadow = true;
  group.add(head);

  // 方塊軀幹
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), shirtMat);
  body.position.y = 0.98;
  body.castShadow = true;
  group.add(body);

  // 圓柱雙腿
  const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.65, 8);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.35, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.35, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  group.userData = { leftLeg, rightLeg, animPhase: Math.random() * Math.PI * 2 };
  return group;
}

// 建立騎腳踏車的路人模型（圓柱車輪 + 方塊車架 + 騎士）
function createCyclistMesh(jacketColor) {
  const group = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a });

  // 扁圓柱前後車輪
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16);
  wheelGeo.rotateZ(Math.PI / 2);

  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
  frontWheel.position.set(0, 0.35, 0.55);
  frontWheel.castShadow = true;
  group.add(frontWheel);

  const backWheel = new THREE.Mesh(wheelGeo, wheelMat);
  backWheel.position.set(0, 0.35, -0.55);
  backWheel.castShadow = true;
  group.add(backWheel);

  // 車架方塊
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 1.1), frameMat);
  frame.position.set(0, 0.55, 0);
  frame.castShadow = true;
  group.add(frame);

  // 車把手圓柱
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), frameMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.92, 0.45);
  group.add(handleBar);

  // 騎士身體方塊與頭部球體
  const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.25), jacketMat);
  riderBody.position.set(0, 1.05, -0.1);
  riderBody.rotation.x = 0.3;
  riderBody.castShadow = true;
  group.add(riderBody);

  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skinMat);
  riderHead.position.set(0, 1.48, 0.02);
  riderHead.castShadow = true;
  group.add(riderHead);

  return group;
}

// 建立所有在淡水老街各店之間移動的行人與腳踏車騎士
function createMovingPeople() {
  dynamicAgents = [];

  const routes = [
    // 騎士 1：從平台 2（現烤蛋糕店前）騎過橋樑前往平台 1（淡水阿給店前），再往返
    {
      type: 'cyclist',
      color: 0xf97316,
      speed: 0.055,
      waypoints: [
        new THREE.Vector3(13, 0, -10.5),
        new THREE.Vector3(-8.5, 0, -10.5)
      ]
    },
    // 騎士 2：從平台 1 騎過垂直橋樑前往平台 3（巨無霸霜淇淋攤前），再往返
    {
      type: 'cyclist',
      color: 0x06b6d4,
      speed: 0.05,
      waypoints: [
        new THREE.Vector3(-11, 0, -9.5),
        new THREE.Vector3(-11, 0, 10.5)
      ]
    },
    // 行人 1：從平台 3 買完霜淇淋散步過兩座橋前往平台 2 買酸梅湯與現烤蛋糕
    {
      type: 'walker',
      color: 0xec4899,
      speed: 0.025,
      waypoints: [
        new THREE.Vector3(-11, 0, 11.2),
        new THREE.Vector3(-11, 0, -11),
        new THREE.Vector3(8.5, 0, -11.5),
        new THREE.Vector3(13.8, 0, -11.5)
      ]
    },
    // 行人 2：在平台 1 的阿給店與阿婆鐵蛋魚酥店之間來回採買
    {
      type: 'walker',
      color: 0x8b5cf6,
      speed: 0.022,
      waypoints: [
        new THREE.Vector3(-12.5, 0, -8.5),
        new THREE.Vector3(-10.5, 0, -11.5)
      ]
    },
    // 行人 3：在平台 2 的酸梅湯與古早味蛋糕店前逛街
    {
      type: 'walker',
      color: 0x10b981,
      speed: 0.024,
      waypoints: [
        new THREE.Vector3(7.2, 0, -10.5),
        new THREE.Vector3(14.5, 0, -10.5)
      ]
    }
  ];

  routes.forEach((route) => {
    const mesh = route.type === 'cyclist'
      ? createCyclistMesh(route.color)
      : createWalkerMesh(route.color);

    mesh.position.copy(route.waypoints[0]);
    scene.add(mesh);

    dynamicAgents.push({
      mesh: mesh,
      type: route.type,
      waypoints: route.waypoints,
      currentTargetIdx: 1,
      direction: 1,
      speed: route.speed
    });
  });
}

// 動態繪製柔和圓潤花瓣形狀貼圖的輔助函式
function createPetalTexture() {
  // 建立 64x64 像素的小畫布
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  // 使用徑向漸層繪製中心亮白、邊緣柔和的櫻花花瓣形狀
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.6, 'rgba(255, 235, 245, 0.9)');
  grad.addColorStop(1, 'rgba(255, 220, 235, 0)');

  // 繪製略帶橢圓的花瓣輪廓
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(32, 32, 26, 18, Math.PI / 6, 0, Math.PI * 2);
  ctx.fill();

  // 回傳生成的花瓣貼圖
  return new THREE.CanvasTexture(canvas);
}

// 建立空中緩緩飄落的粉色櫻花花瓣粒子系統
function createSakuraPetals() {
  // 設定花瓣粒子總數量（350 片花瓣覆蓋三座平台與水面）
  const petalCount = 350;
  // 建立緩衝幾何體來儲存所有花瓣頂點座標與顏色
  const geometry = new THREE.BufferGeometry();
  // 每個花瓣有 X、Y、Z 三個座標值
  const positions = new Float32Array(petalCount * 3);
  // 每個花瓣有 R、G、B 三個顏色值
  const colors = new Float32Array(petalCount * 3);
  // 清空速度參數陣列
  petalVelocities = [];

  // 定義三種櫻花粉色系供花瓣隨機挑選（吉野櫻淡粉、昭和櫻粉、山櫻桃粉）
  const pinkPalette = [
    new THREE.Color(0xfbcfe8), // 淺雪櫻粉
    new THREE.Color(0xf472b6), // 經典吉野櫻粉
    new THREE.Color(0xf9a8d4)  // 蜜桃櫻花粉
  ];

  // 透過迴圈初始化每一片櫻花花瓣的位置、顏色與飄落速度
  for (let i = 0; i < petalCount; i++) {
    // 讓花瓣均勻分佈在三座平台與橋樑上方的立體空間內（X: -22 ~ 22, Y: 0 ~ 14, Z: -22 ~ 22）
    positions[i * 3] = (Math.random() - 0.5) * 44;     // X 座標
    positions[i * 3 + 1] = Math.random() * 14 + 0.5;   // Y 高度
    positions[i * 3 + 2] = (Math.random() - 0.5) * 44; // Z 座標

    // 隨機選取一種櫻花粉色並寫入頂點顏色陣列
    const chosenColor = pinkPalette[Math.floor(Math.random() * pinkPalette.length)];
    colors[i * 3] = chosenColor.r;
    colors[i * 3 + 1] = chosenColor.g;
    colors[i * 3 + 2] = chosenColor.b;

    // 儲存每片花瓣獨立的下降速度、水平微風速度與擺動相位
    petalVelocities.push({
      fallSpeed: 0.015 + Math.random() * 0.02,  // 緩慢飄落的垂直速度
      driftX: (Math.random() - 0.5) * 0.012,    // 基礎海風水平吹拂速度 X
      driftZ: (Math.random() - 0.5) * 0.012,    // 基礎海風水平吹拂速度 Z
      swayFreq: 1.2 + Math.random() * 1.5,      // 左右搖曳頻率
      swayAmp: 0.012 + Math.random() * 0.015,   // 左右搖曳幅度
      phase: Math.random() * Math.PI * 2        // 初始正弦波相位角
    });
  }

  // 將座標與顏色屬性綁定到粒子幾何體上
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  // 建立點材質（PointsMaterial）渲染櫻花花瓣
  const material = new THREE.PointsMaterial({
    size: 0.38,                      // 單片花瓣在 3D 空間中的大小
    map: createPetalTexture(),       // 套用柔和橢圓花瓣貼圖
    vertexColors: true,              // 啟用每片花瓣獨立的櫻花粉色
    transparent: true,               // 開啟透明通道讓花瓣邊緣柔和
    opacity: 0.92,                   // 微透明質感
    depthWrite: false                // 關閉深度寫入避免透明花瓣互相遮擋產生黑邊
  });

  // 組合幾何體與材質建立粒子系統並加入場景
  sakuraPetals = new THREE.Points(geometry, material);
  scene.add(sakuraPetals);
}

// 每幀更新所有路人、騎士的位置與空中櫻花花瓣飄落動畫
function updateScene(time) {
  // 1. 更新空中粉色櫻花花瓣的緩慢飄落與隨風搖曳位置
  if (sakuraPetals) {
    // 取得花瓣頂點座標陣列
    const posAttr = sakuraPetals.geometry.attributes.position;
    const posArray = posAttr.array;

    // 逐一更新每片花瓣的 3D 座標
    for (let i = 0; i < petalVelocities.length; i++) {
      const vel = petalVelocities[i];
      const idx = i * 3;

      // 加上正弦波左右搖曳與基礎微風位移，模擬花瓣在空中打轉飄舞
      posArray[idx] += vel.driftX + Math.sin(time * vel.swayFreq + vel.phase) * vel.swayAmp;
      // 垂直方向緩慢向下飄落
      posArray[idx + 1] -= vel.fallSpeed;
      // 前後方向隨微風輕輕擺動
      posArray[idx + 2] += vel.driftZ + Math.cos(time * vel.swayFreq + vel.phase) * vel.swayAmp;

      // 當花瓣飄落到水面或平台下方（y < -0.45）時，重新傳送回空中繼續循環飄落
      if (posArray[idx + 1] < -0.45) {
        posArray[idx] = (Math.random() - 0.5) * 44;
        posArray[idx + 1] = 13.5 + Math.random() * 2.5;
        posArray[idx + 2] = (Math.random() - 0.5) * 44;
      }
    }

    // 通知 Three.js 粒子座標已更新，需要重新上傳至 GPU 渲染
    posAttr.needsUpdate = true;
  }

  // 2. 更新所有路人與腳踏車騎士的移動與走路擺動動畫
  dynamicAgents.forEach((agent) => {
    const target = agent.waypoints[agent.currentTargetIdx];
    const dirVec = new THREE.Vector3().subVectors(target, agent.mesh.position);
    const distance = dirVec.length();

    if (distance < 0.15) {
      agent.currentTargetIdx += agent.direction;
      if (agent.currentTargetIdx >= agent.waypoints.length) {
        agent.direction = -1;
        agent.currentTargetIdx = agent.waypoints.length - 2;
      } else if (agent.currentTargetIdx < 0) {
        agent.direction = 1;
        agent.currentTargetIdx = 1;
      }
    } else {
      dirVec.normalize().multiplyScalar(agent.speed);
      agent.mesh.position.add(dirVec);
      const targetAngle = Math.atan2(dirVec.x, dirVec.z);
      agent.mesh.rotation.y = targetAngle;
    }

    if (agent.type === 'walker') {
      const phase = time * 8 + agent.mesh.userData.animPhase;
      agent.mesh.userData.leftLeg.rotation.x = Math.sin(phase) * 0.5;
      agent.mesh.userData.rightLeg.rotation.x = -Math.sin(phase) * 0.5;
    }
  });
}