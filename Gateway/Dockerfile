FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

# Copy prisma folder before copying the rest of the code
COPY prisma ./prisma/

# Generate Prisma client
RUN npx prisma generate

COPY . .

EXPOSE 3000
# Push database schema and start the application
CMD npx prisma db push && npm start