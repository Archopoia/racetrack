import ngrok from "ngrok";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

// Get the current directory equivalent of __dirname
const __dirname = dirname(fileURLToPath(import.meta.url));

// Path to frontend .env file
const ENV_FILE_PATH = join(__dirname, "../nextjs-front/.env");

// Function to update .env file
function updateEnvFile(backendUrl, frontendUrl) {
  let envContent = "";

  if (existsSync(ENV_FILE_PATH)) {
    envContent = readFileSync(ENV_FILE_PATH, "utf-8");
  }

  // Remove existing NEXT_PUBLIC_API_URL and NEXT_FRONT_URL and update them with new values
  const updatedEnvContent = envContent
    .split("\n")
    .filter(
      (line) =>
        !line.startsWith("NEXT_PUBLIC_API_URL=") &&
        !line.startsWith("NEXT_FRONT_URL=")
    )
    .join("\n");

  const finalEnvContent = `${updatedEnvContent}\nNEXT_PUBLIC_API_URL=${backendUrl}\nNEXT_FRONT_URL=${frontendUrl}\n`;

  writeFileSync(ENV_FILE_PATH, finalEnvContent, "utf-8");
  // console.log(`✅ Updated .env file with backend URL: ${backendUrl}`);
  // console.log(`✅ Updated .env file with frontend URL: ${frontendUrl}`);
}

// Main function to start ngrok and update .env
async function startTunnels() {
  try {
    console.log("🚀 Starting ngrok tunnels...");
    console.log("-----------------------------------");
    const backendUrl = await ngrok.connect({
      configPath: "./ngrok.yml",
      name: "backend",
    });
    const frontendUrl = await ngrok.connect({
      configPath: "./ngrok.yml",
      name: "frontend",
    });

    console.log(`✅ FRONTEND: ${frontendUrl}`);
    console.log(`✅ BACKEND: ${backendUrl}`);
    console.log("-----------------------------------");
    console.log(`Visit frontend ${frontendUrl} for links to all routes.`);

    updateEnvFile(backendUrl, frontendUrl); // Update both backend and frontend URLs in .env file
  } catch (error) {
    console.error("❌ Error starting ngrok:", error.message);
    process.exit(1);
  }
}

startTunnels();
