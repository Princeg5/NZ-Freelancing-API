const express = require("express");
const AWS = require("aws-sdk");

const router = express.Router();

const s3 = new AWS.S3({
  endpoint: process.env.R2_ENDPOINT,
  accessKeyId: process.env.R2_KEY,
  secretAccessKey: process.env.R2_SECRET,
  region: "auto",
});

router.post("/", async (req, res) => {
  try {
    const { bucket, key } = req.body;

    await s3.deleteObject({ Bucket: bucket, Key: key }).promise();
    res.json({ message: "File deleted successfully" });
  } catch (err) {
    console.error("Delete Error:", err);
    res.status(500).json({ error: "Delete failed" });
  }
});

module.exports = router;
