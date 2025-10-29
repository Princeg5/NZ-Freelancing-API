require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const AWS = require("aws-sdk");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


const uploadRoutes = require("./routes/upload");
const deleteRoutes = require("./routes/delete");
const jobRoutes = require("./routes/jobs");
const appRoutes = require("./routes/applications");
const chatRoutes = require("./routes/chats");
const notificationsRoutes = require("./routes/notifications");

app.use("/api/upload", uploadRoutes);
app.use("/api/delete", deleteRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", appRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/notifications", notificationsRoutes);

const upload = multer({ storage: multer.memoryStorage() });

const s3 = new AWS.S3({
  endpoint: process.env.R2_ENDPOINT,
  accessKeyId: process.env.R2_KEY_ID,
  secretAccessKey: process.env.R2_SECRET,
  signatureVersion: "v4",
  region: "auto",
});

const ALLOWED_BUCKETS = {
  test: process.env.R2_BUCKET_FILES, 
  test2: process.env.R2_BUCKET_THUMBS, 
  test3: process.env.R2_BUCKET_JOBS, 
};

const makePublicUrl = (bucket, key) => {
  let domain;
  if (
    process.env.R2_PUBLIC_DOMAIN_FILES &&
    process.env.R2_PUBLIC_DOMAIN_THUMBS &&
    process.env.R2_PUBLIC_DOMAIN_JOBS
  ) {
    if (bucket === process.env.R2_BUCKET_FILES) {
      domain = process.env.R2_PUBLIC_DOMAIN_FILES;
    } else if (bucket === process.env.R2_BUCKET_THUMBS) {
      domain = process.env.R2_PUBLIC_DOMAIN_THUMBS;
    } else {
      domain = process.env.R2_PUBLIC_DOMAIN_JOBS;
    }
  } else {
    domain = process.env.R2_PUBLIC_DOMAIN;
  }
  return `https://${domain}/${key}`;
};

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    const bucketKey = req.body.bucket || "test"; 
    const bucketName = ALLOWED_BUCKETS[bucketKey];

    if (!bucketName || !file) {
      return res.status(400).json({ error: "Invalid file or bucket." });
    }

    const key = `${Date.now()}_${file.originalname}`;

    await s3
      .upload({
        Bucket: bucketName,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: "public-read",
      })
      .promise();

    res.json({
      success: true,
      bucket: bucketKey,
      file_name: file.originalname,
      key: key,
      file_url: makePublicUrl(bucketName, key),
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/delete", async (req, res) => {
  const { main_key, thumb_key } = req.body;
  try {
    const deletes = [];

    if (main_key) {
      deletes.push(
        s3
          .deleteObject({
            Bucket: ALLOWED_BUCKETS["test"], 
            Key: main_key,
          })
          .promise()
      );
    }

    if (thumb_key) {
      deletes.push(
        s3
          .deleteObject({
            Bucket: ALLOWED_BUCKETS["test2"], 
            Key: thumb_key,
          })
          .promise()
      );
    }

    await Promise.all(deletes);
    res.json({ success: true });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on ${PORT}`)
);
