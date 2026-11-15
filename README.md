# Viagens

Site de viagens com página inicial, catálogo, página de detalhe do tour e suporte a português, inglês, espanhol e francês.

## Commit com mensagem escrita por IA

O repositório já vem com o comando `git ac`. Ele:

1. adiciona todas as alterações;
2. envia o diff para o OpenCode;
3. usa a resposta como mensagem de commit;
4. se a IA falhar, faz o commit com uma mensagem simples para não travar.

### Pelo terminal do VS Code

```bash
git ac          # commit com mensagem gerada por IA
git push        # envia para o GitHub
```

### Pelo VS Code, sem digitar nada

- `Ctrl+Shift+B` executa a tarefa padrão **Commit com IA e enviar**.
- Ou use `Ctrl+Shift+P` → **Tasks: Run Task** e escolha:
  - **Commit com IA e enviar**
  - **Commit com IA (sem enviar)**
  - **Enviar para o GitHub**

### Pela interface normal do VS Code

O VS Code está configurado para enviar automaticamente depois de um commit feito pela aba **Source Control**. Nesse caso a mensagem é escrita por você; para a mensagem automática, use `git ac` ou a tarefa acima.

## Configuração

- O modelo usado é `opencode/big-pickle`.
- Para trocar o modelo:

```bash
AI_COMMIT_MODEL=provedor/modelo git ac
```

- O script fica em `tools/ai-commit.sh`.
- O repositório remoto é `https://github.com/Wendelljca/viagens`.
