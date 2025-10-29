const express = require("express");
const multer = require("multer");
const AWS = require("aws-sdk");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Cloudflare R2 config
const s3 = new AWS.S3({
  endpoint: process.env.R2_ENDPOINT,
  accessKeyId: process.env.R2_KEY,
  secretAccessKey: process.env.R2_SECRET,
  region: "auto",
});

router.post("/", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    const bucket = req.body.bucket;

    const params = {
      Bucket: bucket,
      Key: Date.now() + "_" + file.originalname,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    await s3.putObject(params).promise();

    const file_url = `${process.env.R2_PUBLIC_URL}/${bucket}/${params.Key}`;
    res.json({ file_url, file_key: params.Key });
  } catch (err) {
    console.error("Upload Error:", err);
    res.status(500).json({ error: "Upload failed" });
  }
});

module.exports = router;
