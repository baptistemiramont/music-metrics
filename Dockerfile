# The images of the server and of the web client, for development and for
# production, built from the root of the repository with --target:
#   server, web            production, what deploy.yml builds
#   server-dev, web-dev    development, with the sources that compose.dev.yaml
#                          mounts reloaded
# The stages that install and build start from the base stage, which installs
# pnpm and reads the manifests of the workspace. Those of production start
# from a bare Node image, which only receives the build.
# The tools installed with npm name their major version, for a new one to come
# with a commit. Dependabot does not follow them.

FROM node:26-alpine AS base

WORKDIR /app

# The major version .github/workflows/checks.yml installs: another one may
# read the lockfile differently.
RUN npm install -g pnpm@10

COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY apps/dev/package.json apps/dev/tsconfig.json apps/dev/
COPY apps/contract/package.json apps/contract/tsconfig.json apps/contract/


FROM base AS server-deps

COPY apps/server/package.json apps/server/tsconfig.json apps/server/rsbuild.config.ts apps/server/
RUN CI=true pnpm install --frozen-lockfile


FROM server-deps AS server-dev

RUN npm install -g nodemon@3

COPY apps/server/scripts apps/server/scripts
COPY apps/contract/src apps/contract/src
COPY apps/server/src apps/server/src

ENTRYPOINT [ "sh", "/app/apps/server/scripts/run/run_dev.sh" ]


FROM server-deps AS server-build

COPY apps/contract/src apps/contract/src
COPY apps/server/src apps/server/src

WORKDIR /app/apps/server

RUN pnpm typecheck
RUN pnpm build


# The build holds the dependencies it uses: no node_modules.
FROM node:26-alpine AS server

ENV NODE_ENV=production

WORKDIR /app

COPY apps/server/scripts apps/server/scripts
COPY --from=server-build /app/apps/server/build apps/server/build

ENTRYPOINT [ "sh", "/app/apps/server/scripts/run/run.sh" ]


FROM base AS web-deps

COPY apps/client/package.json apps/client/tsconfig.json apps/client/rsbuild.config.ts apps/client/
RUN CI=true pnpm install --frozen-lockfile


FROM web-deps AS web-dev

COPY apps/client/scripts apps/client/scripts
COPY apps/client/public apps/client/public
COPY apps/client/landing apps/client/landing
COPY apps/contract/src apps/contract/src
COPY apps/client/src apps/client/src

# variables.sh then writes the API endpoint into public/, which the
# development server serves.
ENV NODE_ENV=development

ENTRYPOINT [ "sh", "/app/apps/client/scripts/run/run_dev.sh" ]


FROM web-deps AS web-build

COPY apps/client/public apps/client/public
COPY apps/client/landing apps/client/landing
COPY apps/contract/src apps/contract/src
COPY apps/client/src apps/client/src

WORKDIR /app/apps/client

RUN pnpm typecheck
RUN pnpm build


FROM node:26-alpine AS web

WORKDIR /app

RUN npm install -g serve@14

COPY apps/client/scripts apps/client/scripts
COPY --from=web-build /app/apps/client/build apps/client/build

ENTRYPOINT [ "sh", "/app/apps/client/scripts/run/run.sh" ]
