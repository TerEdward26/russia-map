const GEOJSON_URL = "data/russia_89.geojson";

const mapEl = document.getElementById("map");
const panel = document.getElementById("panel");
const panelContent = document.getElementById("panel-content");
const overlay = document.getElementById("overlay");
const closeBtn = document.getElementById("close-panel");

let activePath = null;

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

  const projection = d3.geoMercator()
    .rotate([-105, 0]) 
    .fitExtent([[20, 20], [width - 20, height - 20]], geojson);

  const path = d3.geoPath().projection(project
