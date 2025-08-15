import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.GOOGLE_API_KEY;

const ALL_FIELDS = [
  "address_components",
  "adr_address",
  "business_status",
  "formatted_address",
  "geometry",
  "icon",
  "icon_mask_base_uri",
  "icon_background_color",
  "name",
  "photo",
  "place_id",
  "plus_code",
  "type",
  "url",
  "utc_offset",
  "vicinity",
  "formatted_phone_number",
  "international_phone_number",
  "opening_hours",
  "website",
  "rating",
  "user_ratings_total",
  "price_level",
  "reservable",
  "serves_beer",
  "serves_breakfast",
  "serves_brunch",
  "serves_dinner",
  "serves_lunch",
  "serves_vegetarian_food",
  "curbside_pickup",
  "delivery",
  "dine_in",
  "takeout",
  "wheelchair_accessible_entrance",
].join(",");

app.post("/buscar", async (req, res) => {
  const { endereco } = req.body;

  if (!endereco) {
    return res.status(400).json({ error: "Endereço não informado" });
  }

  try {
    const searchUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${encodeURIComponent(
      endereco
    )}&inputtype=textquery&fields=place_id&key=${API_KEY}`;

    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();

    if (!searchData.candidates.length) {
      return res.json({ error: "Nenhum local encontrado" });
    }

    const placeId = searchData.candidates[0].place_id;

    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=${ALL_FIELDS}&key=${API_KEY}`;

    const detailsRes = await fetch(detailsUrl);
    const detailsData = await detailsRes.json();

    const result = detailsData.result;

    console.log("📍 Resultado completo para:", endereco);
    console.dir(result, { depth: null });

    const rawName = result.name || "local";
    const safeName = rawName.replace(/[^a-z0-9]/gi, "_").toLowerCase();
    const basePath = path.join("resultados");
    fs.mkdirSync(basePath, { recursive: true });

    // Salvar JSON individual
    const jsonPath = path.join(basePath, `resultado_${safeName}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(result, null, 2), "utf-8");

    // Atualizar JSON acumulativo
    const allFilePath = path.join(basePath, "todos_os_resultados.json");
    let allData = {};
    if (fs.existsSync(allFilePath)) {
      allData = JSON.parse(fs.readFileSync(allFilePath, "utf-8"));
    }
    const nextIndex = Object.keys(allData).length + 1;
    allData[`all-${nextIndex}`] = result;
    fs.writeFileSync(allFilePath, JSON.stringify(allData, null, 2), "utf-8");

    // Gerar relatório TXT com todo o JSON formatado e apresentável
    const txtPath = path.join(basePath, `relatorio_${safeName}.txt`);

    function formatJsonToReadableText(obj, indent = 0) {
      const pad = "  ".repeat(indent);
      let output = "";

      for (const key in obj) {
        const value = obj[key];

        const formattedKey = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

        if (Array.isArray(value)) {
          output += `${pad}${formattedKey}:\n`;
          value.forEach((item, index) => {
            if (typeof item === "object") {
              output += `${pad}  ${index + 1}.\n${formatJsonToReadableText(
                item,
                indent + 2
              )}\n`;
            } else {
              output += `${pad}  - ${item}\n`;
            }
          });
        } else if (typeof value === "object" && value !== null) {
          output += `${pad}${formattedKey}:\n${formatJsonToReadableText(
            value,
            indent + 1
          )}\n`;
        } else {
          const formattedValue =
            typeof value === "string" && value.startsWith("http")
              ? `<${value}>`
              : value;
          output += `${pad}${formattedKey}: ${formattedValue}\n`;
        }
      }

      return output;
    }

    const fullTextReport = `
📍 RELATÓRIO COMPLETO DO LOCAL

Nome: ${result.name}
Endereço: ${result.formatted_address}
Telefone: ${result.formatted_phone_number || "Não informado"}
Website: ${result.website ? `<${result.website}>` : "Não informado"}
Google Maps: ${result.url ? `<${result.url}>` : "Não informado"}

🧾 DADOS DETALHADOS:
${formatJsonToReadableText(result)}
`.trim();

    fs.writeFileSync(txtPath, fullTextReport, "utf-8");
    console.log(`📝 Relatório formatado salvo em: ${txtPath}`);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar informações" });
  }
});

app.listen(5000, () => {
  console.log("🚀 Backend rodando na porta 5000");
});
