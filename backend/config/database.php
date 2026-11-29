<?php

declare(strict_types=1);

function database(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $databaseUrl = getenv('DATABASE_URL');

    if ($databaseUrl) {
        // Railway database URL
        $url = parse_url($databaseUrl);

        if ($url === false || !isset($url['host'], $url['path'])) {
            throw new RuntimeException('Invalid database URL.');
        }

        $host = $url['host'];
        $port = $url['port'] ?? 3306;
        $name = ltrim($url['path'], '/');
        $user = rawurldecode($url['user'] ?? '');
        $password = rawurldecode($url['pass'] ?? '');
    } elseif (getenv('MYSQLHOST')) {
        // Railway individual MySQL variables
        $host = getenv('MYSQLHOST');
        $port = getenv('MYSQLPORT') ?: '3306';
        $name = getenv('MYSQLDATABASE') ?: 'railway';
        $user = getenv('MYSQLUSER');
        $password = getenv('MYSQLPASSWORD');
    } elseif (getenv('RAILWAY_ENVIRONMENT')) {
        throw new RuntimeException('Railway database configuration is missing.');
    } else {
        // Local XAMPP database
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $port = getenv('DB_PORT') ?: '3306';
        $name = getenv('DB_NAME') ?: 'takoyaki_db';
        $user = getenv('DB_USER') ?: 'root';
        $password = getenv('DB_PASSWORD') ?: '';
    }

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";

    $pdo = new PDO($dsn, $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}
