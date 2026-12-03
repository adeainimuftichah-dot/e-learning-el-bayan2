/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'admin' | 'guru' | 'santri';

export interface User {
  id: string;
  username: string;
  email: string;
  nama: string;
  role: Role;
  avatarUrl?: string;
  nomorInduk?: string; // NIS for santri, NIP for guru
  kelasId?: string; // For santri
  spesialisasi?: string; // For guru
  kamar?: string; // Asrama santri
  semester?: string; // For santri (e.g., 'Semester 1', 'Semester 2')
  password?: string; // Password akun (untuk demo login per user)
}

export const SEMESTER_LIST = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
] as const;

export interface Kelas {
  id: string;
  nama: string;
  semester: string; // e.g., 'Semester 1' ... 'Semester 8'
  tingkat: 'Ula (Dasar)' | 'Wustho (Menengah)' | 'Ulya (Lanjutan)';
  waliKelas: string;
  kapasitas: number;
  tahunAjaran: string;
  kitabIds?: string[]; // Kitab yang dipelajari pada kelas semester ini
}

export type KitabKategori = 
  | 'Nahwu & Shorof' 
  | 'Fiqih & Ushul Fiqih' 
  | 'Akhlak & Tasawuf' 
  | 'Tarikh & Sirah' 
  | 'Hadits & Mustholah' 
  | 'Al-Qur\'an & Tajwid' 
  | 'Aqidah & Tauhid';

export interface MataPelajaran {
  id: string;
  kode: string;
  namaKitab: string;
  arabTitle: string;
  mushannif: string; // Pengarang kitab
  kategori: KitabKategori;
  tingkat?: 'Ula (Dasar)' | 'Wustho (Menengah)' | 'Ulya (Lanjutan)' | 'Semua Tingkat';
  guruId: string;
  guruNama: string;
  deskripsi: string;
  warnaTema: string;
  jumlahBab: number;
}

export function isGuruForKitab(guru?: User | null, kitab?: MataPelajaran | null): boolean {
  if (!guru || !kitab) return false;
  if (guru.role !== 'guru') return false;
  if (kitab.guruId && guru.id && kitab.guruId === guru.id) return true;
  if (kitab.guruNama && guru.nama) {
    const kName = kitab.guruNama.toLowerCase().replace(/[^a-z0-9]/g, '');
    const gName = guru.nama.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (kName === gName || kName.includes(gName) || gName.includes(kName)) return true;
  }
  if (guru.spesialisasi) {
    const spec = guru.spesialisasi.toLowerCase();
    const kTitle = kitab.namaKitab.toLowerCase();
    if (spec.includes(kTitle) || kTitle.includes(spec)) return true;
    if (kTitle.includes('jurumiyah') && spec.includes('jurumiyah')) return true;
    if (kTitle.includes('safina') && spec.includes('safina')) return true;
    if (kTitle.includes('ta\'lim') && (spec.includes('ta\'lim') || spec.includes('talim'))) return true;
    if (kTitle.includes('arbain') && spec.includes('arbain')) return true;
    if (kTitle.includes('tilawah') && spec.includes('tilawah')) return true;
    if (kTitle.includes('aqidatul') && spec.includes('aqidatul')) return true;
    if (kTitle.includes('duror') && spec.includes('duror')) return true;
    if (kTitle.includes('taqrib') && spec.includes('taqrib')) return true;
    if (kTitle.includes('nurul mubin') && spec.includes('nurul mubin')) return true;
    if (kTitle.includes('fuadi') && (spec.includes('fuadi') || spec.includes('al fuadi'))) return true;
    if (kTitle.includes('attajhizu') && (spec.includes('attajhizu') || spec.includes('tajhiz'))) return true;
    if (kTitle.includes('akhlaq') && (spec.includes('akhlaq') || spec.includes('ahklaq'))) return true;
  }
  return false;
}

export type JenisMateri = 'pdf' | 'video' | 'ringkasan' | 'audio';

export interface Materi {
  id: string;
  judul: string;
  mapelId: string;
  mapelNama: string;
  kelasId: string;
  kelasNama: string;
  semester?: string;
  guruId: string;
  guruNama: string;
  deskripsi: string;
  jenisMateri: JenisMateri;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  videoEmbedUrl?: string;
  arabText?: string;
  terjemah?: string;
  maknaPegon?: string;
  tanggalUnggah: string;
  statusPublikasi: 'publik' | 'draft';
  viewsCount: number;
  lampiranUrl?: string;
}

export interface Tugas {
  id: string;
  judul: string;
  deskripsi: string;
  mapelId: string;
  mapelNama: string;
  kelasId: string;
  kelasNama: string;
  semester?: string;
  guruId: string;
  guruNama: string;
  batasWaktu: string;
  tanggalDibuat: string;
  fileLampiran?: string;
  bobotNilai: number;
  status: 'aktif' | 'berakhir';
  instruksiSetoran?: string;
}

export interface PengumpulanTugas {
  id: string;
  tugasId: string;
  santriId: string;
  santriNama: string;
  santriNis: string;
  kelasNama: string;
  tanggalKumpul: string;
  fileTugas?: string;
  fileNama?: string;
  jawabanTeks: string;
  status: 'menunggu_diperiksa' | 'sudah_dinilai';
  nilai?: number;
  catatanEvaluasi?: string;
  waktuPenilaian?: string;
}

export interface SoalKuis {
  id: string;
  kuisId: string;
  nomor: number;
  pertanyaan: string;
  pertanyaanArab?: string;
  tipeSoal: 'pilihan_ganda' | 'esai';
  pilihan?: {
    a: string;
    b: string;
    c: string;
    d: string;
  };
  kunciJawaban?: 'a' | 'b' | 'c' | 'd';
  bobotPoin: number;
  pembahasan?: string;
}

export interface Kuis {
  id: string;
  judul: string;
  mapelId: string;
  mapelNama: string;
  kelasId: string;
  kelasNama: string;
  guruId: string;
  guruNama: string;
  durasiMenit: number;
  batasSelesai: string;
  totalSoal: number;
  passingScore: number;
  status: 'tersedia' | 'selesai' | 'draft';
  deskripsi: string;
  semester?: string;
  soal: SoalKuis[];
}

export interface JawabanKuisSantri {
  id: string;
  kuisId: string;
  santriId: string;
  santriNama: string;
  tanggalMengerjakan: string;
  nilaiPilihanGanda: number;
  nilaiEsai?: number;
  nilaiAkhir: number;
  isLulus: boolean;
  status: 'selesai' | 'perlu_koreksi_esai';
  jawabanSantri: Record<string, string>; // soalId -> jawaban
  catatanGuru?: string;
}

export interface NilaiSantri {
  id: string;
  santriId: string;
  santriNama: string;
  santriNis: string;
  kelasId?: string;
  kelasNama: string;
  mapelId: string;
  mapelNama: string;
  nilaiTugasRata: number;
  nilaiKuisRata: number;
  nilaiHafalanSetoran: number;
  nilaiUjianAkhir: number;
  nilaiAkhir: number;
  predikat: 'Mumtaz (A)' | 'Jayyid Jiddan (B+)' | 'Jayyid (B)' | 'Maqbul (C)' | 'Rasib (D)';
  catatan: string;
}

export interface JadwalHalaqah {
  id: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Ahad';
  waktu: string; // e.g. "05:30 - 06:45 (Ba'da Subuh)"
  mapelNama: string;
  arabKitab: string;
  guruNama: string;
  guruId?: string;
  kelasId?: string;
  kelasNama: string;
  semester?: string;
  tempat: string; // e.g. "Masjid Jami' Lt. 1"
}

export interface AktivitasLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  aksi: string;
  target: string;
  waktu: string;
}

export interface Notifikasi {
  id: string;
  targetRole: Role | 'all';
  userId?: string;
  judul: string;
  pesan: string;
  waktu: string;
  dibaca: boolean;
  kategori: 'materi' | 'tugas' | 'kuis' | 'nilai' | 'sistem';
  linkTab?: string;
}

/**
 * Resolve the Kelas object belonging to a santri (by kelasId first, then by semester).
 */
export function getSantriKelas(
  santri?: User | null,
  kelasList: Kelas[] = []
): Kelas | undefined {
  if (!santri || santri.role !== 'santri') return undefined;
  if (santri.kelasId) {
    const byId = kelasList.find((k) => k.id === santri.kelasId);
    if (byId) return byId;
  }
  if (santri.semester) {
    const normSem = santri.semester.trim().toLowerCase();
    const bySem = kelasList.find(
      (k) => k.semester && k.semester.trim().toLowerCase() === normSem
    );
    if (bySem) return bySem;
  }
  return undefined;
}

/**
 * Check if a santri is enrolled in the target class/semester of an item.
 * Non-santri roles (admin, guru) always pass this check.
 */
export function isBelongsToSantriClass(
  item: { kelasId?: string; kelasNama?: string; semester?: string },
  user?: User | null,
  kelasList: Kelas[] = []
): boolean {
  if (!user || user.role !== 'santri') return true;
  const santriKelas = getSantriKelas(user, kelasList);
  const santriSemester = (santriKelas?.semester || user.semester || '').trim().toLowerCase();
  const santriKelasId = santriKelas?.id || user.kelasId || '';

  // 1. Check if item.kelasId references an actual Kelas in kelasList
  if (item.kelasId) {
    const matchedKelas = kelasList.find((k) => k.id === item.kelasId);
    if (matchedKelas) {
      if (santriKelasId && matchedKelas.id === santriKelasId) return true;
      if (santriSemester && matchedKelas.semester.trim().toLowerCase() === santriSemester) return true;
      return false;
    }
    // Sometimes kelasId stores a semester label directly (e.g. 'Semester 5')
    if (santriSemester && item.kelasId.trim().toLowerCase() === santriSemester) {
      return true;
    }
  }

  // 2. Check explicit semester field on item
  if (item.semester && santriSemester) {
    return item.semester.trim().toLowerCase() === santriSemester;
  }

  // 3. Fallback: check kelasNama against santri's kelas name or semester
  if (item.kelasNama) {
    const kName = item.kelasNama.trim().toLowerCase();
    if (santriKelas && kName === santriKelas.nama.trim().toLowerCase()) return true;
    if (santriSemester && kName.includes(santriSemester)) return true;
  }

  return false;
}

/**
 * Check if a santri is in the target class for a given Tugas (used by teachers to see who hasn't submitted in that class).
 */
export function isSantriInTugasClass(
  santri: User,
  tugas: { kelasId?: string; kelasNama?: string; semester?: string },
  kelasList: Kelas[] = []
): boolean {
  return isBelongsToSantriClass(tugas, santri, kelasList);
}

/**
 * Check if a MataPelajaran (Kitab) is taught in the santri's current class/semester.
 */
export function isKitabInSantriClass(
  kitab: MataPelajaran,
  user: User | null | undefined,
  kelasList: Kelas[],
  materiList: Materi[] = [],
  tugasList: Tugas[] = [],
  kuisList: Kuis[] = []
): boolean {
  if (!user || user.role !== 'santri') return true;
  const santriKelas = getSantriKelas(user, kelasList);
  if (santriKelas?.kitabIds && santriKelas.kitabIds.includes(kitab.id)) {
    return true;
  }
  const hasClassMateri = materiList.some(
    (m) => m.mapelId === kitab.id && m.statusPublikasi === 'publik' && isBelongsToSantriClass(m, user, kelasList)
  );
  if (hasClassMateri) return true;

  const hasClassTugas = tugasList.some(
    (t) => t.mapelId === kitab.id && isBelongsToSantriClass(t, user, kelasList)
  );
  if (hasClassTugas) return true;

  const hasClassKuis = kuisList.some(
    (k) => k.mapelId === kitab.id && k.status !== 'draft' && isBelongsToSantriClass(k, user, kelasList)
  );
  return hasClassKuis;
}

/**
 * Resolve unique demo password for each user account.
 */
export function getUserDemoPassword(user?: User | null): string {
  if (!user) return '123456';
  if (user.password && user.password.trim()) return user.password.trim();

  const knownById: Record<string, string> = {
    'user-admin-1': 'admin123',
    'user-guru-1': 'ilham123',
    'user-guru-2': 'kuswantoro123',
    'user-guru-3': 'anas123',
    'user-guru-4': 'amri123',
    'user-guru-5': 'dafid123',
    'user-guru-6': 'solehudin123',
    'user-guru-7': 'mudiono123',
    'user-guru-8': 'mausul123',
    'user-santri-1': 'aini123',
    'user-santri-2': 'anafiki123',
    'user-santri-3': 'dewi123',
  };
  if (knownById[user.id]) return knownById[user.id];

  const cleanBase = user.nama
    .replace(/^(Ust\.|Ustadzah|K\.H\.|KH\.)\s*/i, '')
    .trim()
    .split(/\s+/)[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (cleanBase && cleanBase.length >= 2) return `${cleanBase}123`;

  if (user.role === 'admin') return 'admin123';
  if (user.role === 'guru') return 'ustadz123';
  return 'santri123';
}


