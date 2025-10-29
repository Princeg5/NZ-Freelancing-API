
const express = require("express");
const supabase = require("../supabase"); 
const router = express.Router();

router.post("/send", async (req, res) => {
  try {
    const { userId, title, message, redirectUrl } = req.body;

    if (!userId || !title || !message) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const { error } = await supabase.from("notifications").insert([
      {
        user_id: userId,
        title,
        message,
        redirect_url: redirectUrl || null,
        read: false,
      },
    ]);

    if (error) return res.status(500).json({ error: error.message });

    return res.status(201).json({ success: true, message: "Notification created" });
  } catch (err) {
    console.error("Create notification error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) return res.status(500).json({ error: error.message });

    return res.json(data || []);
  } catch (err) {
    console.error("Fetch notifications error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/read/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", id);

    if (error) return res.status(500).json({ error: error.message });

    return res.json({ success: true, message: "Notification marked as read" });
  } catch (err) {
    console.error("Update notification error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/clear/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ error: "Missing userId" });
    }

    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("user_id", userId);

    if (error) {
      console.error("Delete notifications error:", error.message);
      return res.status(500).json({ error: error.message });
    }

    return res.json({ success: true, message: "All notifications cleared" });
  } catch (err) {
    console.error("Clear notifications error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
