ARG NODE_VERSION=24

# Stage 1: Install application dependencies
FROM node:${NODE_VERSION}-alpine AS builder

RUN apk upgrade --no-cache
RUN npm install -g npm@11.21.3

WORKDIR /usr/src/app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

# Stage 2: Minimal production runtime
FROM alpine:3.24.4 AS runtime

RUN apk upgrade --no-cache && \
    apk add --no-cache libstdc++ libgcc ca-certificates

COPY --from=builder /usr/local/bin/node /usr/local/bin/node

WORKDIR /usr/src/app

COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package.json ./package.json
COPY --from=builder /usr/src/app/src ./src

WORKDIR /usr/src/app/src

EXPOSE 80
CMD ["node", "index.js", "80"]