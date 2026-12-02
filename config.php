<?php
/* Konfigurasi database. Urutan prioritas: config.local.php > variabel environment > default XAMPP.
   Nama database default: fuzion. Salin config.local.php.example -> config.local.php untuk mengubah. */
if(is_file(__DIR__.'/config.local.php')) require __DIR__.'/config.local.php';
$__e=function(string $k,string $d){ $v=getenv($k); return ($v===false||$v==='')?$d:$v; };
defined('DB_HOST')||define('DB_HOST',$__e('DB_HOST','localhost'));
defined('DB_NAME')||define('DB_NAME',$__e('DB_NAME','fuzion'));
defined('DB_USER')||define('DB_USER',$__e('DB_USER','root'));
defined('DB_PASS')||define('DB_PASS',$__e('DB_PASS',''));
$__host=strtolower((string)($_SERVER['HTTP_HOST']??$_SERVER['SERVER_NAME']??''));
$__host=preg_replace('/:\d+$/','',$__host);
$__isLocal=in_array($__host,['localhost','127.0.0.1','::1','[::1]'],true);
defined('ALLOW_INSTALL')||define('ALLOW_INSTALL',filter_var($__e('ALLOW_INSTALL',$__isLocal?'true':'false'),FILTER_VALIDATE_BOOLEAN));
