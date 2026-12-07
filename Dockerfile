FROM dockerregistry.europe.phoenixcontact.com/node:lts

WORKDIR /app

COPY package*.json ./

# Remove --omit=dev so devDependencies (like vite) are installed
RUN npm config set registry http://dockerregistry.europe.phoenixcontact.com/repository/pxc-private-npm-reference/ && \
    npm install --legacy-peer-deps

COPY . .

EXPOSE 81

# Pass --host 0.0.0.0 and --port 81 to Vite so Traefik/Kubernetes can reach it

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "81"]

