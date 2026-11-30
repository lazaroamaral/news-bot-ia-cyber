# Backend Dockerfile
FROM node:20-alpine

WORKDIR /app

# Instalar dependências do sistema para native modules
RUN apk add --no-cache python3 make g++ sqlite-libs

# Copiar package files
COPY package*.json ./
COPY prisma ./prisma/

# Instalar dependências
RUN npm ci

# Gerar Prisma Client
RUN npx prisma generate

# Copiar código fonte
COPY . .

# Expor porta
EXPOSE 3001

# Comando padrão (sobrescrito no docker-compose para dev)
CMD ["npm", "start"]