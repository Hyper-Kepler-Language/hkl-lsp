#!/bin/sh
# Packs the extension for every system from the archives of an hkl release: eight
# .vsix files, each with that system's hklc and hkl-lsp. Both the release workflow of
# hkl and the publish workflow of hkl-lsp run it.
#
#   sh package-all.sh <version> <dist> <out> [--pre-release]
#
#   <version>  major.minor.patch of the packages
#   <dist>     the folder with hkl-<system>.zip / .tar.gz, as a release has them
#   <out>      where the packages go: hkl-<target>-<version>.vsix
#
# It needs node, npm install done in this folder, tar and unzip.
set -eu

if [ $# -lt 3 ]; then
    echo "usage: sh package-all.sh <version> <dist> <out> [--pre-release]" >&2
    exit 2
fi
version=$1
mkdir -p "$2" "$3"
dist=$(cd "$2" && pwd)
out=$(cd "$3" && pwd)
pre=${4:-}
here=$(cd "$(dirname "$0")" && pwd)

# The VS Code target and the archive it takes. The Linux programs are static (musl),
# so Alpine takes the same ones.
targets="
win32-x64:windows-x64
win32-arm64:windows-arm64
linux-x64:linux-x64
linux-arm64:linux-arm64
alpine-x64:linux-x64
alpine-arm64:linux-arm64
darwin-x64:macos-x64
darwin-arm64:macos-arm64
"

unpacked="$dist/unpacked"
rm -rf "$unpacked"
mkdir -p "$unpacked"
for system in windows-x64 windows-arm64 linux-x64 linux-arm64 macos-x64 macos-arm64; do
    case "$system" in
        windows-*) unzip -q "$dist/hkl-$system.zip" -d "$unpacked" ;;
        *) tar -xzf "$dist/hkl-$system.tar.gz" -C "$unpacked" ;;
    esac
done

for entry in $targets; do
    target=${entry%%:*}
    system=${entry#*:}
    node "$here/package-target.js" "$target" "$version" "$unpacked/hkl-$system" -o "$out/hkl-$target-$version.vsix" $pre
done
rm -rf "$unpacked"
ls -l "$out"
