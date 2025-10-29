const supabase = require("../supabase");

async function createNotification(userId, title, message, redirectUrl) {
  const { data, error } = await supabase.from("notifications").insert([
    {
      user_id: userId,
      title,
      message,
      redirect_url: redirectUrl,
      read: false,
    },
  ]);

  if (error) console.error("Error creating notification:", error);
  return data;
}

module.exports = { createNotification };