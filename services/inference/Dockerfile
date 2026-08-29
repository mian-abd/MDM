FROM python:3.12-slim-bookworm

ARG OLLAMA_VERSION=0.33.2
ARG OLLAMA_SHA256=9785247dea264d9072f09f6c9c0eb4b8e666892826a3d8388eba3e8fb9ed1db9

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl espeak-ng ffmpeg libsndfile1 zstd \
    && curl --fail --location --silent --show-error "https://github.com/ollama/ollama/releases/download/v${OLLAMA_VERSION}/ollama-linux-amd64.tar.zst" --output /tmp/ollama.tar.zst \
    && echo "${OLLAMA_SHA256}  /tmp/ollama.tar.zst" | sha256sum --check --strict \
    && tar --zstd --extract --file /tmp/ollama.tar.zst --directory /usr \
    && rm /tmp/ollama.tar.zst \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/living-atelier/services/inference
COPY requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --requirement requirements.txt
COPY app.py serve.sh ./
RUN chmod 0555 serve.sh \
    && mkdir -p /opt/living-atelier/models/ollama

ENV PYTHONUNBUFFERED=1 \
    OLLAMA_MODELS=/opt/living-atelier/models/ollama \
    TUTOR_MODEL=hf.co/Qwen/Qwen3-4B-Instruct-2507-GGUF:Q4_K_M \
    VISION_MODEL=qwen3-vl:4b-instruct-q4_K_M \
    ASR_MODEL=small.en \
    TTS_MODEL=hexgrad/Kokoro-82M \
    SAFETY_MODEL=Qwen/Qwen3Guard-Gen-0.6B \
    PRELOAD_AUDIO_MODELS=1 \
    INFERENCE_PROFILE=cpu-32gb

EXPOSE 8080
ENTRYPOINT ["./serve.sh"]
