const { createNotification } = require("./notify.js");
const express = require("express");
const supabase = require("../supabase");

const router = express.Router();

router.get("/", async (req, res) => {
  const { data, error } = await supabase.from("job_applications").select("*");
  if (error) return res.status(400).json({ error });
  res.json(data);
});

router.post("/", async (req, res) => {
  try {
    const { job_id, applicant_name, applicant_id, cover_letter } = req.body;

    const { error: insertError } = await supabase
      .from("job_applications")
      .insert([{ job_id, applicant_name, applicant_id, cover_letter }]);

    if (insertError) return res.status(400).json({ error: insertError });

    // Fetch job details
    const { data: jobData, error: jobError } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", job_id)
      .single();

    if (jobError || !jobData) {
      return res.status(404).json({ error: "Job not found" });
    }

    // Notify job poster
    await createNotification(
      jobData.posted_by_id,
      "New Application",
      `${applicant_name} applied to your job: ${jobData.title}`,
      `/jobs/${job_id}/applications`
    );

    res.json({ message: "Application submitted" });
  } catch (err) {
    console.error("Error applying to job:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Accept application
router.put("/accept", async (req, res) => {
  try {
    const { application_id } = req.body;
    if (!application_id) return res.status(400).json({ error: "application_id required" });

    // Fetch the application
    const { data: application, error: appError } = await supabase
      .from("job_applications")
      .select("*")
      .eq("id", application_id)
      .single();

    if (appError || !application) {
      return res.status(404).json({ error: "Application not found" });
    }

    // Update status
    const { error: updateError } = await supabase
      .from("job_applications")
      .update({ status: "accepted" })
      .eq("id", application_id);

    if (updateError) return res.status(400).json({ error: updateError });

    // Fetch the job
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", application.job_id)
      .single();

    if (jobError || !job) return res.status(404).json({ error: "Job not found" });

    // Notify applicant
    await createNotification(
      application.applicant_id,
      "Application Accepted 🎉",
      `Your application for "${job.title}" has been accepted!`,
      `/jobs/${job.id}`
    );

    res.json({ message: "Application accepted" });
  } catch (err) {
    console.error("Error accepting application:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Reject application
router.put("/reject", async (req, res) => {
  try {
    const { application_id } = req.body;
    if (!application_id) return res.status(400).json({ error: "application_id required" });

    // Fetch the application
    const { data: application, error: appError } = await supabase
      .from("job_applications")
      .select("*")
      .eq("id", application_id)
      .single();

    if (appError || !application) return res.status(404).json({ error: "Application not found" });

    // Update status
    const { error: updateError } = await supabase
      .from("job_applications")
      .update({ status: "rejected" })
      .eq("id", application_id);

    if (updateError) return res.status(400).json({ error: updateError });

    // Fetch the job (optional, if you want to notify applicant)
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", application.job_id)
      .single();

    if (jobError || !job) return res.status(404).json({ error: "Job not found" });

    // Notify applicant
    await createNotification(
      application.applicant_id,
      "Application Rejected",
      `Your application for "${job.title}" has been rejected.`,
      `/jobs/${job.id}`
    );

    res.json({ message: "Application rejected" });
  } catch (err) {
    console.error("Error rejecting application:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});


module.exports = router;
