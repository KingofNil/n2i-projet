#!/usr/bin/env node
// Vérifie que les fichiers modifiés sur la branche appartiennent bien à la tâche (R1-02).
// Zéro dépendance, Node 18+.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function git(args) {
  return execFileSync('git', args, { cwd: RACINE, encoding: 'utf8' }).trim();
}

function extraireId(branche) {
  const parties = branche.split('/');
  const corps = parties.length > 1 ? parties.slice(1).join('/') : branche;
  const m =
    corps.match(/(?:^|[_-])(R\d+-\d+|B-\d+)(?:$|[/_.-])/i) ||
    branche.match(/(?:^|[/_-])(R\d+-\d+|B-\d+)(?:$|[/_.-])/i);
  return m ? m[1].toUpperCase() : null;
}

function estAutorise(fichier, autorises) {
  return autorises.some((entree) => (entree.endsWith('/') ? fichier.startsWith(entree) : fichier === entree));
}

function main() {
  const branche = (process.argv[2] || git(['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  const id = extraireId(branche);
  if (!id) {
    console.error(`Branche « ${branche} » sans identifiant de tâche.`);
    console.error('Renommez la branche au format prenom/R1-02-mot.');
    process.exit(1);
  }

  const tasks = JSON.parse(fs.readFileSync(path.join(RACINE, 'matrice', 'tasks.json'), 'utf8'));
  const tache = (tasks.taches || []).find((t) => String(t.id).toUpperCase() === id);
  if (!tache) {
    console.error(`Tâche ${id} introuvable dans matrice/tasks.json.`);
    console.error("Vérifiez l'identifiant de votre branche.");
    process.exit(1);
  }

  const slug = branche.includes('/') ? branche.split('/')[0] : '';
  const autorises = (tache.files || []).map((f) => (slug ? f.replaceAll('{slug}', slug) : f));

  const diff = git(['-c', 'core.quotePath=false', 'diff', '--name-only', 'origin/main...HEAD']);
  const modifies = diff ? diff.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];

  const hors = modifies.filter((f) => !estAutorise(f, autorises));
  if (hors.length > 0) {
    console.error(`Fichiers hors de la tâche ${id} : ${hors.join(', ')}`);
    console.error('Retirez-les de la branche.');
    process.exit(1);
  }

  console.log('Tout est en règle.');
}

main();
