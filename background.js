chrome.webRequest.onCompleted.addListener(
  async (details) => {
    try {
      if (!details.url.includes("yandex.uz/maps/api/search")) return;

      const res = await fetch(details.url);
      if (!res.ok) return;

      const data = await res.json();
      const items = data?.data?.items || [];
      if (!items.length) return;

      const item = items[0];
      const geoms = item?.displayGeometry?.geometries || [];

      for (const geo of geoms) {
        if (geo.type === "Polygon" && Array.isArray(geo.coordinates)) {
          let coords = geo.coordinates[0];

          const first = coords[0];
          const last = coords[coords.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) coords.push([...first]);

          if (details.tabId >= 0) {
            // 🔹 Har safar yangi API chaqirig‘ida content.js ga yuboriladi
            chrome.tabs.sendMessage(details.tabId, {
              type: "POLYGON_FOUND",
              payload: { item, coords }
            });
          }
        }
      }
    } catch (err) {
      console.error("❌ Background xato:", err);
    }
  },
  { urls: ["https://yandex.uz/maps/api/*"] }
);
