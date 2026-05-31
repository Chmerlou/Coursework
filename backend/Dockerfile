FROM node:22-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
      openssl \
      ca-certificates \
      postgresql-client \
      wget \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

RUN chmod +x ./docker-entrypoint.sh

EXPOSE 4000

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npm", "start"]
