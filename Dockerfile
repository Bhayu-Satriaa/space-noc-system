FROM node:24-alpine AS dasar
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM dasar AS paket
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --prefer-offline --fetch-retries=5 --maxsockets=8

# Alat sekali jalan: migrasi, akun awal, dan reset password.
FROM paket AS alat
COPY tsconfig.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts ./scripts
COPY src ./src
RUN npx prisma generate
# Mengunduh mesin migrasi sekarang, supaya server tidak perlu mengunduhnya nanti.
RUN DATABASE_URL=postgresql://x:x@127.0.0.1:1/x npx prisma version
CMD ["sh", "-c", "npx prisma migrate deploy && npm run -s db:seed"]

FROM paket AS bangun
COPY . .
# Kode server dimuat saat build tetapi tidak menyambung ke database, jadi cukup alamat palsu.
RUN NEXT_OUTPUT=standalone DATABASE_URL=postgresql://x:x@127.0.0.1:1/x npm run build

FROM dasar AS web
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 UPLOAD_DIR=/data/uploads
COPY --from=bangun /app/.next/standalone ./
COPY --from=bangun /app/.next/static ./.next/static
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]

# Satu kontainer untuk Easypanel, yang membangun tahap terakhir dan tidak menjalankan "alat".
FROM alat AS easypanel
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 UPLOAD_DIR=/data/uploads
COPY --from=web /app /web
RUN mkdir -p /data/uploads
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/login').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# Volume Easypanel dimiliki root, jadi kepemilikannya diatur sebelum turun ke pengguna node.
CMD ["sh", "-c", "npx prisma migrate deploy && npm run -s db:seed && chown -R node:node /data && cd /web && exec su node -s /bin/sh -c 'exec node server.js'"]
