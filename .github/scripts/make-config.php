<?php
// Dipakai GitHub Actions: menulis config.local.php dari Secrets (aman terhadap tanda kutip).
$o="<?php\n";
foreach(['DB_HOST','DB_NAME','DB_USER','DB_PASS'] as $k) $o.="define('$k',".var_export((string)getenv($k),true).");\n";
$o.="define('ALLOW_INSTALL',".(filter_var(getenv('ALLOW_INSTALL'),FILTER_VALIDATE_BOOLEAN)?'true':'false').");\n";
file_put_contents(__DIR__.'/../../config.local.php',$o);
