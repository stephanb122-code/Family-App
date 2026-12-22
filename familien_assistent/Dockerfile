FROM python:3.12-alpine

RUN pip install --no-cache-dir "aiohttp>=3.9,<4"

WORKDIR /app
COPY app.py /app/app.py

CMD [ "python3", "-u", "/app/app.py" ]
