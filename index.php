<?php require_once __DIR__.'/bootstrap.php'; require_db_ready(); if(empty($_SESSION['uid'])){ header('Location: login.php'); exit; } ?>
<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#091d36"><meta name="color-scheme" content="light dark"><title>FUZION · Lab Assistant Selection Engine</title>
<meta name="csrf" content="<?= csrf_token() ?>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/app.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js" onerror="this.onerror=null;document.write('<script src=&quot;https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js&quot;><\/script>')"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" onerror="this.onerror=null;document.write('<script src=&quot;https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js&quot;><\/script>')"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script><script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js"></script>
<script src="https://unpkg.com/lucide@0.263.1/dist/umd/lucide.min.js" onerror="this.onerror=null;document.write('<script src=&quot;https://cdn.jsdelivr.net/npm/lucide@0.263.1/dist/umd/lucide.min.js&quot;><\/script>')"></script></head>
<body><div class="app" id="app">
<aside class="side" id="side"><div class="logo"><i data-lucide="brain-circuit"></i><div class="wm"><b>FUZION</b><small>Lab Assistant Selection Engine</small></div></div>
<nav id="nav"><?php foreach([['dashboard','layout-dashboard','Dashboard','Command Center'],['pool','users','Candidate Pool',''],['play','sliders-horizontal','Fuzzy Playground','5 tahap hitung'],['rules','workflow','Rule Studio',''],['rank','trophy','Ranking Arena',''],['report','file-text','Decision Report',''],['settings','settings','Settings','']] as [$h,$i,$t,$s]): ?>
<a href="#<?= $h ?>" data-page="<?= $h ?>"><i data-lucide="<?= $i ?>"></i><span><b><?= $t ?></b><?php if($s): ?><small><?= $s ?></small><?php endif; ?></span></a><?php endforeach; ?></nav>
<div class="sidefoot"><div class="stat"><i class="dot"></i>Database <em id="st-db">checking…</em></div><div class="stat"><i class="dot"></i>Fuzzy engine <em id="st-en">checking…</em></div>
<div class="prof"><span class="av"><?= e(strtoupper(substr($_SESSION['name'],0,1))) ?></span><span><?= e($_SESSION['name']) ?></span><a href="logout.php" title="Logout"><i data-lucide="log-out"></i></a></div>
<button class="ghost" id="collapse"><i data-lucide="chevrons-left"></i></button></div></aside>
<div class="main"><header class="top"><button class="ghost burger" id="burger"><i data-lucide="menu"></i></button>
<div class="search" style="position:relative"><i data-lucide="search"></i><input id="q" placeholder="Cari kandidat…" autocomplete="off"><kbd>Ctrl K</kbd><div id="sr" class="panel" hidden></div></div>
<div class="topr"><div class="bellw"><button class="ghost" id="bell" title="Notifikasi"><i data-lucide="bell"></i><b id="bc" hidden>0</b></button><div id="np" class="panel" hidden></div></div><span class="online"><i class="dot pulse"></i>SYSTEM ONLINE</span><time id="clock"></time><span class="av"><?= e(strtoupper(substr($_SESSION['name'],0,1))) ?></span></div></header>
<main id="view"></main></div></div><div id="toasts"></div>
<script>window.CSRF=document.querySelector('meta[name=csrf]').content;</script><script src="assets/js/app.js"></script></body></html>
