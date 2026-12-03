#!/usr/bin/env bash
# =============================================================
# Tests simples exécutés par la CI — lançables aussi en local :
#   bash tests/check.sh
# Code de sortie 0 = tout est OK, 1 = au moins un test échoue
# (c'est ce code qui rend le job GitHub Actions vert ou rouge).
# =============================================================
set -uo pipefail

APP_JS="public/js/app.js"
INDEX="public/index.html"
ERRORS=0
ok() { echo "  ✅ $1"; }
ko() { echo "  ❌ $1"; ERRORS=$((ERRORS + 1)); }

echo "1) Fichiers obligatoires"
for f in "$INDEX" public/css/style.css "$APP_JS" scripts/deploy.sh; do
  if [[ -f "$f" ]]; then ok "$f présent"; else ko "$f manquant"; fi
done

echo "2) Syntaxe JavaScript"
if node --check "$APP_JS"; then ok "app.js valide"; else ko "erreur de syntaxe dans app.js"; fi

echo "3) Version au format SemVer (X.Y.Z)"
VERSION="$(sed -nE 's/^const APP_VERSION = "([0-9]+\.[0-9]+\.[0-9]+)";.*/\1/p' "$APP_JS")"
if [[ -n "$VERSION" ]]; then ok "APP_VERSION = $VERSION"; else ko "APP_VERSION absente ou mal formée"; fi

echo "4) Changelog à jour"
if [[ -n "$VERSION" ]] && grep -q "version: \"$VERSION\"" "$APP_JS"; then
  ok "entrée de changelog pour $VERSION"
else
  ko "pas d'entrée CHANGELOG pour la version '$VERSION'"
fi

echo "5) Marqueurs de build intacts (remplacés uniquement au déploiement)"
for p in __COMMIT_SHA__ __DEPLOY_DATE__ __ENVIRONMENT__; do
  if grep -q "$p" "$APP_JS"; then ok "$p présent"; else ko "$p manquant"; fi
done

echo "6) index.html charge bien le CSS et le JS"
if grep -q 'href="css/style.css"' "$INDEX"; then ok "CSS lié"; else ko "CSS non lié"; fi
if grep -q 'src="js/app.js"' "$INDEX"; then ok "JS lié"; else ko "JS non lié"; fi

echo
if (( ERRORS > 0 )); then
  echo "💥 $ERRORS test(s) en échec"
  exit 1
fi
echo "🎉 Tous les tests passent"
