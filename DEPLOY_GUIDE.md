# Sahara Motors ERP — Production Deployment Guide

This package is pre-configured for **zero-data clean production startup** (only the Super Admin `admin` user and database schema are present).

---

## 1. Pre-Deployment Checklist
1. **Update `backend/.env`** (use `backend/.env.production.example` as your template):
   - Set `APP_ENV=production`
   - Set `APP_DEBUG=false`
   - Set `APP_URL=https://your-domain.com`
   - Set your production MySQL credentials (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`)
2. **Database Setup**:
   ```bash
   cd backend
   composer install --no-dev --optimize-autoloader
   php artisan key:generate
   php artisan migrate --force
   ```
   > Create your initial Super Admin user or restore your clean `users` row before going live, and **change the default `admin` password immediately** after first login.
3. **Laravel Optimization & Permissions**:
   ```bash
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   php artisan storage:link
   ```
   On Linux/VPS, ensure writable permissions on `backend/storage` and `backend/bootstrap/cache`:
   ```bash
   chmod -R 775 backend/storage backend/bootstrap/cache
   ```

---

## 2. Deployment Options

### Option A: Shared Hosting / cPanel (Apache)
- Upload the project folder to `public_html/` (or your subdomain document root).
- The included root `.htaccess` automatically:
  - Routes `/api/*` requests to `backend/public/index.php`
  - Serves `login.html` as the default landing page
  - Blocks public HTTP access to `backend/.env`, `backend/database/`, `tools/`, and `docs/`
- `assets/js/erp-api.js` automatically detects standard HTTP/HTTPS domains and calls `${window.location.origin}/api`.

### Option B: Cloud VPS (Ubuntu / Nginx + PHP-FPM + MySQL)
- Place the project at `/var/www/sahara-erp`.
- Use `deploy/nginx.conf.example` as your Nginx site config and enable HTTPS via Certbot (`certbot --nginx -d erp.yourdomain.com`).

### Option C: Office Local Wi-Fi / LAN Server (Windows)
- Double-click `START_ERP_LAN.bat` in the project root.
- Staff on the same Wi-Fi connect to `http://<HOST_IP>:5503/login.html`.

---

## 3. Post-Deployment Verification
1. Open `https://your-domain.com/api/health` -> should return `{"status":"ok","app":"Sahara Motors ERP API","currency":"BHD"}`.
2. Open `https://your-domain.com/login.html` and sign in as Super Admin.
3. Verify Stealth Vault (`123456` default PIN — change `erp_vault_pin` or Super Admin password in User Management).
