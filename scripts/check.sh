#!/usr/bin/env bash
# Repository checks. Run before a release; CI runs them on every push.
set -euo pipefail
cd "$(dirname "$0")/.."

fail=0
err() { echo "FAIL: $*"; fail=1; }

PLUGIN=plugins/app-redesign/.claude-plugin/plugin.json
SKILL=plugins/app-redesign/skills/app-redesign

# 1. No symlinks: a link could point outside the checkout.
links=$(find . -type l -not -path './.git/*' -not -path './node_modules/*')
[ -z "$links" ] || { echo "$links"; err "symlink in repo"; }

# 2. Every JSON file is valid, and every script parses.
while IFS= read -r f; do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]))' "$f" 2>/dev/null || err "invalid JSON: $f"; done \
  < <(find . -name '*.json' -not -path './.git/*' -not -path './node_modules/*')
while IFS= read -r f; do node --check "$f" || err "does not parse: $f"; done \
  < <(find plugins tests \( -name '*.mjs' -o -name '*.js' \))

# 3. The skill: name, a quoted description, and short enough to be followed.
grep -q '^name: app-redesign$' "$SKILL/SKILL.md" || err "SKILL.md name"
sed -n 's/^description: //p' "$SKILL/SKILL.md" | node -e 'const d = JSON.parse(require("fs").readFileSync(0)); process.exit(d.length <= 1024 ? 0 : 1)' 2>/dev/null \
  || err "SKILL.md description must be one double-quoted line of at most 1024 characters"
[ "$(wc -l < "$SKILL/SKILL.md")" -le 130 ] || err "SKILL.md is over 130 lines, move something to references/"

# 4. Every part in the skill's hint has a section and is explained in the docs.
for part in $(sed -n 's/^argument-hint: "\[\(.*\)\] \[screen\]"$/\1/p' "$SKILL/SKILL.md" | tr -d '|'); do
  [ "$part" = status ] || grep -q "^## $part\$" "$SKILL/references/steps.md" || err "steps.md has no section for $part"
  grep -q "\`$part\`" docs/commands.md || err "docs/commands.md does not explain $part"
done

grep -q '/app-redesign demo' README.md || err "README does not show the demo"

# 5. Files that the skill and the docs name exist.
for ref in $(grep -ohE '(references|templates|scripts)/[A-Za-z0-9_.-]+\.(md|mjs)' "$SKILL/SKILL.md" "$SKILL"/references/*.md | sort -u); do
  [ -e "$SKILL/$ref" ] || err "the skill names a missing file: $ref"
done
for doc in README.md docs/*.md; do
  for link in $(grep -oE '\]\([^)#]+\)' "$doc" | sed 's/^](//; s/)$//' | grep -v '^http'); do
    [ -e "$(dirname "$doc")/$link" ] || err "$doc links to a missing file: $link"
  done
done

# 6. The version is the newest one in the changelog.
version=$(node -p "require('./$PLUGIN').version")
top=$(sed -n 's/^## \([0-9][0-9.]*\) .*/\1/p' CHANGELOG.md | head -1)
[ "$version" = "$top" ] || err "plugin.json is $version but the newest CHANGELOG entry is $top"

# 7. House style: no em dashes. Pictures stay light.
hits=$(git ls-files --cached --others --exclude-standard | grep -vE '\.(woff2|png|gif|webp)$|OFL\.txt$|package-lock\.json$' | tr '\n' '\0' \
  | xargs -0 node -e 'for (const f of process.argv.slice(1)) if (require("fs").readFileSync(f, "utf8").includes(String.fromCharCode(0x2014))) console.log(f)')
[ -z "$hits" ] || { echo "$hits"; err "em dash in the files above"; }
[ -z "$(find media -name '*.gif' -size +3000k)$(find media -not -name '*.gif' -type f -size +400k)" ] || err "a picture in media/ is too heavy"

# 8. No private path, secret or e-mail address. Prints file names only, never the text.
bad=$(git ls-files --cached --others --exclude-standard | grep -vE '^scripts/check\.sh$|package-lock\.json$' | tr '\n' '\0' \
  | xargs -0 grep -lIE '/Users/|/home/[a-z]|/private/|/var/folders|BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_|xox[abpr]-[A-Za-z0-9-]{10,}|npm_[A-Za-z0-9]{30,}' || true)
mail=$(git ls-files --cached --others --exclude-standard | grep -vE '\.(woff2|png|gif|webp)$|package-lock\.json$' | tr '\n' '\0' \
  | xargs -0 node -e 'for (const f of process.argv.slice(1)) if (/[\w.%+-]+@(?![\w-]+\.png\b)[\w-]+\.[a-z]{2,}/i.test(require("fs").readFileSync(f, "utf8"))) console.log(f)')
bad="$bad$mail"
[ -z "$bad" ] || { echo "$bad"; err "private path, e-mail address or secret-looking text in the files above"; }

# 9. Claude Code's own check, where it is installed.
if command -v claude >/dev/null; then
  for target in . plugins/app-redesign; do claude plugin validate --strict "$target" >/dev/null || err "claude plugin validate $target"; done
fi

[ "$fail" -eq 0 ] || exit 1
echo "all checks passed"
