#!/usr/bin/env bash
# =========================================================================
# ai-commit — um commit com mensagem escrita pelo OpenCode
# -------------------------------------------------------------------------
# Uso:
#   ./tools/ai-commit.sh
#   git ac                 (alias configurado no repositório)
#
# O script adiciona tudo, envia o diff staged para o OpenCode e usa a
# resposta como mensagem de commit. Se o OpenCode falhar, ainda faz o commit
# com uma mensagem simples para você não ficar travado.
# =========================================================================
set -euo pipefail

cd "$(git rev-parse --show-toplevel 2>/dev/null)" || {
    echo "ai-commit: rode este comando dentro de um repositório git." >&2
    exit 1
}

if ! command -v opencode >/dev/null 2>&1; then
    echo "ai-commit: o CLI 'opencode' não está no PATH." >&2
    exit 1
fi

git add -A

if git diff --cached --quiet; then
    echo "ai-commit: nada para commitar."
    exit 0
fi

tmp="$(mktemp -t ai-commit-XXXXXX)"
trap 'rm -f "$tmp"' EXIT

{
    echo "# Arquivos alterados"
    git diff --cached --stat
    echo
    echo "# Diff"
    git diff --cached --no-color --unified=2
} >"$tmp"

# Mudanças muito grandes (imagens, arquivos gerados) não cabem no prompt.
if [ "$(wc -c <"$tmp")" -gt 60000 ]; then
    head -c 60000 "$tmp" >"$tmp.cut"
    mv "$tmp.cut" "$tmp"
    printf '\n\n[diff truncado pelo ai-commit]\n' >>"$tmp"
fi

prompt='Gere uma mensagem de commit para as mudanças staged anexadas. Regras: português do Brasil; primeira linha no padrão Conventional Commits (feat, fix, refactor, style, docs, chore, perf, test) com até 72 caracteres; depois uma linha em branco e 2 a 4 tópicos começando com "- " explicando o que mudou e por quê; sem cercas de código, sem preâmbulo; responda apenas com a mensagem.'

# Modelo gratuito por padrão; troque com AI_COMMIT_MODEL se quiser outro.
model="${AI_COMMIT_MODEL:-opencode/big-pickle}"

msg="$(opencode run -m "$model" "$prompt" -f "$tmp" 2>/dev/null || true)"

# Remove cercas de código, linhas em branco iniciais e espaços à direita.
msg="$(printf '%s\n' "$msg" \
    | sed '/^```/d' \
    | sed -e 's/[[:space:]]*$//' \
    | sed '/./,$!d')"

if [ -z "$msg" ]; then
    msg="chore: atualiza o projeto"
    echo "ai-commit: não foi possível gerar a mensagem; usando '$msg'." >&2
fi

printf '\n%s\n\n' "$msg"
git commit -m "$msg"
