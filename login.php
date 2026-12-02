<?php
require_once __DIR__.'/bootstrap.php'; $err='';
require_db_ready(); $db=Db::pdo();
if($_SERVER['REQUEST_METHOD']==='POST'){
  if(!csrf_ok($_POST['csrf']??null)) $err='Sesi tidak valid.';
  else{ $s=$db->prepare('SELECT * FROM users WHERE username=?'); $s->execute([trim($_POST['username']??'')]); $u=$s->fetch();
    if($u && password_verify($_POST['password']??'',$u['password_hash'])){ session_regenerate_id(true); $_SESSION['uid']=$u['id']; $_SESSION['name']=$u['full_name']; header('Location: index.php'); exit; }
    $err='Username atau password salah.'; }
}
?><!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#091d36"><meta name="color-scheme" content="light dark"><title>FUZION · Login</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="assets/css/app.css"></head>
<body class="login"><form method="post" class="panel loginbox"><h1 class="brand">FUZION</h1><p class="muted">Lab Assistant Selection Engine</p>
<?php if($err): ?><p class="err"><?= e($err) ?></p><?php endif; ?>
<input type="hidden" name="csrf" value="<?= csrf_token() ?>"><label>Username<input name="username" required autofocus></label>
<label>Password<input type="password" name="password" required></label><button class="btn">Masuk</button></form></body></html>
