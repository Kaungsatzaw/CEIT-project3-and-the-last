import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://xwzkwneahrftyptmvugh.supabase.co";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "sb_secret_KxZMG4e-HOqXPRTWDneC7A_bEQAjZLC";

async function run() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  try {
    const { data: users, error: userError } = await supabase.from("users").select("*");
    if (userError) {
      console.error("Error fetching users:", userError);
    } else {
      const nanUsers = users.filter((u: any) => u.username.toLowerCase().includes("nan"));
      console.log("NAN USERS:", JSON.stringify(nanUsers, null, 2));
    }
  } catch (err) {
    console.error("Exception querying DB:", err);
  }
}

run();
