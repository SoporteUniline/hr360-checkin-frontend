// (16/12/2026, INC-013 · descargas cortadas) Pruebas de los scripts que corren en el servidor durante el despliegue:
// scripts/servidor/espacio-previo.sh (frena si no hay margen) y scripts/servidor/retencion-simulada.sh (solo imprime).
// Se ejecutan con `sh` y un `docker` falso en el PATH, sobre una carpeta temporal que imita ~/adamia.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, symlink, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ESPACIO = path.join(AQUI, "servidor", "espacio-previo.sh");
const RETENCION = path.join(AQUI, "servidor", "retencion-simulada.sh");
const sha = (n) => String(n).repeat(40).slice(0, 40).replace(/[^0-9a-f]/g, "a");

const ACTIVA = sha(5);
const ROLLBACK = sha(4);

let dir;
let base;
let bin;

// docker falso: responde lo mínimo que usan los scripts.
const DOCKER = `#!/bin/sh
case "$1 $2" in
  "info --format") echo "${"$"}{FAKE_DOCKER_ROOT}" ;;
  "system df") echo "TYPE TOTAL ACTIVE SIZE RECLAIMABLE"; echo "Images 9 2 5GB 3GB (60%)" ;;
  "ps -aq") echo "c1"; echo "c2" ;;
  "image ls")
    if [ "$3" = "adamia-frontend-prod" ]; then
      echo "latest sha256imgA 2 days ago|300MB"
      echo "${ACTIVA} sha256imgA 2 days ago|300MB"
      echo "rollback-${ACTIVA} sha256imgB 5 days ago|300MB"
      echo "${sha(1)} sha256imgZ 30 days ago|300MB"
    fi ;;
  "image inspect")
    eval "ultimo=\\${"$"}$#"
    case "$ultimo" in
      *:latest|*:${ACTIVA}) echo "sha256:imgA" ;;
      *:rollback-${ACTIVA}) echo "sha256:imgB" ;;
      *) echo "sha256:imgZ" ;;
    esac ;;
  *)
    if [ "$1" = "inspect" ]; then
      eval "ultimo=\\${"$"}$#"
      case "$ultimo" in
        adamia_frontend_prod) case "$*" in *revision*) echo "${ACTIVA}" ;; *) echo "sha256:imgA" ;; esac ;;
        c1) echo "sha256:imgA" ;;
        c2) echo "sha256:imgC" ;;
        *:rollback-${ACTIVA}) echo "${ROLLBACK}" ;;
        *:${sha(1)}) echo "${sha(1)}" ;;
        *) echo "" ;;
      esac
    fi ;;
esac
exit 0
`;

before(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "adamia-servidor-"));
  base = path.join(dir, "adamia");
  bin = path.join(dir, "bin");
  await mkdir(bin, { recursive: true });
  await writeFile(path.join(bin, "docker"), DOCKER);
  await chmod(path.join(bin, "docker"), 0o755);
  const releases = path.join(base, "releases");
  await mkdir(releases, { recursive: true });
  // prod: 1 (más vieja) … 7 (más nueva); 5 = activa, 4 = rollback. Marcas .verificada en 7, 6, 3, 2, 1.
  const ahora = Date.now() / 1000;
  for (let n = 1; n <= 7; n++) {
    const carpeta = path.join(releases, `frontend-prod-${sha(n)}`);
    await mkdir(carpeta);
    await writeFile(path.join(carpeta, "frontend-image.tar.gz"), Buffer.alloc(2048 * n));
    if ([7, 6, 3, 2, 1].includes(n)) await writeFile(path.join(carpeta, ".verificada"), "");
    await utimes(carpeta, ahora - (10 - n) * 3600, ahora - (10 - n) * 3600);
  }
  await mkdir(path.join(releases, "frontend-dev-" + sha(8)));
  await mkdir(path.join(releases, "frontend-prod-no-es-un-sha"));
  await symlink("/etc", path.join(releases, `frontend-prod-${sha(9)}`));
});

after(async () => { await rm(dir, { recursive: true, force: true }); });

function correr(script, entorno) {
  return promisify(execFile)("sh", [script], {
    env: { PATH: `${bin}:${process.env.PATH}`, HOME: dir, BASE: base, FAKE_DOCKER_ROOT: dir, ...entorno },
  }).then(({ stdout }) => ({ codigo: 0, salida: stdout }), (e) => ({ codigo: e.code, salida: `${e.stdout}${e.stderr}` }));
}

describe("retencion-simulada.sh", () => {
  test("separa prod y dev, protege activa/rollback/3 sanas y rechaza enlaces y nombres raros", async () => {
    const { codigo, salida } = await correr(RETENCION, { COMPONENTE: "frontend", CONSERVAR: "3" });
    assert.equal(codigo, 0, salida);
    const linea = (n) => salida.split("\n").find((l) => l.includes(`frontend-prod-${sha(n)}`)) || "";
    assert.match(linea(5), /^PROTEGIDA .*\(activa\)/);
    assert.match(linea(4), /^PROTEGIDA .*\(rollback\)/);
    assert.match(linea(7), /^CONSERVAR .*1\/3/);
    assert.match(linea(6), /^CONSERVAR .*2\/3/);
    assert.match(linea(3), /^CONSERVAR .*3\/3/);
    assert.match(linea(2), /^SE QUITARÍA/);
    assert.match(linea(1), /^SE QUITARÍA/);
    assert.match(linea(9), /^RECHAZADA .*enlace simbólico/);
    assert.match(salida, /RECHAZADA .*frontend-prod-no-es-un-sha\s+← nombre o tipo inesperado/);
    // dev aparece en su propia sección y no se mezcla con prod
    const dev = salida.slice(salida.indexOf("frontend dev ────"));
    assert.match(dev, new RegExp(`frontend-dev-${sha(8)}`));
    assert.doesNotMatch(salida.slice(0, salida.indexOf("frontend dev ────")), /frontend-dev-/);
    // imágenes: la del contenedor en uso, latest y rollback protegidas; una vieja propuesta
    assert.match(salida, /EN USO\s+sha256imgA .*adamia-frontend-prod:latest/);
    assert.match(salida, new RegExp(`PROTEGIDA\\s+sha256imgB .*rollback-${ACTIVA}`));
    assert.match(salida, new RegExp(`SE QUITARÍA sha256imgZ .*adamia-frontend-prod:${sha(1)}`));
    assert.match(salida, /no se borró nada/);
  });

  test("no borra nada: todas las carpetas siguen ahí", async () => {
    await correr(RETENCION, { COMPONENTE: "frontend" });
    const quedan = (await readdir(path.join(base, "releases"))).sort();
    assert.equal(quedan.length, 10);
  });

  test("el script no contiene comandos que borren o muevan", async () => {
    for (const script of [RETENCION, ESPACIO]) {
      const codigo = (await readFile(script, "utf8")).split("\n").filter((l) => !l.trim().startsWith("#")).join("\n");
      assert.doesNotMatch(codigo, /\b(rm|rmdir|mv|unlink|shred|truncate)\s|docker\s+(rmi|image\s+rm|prune|system\s+prune|image\s+prune|builder\s+prune|volume)|xargs/);
    }
  });

  test("COMPONENTE inesperado → error", async () => {
    const { codigo } = await correr(RETENCION, { COMPONENTE: "../etc" });
    assert.equal(codigo, 1);
  });
});

describe("espacio-previo.sh", () => {
  test("con margen → sale 0 e imprime docker system df", async () => {
    const { codigo, salida } = await correr(ESPACIO, { ENTORNO: "prod", PAQUETE_BYTES: "1048576", RESERVA_MB: "1" });
    assert.equal(codigo, 0, salida);
    assert.match(salida, /Images 9 2 5GB/);
    assert.match(salida, /Hay margen/);
  });

  test("paquete × 3 + reserva mayor que el libre → sale 1 con mensaje claro", async () => {
    const { codigo, salida } = await correr(ESPACIO, { ENTORNO: "prod", PAQUETE_BYTES: String(2 ** 50) });
    assert.equal(codigo, 1);
    assert.match(salida, /ESPACIO INSUFICIENTE/);
    assert.match(salida, /No se copió ni activó nada/);
  });

  test("inodos arriba del máximo → sale 1", async () => {
    const { codigo, salida } = await correr(ESPACIO, { ENTORNO: "dev", PAQUETE_BYTES: "1", RESERVA_MB: "1", INODOS_MAX: "0" });
    assert.equal(codigo, 1, salida);
    assert.match(salida, /INODOS AL/);
  });

  test("backend: contenedor de referencia inexistente → usa el respaldo con aviso", async () => {
    const { codigo, salida } = await correr(ESPACIO, {
      ENTORNO: "prod", COMPONENTE: "backend", CONTENEDOR_REFERENCIA: "no_existe", PAQUETE_BYTES_RESPALDO: "1048576", RESERVA_MB: "1",
    });
    assert.equal(codigo, 0, salida);
    assert.match(salida, /se supone 1048576 bytes/);
  });

  test("sin tamaño de paquete → sale 1 (no adivina)", async () => {
    const { codigo, salida } = await correr(ESPACIO, { ENTORNO: "dev", PAQUETE_BYTES: "" });
    assert.equal(codigo, 1);
    assert.match(salida, /No se conoce el tamaño/);
  });
});
