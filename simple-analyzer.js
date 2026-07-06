// State management for the simple component
let currentData = {
  id: "live_index",
  imageUrl: "",
  pageUrl: "",
  title: "",
  description: "",
  marketing_copy: "",
  contact_phone: "0900-123-456",
  contact_line: "line_falo_scan",
  contact_ig: "falo_scan_ig",
  keywords: ["AI分析", "極簡網頁", "QR行銷"],
  userId: "force"
};

// Draft Publish state variables
let currentPublishType = ""; // 'file' or 'preset'
let selectedFileObject = null;
let selectedPresetKey = "";
let isPublished = false;

// Quota Countdown State (Persisted in localStorage)
let currentQuota = parseInt(localStorage.getItem('falo_quota') || '1000', 10);
let currentPublishQuota = parseInt(localStorage.getItem('falo_publish_quota') || '100', 10);

// Initialize Device ID (Visitor Session)
function getOrCreateDeviceId() {
  let deviceId = localStorage.getItem('falo_device_id');
  if (!deviceId) {
    try {
      deviceId = 'dev_' + crypto.randomUUID();
    } catch (e) {
      deviceId = 'dev_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }
    localStorage.setItem('falo_device_id', deviceId);
  }
  return deviceId;
}
const myDeviceId = getOrCreateDeviceId();
let adminSessionToken = sessionStorage.getItem('falo_admin_token') || "";
let globalAllSitesList = []; // Cache list globally for filtering

// Dictionary of mock OCR text segments matching each preset
const presetOCR = {
  cake: ["今日限量", "手作戚風", "大湖草莓", "生日蛋糕", "減糖配方", "自取9折"],
  photo: ["小張時光", "婚禮紀錄", "形象寫真", "2026檔期", "高解析毛片"],
  charity: ["社區長照", "冷製手工皂", "艾草植萃", "愛心共餐", "義賣會"],
  stall: ["山間手作", "Taiwan Artisan", "竹編", "陶藝", "木雕", "老街市集"],
  cafe_menu: ["今日推薦MENU", "日和咖啡館", "美式咖啡 100", "拿鐵咖啡 130", "手工甜點 150", "經典可頌 110"]
};

const presetNames = {
  cake: "草莓戚風蛋糕版型",
  photo: "婚禮紀錄攝影版型",
  charity: "社區手工皂版型",
  stall: "山間手作工藝版型",
  cafe_menu: "日和咖啡推薦版型"
};

function triggerFileInput() {
  document.getElementById('image-input').click();
}

// Stage 1: Load file locally and set draft text (DO NOT UPLOAD)
function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("canvas.toBlob failed")), type, quality);
  });
}

async function optimizeImage(file, maxLongSide = 1024) {
  const bitmap = await createImageBitmap(file);
  const longSide = Math.max(bitmap.width, bitmap.height);
  const scale = longSide > maxLongSide ? maxLongSide / longSide : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (typeof bitmap.close === "function") bitmap.close();
  const blob = await canvasToBlob(canvas, "image/webp", 0.85);
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  return {
    base64,
    mimeType: "image/webp",
    width: canvas.width,
    height: canvas.height,
    size: blob.size,
    scale,
    blob
  };
}

function renderOcrTags(words) {
  const ocrHolder = document.getElementById('ocr-results');
  if (!ocrHolder) return;
  ocrHolder.innerHTML = '';
  
  const list = words || [];
  list.forEach(w => {
    const span = document.createElement('span');
    span.className = 'tag';
    span.style.background = 'rgba(138, 43, 226, 0.15)';
    span.style.color = '#c084fc';
    span.style.border = '1px solid rgba(138, 43, 226, 0.3)';
    span.style.fontSize = '0.7rem';
    span.style.padding = '3px 8px';
    span.style.cursor = 'pointer';
    span.style.transition = 'all 0.2s';
    span.innerText = w;
    span.title = '點擊複製此文字';
    
    // Add hover effect via event listeners
    span.addEventListener('mouseenter', () => {
      span.style.background = 'rgba(138, 43, 226, 0.25)';
      span.style.borderColor = 'rgba(138, 43, 226, 0.5)';
    });
    span.addEventListener('mouseleave', () => {
      span.style.background = 'rgba(138, 43, 226, 0.15)';
      span.style.borderColor = 'rgba(138, 43, 226, 0.3)';
    });
    
    // Clipboard copy click handler
    span.addEventListener('click', () => {
      navigator.clipboard.writeText(w).then(() => {
        logMessage(`[Clipboard] 已複製 OCR 文字: "${w}"`, 'success');
        
        // Micro-flash feedback
        span.style.background = 'rgba(34, 197, 94, 0.25)';
        span.style.color = '#4ade80';
        span.style.borderColor = 'rgba(34, 197, 94, 0.5)';
        
        setTimeout(() => {
          span.style.background = 'rgba(138, 43, 226, 0.15)';
          span.style.color = '#c084fc';
          span.style.borderColor = 'rgba(138, 43, 226, 0.3)';
        }, 600);
      }).catch(err => {
        console.error("Failed to copy text: ", err);
      });
    });
    
    ocrHolder.appendChild(span);
  });
}

async function getCurrentImageBase64() {
  if (!currentData.imageUrl) return "";
  if (currentData.imageUrl.startsWith('data:image')) {
    return currentData.imageUrl.split(',')[1];
  }
  logMessage(`[AI Agent] 正在從範本圖檔提取影像數據並進行 WebP 本機最佳化壓縮...`, 'info');
  const res = await fetch(currentData.imageUrl);
  const blob = await res.blob();
  try {
    const optimized = await optimizeImage(blob, 1024);
    return optimized.base64;
  } catch (err) {
    console.error("WebP optimization failed for preset, falling back to original base64:", err);
    return await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || "");
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }
}

// Tactile visual feedback helper during execution
function setButtonLoading(btnId, isLoading, loadingText, originalHtml) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  if (isLoading) {
    btn.disabled = true;
    btn.dataset.originalHtml = originalHtml || btn.innerHTML;
    btn.style.background = 'linear-gradient(135deg, #10b981, #059669)'; // Green highlight during execution!
    btn.style.boxShadow = '0 0 12px rgba(16, 185, 129, 0.5)';
    btn.style.borderColor = '#10b981';
    btn.innerHTML = loadingText || `⏳ 正在處理中...`;
  } else {
    btn.disabled = false;
    btn.style.background = '';
    btn.style.boxShadow = '';
    btn.style.borderColor = '';
    btn.innerHTML = btn.dataset.originalHtml || originalHtml;
  }
}

async function triggerLayoutRecommendation() {
  if (currentAiMode === 'gemini_api' && !(localStorage.getItem('gemini_api_key') || '').trim()) {
    alert("請先在 Gemini API 模式下輸入並儲存 API 金鑰！");
    return;
  }
  if (!currentData.imageUrl) {
    alert("請先上傳圖片或選擇範本圖檔！");
    return;
  }

  setButtonLoading('btn-ai-recommend', true, '⏳ 正在推薦版型...', '🎨 AI 智能版型推薦 (僅推薦版型)');
  showLoaderOverlay('AI 正在判斷版型推薦...');
  try {
    const base64 = await getCurrentImageBase64();
    const result = await runUnifiedAiCall('recommend', base64);
    
    if (result.recommendedKey) {
      const recKey = result.recommendedKey;
      document.getElementById('template-selector').value = recKey;
      document.getElementById('ai-rec-text').innerText = `推薦使用「${presetNames[recKey]}」版型`;
      document.getElementById('ai-match-rate').innerText = `契合度 98%`;
      logMessage(`[AI Agent] 智能版型推薦成功：推薦使用「${presetNames[recKey]}」版型。`, 'success');
      
      if (result.keywords && result.keywords.length > 0) {
        currentData.keywords = result.keywords;
      }
      decrementLocalQuota(1);
      updatePageDetails();
    }
  } catch (err) {
    console.error(err);
    logMessage(`[AI Warning] 智能版型推薦失敗: ${err.message || err}。`, 'warn');
    alert(`版型推薦失敗: ${err.message || err}`);
  } finally {
    hideLoaderOverlay();
    setButtonLoading('btn-ai-recommend', false, '', '🎨 AI 智能版型推薦 (僅推薦版型)');
  }
}

async function triggerVisualGeneration() {
  if (currentAiMode === 'gemini_api' && !(localStorage.getItem('gemini_api_key') || '').trim()) {
    alert("請先在 Gemini API 模式下輸入並儲存 API 金鑰！");
    return;
  }
  if (!currentData.imageUrl) {
    alert("請先上傳圖片或選擇範本圖檔！");
    return;
  }

  const checkTitle = document.getElementById('ai-check-title').checked;
  const checkDesc = document.getElementById('ai-check-desc').checked;
  const checkMarketing = document.getElementById('ai-check-marketing').checked;

  if (!checkTitle && !checkDesc && !checkMarketing) {
    alert("請至少勾選一個需要 AI 建議的文案欄位！");
    return;
  }

  setButtonLoading('btn-ai-generate', true, '⏳ 正在分析生成...', '🤖 AI 影像視覺生成 (依視覺產生文案)');
  showLoaderOverlay('AI 影像識別與文案生成中...');
  try {
    const base64 = await getCurrentImageBase64();
    const result = await runUnifiedAiCall('generate', base64);

    logMessage(`[AI Agent] 影像視覺生成成功！已套入勾選的文案欄位。`, 'success');

    if (checkTitle && result.title) {
      currentData.title = result.title;
      document.getElementById('res-title').value = currentData.title;
    }
    if (checkDesc && result.description) {
      currentData.description = result.description;
      document.getElementById('res-desc').value = currentData.description;
    }
    if (checkMarketing && result.marketing_copy) {
      currentData.marketing_copy = result.marketing_copy;
      document.getElementById('res-marketing').value = currentData.marketing_copy;
    }
    
    if (result.keywords && result.keywords.length > 0) {
      currentData.keywords = result.keywords;
    }

    if (result.recommendedKey) {
      const recKey = result.recommendedKey;
      document.getElementById('template-selector').value = recKey;
      document.getElementById('ai-rec-text').innerText = `推薦使用「${presetNames[recKey]}」版型`;
      document.getElementById('ai-match-rate').innerText = `契合度 98%`;
    }

    const words = result.ocrText || [];
    renderOcrTags(words);

    document.getElementById('empty-results').style.display = 'none';
    document.getElementById('results-container').style.display = 'block';

    decrementLocalQuota(5);
    updatePageDetails();
  } catch (err) {
    console.error(err);
    logMessage(`[AI Warning] 影像視覺生成失敗: ${err.message || err}。套用預設版型作為降級文案。`, 'warn');
    
    const activePresetKey = document.getElementById('template-selector').value || 'cake';
    const preset = window.QUICK_PAGE_PRESETS[activePresetKey] || window.QUICK_PAGE_PRESETS.cake;
    
    if (checkTitle) {
      currentData.title = preset.title;
      document.getElementById('res-title').value = currentData.title;
    }
    if (checkDesc) {
      currentData.description = preset.description;
      document.getElementById('res-desc').value = currentData.description;
    }
    if (checkMarketing) {
      currentData.marketing_copy = preset.marketing_copy;
      document.getElementById('res-marketing').value = currentData.marketing_copy;
    }
    renderOcrTags(presetOCR[activePresetKey] || []);
    updatePageDetails();
  } finally {
    hideLoaderOverlay();
    setButtonLoading('btn-ai-generate', false, '', '🤖 AI 影像視覺生成 (依視覺產生文案)');
  }
}

async function triggerCopyRefinement() {
  if (currentAiMode === 'gemini_api' && !(localStorage.getItem('gemini_api_key') || '').trim()) {
    alert("請先在 Gemini API 模式下輸入並儲存 API 金鑰！");
    return;
  }

  const checkTitle = document.getElementById('ai-check-title').checked;
  const checkDesc = document.getElementById('ai-check-desc').checked;
  const checkMarketing = document.getElementById('ai-check-marketing').checked;

  if (!checkTitle && !checkDesc && !checkMarketing) {
    alert("請至少勾選一個需要 AI 修飾的文案欄位！");
    return;
  }

  setButtonLoading('btn-ai-refine', true, '⏳ 正在優化文案...', '✨ AI 行銷文案修飾 (優化現有勾選文案)');
  showLoaderOverlay('AI 行銷文案修飾與優化中...');
  try {
    const result = await runUnifiedAiCall('refine', null);

    logMessage(`[AI Agent] 行銷文案修飾成功！已更新勾選欄位。`, 'success');

    if (checkTitle && result.title) {
      currentData.title = result.title;
      document.getElementById('res-title').value = currentData.title;
    }
    if (checkDesc && result.description) {
      currentData.description = result.description;
      document.getElementById('res-desc').value = currentData.description;
    }
    if (checkMarketing && result.marketing_copy) {
      currentData.marketing_copy = result.marketing_copy;
      document.getElementById('res-marketing').value = currentData.marketing_copy;
    }

    decrementLocalQuota(2);
    updatePageDetails();
  } catch (err) {
    console.error(err);
    logMessage(`[AI Warning] 行銷文案修飾失敗: ${err.message || err}。`, 'warn');
    alert(`文案修飾失敗: ${err.message || err}`);
  } finally {
    hideLoaderOverlay();
    setButtonLoading('btn-ai-refine', false, '', '✨ AI 行銷文案修飾 (優化現有勾選文案)');
  }
}

function showLoaderOverlay(text) {
  const laser = document.getElementById('scanner-laser');
  const overlay = document.getElementById('scanner-overlay');
  const statusText = document.getElementById('scanner-status-text');
  if (laser) laser.style.display = 'block';
  if (overlay) overlay.style.display = 'flex';
  if (statusText) statusText.innerText = text;
}

function hideLoaderOverlay() {
  const laser = document.getElementById('scanner-laser');
  const overlay = document.getElementById('scanner-overlay');
  if (laser) laser.style.display = 'none';
  if (overlay) overlay.style.display = 'none';
}

// Robust JSON Extractor helper with plain text fallback regex parser (Client-side)
function parseStructuredJson(text, mode = "recommend", activePreset = "cake") {
  if (typeof text !== 'string') {
    if (text && typeof text === 'object') {
      if (text.recommendedKey || text.title || text.description || text.marketing_copy) {
        return text;
      }
      if (text.response && typeof text.response === 'string') {
        text = text.response;
      } else if (text.description && typeof text.description === 'string') {
        text = text.description;
      } else {
        text = JSON.stringify(text);
      }
    } else {
      text = String(text || '');
    }
  }
  let cleanText = text.trim();
  try {
    return JSON.parse(cleanText);
  } catch (e) {
    const startIdx = cleanText.indexOf('{');
    const endIdx = cleanText.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
      const sliced = cleanText.slice(startIdx, endIdx + 1);
      try {
        return JSON.parse(sliced);
      } catch (innerErr) {
        // Fall through
      }
    }
    
    // REGEX FALLBACK PARSER: Extract unstructured key info from plain text
    const textLower = cleanText.toLowerCase();
    
    // 1. Detect recommendedKey
    let recommendedKey = activePreset || "cake";
    if (textLower.includes("cafe_menu") || textLower.includes("cafe") || textLower.includes("咖啡")) {
      recommendedKey = "cafe_menu";
    } else if (textLower.includes("charity") || textLower.includes("義賣")) {
      recommendedKey = "charity";
    } else if (textLower.includes("stall") || textLower.includes("手作") || textLower.includes("市集")) {
      recommendedKey = "stall";
    } else if (textLower.includes("photo") || textLower.includes("攝影") || textLower.includes("婚紗")) {
      recommendedKey = "photo";
    } else if (textLower.includes("cake") || textLower.includes("dessert") || textLower.includes("蛋糕") || textLower.includes("甜點")) {
      recommendedKey = "cake";
    }
    
    // 3. For generate/refine mode, construct fallbacks
    let title = "";
    let description = "";
    let marketing_copy = "";

    // Try robust regex JSON extraction first (in case it is invalid single-line or multi-line JSON)
    const titleMatch = cleanText.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/i);
    const descMatch = cleanText.match(/"description"\s*:\s*"((?:[^"\\]|\\.)*)"/i);
    const mktMatch = cleanText.match(/"marketing_copy"\s*:\s*"((?:[^"\\]|\\.)*)"/i);
    const recMatch = cleanText.match(/"recommendedKey"\s*:\s*"((?:[^"\\]|\\.)*)"/i);

    if (titleMatch) title = titleMatch[1].replace(/\\"/g, '"');
    if (descMatch) description = descMatch[1].replace(/\\"/g, '"');
    if (mktMatch) marketing_copy = mktMatch[1].replace(/\\"/g, '"');
    if (recMatch) recommendedKey = recMatch[1];

    // If regex failed, fall back to line-by-line keyword matching
    if (!title || !description || !marketing_copy) {
      const lines = cleanText.split('\n').map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        const lineLower = line.toLowerCase();
        // Skip JSON bracket lines or structural fields that could pollute title
        if (lineLower.startsWith('{') || lineLower.startsWith('}') || lineLower.includes('ocrtext') || lineLower.includes('keywords')) {
          continue;
        }
        if (!title && (lineLower.includes('title') || lineLower.includes('標題'))) {
          title = line.replace(/^[^:]*:\s*/, "").replace(/[\*#"]/g, "").trim();
        } else if (!description && (lineLower.includes('description') || lineLower.includes('描述') || lineLower.includes('說明'))) {
          description = line.replace(/^[^:]*:\s*/, "").replace(/[\*#"]/g, "").trim();
        } else if (!marketing_copy && (lineLower.includes('marketing') || lineLower.includes('促銷') || lineLower.includes('廣告'))) {
          marketing_copy = line.replace(/^[^:]*:\s*/, "").replace(/[\*#"]/g, "").trim();
        }
      }
    }

    // 2. Extract keywords
    let keywords = [];
    const keywordMatches = cleanText.match(/\*\s*([A-Za-z0-9\u4e00-\u9fa5\s]+)/g) || [];
    if (keywordMatches.length > 0) {
      keywords = keywordMatches.map(k => k.replace(/[\*\s]/g, "")).slice(0, 5);
    } else {
      keywords = ["商品", "行銷", "市集", "特惠"];
    }



    // Dynamic smart default based on the detected layout preset name
    const presetNames = {
      cake: "手作蛋糕甜點",
      photo: "婚禮紀錄攝影",
      charity: "社區義賣商品",
      stall: "山間手作工藝",
      cafe_menu: "日和咖啡特調"
    };
    const themeName = presetNames[recommendedKey] || "精選特色商品";

    // Regex to extract pricing if any line matches 6吋:$800 format
    let priceDetails = "";
    const priceMatch = cleanText.match(/(\d+\s*吋\s*:\s*\$\s*\d+)/i) || cleanText.match(/(\d+\s*吋\s*\d+\s*元)/i);
    if (priceMatch) {
      priceDetails = priceMatch[0];
    }

    // OCR tags fallback integration
    const ocrText = keywords.length > 0 ? keywords : ["手工製作", "限定特惠", "熱銷商品"];

    if (!title) {
      const keywordTitle = keywords.find(k => k.length > 2 && k.length < 10) || "";
      title = keywordTitle ? `🧁 職人推薦：${keywordTitle}` : `🧁 職人推薦：特色${themeName}`;
    }
    if (!description) {
      description = `嚴選優質原料與精心調配，呈現最完美的風味。現正開放預訂，歡迎聯絡了解更多詳情！`;
    }
    if (!marketing_copy) {
      marketing_copy = priceDetails ? `現正推出特惠價格：${priceDetails} 起！` : `限時特惠中，點選下方按鈕即刻預購！`;
    }

    if (mode === "recommend") {
      return { recommendedKey, keywords };
    } else {
      return {
        title,
        description,
        marketing_copy,
        keywords,
        ocrText,
        recommendedKey
      };
    }
  }
}

async function runUnifiedAiCall(mode, base64Image) {
  const userPrompt = document.getElementById('gemini-prompt').value.trim();
  const checkTitle = document.getElementById('ai-check-title').checked;
  const checkDesc = document.getElementById('ai-check-desc').checked;
  const checkMarketing = document.getElementById('ai-check-marketing').checked;
  
  const activePresetKey = document.getElementById('template-selector').value || 'cake';
  const presets = window.QUICK_PAGE_PRESETS;
  const preset = presets[activePresetKey] || presets.cake;

  const apiKey = document.getElementById('gemini-key').value.trim();
  const model = document.getElementById('gemini-model').value || 'gemini-3.1-flash-lite';
  
  logMessage(`[AI Agent] 開始呼叫 Gemini API 服務 (模型: ${model}, 模式: ${mode})...`, 'action');

  let systemPrompt = "";
  if (mode === 'recommend') {
    systemPrompt = `You are a professional Traditional Chinese marketing assistant.
Analyze this image and recommend the best matching preset key. Choices are: "cake" (dessert), "photo" (photography), "charity" (charity sale), "stall" (handicraft), "cafe_menu" (cafe menu).
Format the output strictly as a JSON object:
{
  "recommendedKey": string,
  "keywords": string[]
}`;
  } else if (mode === 'generate') {
    systemPrompt = `You are a professional Traditional Chinese marketing copywriter and OCR parser.
Analyze this image for a marketing landing page styled around the following theme preset:
- Preset Name: "${preset.name}"
- Default Description: "${preset.description}"
- Default Keywords: "${preset.keywords.join(', ')}"

Your tasks:
1. Extract at least 5 key text segments (OCR) from the image.
2. Recommend the best matching preset key. Choices are: "cake", "photo", "charity", "stall", "cafe_menu".
3. Generate copy ONLY for the fields requested below (return empty string for others):
   - title: ${checkTitle ? 'Generate a compelling, high-converting marketing title (max 20 chars, in Traditional Chinese).' : 'Do NOT generate. Leave as empty string.'}
   - description: ${checkDesc ? 'Generate an emotional description summarizing this product/service (max 100 chars, in Traditional Chinese).' : 'Do NOT generate. Leave as empty string.'}
   - marketing_copy: ${checkMarketing ? 'Generate a promo alert banner highlight copy (max 30 chars, in Traditional Chinese).' : 'Do NOT generate. Leave as empty string.'}
4. Provide 4 related marketing keywords.

Format the output strictly as a JSON object with this schema:
{
  "title": string,
  "description": string,
  "marketing_copy": string,
  "keywords": string[],
  "ocrText": string[],
  "recommendedKey": string
}`;
  } else if (mode === 'refine') {
    systemPrompt = `You are an expert Traditional Chinese marketing copywriter.
Optimize and polish the following copywriting fields to make them more professional, persuasive, and high-converting.
Fields to refine (only polish the ones that are provided; return empty string for others):
- title: ${checkTitle ? `"${document.getElementById('res-title').value.trim()}"` : ''}
- description: ${checkDesc ? `"${document.getElementById('res-desc').value.trim()}"` : ''}
- marketing_copy: ${checkMarketing ? `"${document.getElementById('res-marketing').value.trim()}"` : ''}

Style directive (if provided): "${userPrompt || 'Make it sound natural, professional and engaging.'}"

Format the output strictly as a JSON object:
{
  "title": string,
  "description": string,
  "marketing_copy": string
}`;
  }

  if (userPrompt && mode !== 'refine') {
    systemPrompt += `\n\nUser Custom Instruction (Supplementary directive): "${userPrompt}"`;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;
  const parts = [];
  if (base64Image) {
    parts.push({ inline_data: { mime_type: "image/webp", data: base64Image } });
  }
  parts.push({ text: systemPrompt });

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `HTTP ${response.status}`);
  }

  const resultData = await response.json();
  const rawText = resultData.candidates[0].content.parts[0].text;
  return parseStructuredJson(rawText, mode, activePresetKey);
}

// Stage 1: Load file locally and set draft text (DO NOT UPLOAD)
async function handleFileSelect(event) {
  const file = event.target.files[0];
  if (file) {
    currentPublishType = 'file';
    isPublished = false;

    logMessage(`[Draft Mode] 已選擇本地圖片: ${file.name}，正在進行 WebP 本機壓縮最佳化...`, 'info');
    
    try {
      // 1. WebP local optimization
      const optimized = await optimizeImage(file, 1024);
      selectedFileObject = new File([optimized.blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", { type: "image/webp" });
      currentData.imageUrl = `data:image/webp;base64,${optimized.base64}`;

      // Update preview image
      const scannerImg = document.getElementById('scanner-img');
      const placeholder = document.getElementById('scanner-placeholder');
      placeholder.style.display = 'none';
      scannerImg.src = currentData.imageUrl;
      scannerImg.style.display = 'block';
      scannerImg.style.opacity = '0.95';

      // 2. Pre-fill with default parameters based on filename mapping
      const fnameLower = file.name.toLowerCase();
      let recommendedKey = 'cake';
      if (fnameLower.includes('cake') || fnameLower.includes('蛋糕') || fnameLower.includes('烘焙') || fnameLower.includes('甜點')) {
        recommendedKey = 'cake';
      } else if (fnameLower.includes('photo') || fnameLower.includes('camera') || fnameLower.includes('攝影') || fnameLower.includes('寫真') || fnameLower.includes('婚禮')) {
        recommendedKey = 'photo';
      } else if (fnameLower.includes('soap') || fnameLower.includes('肥皂') || fnameLower.includes('義賣') || fnameLower.includes('皂')) {
        recommendedKey = 'charity';
      } else if (fnameLower.includes('stall') || fnameLower.includes('craft') || fnameLower.includes('市集') || fnameLower.includes('工藝') || fnameLower.includes('手作')) {
        recommendedKey = 'stall';
      } else if (fnameLower.includes('menu') || fnameLower.includes('cafe') || fnameLower.includes('coffee') || fnameLower.includes('菜單') || fnameLower.includes('咖啡')) {
        recommendedKey = 'cafe_menu';
      }

      const presets = window.QUICK_PAGE_PRESETS;
      const preset = presets[recommendedKey] || presets.cake;
      
      currentData.title = preset.title;
      currentData.description = preset.description;
      currentData.marketing_copy = preset.marketing_copy;
      currentData.contact_phone = preset.contact_phone;
      currentData.contact_line = preset.contact_line;
      currentData.contact_ig = preset.contact_ig;
      currentData.contact_fb = preset.contact_fb || '';
      currentData.keywords = preset.keywords;
      applyDefaultContactsToData();

      document.getElementById('res-title').value = currentData.title;
      document.getElementById('res-desc').value = currentData.description;
      document.getElementById('res-marketing').value = currentData.marketing_copy;

      document.getElementById('ai-rec-text').innerText = `推薦使用「${presetNames[recommendedKey]}」版型`;
      document.getElementById('ai-match-rate').innerText = `契合度 95%`;
      document.getElementById('template-selector').value = recommendedKey;

      const words = presetOCR[recommendedKey] || [];
      renderOcrTags(words);

      document.getElementById('empty-results').style.display = 'none';
      document.getElementById('results-container').style.display = 'block';

      logMessage(`[Draft Mode] 圖片 WebP 壓縮最佳化成功！點擊「啟動 Gemini AI 影像辨識與分析」進行內容生成。`, 'success');

      resetQRDisplays();
      
    } catch (err) {
      console.error(err);
      logMessage(`[Draft Mode] 壓縮優化圖片失敗: ${err.message || err}`, 'warn');
    }
  }
}

// Stage 1: Load preset draft locally (DO NOT PUBLISH)
function loadPreset(key) {
  selectedPresetKey = key;
  currentPublishType = 'preset';
  isPublished = false;

  logMessage(`[Draft Mode] 已選擇範本: ${presetNames[key]}，已預填文案草稿。`, 'info');

  const preset = window.QUICK_PAGE_PRESETS[key] || window.QUICK_PAGE_PRESETS.cake;
  
  // Show image locally in draft mode
  const scannerImg = document.getElementById('scanner-img');
  const placeholder = document.getElementById('scanner-placeholder');
  placeholder.style.display = 'none';
  scannerImg.src = `preset_${key}.jpg`;
  scannerImg.style.display = 'block';
  scannerImg.style.opacity = '0.95';

  currentData = {
    id: "live_index",
    imageUrl: `preset_${key}.jpg`, 
    pageUrl: "",
    title: preset.title,
    description: preset.description,
    marketing_copy: preset.marketing_copy,
    contact_phone: preset.contact_phone,
    contact_line: preset.contact_line,
    contact_ig: preset.contact_ig,
    contact_fb: preset.contact_fb || '',
    keywords: preset.keywords,
    userId: document.getElementById('res-userid').value || 'force'
  };
  applyDefaultContactsToData();

  // Update editor fields
  document.getElementById('res-title').value = currentData.title;
  document.getElementById('res-desc').value = currentData.description;
  document.getElementById('res-marketing').value = currentData.marketing_copy;

  // Set recommendation UI
  document.getElementById('ai-rec-text').innerText = `推薦使用「${presetNames[key]}」版型`;
  document.getElementById('ai-match-rate').innerText = `契合度 ${Math.floor(Math.random() * 5) + 95}%`;
  document.getElementById('template-selector').value = key;

  // Render OCR detected text items
  const words = presetOCR[key] || [];
  renderOcrTags(words);

  // Reset QR Displays
  resetQRDisplays();

  // Show Results container
  document.getElementById('empty-results').style.display = 'none';
  document.getElementById('results-container').style.display = 'block';
}

// Reset QR Code visual states to dashed placeholders
function resetQRDisplays() {
  const imgHolder = document.getElementById('qr-img-holder');
  imgHolder.innerHTML = '待確認發布';
  imgHolder.style.border = '1px dashed rgba(255,255,255,0.15)';
  imgHolder.style.background = 'rgba(0,0,0,0.2)';
  imgHolder.style.color = '#64748b';

  const pageHolder = document.getElementById('qr-page-holder');
  pageHolder.innerHTML = '待確認發布';
  pageHolder.style.border = '1px dashed rgba(255,255,255,0.15)';
  pageHolder.style.background = 'rgba(0,0,0,0.2)';
  pageHolder.style.color = '#64748b';

  // Disable download buttons
  const dlImgPng = document.getElementById('btn-dl-img-png');
  const dlImgSvg = document.getElementById('btn-dl-img-svg');
  const dlPagePng = document.getElementById('btn-dl-page-png');
  const dlPageSvg = document.getElementById('btn-dl-page-svg');
  if (dlImgPng) { dlImgPng.disabled = true; dlImgPng.style.opacity = '0.5'; }
  if (dlImgSvg) { dlImgSvg.disabled = true; dlImgSvg.style.opacity = '0.5'; }
  if (dlPagePng) { dlPagePng.disabled = true; dlPagePng.style.opacity = '0.5'; }
  if (dlPageSvg) { dlPageSvg.disabled = true; dlPageSvg.style.opacity = '0.5'; }
  
  // Disable open buttons
  const openImg = document.getElementById('btn-open-img');
  const openPage = document.getElementById('btn-open-page');
  if (openImg) { openImg.disabled = true; openImg.style.opacity = '0.5'; }
  if (openPage) { openPage.disabled = true; openPage.style.opacity = '0.5'; }
  
  document.getElementById('res-link').innerText = "未部署（請點選步驟二執行發布）";
}

// Stage 2: Confirm and Publish (Perform actual upload and page save to Caddy)
function executePublish() {
  const userIdInput = document.getElementById('res-userid');
  const userId = userIdInput ? userIdInput.value.trim() : 'force';
  currentData.userId = userId || 'force';

  currentData.title = document.getElementById('res-title').value;
  currentData.description = document.getElementById('res-desc').value;
  currentData.marketing_copy = document.getElementById('res-marketing').value;

  if (!currentPublishType) {
    alert('請先選擇上傳圖片或點選預設範本！');
    return;
  }

  logMessage(`[Publish Start] 正在執行實體發布，專員 ID: ${currentData.userId}...`, 'action');

  // Trigger laser scan animation
  const scannerImg = document.getElementById('scanner-img');
  const laser = document.getElementById('scanner-laser');
  const overlay = document.getElementById('scanner-overlay');
  const statusText = document.getElementById('scanner-status-text');

  scannerImg.style.opacity = '0.3';
  laser.style.display = 'block';
  overlay.style.display = 'flex';
  statusText.innerText = '正在傳送檔案並寫入 Caddy 發布目錄...';

  if (currentPublishType === 'file') {
    // Send file and draft text fields to server
    const enableTts = document.getElementById('res-enable-tts').checked;
    const formData = new FormData();
    formData.append('image', selectedFileObject);
    formData.append('userId', currentData.userId);
    formData.append('deviceId', myDeviceId);
    formData.append('title', currentData.title);
    formData.append('description', currentData.description);
    formData.append('marketing_copy', currentData.marketing_copy);
    formData.append('contact_phone', currentData.contact_phone || '');
    formData.append('contact_line', currentData.contact_line || '');
    formData.append('contact_ig', currentData.contact_ig || '');
    formData.append('contact_fb', currentData.contact_fb || '');
    formData.append('enableTts', enableTts ? 'true' : 'false');

    logMessage(`[AI Node] 發送發布連線: POST /api/upload ...`, 'info');

    fetch('https://falo-web-share-api.force-chinese.workers.dev/api/upload', {
      method: 'POST',
      body: formData
    })
    .then(res => {
      if (!res.ok) throw new Error('上傳發布失敗');
      return res.json();
    })
    .then(data => {
      handlePublishSuccess(data);
      loadUserSites(); // Refresh dashboard list!
    })
    .catch(err => {
      handlePublishError(err);
    });
  } else if (currentPublishType === 'preset') {
    const enableTts = document.getElementById('res-enable-tts').checked;
    // Send preset key and draft text fields to server
    logMessage(`[AI Node] 發送範本複製與發布連線: POST /api/load-preset ...`, 'info');

    fetch('https://falo-web-share-api.force-chinese.workers.dev/api/load-preset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: selectedPresetKey,
        userId: currentData.userId,
        deviceId: myDeviceId,
        title: currentData.title,
        description: currentData.description,
        marketing_copy: currentData.marketing_copy,
        contact_phone: currentData.contact_phone || '',
        contact_line: currentData.contact_line || '',
        contact_ig: currentData.contact_ig || '',
        contact_fb: currentData.contact_fb || '',
        enableTts: enableTts
      })
    })
    .then(res => {
      if (!res.ok) throw new Error('範本發布失敗');
      return res.json();
    })
    .then(data => {
      handlePublishSuccess(data);
      loadUserSites(); // Refresh dashboard list!
    })
    .catch(err => {
      handlePublishError(err);
    });
  }
}

function handlePublishSuccess(data) {
  const scannerImg = document.getElementById('scanner-img');
  const laser = document.getElementById('scanner-laser');
  const overlay = document.getElementById('scanner-overlay');

  laser.style.display = 'none';
  overlay.style.display = 'none';
  scannerImg.src = data.imageUrl;
  scannerImg.style.opacity = '0.95';

  currentData.imageUrl = data.imageUrl;
  currentData.pageUrl = data.pageUrl;
  isPublished = true;

  logMessage(`[Caddy Node] 發布成功！`, 'success');
  logMessage(`[Caddy Node] 專屬公網網址：${data.pageUrl}`, 'success');
  decrementPublishQuota();



  // Render QR Codes returned from server
  document.getElementById('res-link').innerText = data.pageUrl;
  
  const imgHolder = document.getElementById('qr-img-holder');
  imgHolder.innerHTML = data.imageQrSvg;
  imgHolder.style.border = 'none';
  imgHolder.style.background = '#fff';

  const pageHolder = document.getElementById('qr-page-holder');
  pageHolder.innerHTML = data.pageQrSvg;
  pageHolder.style.border = 'none';
  pageHolder.style.background = '#fff';

  // Enable download buttons
  const dlImgPng = document.getElementById('btn-dl-img-png');
  const dlImgSvg = document.getElementById('btn-dl-img-svg');
  const dlPagePng = document.getElementById('btn-dl-page-png');
  const dlPageSvg = document.getElementById('btn-dl-page-svg');
  if (dlImgPng) { dlImgPng.disabled = false; dlImgPng.style.opacity = '1'; }
  if (dlImgSvg) { dlImgSvg.disabled = false; dlImgSvg.style.opacity = '1'; }
  if (dlPagePng) { dlPagePng.disabled = false; dlPagePng.style.opacity = '1'; }
  if (dlPageSvg) { dlPageSvg.disabled = false; dlPageSvg.style.opacity = '1'; }

  // Enable open buttons
  const openImg = document.getElementById('btn-open-img');
  const openPage = document.getElementById('btn-open-page');
  if (openImg) { openImg.disabled = false; openImg.style.opacity = '1'; }
  if (openPage) { openPage.disabled = false; openPage.style.opacity = '1'; }
}

function handlePublishError(err) {
  const scannerImg = document.getElementById('scanner-img');
  const laser = document.getElementById('scanner-laser');
  const overlay = document.getElementById('scanner-overlay');

  laser.style.display = 'none';
  overlay.style.display = 'none';
  scannerImg.style.opacity = '0.95';

  logMessage(`[Publish Error] 發布連線失敗: ${err.message}`, 'warn');
  alert('發布失敗，請確認伺服器連線狀態。');
}

// Manual override template switcher
function switchTemplateManual(key) {
  logMessage(`[Manual Switch] 手動更改版型草稿為: ${presetNames[key]}`, 'action');
  const presets = window.QUICK_PAGE_PRESETS;
  if (presets && presets[key]) {
    const item = presets[key];
    
    // Update texts locally, preserve selected image
    currentData.title = item.title;
    currentData.description = item.description;
    currentData.marketing_copy = item.marketing_copy;
    currentData.contact_phone = item.contact_phone;
    currentData.contact_line = item.contact_line;
    currentData.contact_ig = item.contact_ig;
    currentData.keywords = item.keywords;

    // Update Editor values
    document.getElementById('res-title').value = currentData.title;
    document.getElementById('res-desc').value = currentData.description;
    document.getElementById('res-marketing').value = currentData.marketing_copy;

    // Re-inject the OCR tags
    const words = presetOCR[key] || ["手作", "市集"];
    renderOcrTags(words);

    if (currentPublishType === 'preset') {
      selectedPresetKey = key;
      document.getElementById('scanner-img').src = `preset_${key}.jpg`;
      currentData.imageUrl = `preset_${key}.jpg`;
    }

    // Re-render QR code and preview
    updatePageDetails();
  }
}

// Helper: Query backend API to draw real scannable QR Code inside DOM
function updateQRCodeDOM(url, elementId) {
  fetch(`https://falo-web-share-api.force-chinese.workers.dev/api/qr?url=${encodeURIComponent(url)}`)
    .then(res => {
      if (!res.ok) throw new Error();
      return res.text();
    })
    .then(svgText => {
      document.getElementById(elementId).innerHTML = svgText;
    })
    .catch(err => {
      console.error(`[QR Generator Error] Failed to generate scannable QR for: ${url}`, err);
    });
}

// Helper to convert relative server paths (./uploads/xxx.jpg) to public works URL
function resolvePublicURL(url) {
  if (url.startsWith('./')) {
    return `https://go.formosa-ai.com/works/aiwww/${url.substring(2)}`;
  }
  return url;
}

// Open link in a new tab
function openQRLink(type) {
  if (!isPublished) return;
  let url = "";
  if (type === 'image') {
    url = currentData.pageUrl.replace(/\.html$/, '.jpg');
  } else if (type === 'page') {
    url = currentData.pageUrl;
  }
  if (url) {
    logMessage(`[Navigator] 在新視窗開啟連結: ${url}`, 'info');
    window.open(url, '_blank');
  }
}

// Update generated page content in real-time when edited
function updatePageDetails() {
  // Sync editor values back to state
  const userIdInput = document.getElementById('res-userid');
  currentData.userId = userIdInput ? userIdInput.value.trim() : 'force';
  
  currentData.title = document.getElementById('res-title').value;
  currentData.description = document.getElementById('res-desc').value;
  currentData.marketing_copy = document.getElementById('res-marketing').value;

  if (!isPublished) {
    logMessage(`[Draft Mode] 修改文案，待確認發布時同步寫入`, 'info');
    return;
  }

  // Below only runs if it IS published:
  const targetUrl = currentData.pageUrl;
  document.getElementById('res-link').innerText = targetUrl;
  
  const imgUrl = currentData.pageUrl.replace(/\.html$/, '.jpg');

  // Send payload to backend to sync Caddy index.html
  fetch('https://falo-web-share-api.force-chinese.workers.dev/api/update-page', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(currentData)
  })
  .then(res => {
    if (!res.ok) throw new Error('同步失敗');
    return res.json();
  })
  .then(() => {
    logMessage(`[Sync Code] 店家 ID: ${currentData.userId}，本地發布 HTML 同步更新成功`, 'info');
  })
  .catch(err => {
    logMessage(`[Sync Code Error] 網頁同步失敗: ${err.message}`, 'warn');
  });

  // Query backend for real scannable QR codes dynamically
  updateQRCodeDOM(targetUrl, 'qr-page-holder');
  updateQRCodeDOM(imgUrl, 'qr-img-holder');
}

// Log messages inside console
function logMessage(text, type = 'info') {
  const console = document.getElementById('log-terminal');
  const time = new Date().toLocaleTimeString();
  const line = document.createElement('div');
  line.className = `log-line ${type}`;
  line.innerText = `[${time}] ${text}`;
  console.appendChild(line);
  console.scrollTop = console.scrollHeight;
}

// Modal view rendering
function previewPage() {
  const modal = document.getElementById('preview-modal');
  const iframe = document.getElementById('preview-iframe');
  
  // Set up-to-date remaining quota in the modal alert banner
  const modalQuota = document.getElementById('preview-modal-quota');
  if (modalQuota) {
    modalQuota.innerText = currentPublishQuota.toLocaleString();
  }
  
  // Compile standard template with current state data
  let html = compileSimpleHTML(currentData);
  
  modal.style.display = 'flex';
  
  // Inject compiled HTML directly inside iframe
  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
}

// Render Quota badge UI
function updateQuotaUI() {
  const badge = document.getElementById('quota-badge');
  if (badge) {
    badge.innerText = `⚡ AI 額度：${currentQuota.toLocaleString()} 點 | 🚀 發布額度：${currentPublishQuota.toLocaleString()} 次`;
  }
  const modalQuota = document.getElementById('preview-modal-quota');
  if (modalQuota) {
    modalQuota.innerText = currentPublishQuota.toLocaleString();
  }
}

function decrementLocalQuota(cost = 1) {
  currentQuota -= cost;
  if (currentQuota < 0) currentQuota = 0;
  localStorage.setItem('falo_quota', currentQuota.toString());
  updateQuotaUI();
  logMessage(`[Quota System] 扣除內建 AI 額度 ${cost} 點，剩餘可用額度：${currentQuota} 點`, 'info');
}

function decrementPublishQuota() {
  currentPublishQuota--;
  if (currentPublishQuota < 0) currentPublishQuota = 0;
  localStorage.setItem('falo_publish_quota', currentPublishQuota.toString());
  updateQuotaUI();
  logMessage(`[Quota System] 扣除網頁發布額度 1 次，剩餘可用額度：${currentPublishQuota} 次`, 'info');
}

function closePreviewModal() {
  document.getElementById('preview-modal').style.display = 'none';
}

// Compiling template matching QUICK_PAGE_HTML_TEMPLATE
function compileSimpleHTML(data) {
  let template = window.QUICK_PAGE_HTML_TEMPLATE || '';
  
  // Prepare variables
  const tagsHtml = (data.keywords || [])
    .map(kw => `<span class="tag">#${kw}</span>`)
    .join('');
  
  // Dual generated codes for preview matching templates.js
  const targetUrl = data.pageUrl || `https://go.formosa-ai.com/works/aiwww/`;
  const imgUrl = resolvePublicURL(data.imageUrl);
    
  // Instant mock QR Codes for the frontend mockup screen
  const pageQr = generateDetailedQRCodeSVG(targetUrl);
  const imgQr = generateDetailedQRCodeSVG(imgUrl);

  let compiled = template
    .replace(/{{title}}/g, data.title)
    .replace(/{{description}}/g, data.description)
    .replace(/{{marketing_copy}}/g, data.marketing_copy)
    .replace(/{{imageUrl}}/g, data.imageUrl)
    .replace(/{{tags_html}}/g, tagsHtml)
    .replace(/{{keywords_string}}/g, (data.keywords || []).join(', '))
    .replace(/{{contact_phone}}/g, data.contact_phone)
    .replace(/{{contact_line}}/g, data.contact_line)
    .replace(/{{contact_ig}}/g, data.contact_ig)
    .replace(/{{image_qr_src}}/g, imgQr)
    .replace(/{{page_qr_src}}/g, pageQr)
    .replace(/{{offline_style}}/g, 'display:none;')
    .replace(/{{interaction_script}}/g, '');

  // Add the footer user ID badge and footer copyright directly inside the mobile wrapper (POC 1.02)
  const closingMarker = '</div>\n\n  <!-- 用於預覽模式下的雙擊編輯反向綁定 -->';
  const badgeInsert = `  <div style="flex-grow: 1;"></div>
  <div class="user-id-badge" style="font-size:0.75rem; color:#64748b; text-align:center; padding:15px 10px; border-top:1px dashed #e2e8f0; background:#f8fafc; margin-top:20px; font-weight:600;">👤 服務專員：\${data.userId || 'force'}</div>
  
  <!-- Hidden Watermark & Developer Remarks -->
  <div id="falo-watermark" style="display:none !important; visibility:hidden; opacity:0; pointer-events:none;" data-version="v1.01" data-author="Force Cheng 2026/7/6" data-date="2026/07/06">Force Cheng 2026/7/6 v1.01</div>
  <!-- Falo Quick Scan & Web Share v1.01 | Author: Force Cheng 2026/7/6 | Date: 2026/7/6 -->
  
  <div style="font-size:0.6rem; color:#94a3b8; text-align:center; padding: 15px 0; background: #f8fafc; border-top: 1px dashed #e2e8f0; letter-spacing: 0.5px;">
    Falo Quick Scan & Web Share v1.01 | Force Cheng 2026/7/6
  </div>
  </div>\n\n  <!-- 用於預覽模式下的雙擊編輯反向綁定 -->`;
  compiled = compiled.replace(closingMarker, badgeInsert);

  // Inject SEO, GEO, Structured Schema into head (v1.01)
  const seoMetadata = `  <!-- SEO, GEO & AI Crawler Structured Data (v1.01) -->
  <meta name="author" content="Force Cheng 2026/7/6">
  <meta name="version" content="v1.01">
  <meta name="dcterms.dateCopyrighted" content="2026-07-06">
  <meta name="geo.region" content="TW" />
  <meta name="geo.placename" content="Taiwan" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "\${data.title.replace(/"/g, '\\\\"')}",
    "description": "\${data.description.replace(/"/g, '\\\\"')}",
    "author": {
      "@type": "Person",
      "name": "Force Cheng 2026/7/6"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Falo"
    },
    "datePublished": "2026-07-06",
    "version": "v1.01",
    "spatialCoverage": {
      "@type": "Place",
      "name": "Taiwan",
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": "23.6978",
        "longitude": "120.9605"
      }
    }
  }
  </script>
</head>`;

  compiled = compiled.replace('</head>', seoMetadata);

  return compiled;
}

// Mock QR generator only used for local iframe mockup preview rendering
function generateDetailedQRCodeSVG(url) {
  const size = 29;
  const matrix = Array(size).fill().map(() => Array(size).fill(0));
  
  function drawSquare(x, y, w, val = 1) {
    for (let r = 0; r < w; r++) {
      for (let c = 0; c < w; c++) {
        if (x + c < size && y + r < size) matrix[y + r][x + c] = val;
      }
    }
  }
  
  function drawFinder(x, y) {
    drawSquare(x, y, 7, 1);
    drawSquare(x + 1, y + 1, 5, 0);
    drawSquare(x + 2, y + 2, 3, 1);
  }
  
  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);
  
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = (i % 2 === 0) ? 1 : 0;
    matrix[i][6] = (i % 2 === 0) ? 1 : 0;
  }
  
  const alX = size - 9;
  const alY = size - 9;
  drawSquare(alX, alY, 5, 1);
  drawSquare(alX + 1, alY + 1, 3, 0);
  matrix[alY + 2][alX + 2] = 1;
  
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = url.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  let index = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if ((r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8)) continue;
      if (r === 6 || c === 6) continue;
      if (r >= alY && r < alY + 5 && c >= alX && c < alX + 5) continue;
      
      const seed = Math.abs(hash ^ (r * 137 + c * 359 + index));
      matrix[r][c] = (seed % 100 < 44) ? 1 : 0;
      index++;
    }
  }
  
  let rects = '';
  const scale = 3.2;
  const offset = 4.0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] === 1) {
        rects += `<rect x="${c * scale + offset}" y="${r * scale + offset}" width="${scale}" height="${scale}" />`;
      }
    }
  }
  
  const svg = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:100%; fill:#0f172a; background:#fff;">
    ${rects}
  </svg>`;
  
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function downloadQR(type, format) {
  const holderId = type === 'image' ? 'qr-img-holder' : 'qr-page-holder';
  const holder = document.getElementById(holderId);
  if (!holder) return;
  const svgContent = holder.innerHTML;
  if (!svgContent) return;

  const fileName = `falo_qr_${type}_${new Date().getTime()}`;

  if (format === 'svg') {
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${fileName}.svg`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    logMessage(`[QR Downloader] 下載向量 SVG 成功！`, 'success');
  } else if (format === 'png') {
    // Convert SVG to PNG using Canvas
    const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      // Set high resolution for crisp QR code printing (1024x1024)
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height); // Fill background white
      
      // Draw image
      ctx.drawImage(img, 0, 0, 1024, 1024);
      
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.setAttribute('download', `${fileName}.png`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      logMessage(`[QR Downloader] 下載高解析度 PNG 成功！`, 'success');
    };
    img.onerror = function(err) {
      console.error(err);
      alert("PNG 轉檔出錯，請改下載向量 SVG 格式！");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }
}

function copyLink() {
  const linkText = document.getElementById('res-link').innerText;
  navigator.clipboard.writeText(linkText).then(() => {
    logMessage(`[Clipboard] 複製分享連結至剪貼簿！`, 'success');
    alert('連結已複製至剪貼簿！');
  }).catch(err => {
    logMessage(`[Clipboard] 複製失敗: ${err}`, 'warn');
  });
}

function copyAllOcrText() {
  const ocrHolder = document.getElementById('ocr-results');
  if (!ocrHolder) return;
  const spans = ocrHolder.querySelectorAll('.tag');
  const words = Array.from(spans).map(span => span.innerText.trim()).filter(Boolean);
  
  if (words.length === 0) {
    alert("目前沒有偵測到的文字可以複製！");
    return;
  }
  
  const combined = words.join(' ');
  navigator.clipboard.writeText(combined).then(() => {
    logMessage(`[Clipboard] 已複製全部 OCR 文字 (共 ${words.length} 個標籤)：「${combined.slice(0, 30)}...」`, 'success');
    alert('已複製全部偵測文字到剪貼簿（以空白分隔）！');
  }).catch(err => {
    console.error("Failed to copy text: ", err);
    alert('複製失敗，請檢查權限。');
  });
}

function saveGeminiKey(val) {
  const trimmed = val.trim();
  if (trimmed) {
    localStorage.setItem('gemini_api_key', trimmed);
    logMessage('[AI Config] Gemini API 金鑰已儲存至瀏覽器本地。', 'success');
  } else {
    localStorage.removeItem('gemini_api_key');
    logMessage('[AI Config] Gemini API 金鑰已清除。', 'warn');
  }
}

function saveGeminiKeyBtn() {
  const keyInput = document.getElementById('gemini-key');
  if (keyInput) {
    saveGeminiKey(keyInput.value);
    alert('Gemini API 金鑰已成功儲存！');
  }
}

function saveDefaultContacts() {
  const phone = document.getElementById('default-phone').value.trim();
  const line = document.getElementById('default-line').value.trim();
  const ig = document.getElementById('default-ig').value.trim();
  const fb = document.getElementById('default-fb').value.trim();

  localStorage.setItem('falo_default_phone', phone);
  localStorage.setItem('falo_default_line', line);
  localStorage.setItem('falo_default_ig', ig);
  localStorage.setItem('falo_default_fb', fb);

  logMessage('[Contacts Config] 預設聯絡資訊已儲存至瀏覽器本地。', 'success');
  alert('預設聯絡資訊已成功儲存！之後上傳或載入版型時將優先套用您的個人連結。');
  
  // Apply to currentData dynamically if they are editing
  applyDefaultContactsToData();
  updatePageDetails();
}

function applyDefaultContactsToData() {
  const phone = localStorage.getItem('falo_default_phone');
  const line = localStorage.getItem('falo_default_line');
  const ig = localStorage.getItem('falo_default_ig');
  const fb = localStorage.getItem('falo_default_fb');

  if (phone !== null) currentData.contact_phone = phone;
  if (line !== null) currentData.contact_line = line;
  if (ig !== null) currentData.contact_ig = ig;
  if (fb !== null) currentData.contact_fb = fb;
}

// Run initial UI renders and sync global quota from Cloudflare KV
// Run initial UI renders and sync local quota for POC
function initQuota() {
  const savedQuota = localStorage.getItem('falo_quota');
  if (savedQuota === null) {
    localStorage.setItem('falo_quota', '1000');
    currentQuota = 1000;
  } else {
    currentQuota = parseInt(savedQuota, 10);
  }

  const savedPublishQuota = localStorage.getItem('falo_publish_quota');
  if (savedPublishQuota === null) {
    localStorage.setItem('falo_publish_quota', '100');
    currentPublishQuota = 100;
  } else {
    currentPublishQuota = parseInt(savedPublishQuota, 10);
  }
  updateQuotaUI();
}

function loadDefaultContactsInputs() {
  const phone = localStorage.getItem('falo_default_phone') || '';
  const line = localStorage.getItem('falo_default_line') || '';
  const ig = localStorage.getItem('falo_default_ig') || '';
  const fb = localStorage.getItem('falo_default_fb') || '';

  const phoneInput = document.getElementById('default-phone');
  const lineInput = document.getElementById('default-line');
  const igInput = document.getElementById('default-ig');
  const fbInput = document.getElementById('default-fb');

  if (phoneInput) phoneInput.value = phone;
  if (lineInput) lineInput.value = line;
  if (igInput) igInput.value = ig;
  if (fbInput) fbInput.value = fb;
}

let currentAiMode = 'gemini_api';

function setAiMode(mode) {
  currentAiMode = 'gemini_api';
  localStorage.setItem('falo_ai_mode', 'gemini_api');
  
  const geminiBox = document.getElementById('gemini-credentials-container');
  if (geminiBox) geminiBox.style.display = 'flex';
}

// Management Dashboard JavaScript implementation
function loadUserSites() {
  const listContainer = document.getElementById('admin-sites-list');
  if (!listContainer) return;
  
  listContainer.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:var(--text-secondary);">⏳ 正在載入作品清單...</div>`;
  
  let url = `https://falo-web-share-api.force-chinese.workers.dev/api/admin/list?deviceId=${myDeviceId}`;
  if (adminSessionToken) {
    url += `&adminToken=${adminSessionToken}`;
  }
  
  fetch(url)
    .then(r => r.json())
    .then(data => {
      if (data.success && data.files) {
        globalAllSitesList = data.files;
        renderAdminSitesList(data.files);
      } else {
        listContainer.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:#ef4444;">❌ 載入失敗: ${data.error || '未知錯誤'}</div>`;
      }
    })
    .catch(err => {
      listContainer.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:#ef4444;">❌ 連線失敗: ${err.message || err}</div>`;
    });
}

function renderAdminSitesList(files) {
  const listContainer = document.getElementById('admin-sites-list');
  if (!listContainer) return;
  
  if (files.length === 0) {
    listContainer.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:30px; color:var(--text-secondary); font-size:0.85rem;">📭 目前尚無已發布的網頁作品。</div>`;
    return;
  }
  
  listContainer.innerHTML = '';
  files.forEach(f => {
    const dateStr = new Date(f.createdAt).toLocaleString();
    const card = document.createElement('div');
    card.className = 'card';
    card.style.background = 'rgba(255,255,255,0.02)';
    card.style.border = '1px solid rgba(255,255,255,0.06)';
    card.style.borderRadius = '12px';
    card.style.padding = '15px';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.gap = '8px';
    card.style.boxShadow = 'none';
    
    // HTML link URL
    const fullUrl = window.location.origin + f.url;
    
    card.innerHTML = `
      <div style="font-size:0.85rem; font-weight:700; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">🔗 ${f.title}</div>
      <div style="font-size:0.7rem; color:var(--text-secondary);">📅 發布時間: ${dateStr}</div>
      ${adminSessionToken ? `<div style="font-size:0.7rem; color:var(--accent-cyan); word-break:break-all;">📱 裝置 ID: <span style="font-family:monospace;">${f.deviceId}</span></div>` : ''}
      <div style="display:flex; gap:8px; margin-top:6px;">
        <a href="${fullUrl}" target="_blank" class="btn-action btn-action-secondary" style="flex:1; padding:4px 0; font-size:0.7rem; height:26px; text-decoration:none; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.05); color:#fff;">👁️ 開啟</a>
        <button type="button" class="btn-action" style="flex:1; padding:4px 0; font-size:0.7rem; height:26px; background:rgba(239,68,68,0.15); border-color:rgba(239,68,68,0.3); color:#f87171;" onclick="deleteUserSite('${f.key}')">🗑️ 刪除</button>
      </div>
    `;
    listContainer.appendChild(card);
  });
}

function deleteUserSite(key) {
  if (!confirm("確定要刪除此已發布的網頁與圖片嗎？一旦刪除將無法復原。")) return;
  
  fetch('https://falo-web-share-api.force-chinese.workers.dev/api/admin/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key: key,
      deviceId: myDeviceId,
      adminToken: adminSessionToken
    })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success) {
      logMessage(`[Admin System] 成功下線並刪除網頁: ${key}`, 'success');
      loadUserSites();
    } else {
      alert("刪除失敗: " + data.error);
    }
  })
  .catch(err => {
    alert("刪除出錯: " + err.message);
  });
}

function toggleAdminLoginForm() {
  const formBlock = document.getElementById('admin-login-form-block');
  if (!formBlock) return;
  
  if (adminSessionToken) {
    // Logout instead
    sessionStorage.removeItem('falo_admin_token');
    adminSessionToken = "";
    document.getElementById('btn-admin-login-toggle').innerText = "🔒 登入管理員";
    document.getElementById('btn-admin-login-toggle').style.background = "rgba(168,85,247,0.15)";
    document.getElementById('btn-admin-login-toggle').style.color = "#c084fc";
    document.getElementById('admin-mode-indicator').innerText = "商家訪客模式";
    document.getElementById('admin-mode-indicator').style.background = "rgba(6, 182, 212, 0.15)";
    document.getElementById('admin-mode-indicator').style.color = "var(--accent-cyan)";
    document.getElementById('admin-search-block').style.display = "none";
    loadUserSites();
  } else {
    formBlock.style.display = formBlock.style.display === 'none' ? 'block' : 'none';
  }
}

function cancelAdminLogin() {
  document.getElementById('admin-login-form-block').style.display = 'none';
  document.getElementById('admin-username').value = '';
  document.getElementById('admin-password').value = '';
}

function submitAdminLogin() {
  const u = document.getElementById('admin-username').value;
  const p = document.getElementById('admin-password').value;
  
  fetch('https://falo-web-share-api.force-chinese.workers.dev/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: u, password: p })
  })
  .then(r => {
    if (!r.ok) throw new Error("帳密錯誤");
    return r.json();
  })
  .then(data => {
    if (data.success && data.token) {
      adminSessionToken = data.token;
      sessionStorage.setItem('falo_admin_token', data.token);
      
      // Update UI
      document.getElementById('btn-admin-login-toggle').innerText = "🔓 登出管理員";
      document.getElementById('btn-admin-login-toggle').style.background = "rgba(239,68,68,0.15)";
      document.getElementById('btn-admin-login-toggle').style.color = "#f87171";
      document.getElementById('admin-mode-indicator').innerText = "系統管理員模式";
      document.getElementById('admin-mode-indicator').style.background = "rgba(168,85,247,0.15)";
      document.getElementById('admin-mode-indicator').style.color = "#c084fc";
      document.getElementById('admin-search-block').style.display = "flex";
      
      cancelAdminLogin();
      loadUserSites();
    }
  })
  .catch(err => {
    alert("登入失敗: " + err.message);
  });
}

function downloadGlobalBackup() {
  if (!globalAllSitesList || globalAllSitesList.length === 0) {
    alert("目前沒有可供備份的作品清單！請先確認列表內有資料。");
    return;
  }
  
  const backupData = {
    backupTimestamp: new Date().getTime(),
    adminBackup: true,
    totalRecords: globalAllSitesList.length,
    files: globalAllSitesList
  };

  const jsonString = JSON.stringify(backupData, null, 2);
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  
  const ts = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const fileName = `falo_global_backup_${ts}.json`;
  
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  logMessage(`[Admin System] 成功匯出全站索引備份檔 (共計 ${globalAllSitesList.length} 筆紀錄)！`, 'success');
}

function filterAdminSites() {
  const query = document.getElementById('admin-search-input').value.toLowerCase().trim();
  if (!query) {
    renderAdminSitesList(globalAllSitesList);
    return;
  }
  const filtered = globalAllSitesList.filter(f => 
    f.title.toLowerCase().includes(query) || 
    f.deviceId.toLowerCase().includes(query)
  );
  renderAdminSitesList(filtered);
}

// Initializing hooks on DOM Loaded
document.addEventListener('DOMContentLoaded', () => {
  initQuota();
  loadDefaultContactsInputs();
  setAiMode(currentAiMode);
  loadUserSites(); // Load dashboard!
  
  // If admin session token exists, restore logged-in UI
  if (adminSessionToken) {
    document.getElementById('btn-admin-login-toggle').innerText = "🔓 登出管理員";
    document.getElementById('btn-admin-login-toggle').style.background = "rgba(239,68,68,0.15)";
    document.getElementById('btn-admin-login-toggle').style.color = "#f87171";
    document.getElementById('admin-mode-indicator').innerText = "系統管理員模式";
    document.getElementById('admin-mode-indicator').style.background = "rgba(168,85,247,0.15)";
    document.getElementById('admin-mode-indicator').style.color = "#c084fc";
    document.getElementById('admin-search-block').style.display = "flex";
  }

  const savedKey = localStorage.getItem('gemini_api_key');
  const keyInput = document.getElementById('gemini-key');
  if (savedKey && keyInput) {
    keyInput.value = savedKey;
  }
});

// Fallback in case DOMContentLoaded already fired
initQuota();
loadDefaultContactsInputs();
setAiMode(currentAiMode);
if (typeof loadUserSites === 'function') {
  loadUserSites();
}
const savedKey = localStorage.getItem('gemini_api_key');
const keyInput = document.getElementById('gemini-key');
if (savedKey && keyInput) {
  keyInput.value = savedKey;
}

// Test TTS Voiceover playback
let currentTestAudio = null;
function testVoiceover() {
  const btn = document.getElementById('btn-test-tts');
  const title = document.getElementById('res-title').value.trim();
  const desc = document.getElementById('res-desc').value.trim();
  const text = (title + "。" + desc).substring(0, 500);

  if (!text) {
    alert("請先輸入展示網頁標題或 AI 推廣說明文案！");
    return;
  }

  if (currentTestAudio && !currentTestAudio.paused) {
    currentTestAudio.pause();
    btn.innerHTML = "🔊 語音試聽";
    return;
  }

  btn.innerHTML = "⏳ 合成中...";
  btn.disabled = true;

  fetch('https://falo-web-share-api.force-chinese.workers.dev/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  })
  .then(res => {
    if (!res.ok) throw new Error("語音合成失敗");
    return res.blob();
  })
  .then(blob => {
    const audioUrl = URL.createObjectURL(blob);
    currentTestAudio = new Audio(audioUrl);
    currentTestAudio.play()
      .then(() => {
        btn.innerHTML = "⏹️ 停止播放";
        btn.disabled = false;
        currentTestAudio.onended = () => {
          btn.innerHTML = "🔊 語音試聽";
        };
      })
      .catch(playErr => {
        console.error("Playback failed:", playErr);
        btn.innerHTML = "🔊 語音試聽";
        btn.disabled = false;
        alert("音訊播放失敗，您的瀏覽器可能不支援或已封鎖自動播放！");
      });
  })
  .catch(err => {
    console.error(err);
    btn.innerHTML = "🔊 語音試聽";
    btn.disabled = false;
    alert("AI 語音合成失敗：" + err.message);
  });
}

