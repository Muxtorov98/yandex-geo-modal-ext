console.log("Yandex Polygon Viewer 🗺️✅");

// 🔹 Telegram sozlamalari
const BOT_TOKEN = "YOUR_BOT_TOKEN_HERE"; // 👉 BotFather dan olingan token
const CHAT_ID = "YOUR_CHAT_ID_HERE";     // 👉 @userinfobot dan olingan chat ID
;

let lastPolygonHash = "";

// --- Polygonni hash orqali solishtirish ---
function getPolygonHash(coords) {
  try {
    return JSON.stringify(coords);
  } catch {
    return "";
  }
}

// --- Telegramga yuborish ---
async function sendToTelegram(coords, info) {
  const message = `🏢 ${info.title || "—"}\n📍 ${info.description || "—"}\n🏠 ${info.address || "—"}`;
  try {
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text: message }),
    });

    const blob = new Blob([JSON.stringify(coords, null, 2)], { type: "application/json" });
    const file = new File([blob], "polygon.json", { type: "application/json" });
    const formData = new FormData();
    formData.append("chat_id", CHAT_ID);
    formData.append("document", file);

    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`, {
      method: "POST",
      body: formData,
    });

    alert("✅ Telegramga yuborildi!");
  } catch (e) {
    alert("⚠️ Telegram yuborishda xato: " + e.message);
  }
}

// --- Modal yaratish ---
function showPolygonModal(coords, item) {
  // 🔹 Oldingi modal bo‘lsa — o‘chirib tashlaymiz
  const old = document.getElementById("polygon-modal");
  if (old) old.remove();

  // 🔹 Yangi modal HTML
  const modal = document.createElement("div");
  modal.id = "polygon-modal";
  modal.innerHTML = `
    <div class="modal-content">
      <span class="close-btn">&times;</span>
      <h2>Polygon topildi</h2>
      <div id="meta" class="meta">📍 ${item.title || "—"} | ${item.description || "—"} | ${item.address || "—"}</div>
      <div id="map-preview" style="height:320px;border-radius:8px;margin-bottom:10px;"></div>
      <pre id="polygon-data">${JSON.stringify(coords, null, 2)}</pre>
      <div class="actions">
        <button id="send-telegram">Ha, Telegramga yuborish</button>
        <button id="cancel-modal">Bekor qilish</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // 🔹 CSS qo‘shamiz (bir marta)
  if (!document.getElementById("polygon-style")) {
    const style = document.createElement("style");
    style.id = "polygon-style";
    style.textContent = `
      #polygon-modal {
        display:flex; align-items:center; justify-content:center;
        position:fixed; inset:0; background:rgba(0,0,0,0.5);
        z-index:999999;
      }
      .modal-content {
        background:#fff; padding:16px; border-radius:12px;
        width:min(720px,95%); box-shadow:0 10px 30px rgba(0,0,0,0.25);
        font-family:system-ui,Arial,sans-serif;
        animation: fadeIn .25s ease;
      }
      .close-btn { float:right; cursor:pointer; font-size:24px; }
      pre {
        background:#f6f7f9; padding:10px; border-radius:8px;
        max-height:180px; overflow:auto; font-size:12px;
      }
      button { padding:10px 14px; border:none; border-radius:8px; cursor:pointer; }
      #send-telegram { background:#10b981; color:#fff; }
      #cancel-modal { background:#e5e7eb; }
      @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
    `;
    document.head.appendChild(style);
  }

  // --- Leaflet xarita chizish ---
  setTimeout(() => {
    const mapDiv = document.getElementById("map-preview");
    const map = L.map(mapDiv);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);

    const polygon = L.polygon(
      coords.map(([lng, lat]) => [lat, lng]),
      { color: "#2563eb", fillColor: "#3b82f6", fillOpacity: 0.4, weight: 2 }
    ).addTo(map);

    map.fitBounds(polygon.getBounds(), { padding: [20, 20] });
    setTimeout(() => map.invalidateSize(), 500);
  }, 300);

  // --- Tugmalar ---
  modal.querySelector(".close-btn").onclick = () => modal.remove();
  modal.querySelector("#cancel-modal").onclick = () => modal.remove();
  modal.querySelector("#send-telegram").onclick = async () => {
    await sendToTelegram(coords, item);
    modal.remove();
  };
}

// --- Background.js’dan kelgan xabarni tinglash ---
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== "POLYGON_FOUND") return;

  const { item, coords } = msg.payload;
  if (!coords || !Array.isArray(coords)) return;

  const newHash = getPolygonHash(coords);
  if (newHash === lastPolygonHash) return; // xuddi shu polygon bo‘lsa qaytmasin

  lastPolygonHash = newHash; // yangi polygonni eslab qolamiz
  showPolygonModal(coords, item);
});
