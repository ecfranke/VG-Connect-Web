# VG Connect Web

客户前台。完整说明见上一级目录的 `README.md`。

```bash
pnpm install
pnpm dev     # http://localhost:3000（需要后台在运行）
```

## 部署到服务器（Debian 12/13 + 宝塔）

```bash
cp .env.example .env    # 填好
sudo bash scripts/deploy.sh   # 一键部署，最后会打印宝塔反向代理要填的设置
sudo bash scripts/update.sh   # 以后一键更新（失败自动回滚）
```

详细说明见上一级目录的 `README.md`。
