\
import express from "express";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { fal } from "@fal-ai/client";
import { z } from "zod";

const PORT = Number(process.env.PORT ?? 3000);
const MCP_API_TOKEN = process.env.MCP_API_TOKEN;
const FAL_KEY = process.env.FAL_KEY;

if (!MCP_API_TOKEN) throw new Error("MCP_API_TOKEN wajib diatur.");
if (!FAL_KEY) throw new Error("FAL_KEY wajib diatur.");

fal.config({ credentials: FAL_KEY });

const app = express();
app.use(express.json({ limit: "2mb" }));

function authorized(header?: string): boolean {
  if (!header?.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7));
  const expected = Buffer.from(MCP_API_TOKEN!);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "Lakhutea 3D Video MCP" }));

app.post("/mcp", async (req, res) => {
  if (!authorized(req.header("authorization"))) {
    res.status(401).json({ error: "Unauthorized. Periksa API token konektor." });
    return;
  }

  const server = new McpServer({
    name: "lakhutea-3d-video-studio",
    version: "1.0.0"
  });

  server.registerTool(
    "create_3d_video",
    {
      title: "Buat video animasi 3D realistis",
      description: [
        "Buat video animasi 2D sederhana memakai Seedance 2.0 Fast Reference-to-Video.",
        "Gunakan 1 sampai 9 URL gambar referensi publik. Gambar pertama adalah referensi lokasi utama.",
        "Untuk foto referensi, pertahankan suasana utama interior: dinding bata merah, perapian bata, rak kayu, radio/TV antik, dan dekorasi tanduk. Gunakan @Image1 sebagai referensi lokasi, @Image2 sebagai logo resmi, dan @Image3 sebagai lembar referensi karakter. Pertahankan logo persis seperti file asli: tulisan melengkung 'LAKUTEA CAFE', tulisan skrip 'Lakutea', dan 'ESTD 2019'. Jangan mengetik ulang atau menggambar ulang logo. Pertahankan karakter utama perempuan dari @Image3 secara konsisten di semua adegan: wajah, gaya rambut sanggul cokelat, kaus krem, apron cokelat, proporsi, dan palet warna. Karakter pendukung: pelanggan perempuan berambut panjang, pelanggan laki-laki berambut pendek, dan teman/pelanggan tambahan. Jangan mengubah desain karakter, pakaian, warna rambut, atau proporsi antaradegan.",
        "Boleh buat beberapa lokasi/adegan dalam satu video melalui prompt dan referensi @Image1, @Image2, dst.",
        "Jangan mengklaim durasi final lebih dari kemampuan model: pilih 4-15 detik atau auto.",
        "Output berupa URL MP4 dari fal.ai. Proses dapat memerlukan waktu dan biaya akun fal.ai."
      ].join(" "),
      inputSchema: {
        prompt: z.string().min(10).max(4000).describe("Arahan adegan, gerakan, kamera, transisi, pencahayaan, dan gaya 3D."),
        image_urls: z.array(z.string().url()).min(1).max(9).describe("URL gambar referensi yang dapat diakses publik; 1-9 gambar."),
        resolution: z.enum(["480p", "720p"]).default("720p"),
        duration: z.enum(["auto","4","5","6","7","8","9","10","11","12","13","14","15"]).default("8"),
        aspect_ratio: z.enum(["auto","21:9","16:9","4:3","1:1","3:4","9:16"]).default("16:9"),
        generate_audio: z.boolean().default(true)
      }
    },
    async ({ prompt, image_urls, resolution, duration, aspect_ratio, generate_audio }) => {
      const result = await fal.subscribe("bytedance/seedance-2.0/fast/reference-to-video", {
        input: {
          prompt,
          image_urls,
          resolution,
          duration,
          aspect_ratio,
          generate_audio,
          bitrate_mode: "high"
        },
        logs: false
      });

      const videoUrl = (result.data as any)?.video?.url;
      if (!videoUrl) {
        return {
          isError: true,
          content: [{ type: "text", text: "Model selesai tetapi URL video tidak ditemukan. Periksa respons fal.ai." }]
        };
      }

      return {
        content: [{
          type: "text",
          text: `Video berhasil dibuat.\nURL MP4: ${videoUrl}\nRequest ID: ${result.requestId ?? "tidak tersedia"}\nSeed: ${(result.data as any)?.seed ?? "tidak tersedia"}`
        }],
        structuredContent: {
          video_url: videoUrl,
          request_id: result.requestId ?? null,
          seed: (result.data as any)?.seed ?? null,
          resolution,
          duration,
          aspect_ratio
        }
      };
    }
  );

  server.registerTool(
    "make_lakhutea_video_prompt",
    {
      title: "Susun prompt video Lakhutea",
      description: "Susun prompt animasi 2D sederhana untuk video promosi LAKUTEA berdasarkan beberapa lokasi yang diminta. Tool ini hanya menyusun prompt, tidak membuat video.",
      inputSchema: {
        concept: z.string().min(5).max(1200),
        locations: z.array(z.string().min(2).max(160)).min(1).max(8),
        duration_seconds: z.number().int().min(4).max(15).default(8),
        aspect_ratio: z.enum(["16:9","9:16","1:1","21:9"]).default("16:9")
      }
    },
    async ({ concept, locations, duration_seconds, aspect_ratio }) => {
      const scenes = locations.map((loc, i) => `${i + 1}. ${loc}`).join("\n");
      const prompt = [
        "Create a clean, simple 2D animated commercial for the brand LAKUTEA.",
        "VISUAL IDENTITY: use @Image1 as the primary location reference. Simplify the interior into clean 2D shapes while preserving the recognizable red-brick wall, fireplace, timber details, vintage radio/television decor, and horn ornament. Use @Image1 as the location reference, @Image2 as the official logo, and @Image3 as the character reference sheet. Preserve the uploaded logo artwork exactly, including the curved 'LAKUTEA CAFE' lettering, script 'Lakutea' wordmark, and 'ESTD 2019'; never retype or redraw it. Keep the same main female character from @Image3 in every scene: same friendly face, brown hair in a bun, cream shirt, brown apron, proportions, and colors. Supporting cast: a long-haired female customer, a short-haired male customer, and optional additional café guests. Keep each recurring character's face, hairstyle, outfit, body proportions, and colors unchanged between shots. Do not create a different version of the main character.",
        "3D STYLE: realistic physically based materials, detailed brick and wood textures, natural global illumination, cinematic depth of field, subtle volumetric warm light, believable object motion, smooth professional camera movement.",
        `CONCEPT: ${concept}`,
        `LOCATIONS / SCENES:\n${scenes}`,
        `Create a coherent sequence suitable for approximately ${duration_seconds} seconds in ${aspect_ratio} format. Use smooth motivated transitions. Keep the brand identity consistent between locations.`,
        "Keep the LAKUTEA lettering perfectly legible and unchanged. Avoid misspellings, extra text, flicker, crowded backgrounds, distorted objects, and complicated animation."
      ].join("\n\n");
      return {
        content: [{ type: "text", text: prompt }],
        structuredContent: { prompt, locations, duration_seconds, aspect_ratio }
      };
    }
  );

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request error:", error);
    if (!res.headersSent) res.status(500).json({ error: "MCP server error" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Lakhutea Video MCP listening on port ${PORT}`);
});
