#!/bin/sh
set -eu
base=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
for node in "${CODEX_NODE_ROOT:-$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node}/bin/node" "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node" /opt/homebrew/bin/node /usr/local/bin/node "$(command -v node || true)"; do
  if [ -x "$node" ] && "$node" -e 'process.exit(+process.versions.node.split(".")[0] >= 20 ? 0 : 1)' 2>/dev/null; then
    exec "$node" "$base/run.mjs" "$@"
  fi
done
echo '需要 Node 20+。请让 Codex 加载工作区依赖，并使用返回的 Node 运行 scripts/run.mjs。' >&2
exit 2
