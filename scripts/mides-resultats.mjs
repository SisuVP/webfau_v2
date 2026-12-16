// Comprovació de mides del HTML generat per als resultats.
// Falla el build si una pàgina supera el pressupost acordat a l'OpenSpec:
//   - índex d'edicions: 150 KB
//   - pàgina d'edició: 600 KB
import fs from "node:fs";
import path from "node:path";

const LIMIT_INDEX = 150 * 1024;
const LIMIT_EDICIO = 600 * 1024;
const BASE = path.join(process.cwd(), "dist", "resultats");

const kb = (n) => (n / 1024).toFixed(0);
const files = [
  { ruta: path.join(BASE, "index.html"), limit: LIMIT_INDEX, nom: "/resultats/" },
];

if (fs.existsSync(BASE)) {
  for (const dir of fs.readdirSync(BASE)) {
    const f = path.join(BASE, dir, "index.html");
    if (fs.existsSync(f)) {
      files.push({ ruta: f, limit: LIMIT_EDICIO, nom: `/resultats/${dir}/` });
    }
  }
}

let error = false;
console.log("Mides de les pàgines de resultats:");
for (const { ruta, limit, nom } of files) {
  const mida = fs.statSync(ruta).size;
  const dins = mida <= limit;
  if (!dins) error = true;
  console.log(
    `  ${nom.padEnd(20)} ${kb(mida).padStart(5)} KB  (límit ${kb(limit)} KB)  ${dins ? "ok" : "SUPERA EL LÍMIT"}`,
  );
}

if (error) {
  console.error("\n✗ Alguna pàgina de resultats supera el pressupost de mides.");
  process.exit(1);
}
console.log("✓ Totes les pàgines de resultats dins del pressupost.");
