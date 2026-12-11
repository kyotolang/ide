#!/usr/bin/env bash
set -euo pipefail

extension_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
cd "$extension_dir"

version=$(node -p "require('./package.json').version")

npx --yes @vscode/vsce package --no-dependencies \
    --allow-missing-repository --skip-license \
    --out "kyoto-language-$version.vsix"
