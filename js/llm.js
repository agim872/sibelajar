// Adaptor LLM: memanggil Gemini API dari browser. Ganti isi fungsi aiSekali() jika memakai penyedia lain.
const MODEL_BAWAAN = 'gemini-flash-lite-latest'; // salin nama model terbaru dari ai.google.dev jika ditolak
const getKey = () => { try { return sessionStorage.getItem('sib_key') || ''; } catch (e) { return ''; } };
const getModel = () => { try { return localStorage.getItem('sib_model') || MODEL_BAWAAN; } catch (e) { return MODEL_BAWAAN; } };

// gambar bersifat opsional: { mime, data } dengan data berupa Base64
async function aiSekali(prompt, gambar) {
  const key = getKey();
  if (!key) throw { code: 'no_key' };
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(getModel()) + ':generateContent';
  const isi = [{ text: prompt }];
  if (gambar) isi.push({ inline_data: { mime_type: gambar.mime, data: gambar.data } });
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts: isi }], generationConfig: { temperature: 0.3 } })
  });
  if (!r.ok) {
    const code = r.status === 429 ? 'rate_limited' : (r.status === 500 || r.status === 503) ? 'busy' : r.status === 404 ? 'bad_model' : (r.status === 400 || r.status === 401 || r.status === 403) ? 'bad_key' : 'error';
    throw { code, status: r.status };
  }
  const d = await r.json();
  const bagian = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts;
  const teks = bagian ? bagian.map(p => p.text || '').join('') : '';
  if (!teks) throw { code: 'empty' };
  return teks;
}

// Mencoba ulang otomatis (maksimal 3 kali) jika server Google sedang sibuk (kode 500 atau 503)
async function ai(prompt, gambar) {
  for (let i = 0; ; i++) {
    try { return await aiSekali(prompt, gambar); }
    catch (e) { if (e.code !== 'busy' || i >= 2) throw e; await new Promise(res => setTimeout(res, 2000 * (i + 1))); }
  }
}

const PESAN = {
  busy: 'Server AI sedang sibuk. Coba lagi sebentar lagi.',
  no_key: 'Masukkan API key di tab Pengaturan terlebih dahulu.',
  bad_key: 'API key ditolak. Periksa kembali key di tab Pengaturan.',
  bad_model: 'Nama model tidak ditemukan. Perbarui nama model di tab Pengaturan.',
  rate_limited: 'Batas penggunaan gratis tercapai. Tunggu sebentar lalu coba lagi.',
  empty: 'AI tidak mengembalikan jawaban. Coba kirim ulang.'
};
const errMsg = e => PESAN[e.code] || 'Layanan AI sedang gagal. Periksa koneksi, lalu coba lagi.';
const jparse = t => { try { return JSON.parse(t.replace(/```json|```/g, '').trim()); } catch (e) { return null; } };

function initPengaturan() {
  $('#akey').value = getKey();
  $('#amodel').value = getModel();
  $('#asave').onclick = () => {
    try {
      sessionStorage.setItem('sib_key', $('#akey').value.trim());
      localStorage.setItem('sib_model', $('#amodel').value.trim() || MODEL_BAWAAN);
      $('#amsg').textContent = 'Tersimpan. Key hanya berlaku sampai tab ini ditutup.';
    } catch (e) { $('#amsg').textContent = 'Browser menolak penyimpanan. Nonaktifkan mode privat lalu coba lagi.'; }
  };
}
