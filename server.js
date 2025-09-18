import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.warn("⚠️  Config Cloudinary mancante. Compila il file .env (vedi .env.example).");
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET
});

// Health check
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Sign upload
app.post("/api/cloudinary/sign-upload", (req, res) => {
  try {
    const { folder = "", public_id = "", overwrite = 1, invalidate = 1 } = req.body || {};
    const timestamp = Math.floor(Date.now() / 1000);

    const params = {
      timestamp,
      folder: folder || undefined,
      public_id: public_id || undefined,
      overwrite: overwrite ? 1 : 0,
      invalidate: invalidate ? 1 : 0
    };

    const toSign = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== "")
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("&");

    const signature = crypto
      .createHash("sha1")
      .update(toSign + CLOUDINARY_API_SECRET)
      .digest("hex");

    return res.json({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      signature,
      timestamp,
      folder: params.folder,
      public_id: params.public_id,
      overwrite: params.overwrite,
      invalidate: params.invalidate
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "sign error" });
  }
});

// Delete by public_id
app.delete("/api/cloudinary/delete", async (req, res) => {
  try {
    const { public_id } = req.query;
    if (!public_id) return res.status(400).json({ error: "missing public_id" });
    const out = await cloudinary.uploader.destroy(public_id);
    return res.json(out);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "delete error" });
  }
});

const PORT = process.env.PORT || 4001;
app.listen(PORT, () => {
  console.log(`🚀 Cloudinary local API on http://localhost:${PORT}`);
});
