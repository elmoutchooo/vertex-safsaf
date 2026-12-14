import { createHash } from 'node:crypto';
import { createReadStream, readFileSync } from 'node:fs';
import { resolve, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
try {
  const manifest = JSON.parse(readFileSync(resolve(root, 'EXPORT-MANIFEST.json'), 'utf8'));
  let checked = 0;
  for (const entry of manifest.files) {
    const path = resolve(root, entry.path), rel = relative(root, path);
    if (rel.startsWith('..') || isAbsolute(rel)) throw new Error('Chemin invalide dans le manifeste.');
    const hash = createHash('sha256');
    let size = 0;
    for await (const bytes of createReadStream(path)) { hash.update(bytes); size += bytes.length; }
    if (size !== entry.bytes || hash.digest('hex') !== entry.sha256) throw new Error(`Fichier absent, incomplet ou modifié : ${entry.path}`);
    checked++;
  }
  console.log(`Export V${manifest.version} vérifié : ${checked} fichiers complets et conformes.`);
} catch (error) {
  console.error(error.message);
  console.error('Cette vérification compare les fichiers à la livraison originale. Vos modifications volontaires sont également signalées.');
  process.exitCode = 1;
}
