#!/usr/bin/env bash
# ============================================================================
# dsh-code-animation v2.0.0 Installer & Health Check (DSH desktop profile)
# ----------------------------------------------------------------------------
# Usage:
#   ./install.sh [--dry-run | --check] [DSH_HOME] [PROFILE]
# Defaults: DSH_HOME=$HOME/.dsh, PROFILE=desktop
# ============================================================================
set -euo pipefail

MODE="install"
case "${1:-}" in
  --dry-run) MODE="dry-run"; shift ;;
  --check)   MODE="check";   shift ;;
esac

DSH_HOME="${1:-${DSH_HOME:-$HOME/.dsh}}"
PROFILE="${2:-desktop}"
PKG="dsh-code-animation"
SKILL_NAME="code-animation-flash"
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
PROFILE_DIR="$DSH_HOME/profiles/$PROFILE"
PATCH_FILE="$PROFILE_DIR/cordis.patch.yml"
PKG_JSON="$PROFILE_DIR/package.json"
NODE_MODULES="$PROFILE_DIR/node_modules"
TARGET_LINK="$NODE_MODULES/$PKG"
SKILLS_DIR="$DSH_HOME/skills"
SKILL_SRC="$REPO_DIR/skills/$SKILL_NAME"
SKILL_LINK="$SKILLS_DIR/$SKILL_NAME"
PATCH_MARK="id: code-animation"

fail() { printf '  [FAIL] %s\n' "$1" >&2; exit 1; }
ok()   { printf '  [OK]   %s\n' "$1"; }
warn() { printf '  [WARN] %s\n' "$1"; }

[ -f "$REPO_DIR/lib/index.js" ] && [ -f "$REPO_DIR/lib/client.js" ] \
  || fail "Please run this script from the dsh-code-animation repository root."

resolve_node() {
  local dsh_node="$DSH_HOME/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node"
  if [ -x "$dsh_node" ]; then
    echo "$dsh_node"
  elif command -v node >/dev/null 2>&1; then
    command -v node
  fi
}

# ---------------------------------------------------------------------------
# Dry-run (--dry-run)
# ---------------------------------------------------------------------------
if [ "$MODE" = "dry-run" ]; then
  echo "dry-run (DSH_HOME=$DSH_HOME, PROFILE=$PROFILE):"
  echo "  1. Symlink $REPO_DIR -> $TARGET_LINK"
  echo "  2. Verify registration in $PKG_JSON or append to $PATCH_FILE ($PATCH_MARK / name: '$PKG')"
  echo "  3. Symlink $SKILL_SRC -> $SKILL_LINK (skip if occupied by another target)"
  echo "  4. Restart DeepSeek Harness.app manually to load updated host routes and client bundle"
  exit 0
fi

[ -d "$PROFILE_DIR" ] || fail "Profile directory not found: $PROFILE_DIR (pass DSH_HOME and PROFILE as arguments)"

# ---------------------------------------------------------------------------
# Read-only check (--check)
# ---------------------------------------------------------------------------
if [ "$MODE" = "check" ]; then
  problems=0

  if [ -L "$TARGET_LINK" ]; then
    resolved="$(readlink "$TARGET_LINK")"
    if [ "$resolved" = "$REPO_DIR" ]; then
      ok "Plugin symlink points to this repository ($TARGET_LINK)"
    else
      printf '  [FAIL] Plugin symlink points elsewhere: %s (expected %s)\n' "$resolved" "$REPO_DIR"
      problems=$((problems + 1))
    fi
  elif [ -d "$TARGET_LINK" ]; then
    printf '  [FAIL] Target is a copied directory instead of a symlink: %s (re-run ./install.sh)\n' "$TARGET_LINK"
    problems=$((problems + 1))
  else
    printf '  [FAIL] Not installed: %s does not exist\n' "$TARGET_LINK"
    problems=$((problems + 1))
  fi

  registered=0
  if [ -f "$PKG_JSON" ] && grep -q "\"$PKG\"" "$PKG_JSON"; then
    ok "Registered in $PKG_JSON"
    registered=1
  fi
  if [ -f "$PATCH_FILE" ] && grep -q "$PATCH_MARK" "$PATCH_FILE"; then
    ok "Registered in $PATCH_FILE ($PATCH_MARK)"
    registered=1
  fi
  if [ "$registered" = 0 ]; then
    printf '  [FAIL] Missing registration in %s or %s\n' "$PKG_JSON" "$PATCH_FILE"
    problems=$((problems + 1))
  fi

  if [ -L "$SKILL_LINK" ]; then
    skill_resolved="$(readlink "$SKILL_LINK")"
    if [ "$skill_resolved" = "$SKILL_SRC" ]; then
      ok "Skill symlink points to this repository ($SKILL_LINK)"
    else
      warn "Skill symlink points elsewhere: $skill_resolved (kept untouched)"
    fi
  elif [ -e "$SKILL_LINK" ]; then
    warn "Skill path exists as a non-symlink: $SKILL_LINK (kept untouched)"
  else
    warn "Skill symlink not present: $SKILL_LINK (optional, re-run ./install.sh to link)"
  fi

  NODE_BIN="$(resolve_node || true)"
  if [ -n "${NODE_BIN:-}" ]; then
    if (cd "$REPO_DIR" && "$NODE_BIN" tools/build/bundle_client.mjs --check >/dev/null 2>&1); then
      ok "Client bundle integrity verified ($("$NODE_BIN" -v))"
    else
      printf '  [FAIL] Client bundle check failed; run: cd %s && %s tools/build/bundle_client.mjs --check\n' "$REPO_DIR" "$NODE_BIN"
      problems=$((problems + 1))
    fi
  else
    warn "Node.js not found; skipped bundle integrity check"
  fi

  [ "$problems" = 0 ] || exit 1
  exit 0
fi

# ---------------------------------------------------------------------------
# Install
# ---------------------------------------------------------------------------
[ -w "$PROFILE_DIR" ] || fail "Profile directory is not writable: $PROFILE_DIR"

echo "[1/4] Link plugin into DSH profile: $TARGET_LINK"
mkdir -p "$NODE_MODULES"
if [ -d "$TARGET_LINK" ] && [ ! -L "$TARGET_LINK" ]; then
  rm -rf "$TARGET_LINK.bak"
  mv "$TARGET_LINK" "$TARGET_LINK.bak"
  echo "  Backed up existing copied directory -> $TARGET_LINK.bak"
fi
if [ -L "$TARGET_LINK" ] && [ "$(readlink "$TARGET_LINK")" = "$REPO_DIR" ]; then
  echo "  Symlink already points to this repository; skipped"
else
  ln -sfn "$REPO_DIR" "$TARGET_LINK"
  echo "  Created symlink -> $TARGET_LINK"
fi

echo "[2/4] Verify profile registration: $PKG_JSON / $PATCH_FILE"
if [ -f "$PKG_JSON" ] && grep -q "\"$PKG\"" "$PKG_JSON"; then
  echo "  Already managed in profile package.json; skipped cordis.patch.yml update"
elif [ -f "$PATCH_FILE" ] && grep -q "$PATCH_MARK" "$PATCH_FILE"; then
  echo "  Already registered in cordis.patch.yml; skipped"
else
  if [ ! -f "$PATCH_FILE" ]; then
    printf '# dsh profile patch layer\n' > "$PATCH_FILE"
  fi
  cat >> "$PATCH_FILE" <<'EOF'

- insert:
    - id: code-animation
      name: 'dsh-code-animation'
EOF
  echo "  Appended code-animation entry to $PATCH_FILE"
fi

echo "[3/4] Link built-in skill (optional): $SKILL_LINK"
if [ -d "$SKILL_SRC" ]; then
  mkdir -p "$SKILLS_DIR"
  if [ -L "$SKILL_LINK" ]; then
    current_skill_target="$(readlink "$SKILL_LINK")"
    if [ "$current_skill_target" = "$SKILL_SRC" ]; then
      echo "  Skill symlink already up to date; skipped"
    else
      warn "Skill symlink already points to $current_skill_target; skipped to avoid overwriting"
    fi
  elif [ -e "$SKILL_LINK" ]; then
    warn "Skill path already exists ($SKILL_LINK); skipped to avoid overwriting"
  else
    ln -s "$SKILL_SRC" "$SKILL_LINK"
    echo "  Created skill symlink -> $SKILL_LINK"
  fi
else
  warn "Built-in skill directory missing ($SKILL_SRC); skipped"
fi

echo "[4/4] Done. Restart DeepSeek Harness.app manually to load updated host routes and client panel."
echo "  Health check: ./install.sh --check"
