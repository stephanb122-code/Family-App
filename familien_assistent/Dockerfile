ARG BUILD_FROM
FROM ${BUILD_FROM}

RUN apk add --no-cache python3 py3-aiohttp

WORKDIR /app
COPY app.py /app/app.py

CMD [ "python3", "-u", "/app/app.py" ]
