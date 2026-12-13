#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# VG Connect Web — 一键部署（Debian 12/13）
#
#   cp .env.example .env    # 填好
#   sudo bash scripts/deploy.sh
#
# 会做：安装 Node 22/pnpm → 建 vgconnect 系统用户 → 复制代码和 .env 到
# /opt/vg-connect/web → 安装依赖、构建 → 安装并启动 systemd 服务（只监听
# 127.0.0.1）→ 打印宝塔面板里要填的反向代理设置（脚本不改动宝塔）。
# 可以重复运行（相当于用当前文件夹里的代码重新部署一次）。
#
# 选项：
#   -y, --yes        不提问，全部用默认值（适合自动化）
#   --skip-proxy     不打印宝塔设置、不改 TRUST_PROXY（例如你用 Cloudflare Tunnel）
# 环境变量（配合 -y 使用）：
#   VG_DOMAIN=vgconnect.ca   网站域名
# ─────────────────────────────────────────────────────────────────────────────

# shellcheck source-path=SCRIPTDIR
SRC_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
# shellcheck source=deploy/web-common.sh
source "$SRC_DIR/scripts/deploy/web-common.sh"
# shellcheck source=deploy/lib.sh
source "$SRC_DIR/scripts/deploy/lib.sh"

SKIP_PROXY=0
for arg in "$@"; do
  case $arg in
    -y | --yes) ASSUME_YES=1 ;;
    --skip-proxy) SKIP_PROXY=1 ;;
    -h | --help)
      awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"
      exit 0
      ;;
    *) die "未知选项：$arg（用 --help 查看）" ;;
  esac
done

is_bt_panel() { [[ -d /www/server/panel ]] || command -v bt >/dev/null 2>&1; }

# 宝塔 manages its own Nginx; we only print what to enter in the panel.
bt_proxy_instructions() {
  step "对外访问（宝塔 Nginx 反向代理）"
  if ! is_bt_panel; then
    warn "没有检测到宝塔面板（/www/server/panel）。下面的设置在装好宝塔后填写。"
  fi
  local domain
  domain=${VG_DOMAIN:-$(ask "网站域名，例如 vgconnect.ca（只用于下面的提示）" "")}
  domain=$(tr '[:upper:]' '[:lower:]' <<<"${domain// /}")
  domain=${domain#https://}
  domain=${domain#http://}
  domain=${domain%/}
  local show=${domain:-你的域名}

  # Nginx appends the real visitor IP to X-Forwarded-For → let the app trust it
  if [[ $(env_get TRUST_PROXY "$SHARED/.env") != true ]]; then
    env_set TRUST_PROXY true "$SHARED/.env"
    ok "已在 .env 里设置 TRUST_PROXY=true（让限速拿到访客真实 IP）"
  fi
  if [[ -n $domain ]]; then
    local site
    site=$(env_get SITE_URL "$SHARED/.env")
    if [[ $site != "https://$domain" ]] && confirm "把 .env 里的 SITE_URL 从 $site 改成 https://$domain 吗？" y; then
      env_set SITE_URL "https://$domain" "$SHARED/.env"
      ok "SITE_URL=https://$domain"
    fi
  fi

  cat <<MSG

  ${C_B}请在宝塔面板里完成以下设置（脚本不会改动宝塔）：${C_0}

  1. 网站 → 添加站点
       域名：$show 和 www.$show
       PHP 版本选「纯静态」，不需要数据库和 FTP
  2. 站点设置 → SSL → Let's Encrypt → 申请，然后打开「强制 HTTPS」
  3. 站点设置 → 反向代理 → 添加反向代理
       代理名称：vg-connect
       目标 URL：http://127.0.0.1:$APP_PORT
       发送域名：\$host   （宝塔会自动填成 localhost，请手动改成 \$host）
  4. 确认路由器把 80 / 443 端口转发到这台服务器，DNS 已指向这里。
     端口 $APP_PORT 只在本机监听，不需要在宝塔「安全」里放行。

  参考配置：$SRC_DIR/deploy/bt-nginx-proxy.conf
MSG
}

main() {
  require_root "$@"
  require_debian
  check_source_dir
  take_lock

  step "准备系统环境"
  apt_install curl ca-certificates tar
  ensure_node
  ensure_user

  step "配置"
  install_env
  validate_env "$SHARED/.env" "${REQUIRED_ENV[@]}"
  load_ports
  check_web_exposure
  check_admin_reachable

  release_flow

  if [[ $SKIP_PROXY == 1 ]]; then
    warn "已按 --skip-proxy 跳过。用 Cloudflare Tunnel 时把 .env 的 TRUST_PROXY 设为 cloudflare。"
  else
    bt_proxy_instructions
    # TRUST_PROXY may have just changed → restart so the app picks it up
    systemctl restart "$SERVICE"
    wait_healthy || die "改完 .env 后网站没有正常启动：journalctl -u $SERVICE -n 50"
  fi

  step "完成"
  ok "网站地址：$(env_get SITE_URL "$SHARED/.env")（完成宝塔设置后可访问）"
  info "查看日志：journalctl -u $SERVICE -f"
  info "以后更新：cd $SRC_DIR && sudo bash scripts/update.sh"
}

main "$@"
