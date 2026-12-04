// Mise en page terminal 80 colonnes max (défi « curl-moi ça »).
// propriétaire : Arthur P., rôle R5 (tâche R5-06)
'use strict';

const LARGEUR = 80;

// Compte les caractères Unicode, pas les octets.
// Les caractères de contrôle (ESC, retour chariot, tabulation…) deviennent une espace : pas d'injection dans le terminal.
const propre = (texte) => String(texte ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, ' ');
function len(texte) {
  return [...propre(texte)].length;
}

function tronquer(texte, max) {
  const chars = [...propre(texte).replace(/\n/g, ' ')];
  if (chars.length <= max) return chars.join('');
  if (max <= 1) return chars.slice(0, Math.max(0, max)).join('');
  return chars.slice(0, max - 1).join('') + '…';
}

function pad(texte, largeur, align = 'gauche') {
  const t = tronquer(texte, largeur);
  const reste = Math.max(0, largeur - len(t));
  return align === 'droite' ? ' '.repeat(reste) + t : t + ' '.repeat(reste);
}

// Coupe un texte sur les mots pour qu'aucune ligne ne dépasse `largeur`.
function couperLignes(texte, largeur = LARGEUR) {
  const w = Math.max(1, largeur);
  const out = [];
  for (const paragraphe of propre(texte).split(/\r?\n/)) {
    const mots = paragraphe.trim().split(/\s+/).filter(Boolean);
    if (!mots.length) { out.push(''); continue; }
    let cur = '';
    for (const mot of mots) {
      if (len(mot) > w) {
        if (cur) { out.push(cur); cur = ''; }
        const chars = [...mot];
        for (let i = 0; i < chars.length; i += w) {
          const tranche = chars.slice(i, i + w).join('');
          if (i + w < chars.length) out.push(tranche);
          else cur = tranche;
        }
        continue;
      }
      const essai = cur ? `${cur} ${mot}` : mot;
      if (len(essai) > w) { out.push(cur); cur = mot; }
      else cur = essai;
    }
    if (cur) out.push(cur);
  }
  return out;
}

function couper(texte, largeur = LARGEUR) {
  return couperLignes(texte, largeur).join('\n');
}

// Encadre un bloc de lignes avec ┌─ Titre ───┐ ... └───┘ sur `largeur` colonnes max.
function cadre(titre, lignes, largeur = LARGEUR) {
  const w = Math.max(6, Math.min(LARGEUR, largeur));
  const interieur = w - 4; // '│ ' + texte + ' │'
  const t = titre ? ` ${tronquer(titre, Math.max(1, w - 6))} ` : '';
  const haut = `┌─${t}${'─'.repeat(Math.max(0, w - 3 - len(t)))}┐`;
  const bas = `└${'─'.repeat(w - 2)}┘`;

  const corps = [];
  const src = Array.isArray(lignes) ? lignes : [lignes];
  for (const item of src) {
    for (const l of couperLignes(item, interieur)) {
      corps.push(`│ ${pad(l, interieur)} │`);
    }
  }
  if (!corps.length) corps.push(`│ ${' '.repeat(interieur)} │`);
  return [haut, ...corps, bas].join('\n');
}

// Tableau aligné de `largeur` colonnes max.
// `colonnes` : tableau de { titre, largeur?, align? } ou de chaînes.
function tableau(colonnes, lignes, largeur = LARGEUR) {
  const wMax = Math.max(10, Math.min(LARGEUR, largeur));
  const cols = colonnes.map((c) => typeof c === 'string'
    ? { titre: c, align: 'gauche' }
    : { titre: c.titre || '', largeur: c.largeur, align: c.align || 'gauche' });

  const sep = ' │ ';
  const sepTotal = Math.max(0, cols.length - 1) * 3;
  const dispo = Math.max(cols.length, wMax - sepTotal);

  // Répartit les largeurs : garde celles fixées, partage le reste équitablement.
  let fixe = 0; let sansLargeur = 0;
  for (const c of cols) {
    if (c.largeur) fixe += c.largeur;
    else sansLargeur++;
  }
  const parDefaut = sansLargeur ? Math.max(4, Math.floor((dispo - fixe) / sansLargeur)) : 0;
  const largeurs = cols.map((c) => c.largeur || parDefaut);

  // Ajuste si la somme dépasse `dispo`.
  let somme = largeurs.reduce((a, b) => a + b, 0);
  while (somme > dispo) {
    const idx = largeurs.indexOf(Math.max(...largeurs));
    if (largeurs[idx] <= 1) break;
    largeurs[idx]--;
    somme--;
  }

  const formaterLigne = (vals) => cols
    .map((c, i) => pad(vals[i] ?? '', largeurs[i], c.align))
    .join(sep);

  const entete = formaterLigne(cols.map((c) => c.titre));
  const trait = largeurs.map((w) => '─'.repeat(w)).join('─┼─');
  const corps = (lignes || []).map((l) => formaterLigne(l));
  return [entete, trait, ...corps].join('\n');
}

module.exports = { LARGEUR, len, tronquer, pad, couper, couperLignes, cadre, tableau };
