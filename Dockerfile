# pack in one image. The binary is built inside with the released echoc; vendor/ (epm install),
# the generated .nexus/ and .carbon/ and the embedded UI (scripts/web.sh) have to be in the context.
# echoc stays in the runtime image: pack reads every package's module.eco with `echoc -p manifest`,
# which only parses. The echoc release has to understand sourceless #[requires:] (the version
# epm's repository support shipped with), or packages that use them fail to import.

FROM debian:bookworm-slim AS build
# the newest release unless a version (0.17.0) is given
ARG ECHO_VERSION=latest
ARG TARGETARCH
RUN apt-get update \
    && apt-get install -y --no-install-recommends clang libcurl4-openssl-dev ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
RUN set -eu; \
    case "$TARGETARCH" in arm64) arch=arm64 ;; *) arch=x86_64 ;; esac; \
    release="download/v${ECHO_VERSION}"; \
    [ "$ECHO_VERSION" = latest ] && release=latest/download; \
    mkdir /opt/echo; \
    curl -fsSL "https://github.com/echolang/echo/releases/${release}/echo-linux-${arch}.tar.gz" | tar -xz -C /opt/echo
WORKDIR /src
COPY . .
# .nexus/ and .carbon/ come generated with the context, so the build needs no hooks
RUN /opt/echo/echoc build --release --no-hooks

FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends libcurl4 tar gzip ca-certificates curl tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --no-create-home --shell /usr/sbin/nologin pack
COPY --from=build /opt/echo /opt/echo
COPY --from=build /src/ecobuild/pack /usr/local/bin/pack
ENV PORT=8080 \
    NEXUS_MODE=prod \
    PACK_ECHOC=/opt/echo/echoc \
    TMPDIR=/tmp
USER 10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD curl -fs "http://127.0.0.1:${PORT}/api/health" || exit 1
# migrations run on every start: an advisory lock keeps two copies from running them twice
ENTRYPOINT ["/bin/sh", "-c", "pack migrate && NEXUS_LISTEN=0.0.0.0:${PORT} exec pack serve"]
