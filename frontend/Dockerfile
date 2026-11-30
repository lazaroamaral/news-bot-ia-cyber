# Frontend Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copiar package files
COPY package*.json ./

# Instalar dependências
RUN npm ci

# Copiar código fonte
COPY . .

# Expor porta
EXPOSE 5173

# Comando padrão (sobrescrito no docker-compose para dev)
CMD ["npm", "run", "dev", "--", "--host"]