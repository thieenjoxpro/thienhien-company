# Bản chạy trên VPS của Thiện Hiền (hướng dẫn: docs/DEPLOY.md). Build từ thư mục gốc repo.
# Hai image từ một file: target "web" là trang khách, target "admin" là trang quản lý.
FROM node:24-slim AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/catalogue/package.json apps/catalogue/
COPY apps/admin/package.json apps/admin/
COPY packages/shared/package.json packages/shared/
# --ignore-scripts: bỏ "prepare" (lefthook cần git), các gói dùng binary dựng sẵn nên không cần script
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS source
COPY . .
ENV CATALOGUE_SERVER=1 NEXT_TELEMETRY_DISABLED=1

FROM source AS build-web
# NEXT_PUBLIC_SITE_URL được ghi cứng vào bản build (canonical, sitemap, JSON-LD)
ARG NEXT_PUBLIC_SITE_URL=http://localhost
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN pnpm --filter catalogue build

FROM source AS build-admin
RUN pnpm --filter admin build

FROM node:24-slim AS run
WORKDIR /app
ENV NODE_ENV=production CATALOGUE_SERVER=1 NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 PORT=3000 UPLOAD_DIR=/data/uploads
# Thư mục ảnh tải lên, hai container dùng chung một volume: volume gắn vào đây thừa hưởng quyền của user node
RUN mkdir -p /data/uploads && chown -R node:node /data
EXPOSE 3000

FROM run AS admin
# Chromium headless chụp phiếu bán hàng thành PDF, PNG (apps/admin/src/lib/server/sales/render.ts). Cài đúng bản khớp
# playwright-core trong package.json kèm thư viện hệ thống; thêm font Noto làm font dự phòng có dấu tiếng Việt
# (chữ chính Be Vietnam Pro do chính Next phục vụ nên phiếu không phụ thuộc font của máy).
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN npx -y playwright-core@1.65.0 install --with-deps chromium-headless-shell \
    && apt-get update && apt-get install -y --no-install-recommends fonts-noto-core \
    && rm -rf /var/lib/apt/lists/* /root/.npm
COPY --from=build-admin --chown=node:node /app/apps/admin/.next/standalone ./
COPY --from=build-admin --chown=node:node /app/apps/admin/.next/static ./apps/admin/.next/static
# Ảnh sản phẩm đi kèm trang khách, để trang quản lý hiện được
COPY --from=source --chown=node:node /app/apps/catalogue/public ./apps/catalogue/public
USER node
CMD ["node", "apps/admin/server.js"]

FROM run AS web
COPY --from=build-web --chown=node:node /app/apps/catalogue/.next/standalone ./
COPY --from=build-web --chown=node:node /app/apps/catalogue/.next/static ./apps/catalogue/.next/static
COPY --from=build-web --chown=node:node /app/apps/catalogue/public ./apps/catalogue/public
USER node
CMD ["node", "apps/catalogue/server.js"]
