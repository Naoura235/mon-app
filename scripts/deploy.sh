#!/usr/bin/env bash
# =============================================================
# deploy.sh — copie le site (dossier public/) vers le dossier servi
# par nginx, puis injecte les infos de build (commit, date, env).
#
# Prérequis : le dépôt est à jour (git pull fait juste avant).
# Usage     : bash scripts/deploy.sh [environnement]
# =============================================================
set -euo pipefail   # stoppe au 1er échec, variable non définie = erreur

ENVIRONMENT="${1:-production}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # racine du dépôt
WEB_ROOT="${WEB_ROOT:-/var/www/mon-app}"                     # surchargeable

cd "$REPO_DIR"
COMMIT_SHA="$(git rev-parse --short=7 HEAD)"
DEPLOY_DATE="$(date -u '+%Y-%m-%d %H:%M:%S UTC')"

echo "==> Déploiement du commit $COMMIT_SHA ($ENVIRONMENT) vers $WEB_ROOT"

# 1. Copie. --delete : un fichier supprimé du dépôt est aussi supprimé du serveur.
#    Seul public/ est copié : .git, scripts, etc. ne sont JAMAIS exposés sur le web.
rsync -a --delete "$REPO_DIR/public/" "$WEB_ROOT/"

# 2. Injection des infos de build dans la COPIE déployée (le dépôt reste intact).
sed -i \
  -e "s|__COMMIT_SHA__|$COMMIT_SHA|g" \
  -e "s|__DEPLOY_DATE__|$DEPLOY_DATE|g" \
  -e "s|__ENVIRONMENT__|$ENVIRONMENT|g" \
  "$WEB_ROOT/js/app.js"

VERSION="$(sed -nE 's/^const APP_VERSION = "([^"]+)";.*/\1/p' "$WEB_ROOT/js/app.js")"
echo "==> OK : version $VERSION, commit $COMMIT_SHA en ligne."
