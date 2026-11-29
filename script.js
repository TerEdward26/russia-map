const GEOJSON_URL = "data/russia_89.geojson";

const mapEl = document.getElementById("map");

d3.text(GEOJSON_URL).then((text) => {
  try {
    const geojson = JSON.parse(text);
    drawMap(geojson);
  } catch (e) {
    mapEl.innerHTML = '<p style="padding:2rem;color:#9aa0a6">Файл карты поврежден.</p>';
    console.error(e);
  }
}).catch((err) => {
  mapEl.innerHTML = '<p style="padding:2rem;color:#9aa0a6">Не удалось загрузить карту. Проверьте, что файл russia_89.geojson лежит в папке data.</p>';
  console.error(err);
});

function drawMap(geojson) {
  const width = mapEl.clientWidth;
  const height = mapEl.clientHeight;

  const svg = d3
    .select("#map")
    .append("svg")
    .attr("width", "100%")
    .attr("height", "100%")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet");

  // Вот эти две строчки заставляют карту центроваться только по России, 
  // игнорируя мусор по краям (Аляску, куски Антарктиды и т.д.)
  const projection = d3.geoMercator()
    .rotate([-105, 0]) // Поворот на центр России
    .fitExtent([[20, 20], [width - 20, height - 20]], geojson);

  const path = d3.geoPath().projection(projection);

  svg
    .selectAll("path")
    .data(geojson.features)
    .join("path")
    .attr("class", "region-path")
    .attr("d", path)
    .on("click", function (event, feature) {
      openRegionPage(feature);
    });
}

function openRegionPage(feature) {
  const name = feature.properties.shapeName || "Неизвестный регион";
  const data = findRegionData(name);

  let htmlContent = `
    <!DOCTYPE html>
    <html lang="ru">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(name)}</title>
      <style>
        body { font-family: system-ui, -apple-system, sans-serif; background: #0f1115; color: #e8eaed; padding: 2rem; line-height: 1.6; }
        .container { max-width: 800px; margin: 0 auto; background: #1c2029; padding: 2rem; border-radius: 16px; border: 1px solid #2a2f3a; }
        h1 { font-size: 2rem; margin-bottom: 0.5rem; }
        .type { display: inline-block; font-size: 0.8rem; text-transform: uppercase; color: #6ea8fe; background: rgba(110, 168, 254, 0.18); padding: 0.2rem 0.6rem; border-radius: 999px; margin-bottom: 1.5rem; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2rem; }
        .card { background: rgba(255, 255, 255, 0.03); border: 1px solid #2a2f3a; border-radius: 12px; padding: 1rem; }
        .label { font-size: 0.8rem; color: #9aa0a6; text-transform: uppercase; margin-bottom: 0.3rem; }
        .value { font-size: 1.2rem; font-weight: 600; }
        .row { display: flex; justify-content: space-between; border-bottom: 1px solid #2a2f3a; padding: 0.8rem 0; }
        .row:last-child { border-bottom: none; }
        .row-label { color: #9aa0a6; }
        .row-value { text-align: right; font-weight: 500; }
        .back-btn { display: inline-block; margin-bottom: 1rem; color: #6ea8fe; text-decoration: none; cursor: pointer; }
        .back-btn:hover { text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="container">
        <a class="back-btn" onclick="window.close()">← Закрыть вкладку</a>
        <h1>${escapeHtml(name)}</h1>
  `;

  if (!data) {
    htmlContent += `
        <p style="color: #9aa0a6;">Данные по этому региону уточняются.</p>
      </div>
    </body>
    </html>
    `;
  } else {
    const population = data.population ? formatNumber(data.population) + " чел." : "—";
    const area = data.area ? formatNumber(data.area) + " км²" : "—";
    const density = data.population && data.area ? (data.population / data.area).toFixed(1) + " чел./км²" : "—";
    const gdp = data.gdp ? formatNumber(data.gdp) + " млрд ₽" : "—";

    htmlContent += `
        <span class="type">${escapeHtml(data.type || "Регион")}</span>
        <div class="grid">
          <div class="card"><div class="label">Население</div><div class="value">${population}</div></div>
          <div class="card"><div class="label">Площадь</div><div class="value">${area}</div></div>
          <div class="card"><div class="label">Плотность</div><div class="value">${density}</div></div>
          <div class="card"><div class="label">ВРП</div><div class="value">${gdp}</div></div>
        </div>
        <div class="row"><span class="row-label">Административный центр</span><span class="row-value">${escapeHtml(data.capital || "—")}</span></div>
        <div class="row"><span class="row-label">Федеральный округ</span><span class="row-value">${escapeHtml(data.federalDistrict || "—")}</span></div>
        <div class="row"><span class="row-label">Часовой пояс</span><span class="row-value">${escapeHtml(data.timezone || "—")}</span></div>
        <div class="row"><span class="row-label">Основной закон</span><span class="row-value">${escapeHtml(data.law || "—")}</span></div>
      </div>
    </body>
    </html>
    `;
  }

  const newTab = window.open();
  newTab.document.write(htmlContent);
  newTab.document.close();
}

function findRegionData(name) {
  if (REGION_DATA[name]) return REGION_DATA[name];

  const normalized = name.toLowerCase().replace(/[—–]/g, "-").replace(/\s+/g, " ").trim();

  for (const key of Object.keys(REGION_DATA)) {
    const keyNorm = key.toLowerCase().replace(/[—–]/g, "-").replace(/\s+/g, " ").trim();
    if (keyNorm === normalized) return REGION_DATA[key];
  }

  for (const key of Object.keys(REGION_DATA)) {
    const keyNorm = key.toLowerCase().replace(/[—–]/g, "-");
    if (keyNorm.includes(normalized) || normalized.includes(keyNorm)) {
      return REGION_DATA[key];
    }
  }
  return null;
}

function formatNumber(n) {
  return new Intl.NumberFormat("ru-RU").format(n);
}

function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
