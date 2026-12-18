const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");
const stagingDir = path.join(distDir, "forja-release");
const zipPath = path.join(distDir, "forja-release-1.2.2-RC2.14.zip");

const excludedEntries = new Set([
  ".git",
  ".vscode",
  "dist",
  "node_modules",
  "docs",
  "tools",
  "scripts",
  ".env",
  ".env.example",
  ".env.local",
  ".env.production",
]);

function copyDirectory(sourceDir, destinationDir) {
  fs.mkdirSync(destinationDir, { recursive: true });

  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    if (excludedEntries.has(entry.name)) continue;

    const sourcePath = path.join(sourceDir, entry.name);
    const destinationPath = path.join(destinationDir, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }
}

fs.mkdirSync(distDir, { recursive: true });
fs.rmSync(stagingDir, { recursive: true, force: true });
copyDirectory(root, stagingDir);

const zipCommand = process.platform === "win32"
  ? spawnSync("tar.exe", ["-a", "-c", "-f", zipPath, "-C", stagingDir, "."], { cwd: root, encoding: "utf8" })
  : spawnSync("zip", ["-qr", zipPath, "."], { cwd: stagingDir, encoding: "utf8" });

if (zipCommand.status !== 0) {
  console.error(zipCommand.stderr || "Falha ao criar o ZIP de release.");
  process.exit(zipCommand.status || 1);
}

const requiredFiles = [
  "index.html",
  "config/app-config.js",
  "src/main.js",
  "src/ui/styles.css",
  "public/manifest.webmanifest",
  "service-worker.js",
];

const missingFiles = requiredFiles.filter((relativePath) => !fs.existsSync(path.join(stagingDir, relativePath)));
if (missingFiles.length > 0) {
  console.error(`Arquivos obrigatórios ausentes: ${missingFiles.join(", ")}`);
  process.exit(1);
}

console.log(`Release preparado: ${zipPath}`);
console.log(`Tamanho: ${Math.ceil(fs.statSync(zipPath).size / 1024)} KB`);
console.log("Estrutura: apenas arquivos necessários de deploy; scripts, docs e ambientes locais foram excluídos.");
