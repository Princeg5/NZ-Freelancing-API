const { createNotification } = require("./notify.js");
const express = require("express");
const supabase = require("../supabase");

const router = express.Router();

/**
 * GET chats between two users for a specific job
 * Example frontend call:
 * axios.get("http://localhost:5000/api/chats", {
 *   params: { jobId, userId, otherUserId }
 * })
//  */
// router.get("/", async (req, res) => {
//   const { jobId, userId, otherUserId } = req.query;

//   if (!jobId || !userId || !otherUserId) {
//     return res.status(400).json({ error: "jobId, userId and otherUserId are required" });
//   }

//   const { data, error } = await supabase
//     .from("chats")
//     .select("*")
//     .eq("job_id", jobId)
//     .or(
//       `and(sender_id.eq.${userId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${userId})`
//     )
//     .order("created_at", { ascending: true });

//   if (error) return res.status(400).json({ error });
//   res.json(data);
// });

// /**
//  * POST send a new chat message
//  * Example frontend call:
//  * axios.post("http://localhost:5000/api/chats", {
//  *   job_id, sender_id, sender_name, receiver_id, receiver_name, message
//  * })
//  */
// router.post("/", async (req, res) => {
//   const { job_id, sender_id, sender_name, receiver_id, receiver_name, message } = req.body;

//   if (!job_id || !sender_id || !receiver_id || !message) {
//     return res.status(400).json({ error: "job_id, sender_id, receiver_id and message are required" });
//   }

//   const { error } = await supabase
//     .from("chats")
//     .insert([{ job_id, sender_id, sender_name, receiver_id, receiver_name, message }]);

//   if (error) return res.status(400).json({ error });

// // ✅ Notify receiver
//     createNotification(
//       receiver_id,
//       "New Message",
//       `${sender_name} sent you a message`,
//       `/chat/${jobId}`
//     );

//     //

//   res.json({ message: "Message sent" });
// });



router.get("/", async (req, res) => {
  const { jobId, userId, otherUserId } = req.query;

  if (!jobId || !userId || !otherUserId) {
    return res.status(400).json({ error: "jobId, userId and otherUserId are required" });
  }

  try {
    const { data, error } = await supabase
      .from("chats")
      .select("*")
      .or(
        `and(sender_id.eq.${userId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${userId})`
      )
      .eq("job_id", jobId) // correctly filter by job_id
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Supabase fetch error:", error);
      return res.status(500).json({ error: "Failed to fetch chats" });
    }

    res.json(data || []);
  } catch (err) {
    console.error("Fetch chat exception:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { job_id, sender_id, sender_name, receiver_id, receiver_name, message } = req.body;

    if (!job_id || !sender_id || !receiver_id || !message) {
      return res.status(400).json({ error: "job_id, sender_id, receiver_id and message are required" });
    }

    // ✅ Insert chat without returning the row
    const { error } = await supabase
      .from("chats")
      .insert([{ job_id, sender_id, sender_name, receiver_id, receiver_name, message }]);

    if (error) {
      console.error("Insert chat error:", error);
      return res.status(500).json({ error: error.message });
    }

    // ✅ Notify receiver
    try {
      await createNotification(
        receiver_id,
        "New Message",
        `${sender_name} sent you a message`,
        `/chat/${job_id}`
      );
    } catch (notifErr) {
      console.error("Error creating chat notification:", notifErr);
    }

    res.json({ message: "Message sent" });
  } catch (err) {
    console.error("Send chat error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
