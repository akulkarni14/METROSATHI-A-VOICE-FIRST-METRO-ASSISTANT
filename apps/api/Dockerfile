FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DATA_DIR=/app/data REFERENCE_DIR=/app/reference
WORKDIR /app
COPY apps/api/requirements.txt ./requirements.txt
RUN apt-get update && apt-get install --no-install-recommends -y espeak-ng && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir -r requirements.txt && useradd --create-home metrosathi
RUN python -c "from faster_whisper import download_model; download_model('small', output_dir='/app/models/small')"
ENV WHISPER_MODEL=/app/models/small
COPY apps/api/app ./app
COPY data ./data
COPY Metro_orange_line.pdf Metro_Aqua_Line.pdf ./reference/
USER metrosathi
EXPOSE 8000
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000"]
