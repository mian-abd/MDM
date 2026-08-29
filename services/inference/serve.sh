#!/usr/bin/env bash
set -euo pipefail

export OLLAMA_HOST="0.0.0.0:11434"
export OLLAMA_MODELS="${OLLAMA_MODELS:-/opt/living-atelier/models/ollama}"
ollama serve >/tmp/living-atelier-ollama.log 2>&1 &

for attempt in $(seq 1 30); do
  if curl --fail --silent http://127.0.0.1:11434/api/tags >/dev/null; then
    break
  fi
  sleep 1
done

ollama pull "${TUTOR_MODEL:-hf.co/Qwen/Qwen3-4B-Instruct-2507-GGUF:Q4_K_M}"
ollama pull "${VISION_MODEL:-qwen3-vl:4b-instruct-q4_K_M}"
exec uvicorn app:app --host 0.0.0.0 --port 8080 --no-access-log --workers 1
