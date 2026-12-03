FROM node:24.22.3-alpine3.24@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS node

WORKDIR /

# one layer, no apk cache. git is used by setup-e2e-env.sh to fetch the templates
RUN apk upgrade --no-cache --update && \
    apk add --no-cache git linux-headers alpine-sdk python3 make g++ libc6-compat vips-dev fftw-dev \
        libheif ruby-dev

RUN gem install --no-document jekyll bundler

RUN corepack enable && corepack prepare pnpm@9 --activate

# the project is not copied: docker-compose.yml mounts it at /bundler
