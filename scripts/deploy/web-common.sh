#!/usr/bin/env bash
# Web-specific pieces used by deploy.sh and update.sh.
# shellcheck disable=SC2034  # variables are read by lib.sh

APP="web"
SERVICE=vg-connect-web
WEB_PORT=${WEB_PORT:-3000}
HEALTH_TIMEOUT=${HEALTH_TIMEOUT:-60}

REQUIRED_ENV=(SITE_URL ADMIN_API_URL INTERNAL_API_KEY)

# The home page must render (it still renders if the admin is unreachable)
health_check() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:$WEB_PORT/en" || true)
  [[ $code == 200 ]]
}

# Warn (don't fail) if the site can't reach the admin's internal API
check_admin_reachable() {
  local url key hdr code
  url=$(env_get ADMIN_API_URL "$SHARED/.env")
  key=$(env_get INTERNAL_API_KEY "$SHARED/.env")
  hdr=$(mktemp)
  chmod 600 "$hdr"
  printf 'Authorization: Bearer %s\n' "$key" >"$hdr"
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H @"$hdr" "${url%/}/api/v1/health" || true)
  rm -f "$hdr"
  case $code in
    200) ok "能连上后台 API（$url）" ;;
    401) warn "后台拒绝了密钥：两边的 INTERNAL_API_KEY 不一致" ;;
    000) warn "连不上后台 $url —— 网站会先显示「暂时无法显示套餐」，后台启动后自动恢复" ;;
    *) warn "后台 API 返回 $code（$url）" ;;
  esac
}
