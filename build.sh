#!/usr/bin/env bash
# =============================================================================
# Rilis CMJ-Piano: naikkan versi, build production, upload ke App Store Connect
# dan Google Play.
#
# Pemakaian:
#   ./build.sh                  # patch +1, build iOS + Android, upload keduanya
#   ./build.sh --ios            # hanya iOS (App Store Connect / TestFlight)
#   ./build.sh --android        # hanya Android (Google Play)
#   ./build.sh --bump minor     # patch (default) | minor | major
#   ./build.sh --no-bump        # pakai versi yang sekarang
#   ./build.sh --no-upload      # build saja, hasil ada di release/
#   ./build.sh --dry-run        # cek kredensial + tampilkan rencana, tanpa mengubah apa pun
#
# Kredensial dibaca dari environment atau file .env (tidak di-commit),
# lihat .env.example:
#   iOS     : APPLE_DEVELOPMENT_TEAM, APPLE_API_ISSUER, APPLE_API_KEY
#             (APPLE_API_KEY otomatis bila hanya ada satu AuthKey_*.p8 di
#             ~/.appstoreconnect/private_keys)
#   Android : PLAY_SERVICE_ACCOUNT_JSON, opsional PLAY_TRACK (default internal),
#             PLAY_RELEASE_STATUS (default completed; pakai draft selama
#             aplikasi di Play Console masih berstatus draft)
#   Keystore: default dibuat otomatis di .android-signing/ (JANGAN hilang, itu
#             upload key Google Play). Atau pakai sendiri: ANDROID_KEYSTORE_PATH,
#             ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD.
#
# Versi dinaikkan di tauri.conf.json, package.json, dan Cargo.toml. Nomor build
# iOS dan versionCode Android diturunkan Tauri dari versi itu, jadi selalu naik.
# Kalau gagal sebelum ada yang ter-upload, versi dikembalikan.
#
# Hasil: release/CMJ-Piano-<versi>.ipa dan release/CMJ-Piano-<versi>.aab
# =============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TAURI_DIR="$ROOT_DIR/src-tauri"
TAURI_CONF="$TAURI_DIR/tauri.conf.json"
APPLE_DIR="$TAURI_DIR/gen/apple"
ANDROID_DIR="$TAURI_DIR/gen/android"
OUT_DIR="$ROOT_DIR/release"
SIGN_DIR="$ROOT_DIR/.android-signing"
APP_NAME="CMJ-Piano"

DO_IOS=1
DO_ANDROID=1
PLATFORM_PICKED=0
BUMP="patch"
UPLOAD=1
DRY_RUN=0

log()  { printf '\033[1;34m[build]\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m[build]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[build] PERINGATAN:\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[build] Error:\033[0m %s\n' "$*" >&2; exit 1; }

usage() { sed -n '2,32p' "$0" | sed 's/^# \{0,1\}//'; exit 0; }

pick_platform() {
  if [ "$PLATFORM_PICKED" = 0 ]; then DO_IOS=0; DO_ANDROID=0; PLATFORM_PICKED=1; fi
}

while [ $# -gt 0 ]; do
  case "$1" in
    --ios)       pick_platform; DO_IOS=1 ;;
    --android)   pick_platform; DO_ANDROID=1 ;;
    --bump)      BUMP="${2:?--bump butuh nilai (patch|minor|major)}"; shift ;;
    --no-bump)   BUMP="none" ;;
    --no-upload) UPLOAD=0 ;;
    --dry-run)   DRY_RUN=1 ;;
    -h|--help)   usage ;;
    *) die "Opsi tidak dikenal: $1 (lihat --help)" ;;
  esac
  shift
done

case "$BUMP" in patch|minor|major|none) ;; *) die "--bump harus patch, minor, atau major (dapat: $BUMP)";; esac

cd "$ROOT_DIR"

if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT_DIR/.env"
  set +a
fi

# ---------- Pemeriksaan awal (semua masalah dilaporkan sekaligus) ----------
PROBLEMS=""
problem() { PROBLEMS="${PROBLEMS}  - $*"$'\n'; }

command -v node  >/dev/null 2>&1 || problem "node belum terpasang."
command -v npm   >/dev/null 2>&1 || problem "npm belum terpasang."
command -v cargo >/dev/null 2>&1 || problem "Rust (cargo) belum terpasang."

if [ "$DO_IOS" = 1 ]; then
  [ "$(uname -s)" = "Darwin" ] || problem "Build iOS hanya bisa di macOS."
  command -v xcodebuild >/dev/null 2>&1 || problem "Xcode (xcodebuild) tidak ditemukan."
  [ -n "${APPLE_DEVELOPMENT_TEAM:-}" ] || problem "APPLE_DEVELOPMENT_TEAM belum diisi (Team ID Apple, 10 karakter)."

  if [ -z "${APPLE_API_KEY:-}" ] && [ -z "${APPLE_API_KEY_PATH:-}" ]; then
    KEYS="$(ls "$HOME"/.appstoreconnect/private_keys/AuthKey_*.p8 2>/dev/null || true)"
    if [ -n "$KEYS" ] && [ "$(printf '%s\n' "$KEYS" | wc -l | tr -d ' ')" = 1 ]; then
      APPLE_API_KEY_PATH="$KEYS"
    fi
  fi
  if [ -z "${APPLE_API_KEY:-}" ] && [ -n "${APPLE_API_KEY_PATH:-}" ]; then
    APPLE_API_KEY="$(basename "$APPLE_API_KEY_PATH" .p8)"; APPLE_API_KEY="${APPLE_API_KEY#AuthKey_}"
  fi
  if [ -n "${APPLE_API_KEY:-}" ] && [ -z "${APPLE_API_KEY_PATH:-}" ]; then
    APPLE_API_KEY_PATH="$HOME/.appstoreconnect/private_keys/AuthKey_${APPLE_API_KEY}.p8"
  fi
  [ -n "${APPLE_API_KEY:-}" ] || problem "APPLE_API_KEY belum diisi (Key ID App Store Connect API)."
  if [ -n "${APPLE_API_KEY_PATH:-}" ] && [ ! -f "$APPLE_API_KEY_PATH" ]; then
    problem "File kunci API tidak ada: $APPLE_API_KEY_PATH"
  fi
  [ -n "${APPLE_API_ISSUER:-}" ] || problem "APPLE_API_ISSUER belum diisi (Issuer ID, lihat App Store Connect > Users and Access > Integrations)."
  # Tauri memakai tiga variabel ini untuk signing otomatis; altool mencari kunci di folder ini.
  export APPLE_DEVELOPMENT_TEAM="${APPLE_DEVELOPMENT_TEAM:-}" APPLE_API_KEY="${APPLE_API_KEY:-}" \
         APPLE_API_ISSUER="${APPLE_API_ISSUER:-}" APPLE_API_KEY_PATH="${APPLE_API_KEY_PATH:-}"
  [ -n "$APPLE_API_KEY_PATH" ] && export API_PRIVATE_KEYS_DIR="$(dirname "$APPLE_API_KEY_PATH")"
fi

if [ "$DO_ANDROID" = 1 ]; then
  export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
  [ -d "$ANDROID_HOME" ] || problem "Android SDK tidak ditemukan di $ANDROID_HOME (set ANDROID_HOME)."

  if [ -z "${NDK_HOME:-}" ]; then
    NDK_HOME="$(ls -d "$ANDROID_HOME"/ndk/*/ 2>/dev/null | sort -V | tail -1 || true)"
    NDK_HOME="${NDK_HOME%/}"
  fi
  if [ -n "$NDK_HOME" ] && [ -d "$NDK_HOME" ]; then export NDK_HOME; else problem "Android NDK tidak ditemukan (install lewat SDK Manager)."; fi

  # Gradle/AGP butuh JDK 17 atau 21; JDK yang lebih baru sering gagal.
  if [ -z "${JAVA_HOME:-}" ] && [ -x /usr/libexec/java_home ]; then
    JAVA_HOME="$(/usr/libexec/java_home -v 17 2>/dev/null || /usr/libexec/java_home -v 21 2>/dev/null || true)"
  fi
  if [ -z "${JAVA_HOME:-}" ] && [ -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]; then
    JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
  fi
  if [ -n "${JAVA_HOME:-}" ]; then export JAVA_HOME; export PATH="$JAVA_HOME/bin:$PATH"; else problem "JDK 17/21 tidak ditemukan (set JAVA_HOME)."; fi

  if [ -n "${ANDROID_KEYSTORE_PATH:-}" ]; then
    [ -f "$ANDROID_KEYSTORE_PATH" ] || problem "Keystore tidak ada: $ANDROID_KEYSTORE_PATH"
    [ -n "${ANDROID_KEYSTORE_PASSWORD:-}" ] || problem "ANDROID_KEYSTORE_PASSWORD belum diisi."
    [ -n "${ANDROID_KEY_ALIAS:-}" ] || problem "ANDROID_KEY_ALIAS belum diisi."
  fi

  if [ "$UPLOAD" = 1 ]; then
    if [ -z "${PLAY_SERVICE_ACCOUNT_JSON:-}" ]; then
      problem "PLAY_SERVICE_ACCOUNT_JSON belum diisi (path file JSON service account Google Play)."
    elif [ ! -f "$PLAY_SERVICE_ACCOUNT_JSON" ]; then
      problem "File service account tidak ada: $PLAY_SERVICE_ACCOUNT_JSON"
    fi
  fi
fi

PLAY_TRACK="${PLAY_TRACK:-internal}"
PLAY_RELEASE_STATUS="${PLAY_RELEASE_STATUS:-completed}"
ANDROID_TARGETS="${ANDROID_TARGETS:-aarch64 armv7}"

if [ -n "$PROBLEMS" ]; then
  printf '\033[1;31m[build] Belum siap:\033[0m\n%s' "$PROBLEMS" >&2
  echo "Isi lewat environment atau .env (contoh: .env.example)." >&2
  exit 1
fi

# ---------- Versi ----------
OLD_VERSION="$(node -p "require('$TAURI_CONF').version")"
PACKAGE_ID="$(node -p "require('$TAURI_CONF').identifier")"
VERSION="$(node -e '
  const [cur, kind] = process.argv.slice(1);
  const v = cur.split(".").map(Number);
  if (v.length !== 3 || v.some((n) => !Number.isInteger(n) || n < 0)) { console.error("Versi tidak valid: " + cur); process.exit(1); }
  if (kind === "major") { v[0]++; v[1] = 0; v[2] = 0; }
  else if (kind === "minor") { v[1]++; v[2] = 0; }
  else if (kind === "patch") { v[2]++; }
  console.log(v.join("."));
' "$OLD_VERSION" "$BUMP")" || die "Gagal menghitung versi baru dari $OLD_VERSION"

PLATFORMS=""
[ "$DO_IOS" = 1 ] && PLATFORMS="iOS"
[ "$DO_ANDROID" = 1 ] && PLATFORMS="${PLATFORMS:+$PLATFORMS + }Android"

log "Aplikasi : $APP_NAME ($PACKAGE_ID)"
log "Versi    : $OLD_VERSION -> $VERSION"
log "Platform : $PLATFORMS"
if [ "$UPLOAD" = 1 ]; then
  [ "$DO_IOS" = 1 ] && log "Upload   : App Store Connect (kunci API $APPLE_API_KEY, tim $APPLE_DEVELOPMENT_TEAM)"
  [ "$DO_ANDROID" = 1 ] && log "Upload   : Google Play track '$PLAY_TRACK' (status $PLAY_RELEASE_STATUS)"
else
  log "Upload   : tidak (--no-upload)"
fi

if [ "$DRY_RUN" = 1 ]; then
  ok "Dry run: pemeriksaan lolos, tidak ada yang diubah."
  exit 0
fi

# Simpan file versi supaya bisa dikembalikan bila gagal sebelum ada yang ter-upload.
BACKUP_DIR="$(mktemp -d -t cmj-piano-build)"
VERSION_FILES="package.json package-lock.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock"
for f in $VERSION_FILES; do
  [ -f "$ROOT_DIR/$f" ] && cp "$ROOT_DIR/$f" "$BACKUP_DIR/$(printf '%s' "$f" | tr '/' '_')"
done

UPLOADED=""
DONE=0
cleanup() {
  code=$?
  if [ "$DONE" != 1 ] && [ "$VERSION" != "$OLD_VERSION" ]; then
    if [ -z "$UPLOADED" ]; then
      warn "Gagal, versi dikembalikan ke $OLD_VERSION."
      for f in $VERSION_FILES; do
        b="$BACKUP_DIR/$(printf '%s' "$f" | tr '/' '_')"
        [ -f "$b" ] && cp "$b" "$ROOT_DIR/$f"
      done
    else
      warn "Gagal setelah upload ke: $UPLOADED. Versi $VERSION sudah terpakai di sana, jadi TIDAK dikembalikan."
      warn "Ulangi sisanya dengan --no-bump dan pilih platform yang belum (--ios / --android)."
    fi
  fi
  rm -rf "$BACKUP_DIR"
  exit $code
}
trap cleanup EXIT

if [ "$VERSION" != "$OLD_VERSION" ]; then
  node -e '
    const fs = require("fs");
    const [root, next] = process.argv.slice(1);
    const edit = (file, re) => {
      const p = root + "/" + file;
      if (!fs.existsSync(p)) return;
      const src = fs.readFileSync(p, "utf8");
      const out = src.replace(re, "$1" + next + "$2");
      if (out === src) { console.error("Versi tidak ditemukan di " + file); process.exit(1); }
      fs.writeFileSync(p, out);
    };
    edit("src-tauri/tauri.conf.json", /("version"\s*:\s*")[^"]*(")/);
    edit("package.json", /("version"\s*:\s*")[^"]*(")/);
    edit("package-lock.json", /("version"\s*:\s*")[^"]*(")/);
    edit("package-lock.json", /(""\s*:\s*\{\s*"name"\s*:\s*"[^"]*",\s*"version"\s*:\s*")[^"]*(")/);
    edit("src-tauri/Cargo.toml", /(\[package\][\s\S]*?\nversion\s*=\s*")[^"]*(")/);
  ' "$ROOT_DIR" "$VERSION" || die "Gagal menulis versi baru."
fi

[ -d node_modules ] || { log "Install dependency frontend..."; npm ci; }
mkdir -p "$OUT_DIR"

# ---------- Build iOS ----------
IPA_OUT="$OUT_DIR/$APP_NAME-$VERSION.ipa"
if [ "$DO_IOS" = 1 ]; then
  if [ ! -d "$APPLE_DIR" ]; then
    log "Inisialisasi project iOS (sekali saja)..."
    npx tauri ios init --ci
  fi
  log "Build iOS production (pertama kali bisa lama)..."
  BUILD_START="$(mktemp -t cmj-piano-stamp)"
  npx tauri ios build --ci --export-method app-store-connect
  IPA_SRC="$(find "$APPLE_DIR/build" -name '*.ipa' -newer "$BUILD_START" -exec ls -t {} + 2>/dev/null | head -1 || true)"
  rm -f "$BUILD_START"
  [ -n "$IPA_SRC" ] || die "IPA hasil build tidak ditemukan di $APPLE_DIR/build."
  cp "$IPA_SRC" "$IPA_OUT"
  ok "IPA: $IPA_OUT ($(du -h "$IPA_OUT" | cut -f1))"
fi

# ---------- Build Android ----------
AAB_OUT="$OUT_DIR/$APP_NAME-$VERSION.aab"
if [ "$DO_ANDROID" = 1 ]; then
  if [ ! -d "$ANDROID_DIR" ]; then
    log "Inisialisasi project Android (sekali saja)..."
    npx tauri android init --ci
  fi
  MANIFEST="$ANDROID_DIR/app/src/main/AndroidManifest.xml"
  # Mikrofon butuh izin RECORD_AUDIO; project hasil `tauri android init` belum punya.
  [ -f "$MANIFEST" ] || die "AndroidManifest.xml tidak ditemukan: $MANIFEST"
  if ! grep -q 'android.permission.RECORD_AUDIO' "$MANIFEST"; then
    log "Menambah izin RECORD_AUDIO ke AndroidManifest.xml..."
    perl -0pi -e 's{([ \t]*)<application\b}{$1<uses-permission android:name="android.permission.RECORD_AUDIO" />\n$1<application}' "$MANIFEST"
    grep -q 'android.permission.RECORD_AUDIO' "$MANIFEST" \
      || die "Gagal menambah izin RECORD_AUDIO (tag <application> tidak ditemukan di $MANIFEST)."
  fi

  log "Build Android production ($ANDROID_TARGETS)..."
  BUILD_START="$(mktemp -t cmj-piano-stamp)"
  # shellcheck disable=SC2086
  npx tauri android build --ci --aab --target $ANDROID_TARGETS
  AAB_SRC="$(find "$ANDROID_DIR/app/build/outputs/bundle" -name '*.aab' -ipath '*release*' -newer "$BUILD_START" -exec ls -t {} + 2>/dev/null | head -1 || true)"
  rm -f "$BUILD_START"
  [ -n "$AAB_SRC" ] || die "AAB hasil build tidak ditemukan di $ANDROID_DIR/app/build/outputs/bundle."

  if [ -n "${ANDROID_KEYSTORE_PATH:-}" ]; then
    KS_PATH="$ANDROID_KEYSTORE_PATH"
    KS_ALIAS="$ANDROID_KEY_ALIAS"
    export KS_PASS="$ANDROID_KEYSTORE_PASSWORD"
    export KEY_PASS="${ANDROID_KEY_PASSWORD:-$KS_PASS}"
  else
    KS_PATH="$SIGN_DIR/cmj-piano-upload.jks"
    KS_PROPS="$SIGN_DIR/keystore.properties"
    if [ ! -f "$KS_PATH" ]; then
      log "Membuat keystore upload baru di $SIGN_DIR ..."
      mkdir -p "$SIGN_DIR"; chmod 700 "$SIGN_DIR"
      NEW_PASS="$(openssl rand -hex 24)"
      keytool -genkeypair -noprompt -keystore "$KS_PATH" -storetype PKCS12 \
        -alias cmj-piano -keyalg RSA -keysize 2048 -validity 10000 \
        -storepass "$NEW_PASS" -keypass "$NEW_PASS" \
        -dname "CN=CMJ-Piano, O=CMJ Code, C=ID" >/dev/null
      printf 'storeFile=%s\nkeyAlias=cmj-piano\npassword=%s\n' "$KS_PATH" "$NEW_PASS" >"$KS_PROPS"
      chmod 600 "$KS_PATH" "$KS_PROPS"
      warn "Keystore baru dibuat. BACKUP folder $SIGN_DIR ke tempat aman!"
      warn "Ini upload key Google Play: kalau hilang harus minta reset ke Google."
    fi
    KS_ALIAS="$(grep '^keyAlias=' "$KS_PROPS" | cut -d= -f2-)"
    export KS_PASS; KS_PASS="$(grep '^password=' "$KS_PROPS" | cut -d= -f2-)"
    export KEY_PASS="$KS_PASS"
  fi

  log "Tanda tangani AAB..."
  jarsigner -keystore "$KS_PATH" -storepass:env KS_PASS -keypass:env KEY_PASS \
    -sigalg SHA256withRSA -digestalg SHA-256 \
    -signedjar "$AAB_OUT" "$AAB_SRC" "$KS_ALIAS" >/dev/null || die "Gagal menandatangani AAB."
  jarsigner -verify "$AAB_OUT" >/dev/null || die "Verifikasi tanda tangan AAB gagal."
  ok "AAB: $AAB_OUT ($(du -h "$AAB_OUT" | cut -f1))"
fi

# ---------- Upload ----------
# Dilakukan setelah semua build selesai, supaya build yang gagal tidak
# meninggalkan versi yang baru ter-upload di satu toko saja.
if [ "$UPLOAD" = 1 ] && [ "$DO_IOS" = 1 ]; then
  log "Upload ke App Store Connect..."
  ALTOOL_LOG="$(mktemp -t cmj-piano-altool)"
  set +e
  xcrun altool --upload-app --type ios --file "$IPA_OUT" \
    --apiKey "$APPLE_API_KEY" --apiIssuer "$APPLE_API_ISSUER" 2>&1 | tee "$ALTOOL_LOG"
  ALTOOL_CODE=${PIPESTATUS[0]}
  set -e
  # altool versi tertentu keluar dengan kode 0 walau upload ditolak.
  if [ "$ALTOOL_CODE" != 0 ] || grep -qE 'ERROR ITMS-|Failed to upload|Unable to upload' "$ALTOOL_LOG"; then
    rm -f "$ALTOOL_LOG"
    die "Upload ke App Store Connect gagal."
  fi
  rm -f "$ALTOOL_LOG"
  UPLOADED="App Store Connect"
  ok "iOS $VERSION ter-upload. Build muncul di TestFlight setelah selesai diproses Apple."
fi

if [ "$UPLOAD" = 1 ] && [ "$DO_ANDROID" = 1 ]; then
  log "Upload ke Google Play (track $PLAY_TRACK)..."
  node "$ROOT_DIR/scripts/play-upload.mjs" \
    --key "$PLAY_SERVICE_ACCOUNT_JSON" --package "$PACKAGE_ID" --aab "$AAB_OUT" \
    --track "$PLAY_TRACK" --status "$PLAY_RELEASE_STATUS" --name "$VERSION" \
    || die "Upload ke Google Play gagal."
  UPLOADED="${UPLOADED:+$UPLOADED, }Google Play"
  ok "Android $VERSION ter-upload ke track $PLAY_TRACK."
fi

DONE=1
ok "Selesai: $APP_NAME $VERSION"
