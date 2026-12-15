
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY index.html vite.config.js ./
COPY src ./src

# Backend URL is injected during the Vite build.
ARG VITE_SECURED_BACKEND_URL=http://localhost:5004
ARG VITE_BROWSER_CLIENT_ID
ENV VITE_SECURED_BACKEND_URL=${VITE_SECURED_BACKEND_URL}
ENV VITE_BROWSER_CLIENT_ID=${VITE_BROWSER_CLIENT_ID}

RUN npm run build

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
