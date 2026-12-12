#!/usr/bin/env bash
# Stage the logos that neither the CNCF artwork clone nor the AWS icon
# package covers, then run tools/sync-cncf-icons.mjs to fold them in.
#
#   ./tools/fetch-vendor-logos.sh [staging-dir]     # default /tmp/landscape-dl/logos
#
# Most come from cncf/landscape's hosted_logos, which carries a logo
# for every product in the landscape — a much wider net than the
# artwork repo. The last few come straight from the vendor.
# Every mark remains the trademark of its owner.
set -euo pipefail

DIR="${1:-/tmp/landscape-dl/logos}"
mkdir -p "$DIR"
LS=https://raw.githubusercontent.com/cncf/landscape/master/hosted_logos

get() {  # get <url> <outfile>
  local code
  code=$(curl -sSL --max-time 60 -o "$DIR/$2" -w '%{http_code}' "$1")
  printf '%-28s %s\n' "$2" "$code"
  [ "$code" = 200 ] || { echo "  ^ failed: $1" >&2; rm -f "$DIR/$2"; }
}

for f in karpenter.svg checkov.svg blackduck.svg sigstore.svg \
         grafana-loki.svg grafana-mimir.svg grafana-tempo.svg \
         project-calico.svg flannel.svg haproxy.svg \
         microsoft-sql-server.svg docker-compose.svg dockerswarm.svg; do
  get "$LS/$f" "$f"
done

# straight from the vendor: no landscape entry
get https://www.veracode.com/favicon.ico                veracode.svg      # an SVG despite the name
get https://openrouter.ai/favicon/glyph.png             openrouter.png
get https://antigravity.google/favicon.svg              antigravity.svg
get 'https://avatars.githubusercontent.com/u/19195005?s=240' terragrunt.png # gruntwork-io

echo
echo "staged in $DIR — now run: node tools/sync-cncf-icons.mjs"
