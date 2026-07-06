/**
 * FALO Quick Page - Templates & Database Spec (v0.2)
 * 定義預設圖片、分析結果與 HTML 手機展示頁模板
 */

const QUICK_PAGE_PRESETS = {
  cake: {
    id: "page_cake_001",
    name: "🍓 大湖草莓蛋糕預訂",
    title: "🍓 喵喵手作限時：大湖草莓戚風蛋糕預訂",
    imageUrl: "preset_cake.jpg",
    description: "選用苗栗大湖新鮮直送草莓，搭配法國進口純天然鮮奶油與鬆軟的日式戚風蛋糕體。減糖低負擔配方，口感輕盈不膩口，是您生日與聚會的完美甜點！",
    marketing_copy: "即日起開放預訂，每日手工限量 10 顆。新竹市東區自取享 9 折優惠！快點擊下方 LINE 與我們聯絡預留吧！",
    keywords: ["草莓蛋糕", "生日甜點", "手作烘焙", "限時預購"],
    contact_phone: "03-5712345",
    contact_line: "meowcake",
    contact_ig: "meow_bakery_tw",
    status: "active"
  },
  photo: {
    id: "page_photo_002",
    name: "📷 婚禮攝影預約服務",
    title: "📷 小張時光攝影：2026 婚禮紀實與個人形象照預約",
    imageUrl: "preset_photo.jpg",
    description: "用鏡頭記錄有溫度的真實瞬間。專業雙相機婚禮紀錄、個人質感形象照，提供細緻的色調修飾與高解析度毛片全贈方案。讓您的關鍵時刻成為永恆的珍藏。",
    marketing_copy: "早鳥預約 2026 年底前檔期，加贈精裝皮質寫真本乙本！點擊 LINE 或 IG 即可線上諮詢檔期。",
    keywords: ["婚禮紀錄", "台北寫真", "自由攝影師", "人像攝影"],
    contact_phone: "0912-345-678",
    contact_line: "charliephoto",
    contact_ig: "charlie_wedding_lens",
    status: "active"
  },
  charity: {
    id: "page_charity_003",
    name: "👵 銀髮手工皂義賣會",
    title: "🏘️ 楓林社區發展協會：銀髮手作艾草皂義賣會",
    imageUrl: "preset_charity.jpg",
    description: "由楓林社區長輩們親手製作的天然艾草手工皂與環保編織袋。使用社區自種艾草與純植物性油脂冷製而成，溫和親膚。義賣所得將全數用於社區長輩每日共餐與小學堂愛心餐點。",
    marketing_copy: "歡迎親臨南投縣草屯鎮活動中心選購，或點擊下方撥打電話由志工協助預留寄送！",
    keywords: ["社區義賣", "手工皂", "銀髮關懷", "長照補助"],
    contact_phone: "049-2391234",
    contact_line: "fenglin88",
    contact_ig: "fenglin_care",
    status: "active"
  },
  stall: {
    id: "page_stall_004",
    name: "🧺 山間手作工藝攤",
    title: "🧺 山間手作：傳統竹編、精緻陶藝與原木雕刻展示",
    imageUrl: "preset_stall.jpg",
    description: "傳承台灣在地職人精神，純手工製作的竹編提籃、溫潤的手拉胚陶器及精緻的原木雕刻。每一件作品都富含手作的溫度與獨特的靈魂，歡迎親臨我們在老街市集的攤位，感受手作工藝的美好。",
    marketing_copy: "本週末老街市集限時擺攤，現場出示此網頁即可享有手工藝品 9 折優惠！點擊下方 LINE 與職人聯絡詢問訂製。",
    keywords: ["手工藝品", "老街市集", "手作陶器", "台灣職人"],
    contact_phone: "0922-333-444",
    contact_line: "mountain_artisan",
    contact_ig: "mountain_art_tw",
    status: "active"
  },
  cafe_menu: {
    id: "page_cafe_menu_005",
    name: "☕ 日和咖啡館今日推薦",
    title: "☕ 日和咖啡館今日特選：現磨手沖與手作司康",
    imageUrl: "preset_cafe_menu.jpg",
    description: "日和咖啡館為您帶來最溫馨的午後時光。今日推薦：醇厚的美式咖啡、香濃的拿鐵咖啡，搭配新鮮現烤的手工甜點（司康/蛋糕）及酥脆的經典可頌。全部採用精選小農食材，美味無負擔。",
    marketing_copy: "今日特選下午茶套餐（任選咖啡+甜點）現折 30 元！點選下方 LINE 即可外帶預訂或預留座位。",
    keywords: ["日和咖啡", "手沖咖啡", "下午茶司康", "經典可頌"],
    contact_phone: "02-2555-9876",
    contact_line: "rihe_cafe",
    contact_ig: "rihe_cafe_tw",
    status: "active"
  }
};

const QUICK_PAGE_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{title}}</title>
  
  <!-- SEO Meta -->
  <meta name="description" content="{{description}}">
  <meta name="keywords" content="{{keywords_string}}">
  
  <!-- Open Graph (LINE/FB) -->
  <meta property="og:title" content="{{title}}">
  <meta property="og:description" content="{{description}}">
  <meta property="og:image" content="{{imageUrl}}">
  <meta property="og:type" content="website">

  <style>
    :root {
      --primary-color: #06c755;
      --bg-light: #f4f6f8;
      --text-dark: #1e293b;
      --text-muted: #64748b;
    }
    
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans TC", sans-serif;
      word-wrap: break-word;
      word-break: break-word;
      overflow-wrap: break-word;
    }
    
    body {
      background-color: var(--bg-light);
      color: var(--text-dark);
      line-height: 1.6;
      display: flex;
      justify-content: center;
      padding: 0;
    }
    
    .mobile-wrapper {
      width: 100%;
      max-width: 480px;
      background: #ffffff;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 0 20px rgba(0,0,0,0.05);
      position: relative;
      overflow-x: hidden;
    }
    
    .hero-image-container {
      width: 100%;
      background: #f1f5f9;
      position: relative;
    }
    
    .hero-image {
      width: 100%;
      height: auto;
      display: block;
    }
    
    .content-card {
      padding: 24px 20px;
    }
    
    h1 {
      font-size: 1.4rem;
      font-weight: 700;
      line-height: 1.35;
      margin-bottom: 12px;
      color: #0f172a;
    }
    
    .tag-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 20px;
    }
    
    .tag {
      background: #f1f5f9;
      color: #475569;
      font-size: 0.75rem;
      padding: 4px 10px;
      border-radius: 12px;
      font-weight: 500;
    }
    
    .desc-box {
      font-size: 0.95rem;
      color: #334155;
      margin-bottom: 20px;
      white-space: pre-line;
    }
    
    .marketing-alert {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 8px;
      padding: 14px;
      font-size: 0.9rem;
      color: #166534;
      margin-bottom: 24px;
      font-weight: 500;
    }
    
    .cta-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 30px;
    }
    
    .btn-cta {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 14px;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 700;
      text-decoration: none;
      border: none;
      cursor: pointer;
      transition: opacity 0.2s;
    }
    
    .btn-cta:hover {
      opacity: 0.9;
    }
    
    .btn-line {
      background-color: #06c755;
      color: #ffffff;
    }
    
    .btn-phone {
      background-color: #3b82f6;
      color: #ffffff;
    }
    
    .btn-ig {
      background: linear-gradient(45deg, #f9ce34, #ee2a7b, #6228d7);
      color: #ffffff;
    }
    
    .btn-fb {
      background-color: #1877f2;
      color: #ffffff;
    }
    
    .btn-secondary {
      background-color: #f8fafc;
      border: 1px solid #cbd5e1;
      color: #475569;
      font-size: 0.85rem;
      padding: 10px;
    }
    
    .qr-section {
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 24px 20px;
      text-align: center;
    }
    
    .qr-title {
      font-size: 0.9rem;
      font-weight: 700;
      color: #475569;
      margin-bottom: 16px;
    }
    
    .qr-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
    }
    
    .qr-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    
    .qr-img-wrapper {
      width: 90px;
      height: 90px;
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
    }
    
    .qr-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    
    .qr-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #64748b;
    }
    
    /* 下架暫停服務覆蓋 */
    .offline-overlay {
      display: none;
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(15, 23, 42, 0.9);
      backdrop-filter: blur(8px);
      z-index: 1000;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      padding: 20px;
      text-align: center;
    }
    
    .offline-icon {
      font-size: 4rem;
      color: #f59e0b;
      margin-bottom: 16px;
    }
    
    .offline-title {
      font-size: 1.5rem;
      font-weight: 700;
      margin-bottom: 10px;
    }
    
    .offline-desc {
      font-size: 0.95rem;
      opacity: 0.8;
      max-width: 300px;
    }
    
    /* AI 語音播放器樣式 */
    .audio-player-container {
      display: {{tts_style}};
      align-items: center;
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 20px;
    }
    .btn-play {
      background: #3b82f6;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 6px 14px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s;
      flex-shrink: 0;
    }
    .btn-play:hover {
      background: #2563eb;
    }
    .audio-progress-bar {
      flex-grow: 1;
      height: 6px;
      background: #e2e8f0;
      border-radius: 3px;
      overflow: hidden;
      position: relative;
    }
    .audio-progress-fill {
      width: 0%;
      height: 100%;
      background: #3b82f6;
      transition: width 0.1s linear;
    }
  </style>
</head>
<body>
  
  <div class="mobile-wrapper">
    
    <!-- 下架通知覆蓋層 -->
    <div class="offline-overlay" id="offline-overlay" style="{{offline_style}}">
      <div class="offline-icon">⚠️</div>
      <div class="offline-title">此活動已結束</div>
      <div class="offline-desc">感謝您的關注，本展示頁面或商品推廣已暫停服務。如有疑問請聯絡店家。</div>
    </div>
    
    <!-- 頂部宣傳大圖 -->
    <div class="hero-image-container">
      <img class="hero-image" src="{{imageUrl}}" alt="Banner" id="dom-image">
    </div>
    
    <!-- 內容區 -->
    <div class="content-card">
      <h1 id="dom-title" data-edit="title">{{title}}</h1>
      
      <!-- 標籤區 -->
      <div class="tag-row" id="dom-tags">
        {{tags_html}}
      </div>

      <!-- AI 語音播放器 -->
      <div class="audio-player-container" id="dom-audio-container" style="{{tts_style}}">
        <button class="btn-play" id="btn-audio-play" onclick="toggleAudio()">
          <span id="play-icon">▶️</span> <span id="play-text">播放 AI 語音導覽</span>
        </button>
        <div class="audio-progress-bar">
          <div class="audio-progress-fill" id="audio-progress-fill"></div>
        </div>
        <audio id="audio-player" src="{{tts_url}}" ontimeupdate="updateAudioProgress()" onended="audioEnded()"></audio>
      </div>
      
      <!-- AI 描述文案 -->
      <div class="desc-box" id="dom-desc" data-edit="description">
        {{description}}
      </div>
      
      <!-- 行銷加強文案 -->
      <div class="marketing-alert" id="dom-marketing" data-edit="marketing_copy">
        {{marketing_copy}}
      </div>
      
      <!-- 行動 CTA 聯絡區 -->
      <div class="cta-container">
        <a href="https://line.me/R/ti/p/~{{contact_line}}" target="_blank" class="btn-cta btn-line" id="dom-line-btn" style="display: {{contact_line_style}};">
          💬 加入 LINE 諮詢
        </a>
        <a href="tel:{{contact_phone}}" class="btn-cta btn-phone" id="dom-phone-btn" style="display: {{contact_phone_style}};">
          📞 撥打電話聯絡
        </a>
        <a href="https://instagram.com/{{contact_ig}}" target="_blank" class="btn-cta btn-ig" id="dom-ig-btn" style="display: {{contact_ig_style}};">
          📸 前往 IG 專頁
        </a>
        <a href="https://facebook.com/{{contact_fb}}" target="_blank" class="btn-cta btn-fb" id="dom-fb-btn" style="display: {{contact_fb_style}};">
          👥 前往 FB 專頁
        </a>
        
        <button class="btn-cta btn-secondary" onclick="alert('已模擬下載原始圖片！')">
          📥 下載宣傳圖片
        </button>
        <button class="btn-cta btn-secondary" onclick="alert('網址已複製到剪貼簿！')">
          🔗 分享此網頁
        </button>
      </div>
    </div>
    
    <!-- 雙 QR Code 顯示區 (小白海報入口) -->
    <div class="qr-section">
      <div class="qr-title">📢 掃描分享快捷入口</div>
      <div class="qr-grid">
        <div class="qr-card">
          <div class="qr-img-wrapper">
            <img class="qr-img" src="{{image_qr_src}}" alt="Image QR">
          </div>
          <span class="qr-label">1. 圖片直連 QR</span>
        </div>
        <div class="qr-card">
          <div class="qr-img-wrapper">
            <img class="qr-img" src="{{page_qr_src}}" alt="Page QR">
          </div>
          <span class="qr-label">2. 網頁展示 QR</span>
        </div>
      </div>
    </div>
    
  </div>

  <!-- 用於預覽模式下的雙擊編輯反向綁定 -->
  {{interaction_script}}

</body>
</html>`;

if (typeof window !== 'undefined') {
  window.QUICK_PAGE_PRESETS = QUICK_PAGE_PRESETS;
  window.QUICK_PAGE_HTML_TEMPLATE = QUICK_PAGE_HTML_TEMPLATE;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { QUICK_PAGE_PRESETS, QUICK_PAGE_HTML_TEMPLATE };
}
