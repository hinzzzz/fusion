-- Opsional: ubah database lama (Mamdani) menjadi Tsukamoto tanpa install ulang.
-- (Aplikasi juga memigrasi otomatis saat pertama kali dibuka.)
UPDATE fuzzy_sets SET type='left',  a=20, b=45,  c=0, d=0 WHERE criterion_id=5 AND label='Tidak Layak';
UPDATE fuzzy_sets SET type='right', a=40, b=60,  c=0, d=0 WHERE criterion_id=5 AND label='Dipertimbangkan';
UPDATE fuzzy_sets SET type='right', a=55, b=75,  c=0, d=0 WHERE criterion_id=5 AND label='Layak';
UPDATE fuzzy_sets SET type='right', a=75, b=100, c=0, d=0 WHERE criterion_id=5 AND label='Sangat Layak';
REPLACE INTO settings(k,v) VALUES('method','Fuzzy Tsukamoto (MIN, rata-rata terbobot)');
