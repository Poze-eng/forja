const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");

function copyDirectory(sourceDir, destinationDir) {
  fs.mkdirSync(destinationDir, { recursive: true });

  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const sourcePath = path.join(sourceDir, entry.name);
    const destinationPath = path.join(destinationDir, entry.name);

    if (entry.name.startsWith(".") || entry.name === "node_modules" ||
        /\.(?:key|pem|p12|pfx|db|sqlite|log)$/i.test(entry.name)) {
      throw new Error(`Arquivo não permitido no pacote de publicação: ${sourcePath}`);
    }
    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(sourcePath, destinationPath);
    } else {
      throw new Error(`Entrada não suportada no pacote de publicação: ${sourcePath}`);
    }
  }
}

fs.mkdirSync(distDir, { recursive: true });
const stagingDir = fs.mkdtempSync(path.join(distDir, "forja-lancamento-2027-"));
const zipPath = `${stagingDir}.zip`;

for (const file of ["index.html", "service-worker.js"]) {
  fs.copyFileSync(path.join(root, file), path.join(stagingDir, file));
}
fs.mkdirSync(path.join(stagingDir, "config"));
fs.copyFileSync(path.join(root, "config", "app-config.js"), path.join(stagingDir, "config", "app-config.js"));
for (const directory of ["src", "public"]) {
  copyDirectory(path.join(root, directory), path.join(stagingDir, directory));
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

fs.closeSync(fs.openSync(zipPath, "wx"));
const zipCommand = process.platform === "win32"
  ? spawnSync("tar.exe", ["-a", "-c", "-f", zipPath, "-C", stagingDir, "."], { cwd: root, encoding: "utf8" })
  : spawnSync("zip", ["-qr", zipPath, "."], { cwd: stagingDir, encoding: "utf8" });

if (zipCommand.error || zipCommand.status !== 0) {
  fs.unlinkSync(zipPath);
  console.error(zipCommand.error?.message || zipCommand.stderr || "Falha ao criar o ZIP de release.");
  process.exit(zipCommand.status || 1);
}

console.log(`Release preparado: ${zipPath}`);
console.log(`Pasta de publicação: ${stagingDir}`);
console.log(`Tamanho: ${Math.ceil(fs.statSync(zipPath).size / 1024)} KB`);
console.log("Estrutura: somente index, service worker, configuração pública e arquivos de src e public.");
