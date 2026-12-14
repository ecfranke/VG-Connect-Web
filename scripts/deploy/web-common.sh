#!/usr/bin/env bash
# Web-specific pieces used by deploy.sh and update.sh.
# shellcheck disable=SC2034  # variables are read by lib.sh

APP="web"
SERVICE=vg-connect-web
DEFAULT_PORT=3000
DEFAULT_HOST=127.0.0.1
HEALTH_TIMEOUT=${HEALTH_TIMEOUT:-60}

REQUIRED_ENV=(SITE_URL ADMIN_API_URL INTERNAL_API_KEY)

# The home page must render (it still renders if the admin is unreachable)
health_check() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://$CHECK_HOST:$APP_PORT/en" || true)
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

# Visitors should only reach the site through 宝塔 Nginx
check_web_exposure() {
  case $APP_HOST in
    127.0.0.1 | localhost | ::1) ;;
    *) warn "HOST=$APP_HOST：前台监听在对外地址，访客可能绕过宝塔直接连 $APP_PORT 端口。除非确实需要，请改回 HOST=127.0.0.1" ;;
  esac
  # Same server: the admin pings this site after every save
  local admin_env=/opt/vg-connect/admin/shared/.env pub
  if [[ -f $admin_env ]]; then
    pub=$(env_get PUBLIC_SITE_URL "$admin_env")
    if [[ $pub =~ ^https?://(localhost|127\.0\.0\.1)(:([0-9]+))? ]]; then
      local p=${BASH_REMATCH[3]:-80}
      if [[ $p != "$APP_PORT" ]]; then
        warn "后台 .env 的 PUBLIC_SITE_URL=$pub 端口不是前台的 $APP_PORT：后台保存后前台要等 60 秒才更新。"
        warn "请改成 PUBLIC_SITE_URL=http://127.0.0.1:$APP_PORT，然后重启后台：systemctl restart vg-connect-admin"
      fi
    fi
  fi
  if port_changed; then
    warn "端口从 $PREVIOUS_PORT 改成了 $APP_PORT：请在宝塔「反向代理」里把目标 URL 改成 http://127.0.0.1:$APP_PORT"
    warn "同一台机器部署时，后台 .env 里的 PUBLIC_SITE_URL 也要改成 :$APP_PORT"
  fi
}
