<?php
if (PHP_SAPI !== 'cli-server' || getenv('APP_ENV') !== 'testing' || !getenv('TINDAHUB_DEMO_RUNTIME')) { http_response_code(404); exit; }
$root=realpath(__DIR__.'/..');
$public=$root.DIRECTORY_SEPARATOR.'public';
$file=realpath($public.parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
if ($file && str_starts_with($file,$public.DIRECTORY_SEPARATOR) && is_file($file)) return false;
require $root.'/vendor/autoload.php';
$app=require $root.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Http\Kernel::class)->bootstrap();
// The application targets MySQL. Supply equivalent date functions only on
// this fixture connection, keeping analytics queries and actual results intact.
$pdo=Illuminate\Support\Facades\DB::connection()->getPdo();
$pdo->sqliteCreateFunction('HOUR',fn($value)=>(int)substr($value,11,2),1);
$pdo->sqliteCreateFunction('DATE_FORMAT',function($value,$format) {
    if($format!=='%Y-%m')throw new RuntimeException('Unsupported demo date format: '.$format);
    return substr($value,0,7);
},2);
$app->make(Illuminate\Foundation\Vite::class)->useHotFile(getenv('TINDAHUB_DEMO_RUNTIME').'/disabled.hot');
$app->handleRequest(Illuminate\Http\Request::capture());
