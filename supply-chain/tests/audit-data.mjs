import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../data.js", import.meta.url), "utf8");
const context = { window: {} };
vm.runInNewContext(source, context);
const data = context.window.SUPPLY_DATA;

if (!data) throw new Error("SUPPLY_DATA is missing");

const requireFields = (items, fields, label) => {
  items.forEach((item, index) => {
    fields.forEach((field) => {
      if (item[field] === undefined || item[field] === "") {
        throw new Error(`${label}[${index}] missing ${field}`);
      }
    });
  });
};

requireFields(
  data.markets,
  ["id", "value", "unit", "effectiveDate", "verifiedAt", "source", "sourceUrl"],
  "markets",
);
requireFields(
  data.tradeSignals,
  ["id", "hs", "effectiveDate", "verifiedAt", "source", "sourceUrl", "signal"],
  "tradeSignals",
);
requireFields(
  data.freight.lanes,
  ["id", "change", "effectiveDate", "source", "sourceUrl"],
  "freight.lanes",
);
requireFields(
  data.news,
  ["id", "publishedAt", "source", "sourceUrl", "tags", "title", "summary"],
  "news",
);
requireFields(
  data.risks,
  ["id", "effectiveDate", "source", "sourceUrl", "direction", "impactWindow"],
  "risks",
);
requireFields(
  Object.values(data.materials),
  ["id", "unit", "lastActual", "verifiedAt", "source", "sourceUrl", "actual", "forecast"],
  "materials",
);

for (const material of Object.values(data.materials)) {
  if (material.forecast[0].month <= material.lastActual) {
    throw new Error(`${material.id} forecast overlaps actual data`);
  }
  if (material.forecast.length !== 12) {
    throw new Error(`${material.id} must include a 12-month forecast`);
  }
}

const requested = [
  "pcb", "casting", "precious-metal", "stamping", "machining",
  "cable-wire", "connectors", "busbar", "metal-fab", "plastics",
  "heatsink", "fans-blowers", "transformer", "power-supply", "passive",
  "circuit-breaker", "relay", "labels", "fasteners",
];
for (const tag of requested) {
  if (!data.news.some((story) => story.tags.includes(tag))) {
    throw new Error(`No news coverage for ${tag}`);
  }
}

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
for (const id of [
  "marketTicker", "tradeSignalRows", "freightLaneGrid",
  "riskLaneGrid", "shortageGrid", "sourceRegistry",
]) {
  if (!html.includes(`id="${id}"`)) throw new Error(`Missing mount ${id}`);
}
if (html.includes("DATA LIVE")) throw new Error("False live-data label remains");
if (html.includes("07.22")) throw new Error("Stale Freightos report date remains");
if (!html.includes("<b>12.30</b>") || html.includes("<b>12.23</b>")) {
  throw new Error("Freightos badge date is stale");
}
if (html.includes("八月原材料价格普遍反弹") || html.includes("世界银行能源价格指数八月环比回升")) {
  throw new Error("August material commentary remains");
}
if (data.verifiedAt < "2026-12-31") throw new Error("Site verification date is stale");
const brent = data.markets.find((item) => item.id === "brent");
if (!brent || brent.effectiveDate !== "2026-12-29" || brent.value !== 88.09) {
  throw new Error("Latest verified EIA Brent observation is missing");
}
for (const [id, value] of Object.entries({ "energy-index": -20, "metals-index": -5.4, "precious-index": -8.7 })) {
  const market = data.markets.find((item) => item.id === id);
  if (!market || market.effectiveDate !== "2026-11" || market.value !== value) {
    throw new Error(`${id} October World Bank index change is missing`);
  }
}
if (data.freight.reportDate < "2026-12-30") throw new Error("Freightos report date is stale");
for (const [id, value, change] of [
  ["fbx01", 7412, 9], ["fbx03", 9116, 6], ["fbx11", 4770, 6], ["fbx13", 7446, 2],
]) {
  const lane = data.freight.lanes.find((item) => item.id === id);
  if (!lane || lane.effectiveDate !== "2026-12-30" || lane.value !== value || lane.change !== change) {
    throw new Error(`${id} December 30 Freightos observation is missing`);
  }
}
if (data.materials.copper.lastActual < "2026-11") throw new Error("World Bank material data is stale");
for (const [id, value] of Object.entries({ copper: 13109, aluminum: 3093, gold: 3821, silver: 47.4 })) {
  const latest = data.materials[id].actual.at(-1);
  if (latest.month !== "2026-11" || latest.value !== value) {
    throw new Error(`${id} October World Bank observation is missing`);
  }
}
if (!data.news.some((story) => story.publishedAt >= "2026-10-06")) {
  throw new Error("No current category news");
}
if (!data.news.some((story) => story.id === "semi-300mm-fab-outlook-2026")) {
  throw new Error("Latest SEMI fab outlook is missing");
}
if (!data.news.some((story) => story.id === "semi-silicon-wafer-forecast-2026")) {
  throw new Error("Latest SEMI silicon wafer forecast is missing");
}
if (!data.news.some((story) => story.id === "semi-q3-wafer-shipments-2026")) {
  throw new Error("Latest SEMI silicon wafer shipment result is missing");
}
if (!data.news.some((story) => story.id === "iea-energy-security-october-2026")) {
  throw new Error("Latest IEA energy-security statement is missing");
}
if (!data.news.some((story) => story.id === "freightos-november-25-2026")) {
  throw new Error("Latest Freightos weekly news is missing");
}
if (!data.news.some((story) => story.id === "gartner-energy-constraint-2026")) {
  throw new Error("Latest Gartner supply-chain energy signal is missing");
}
if (!data.news.some((story) => story.id === "eia-steo-november-2026")) {
  throw new Error("Latest EIA energy outlook is missing");
}
if (!data.news.some((story) => story.id === "iea-omr-november-2026")) {
  throw new Error("Latest IEA Oil Market Report is missing");
}
if (!data.news.some((story) => story.id === "iea-omr-december-2026")) {
  throw new Error("December IEA Oil Market Report is missing");
}
if (!data.news.some((story) => story.id === "freightos-december-23-2026")) {
  throw new Error("December 23 Freightos weekly news is missing");
}
if (!data.news.some((story) => story.id === "semi-us-fab-investment-2026")) {
  throw new Error("Latest SEMI fab investment signal is missing");
}
if (!data.news.some((story) => story.id === "sp-global-december-flash-pmi-2026")) {
  throw new Error("December S&P Global flash PMI signal is missing");
}
if (!data.news.some((story) => story.id === "freightos-december-30-2026")) {
  throw new Error("December 30 Freightos weekly news is missing");
}
if (!data.news.some((story) => story.id === "semi-supply-chain-survey-2026")) {
  throw new Error("Latest SEMI supply-chain survey signal is missing");
}
if (!data.news.some((story) => story.id === "gea-pcb-squeeze-2026")) {
  throw new Error("Latest Global Electronics Association PCB alert is missing");
}
if (!data.news.some((story) => story.id === "gartner-healthcare-supply-chain-2026")) {
  throw new Error("Latest Gartner supply-chain release is missing");
}
if (!data.news.some((story) => story.id === "nvidia-supply-partners-2026")) {
  throw new Error("Latest NVIDIA supply-chain commitment is missing");
}
if (!data.news.some((story) => story.id === "kuehne-nagel-port-update-2026-11-24")) {
  throw new Error("Latest public global port update is missing");
}
if (!data.news.some((story) => story.id === "unctad-maritime-trade-2026")) {
  throw new Error("Latest UNCTAD maritime outlook is missing");
}
if (!data.news.some((story) => story.id === "sp-global-supply-chain-edge-2026-11-27")) {
  throw new Error("Latest public S&P Global supply-chain signal is missing");
}
if (!data.news.some((story) => story.id === "freightos-december-1-2026")) {
  throw new Error("Latest Freightos weekly news is missing");
}
if (!data.news.some((story) => story.id === "gartner-procurement-ai-value-2026")) {
  throw new Error("Latest Gartner procurement release is missing");
}
if (!data.news.some((story) => story.id === "semi-quarterly-pulse-q4-2026")) {
  throw new Error("Latest SEMI supply-chain pulse is missing");
}
if (!data.news.some((story) => story.id === "semi-equipment-billings-q3-2026")) {
  throw new Error("Latest SEMI equipment billings are missing");
}
if (!data.news.some((story) => story.id === "freightos-december-8-2026")) {
  throw new Error("December 8 Freightos weekly news is missing");
}
if (!data.news.some((story) => story.id === "eia-steo-december-2026")) {
  throw new Error("December EIA energy outlook is missing");
}
if (!data.news.some((story) => story.id === "semi-equipment-forecast-2026")) {
  throw new Error("Latest SEMI equipment forecast is missing");
}
if (!data.news.some((story) => story.id === "sp-global-november-pmi-trade-2026")) {
  throw new Error("Latest S&P Global PMI trade signal is missing");
}
if (!data.news.some((story) => story.id === "freightos-december-15-2026")) {
  throw new Error("December 15 Freightos weekly news is missing");
}
if (!data.news.some((story) => story.id === "gartner-warehouse-robotics-risk-2026")) {
  throw new Error("Latest Gartner warehouse robotics risk signal is missing");
}

const assertBilingual = (value, label) => {
  if (!value?.zh || !value?.en) throw new Error(`${label} is not bilingual`);
};
data.markets.forEach((item, index) => assertBilingual(item.name, `markets[${index}].name`));
data.news.forEach((item, index) => {
  assertBilingual(item.title, `news[${index}].title`);
  assertBilingual(item.summary, `news[${index}].summary`);
});
Object.values(data.materials).forEach((item) => {
  assertBilingual(item.name, `${item.id}.name`);
  assertBilingual(item.assumptions, `${item.id}.assumptions`);
});

console.log("Supply data audit passed");
