FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DATA_DIR=/app/data REFERENCE_DIR=/app/reference
WORKDIR /app
COPY apps/api/requirements.txt ./requirements.txt
RUN apt-get update && apt-get install --no-install-recommends -y espeak-ng && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir -r requirements.txt && useradd --create-home metrosathi
RUN python -c "from faster_whisper import download_model; download_model('small', output_dir='/app/models/small'); download_model('medium', output_dir='/app/models/medium')"
ARG INSTALL_LARGE_MODEL=false
RUN if [ "$INSTALL_LARGE_MODEL" = "true" ]; then python -c "from faster_whisper import download_model; download_model('large-v3-turbo', output_dir='/app/models/large-v3-turbo')"; fi
RUN mkdir -p /app/piper-voices \
    && python -m piper.download_voices --data-dir /app/piper-voices en_US-kristin-medium hi_IN-priyamvada-medium mr_IN-google-medium
RUN mkdir -p /app/piper-voices/model-cards \
    && python -c "from urllib.request import urlretrieve; base='https://huggingface.co/rhasspy/piper-voices/resolve/main/'; cards={'en_US-kristin-medium':'en/en_US/kristin/medium/MODEL_CARD','hi_IN-priyamvada-medium':'hi/hi_IN/priyamvada/medium/MODEL_CARD','mr_IN-google-medium':'mr/mr_IN/google/medium/MODEL_CARD'}; [urlretrieve(base+path,'/app/piper-voices/model-cards/'+name+'.txt') for name,path in cards.items()]"
ENV WHISPER_MODEL_DIR=/app/models PIPER_VOICE_DIR=/app/piper-voices
COPY apps/api/app ./app
COPY data ./data
COPY Metro_orange_line.pdf Metro_Aqua_Line.pdf ./reference/
USER metrosathi
EXPOSE 8000
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000"]
