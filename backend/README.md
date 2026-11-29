# PHP/MySQL backend

## Requirements

- PHP 8.0 or newer with PDO MySQL enabled
- MySQL 8.0 or MariaDB 10.5 or newer
- Apache or Nginx configured to execute PHP

## Setup

1. Import `database/schema.sql` in phpMyAdmin or run:

   ```sh
   mysql -u root -p < database/schema.sql
   ```

2. Configure these environment variables on the PHP server:

   ```text
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_NAME=takoyaki_db
   DB_USER=root
   DB_PASSWORD=your_password
   ALLOWED_ORIGIN=https://your-frontend.example
   ```

   For local XAMPP/WAMP development, the defaults are database `takoyaki_db`,
   user `root`, and an empty password.

3. Publish `backend/api/orders.php` as `/api/orders.php`. Keep
   `backend/config/database.php` outside the public web root when your host
   allows it.

4. If the frontend and PHP API use different domains, define the API URL
   before loading `public/js/script.js`:

   ```html
   <script>
     window.TAKOYAKI_API_URL = 'https://api.example.com/api/orders.php';
   </script>
   ```

The API accepts `POST` JSON requests, validates all menu prices on the server,
and saves each order and its items in one database transaction.
