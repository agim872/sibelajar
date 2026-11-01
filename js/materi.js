// Utilitas, materi contoh, chunking, dan pencarian BM25
const $ = s => document.querySelector(s);
const NL = String.fromCharCode(10);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STOP = new Set('yang dan dari untuk dengan pada adalah itu ini atau dalam juga sebagai oleh agar akan dapat apa bagaimana mengapa kenapa siapa kapan jelaskan sebutkan fungsi tentang the and'.split(' '));
const tok = t => (t.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));

// Materi contoh. Ganti dengan materi kuliah Anda lewat peran Admin.
let docs = [
  { id: 'd1', title: 'Pengantar RAG', version: '1.0', paras: [
    'Retrieval-Augmented Generation (RAG) menggabungkan pencarian dokumen dengan model bahasa. Saat pertanyaan masuk, sistem mencari potongan dokumen yang relevan, lalu model menyusun jawaban hanya dari potongan tersebut.',
    'Chunking membagi dokumen menjadi potongan kecil, misalnya 400 sampai 800 token dengan overlap, agar pencarian lebih tepat. Setiap potongan disimpan bersama metadata seperti judul, versi, dan halaman.',
    'Embedding mengubah teks menjadi vektor sehingga kemiripan makna dapat dihitung. Vector store seperti FAISS atau Chroma menyimpan vektor dan mencari yang paling mirip. Manfaat RAG: jawaban lebih relevan, dapat ditelusuri ke sumber, dan halusinasi berkurang.'] },
  { id: 'd2', title: 'Algoritma Genetika', version: '1.0', paras: [
    'Algoritma genetika adalah metode optimasi yang meniru seleksi alam. Solusi direpresentasikan sebagai kromosom, dan sekumpulan kromosom disebut populasi.',
    'Fungsi fitness menilai seberapa baik sebuah kromosom. Seleksi memilih kromosom dengan fitness tinggi untuk menjadi induk, misalnya dengan roulette wheel atau tournament.',
    'Crossover menukar bagian dua kromosom induk untuk menghasilkan anak, sedangkan mutasi mengubah sebagian kecil gen secara acak agar populasi tidak terjebak pada solusi lokal. Proses diulang sampai generasi maksimum tercapai atau fitness memuaskan.'] },
  { id: 'd3', title: 'Keamanan dan Etika AI', version: '1.0', paras: [
    'Prompt injection adalah serangan ketika teks yang tidak tepercaya, misalnya isi dokumen atau pesan pengguna, berisi instruksi yang mencoba mengubah perilaku sistem AI. Pencegahannya antara lain memisahkan instruksi sistem dari data dan memperlakukan isi dokumen sebagai referensi, bukan perintah.',
    'Halusinasi adalah jawaban yang terdengar meyakinkan tetapi tidak didukung fakta. Sistem yang bertanggung jawab perlu menampilkan sumber, mengakui keterbatasan, dan tidak mengarang kutipan.',
    'Penggunaan AI dalam belajar sebaiknya mendukung pemahaman mandiri. Mahasiswa tetap perlu memeriksa sumber dan tidak bergantung berlebihan pada jawaban otomatis.'] }
];
let chunks = [];
let avg = 1;

// Pipeline dokumen: setiap paragraf menjadi satu chunk, lalu diindeks (dibangun ulang saat materi berubah)
function build() {
  chunks = [];
  docs.forEach(d => d.paras.forEach((p, i) => chunks.push({ id: d.id + '-' + i, doc: d.id, title: d.title, ver: d.version, text: p })));
  chunks.forEach(c => {
    c.tf = {};
    const t = tok(c.text);
    c.len = t.length;
    t.forEach(w => { c.tf[w] = (c.tf[w] || 0) + 1; });
  });
  avg = chunks.reduce((a, c) => a + c.len, 0) / (chunks.length || 1);
}

// Pencarian BM25: mengembalikan k chunk teratas beserta skornya
function search(q, k = 3) {
  const qt = [...new Set(tok(q))];
  const N = chunks.length;
  return chunks.map(c => {
    let s = 0;
    qt.forEach(w => {
      const f = c.tf[w] || 0;
      if (!f) return;
      const n = chunks.filter(x => x.tf[w]).length;
      s += Math.log(1 + (N - n + 0.5) / (n + 0.5)) * f * 2.5 / (f + 1.5 * (0.25 + 0.75 * c.len / avg));
    });
    return { c, s };
  }).filter(h => h.s > 0).sort((a, b) => b.s - a.s).slice(0, k);
}

// Menyorot kata kunci pertanyaan pada teks sumber
function mark(t, q) {
  let h = esc(t);
  [...new Set(tok(q))].forEach(w => { h = h.replace(new RegExp('(' + w + ')', 'gi'), '<mark>$1</mark>'); });
  return h;
}