const { createNotification } = require("./notify.js");
const express = require("express");
const supabase = require("../supabase");

const router = express.Router();

// Get all jobs
router.get("/", async (req, res) => {
  const { data, error } = await supabase.from("jobs").select("*").order("created_at", { ascending: false });
  if (error) return res.status(400).json({ error });
  res.json(data);
});

// Post a new job
router.post("/", async (req, res) => {
  try {
    const {
      title,
      description,
      skills,
      categories,
      budget,
      deadline,
      file_url,
      file_key,
      posted_by_name,
      posted_by_id
    } = req.body;

    //Insert and get back created job
    const { data: insertedJobs, error } = await supabase
      .from("jobs")
      .insert([
        {
          title,
          description,
          skills,
          categories,
          budget,
          deadline,
          file_url,
          file_key,
          posted_by_name,
          posted_by_id,
        },
      ])
      .select(); 

    if (error) return res.status(400).json({ error });

    const job = insertedJobs[0]; 

    // Notify all users except poster
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("uid");

    if (usersError) console.error("Error fetching users:", usersError);

    if (users && users.length > 0) {
      await Promise.all(
        users
          .filter((u) => u.uid !== posted_by_id)
          .map((u) =>
            createNotification(
              u.uid,
              "New Job Posted",
              `${posted_by_name} posted a new job: ${title}`,
              `/jobs/${job.id}` 
            )
          )
      );
    }

    return res.json({ message: "Job posted successfully", job });
  } catch (err) {
    console.error("Post job error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});


// Delete job
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const { error } = await supabase.from("jobs").delete().eq("id", id);
  if (error) return res.status(400).json({ error });
  res.json({ message: "Job deleted successfully" });
});

module.exports = router;
