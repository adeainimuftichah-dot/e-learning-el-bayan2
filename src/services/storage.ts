/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  User,
  Kelas,
  MataPelajaran,
  Materi,
  Tugas,
  PengumpulanTugas,
  Kuis,
  JawabanKuisSantri,
  NilaiSantri,
  JadwalHalaqah,
  AktivitasLog,
  Notifikasi,
  getSantriKelas,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_KELAS,
  INITIAL_KITAB,
  INITIAL_MATERI,
  INITIAL_TUGAS,
  INITIAL_PENGUMPULAN,
  INITIAL_KUIS,
  INITIAL_JAWABAN_KUIS,
  INITIAL_NILAI,
  INITIAL_JADWAL,
  INITIAL_AKTIVITAS,
  INITIAL_NOTIFIKASI,
  MYSQL_DATABASE_SCHEMA_SQL,
} from '../data/initialData';

const STORAGE_KEYS = {
  CURRENT_USER: 'pesantren_current_user',
  USERS: 'pesantren_users',
  KELAS: 'pesantren_kelas',
  KITAB: 'pesantren_kitab',
  MATERI: 'pesantren_materi',
  TUGAS: 'pesantren_tugas',
  PENGUMPULAN: 'pesantren_pengumpulan',
  KUIS: 'pesantren_kuis',
  JAWABAN_KUIS: 'pesantren_jawaban_kuis',
  NILAI: 'pesantren_nilai',
  JADWAL: 'pesantren_jadwal',
  AKTIVITAS: 'pesantren_aktivitas',
  NOTIFIKASI: 'pesantren_notifikasi',
};

function getStoredItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item) {
      localStorage.setItem(key, JSON.stringify(defaultValue));
      return defaultValue;
    }
    return JSON.parse(item) as T;
  } catch (error) {
    console.error(`Error reading ${key} from localStorage:`, error);
    return defaultValue;
  }
}

function setStoredItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing ${key} to localStorage:`, error);
  }
}

export class PesantrenDB {
  // Current logged in user
  static getCurrentUser(): User | null {
    const cur = getStoredItem<User | null>(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
    if (!cur) return null;
    if (cur.role === 'santri' && (!cur.kelasId || !cur.semester)) {
      const users = this.getUsers();
      const matched = users.find((u) => u.id === cur.id);
      if (matched) {
        this.setCurrentUser(matched);
        return matched;
      }
    }
    return cur;
  }

  static setCurrentUser(user: User | null): void {
    setStoredItem(STORAGE_KEYS.CURRENT_USER, user);
  }

  // Users
  static getUsers(): User[] {
    const list = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const rawKelas = getStoredItem<Kelas[]>(STORAGE_KEYS.KELAS, INITIAL_KELAS);
    const effectiveKelas = rawKelas.map((k) => {
      const initK = INITIAL_KELAS.find((ik) => ik.id === k.id);
      return {
        ...k,
        semester: k.semester || initK?.semester || 'Semester 1',
      };
    });

    let hasUpdated = false;
    const migrated = list.map((u) => {
      let item = { ...u };
      const initU = INITIAL_USERS.find((iu) => iu.id === u.id);

      if (initU) {
        if (!item.password && initU.password) {
          hasUpdated = true;
          item.password = initU.password;
        }
        if (
          (item.username === 'ustadz' || item.username === 'usttadz' || item.username === 'santri') &&
          initU.username !== item.username
        ) {
          hasUpdated = true;
          item.username = initU.username;
        }
      }

      if (item.role !== 'santri') return item;
      const targetSemester = item.semester || initU?.semester || 'Semester 1';
      let matchedKelas =
        (item.kelasId ? effectiveKelas.find((k) => k.id === item.kelasId) : undefined) ||
        effectiveKelas.find((k) => k.semester.toLowerCase() === targetSemester.toLowerCase());
      if (!matchedKelas && initU?.kelasId) {
        matchedKelas = INITIAL_KELAS.find((k) => k.id === initU.kelasId);
      }

      const nextKelasId = matchedKelas?.id || item.kelasId || initU?.kelasId;
      const nextSemester = matchedKelas?.semester || item.semester || initU?.semester || 'Semester 1';
      if (item.kelasId !== nextKelasId || item.semester !== nextSemester) {
        hasUpdated = true;
        return {
          ...item,
          kelasId: nextKelasId,
          semester: nextSemester,
        };
      }
      return item;
    });

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.USERS, migrated);
      return migrated;
    }
    return list;
  }

  static saveUser(user: User): void {
    const users = this.getUsers();
    const existingIndex = users.findIndex((u) => u.id === user.id);
    const oldUser = existingIndex >= 0 ? users[existingIndex] : null;

    if (existingIndex >= 0) {
      users[existingIndex] = user;
    } else {
      users.push(user);
    }
    setStoredItem(STORAGE_KEYS.USERS, users);

    // If currentUser is this user, update currentUser storage as well
    const cur = this.getCurrentUser();
    if (cur && cur.id === user.id) {
      this.setCurrentUser(user);
    }

    // If teacher name is saved/updated, automatically cascade to Kitab, Materi, Tugas, Kuis, Jadwal, and Kelas
    if (user.role === 'guru') {
      // 1. Kitab
      const kitabList = getStoredItem<MataPelajaran[]>(STORAGE_KEYS.KITAB, INITIAL_KITAB);
      let kitabUpdated = false;
      const updatedKitab = kitabList.map((k) => {
        if (k.guruId === user.id || (oldUser && k.guruNama === oldUser.nama)) {
          kitabUpdated = true;
          return { ...k, guruId: user.id, guruNama: user.nama };
        }
        return k;
      });
      if (kitabUpdated) {
        setStoredItem(STORAGE_KEYS.KITAB, updatedKitab);
      }

      // 2. Materi
      const materiList = getStoredItem<Materi[]>(STORAGE_KEYS.MATERI, INITIAL_MATERI);
      let materiUpdated = false;
      const updatedMateri = materiList.map((m) => {
        if (m.guruId === user.id || (oldUser && m.guruNama === oldUser.nama)) {
          materiUpdated = true;
          return { ...m, guruId: user.id, guruNama: user.nama };
        }
        return m;
      });
      if (materiUpdated) {
        setStoredItem(STORAGE_KEYS.MATERI, updatedMateri);
      }

      // 3. Tugas
      const tugasList = getStoredItem<Tugas[]>(STORAGE_KEYS.TUGAS, INITIAL_TUGAS);
      let tugasUpdated = false;
      const updatedTugas = tugasList.map((t) => {
        if (t.guruId === user.id || (oldUser && t.guruNama === oldUser.nama)) {
          tugasUpdated = true;
          return { ...t, guruId: user.id, guruNama: user.nama };
        }
        return t;
      });
      if (tugasUpdated) {
        setStoredItem(STORAGE_KEYS.TUGAS, updatedTugas);
      }

      // 4. Kuis
      const kuisList = getStoredItem<Kuis[]>(STORAGE_KEYS.KUIS, INITIAL_KUIS);
      let kuisUpdated = false;
      const updatedKuis = kuisList.map((k) => {
        if (k.guruId === user.id || (oldUser && k.guruNama === oldUser.nama)) {
          kuisUpdated = true;
          return { ...k, guruId: user.id, guruNama: user.nama };
        }
        return k;
      });
      if (kuisUpdated) {
        setStoredItem(STORAGE_KEYS.KUIS, updatedKuis);
      }

      // 5. Jadwal & Kelas
      if (oldUser) {
        const jadwalList = getStoredItem<JadwalHalaqah[]>(STORAGE_KEYS.JADWAL, INITIAL_JADWAL);
        let jadwalUpdated = false;
        const updatedJadwal = jadwalList.map((j) => {
          if (
            j.guruNama === oldUser.nama ||
            (oldUser.nama && j.guruNama.includes(oldUser.nama.split(',')[0].trim())) ||
            (oldUser.id && j.guruId === oldUser.id)
          ) {
            jadwalUpdated = true;
            return { ...j, guruNama: user.nama, guruId: user.id };
          }
          return j;
        });
        if (jadwalUpdated) {
          setStoredItem(STORAGE_KEYS.JADWAL, updatedJadwal);
        }

        const kelasList = getStoredItem<Kelas[]>(STORAGE_KEYS.KELAS, INITIAL_KELAS);
        let kelasUpdated = false;
        const updatedKelas = kelasList.map((kls) => {
          if (
            kls.waliKelas === oldUser.nama ||
            (oldUser.nama && kls.waliKelas.includes(oldUser.nama.split(',')[0].trim()))
          ) {
            kelasUpdated = true;
            return { ...kls, waliKelas: user.nama };
          }
          return kls;
        });
        if (kelasUpdated) {
          setStoredItem(STORAGE_KEYS.KELAS, updatedKelas);
        }
      }

      this.logActivity({
        id: `act-${Date.now()}`,
        userId: user.id,
        userName: user.nama,
        userRole: user.role,
        aksi: 'Memperbarui profil ustadz',
        target: `Nama ustadz diperbarui menjadi ${user.nama}`,
        waktu: new Date().toISOString().replace('T', ' ').substring(0, 16),
      });
    }
  }

  static deleteUser(id: string): void {
    const users = this.getUsers().filter((u) => u.id !== id);
    setStoredItem(STORAGE_KEYS.USERS, users);
    const cur = this.getCurrentUser();
    if (cur && cur.id === id) {
      this.setCurrentUser(null);
    }
  }

  // Classes
  static getKelas(): Kelas[] {
    const list = getStoredItem<Kelas[]>(STORAGE_KEYS.KELAS, INITIAL_KELAS);
    const users = this.getUsers();
    const guruUsers = users.filter((u) => u.role === 'guru');
    const isLegacySchema = list.some((k) => !k.semester || k.nama.startsWith('Tingkat '));
    let hasUpdated = false;

    let migrated = list.map((k) => {
      let item = { ...k };
      const initK = INITIAL_KELAS.find((ik) => ik.id === k.id);

      if (initK && (!item.semester || item.nama.startsWith('Tingkat '))) {
        hasUpdated = true;
        item = {
          ...item,
          nama: initK.nama,
          semester: initK.semester,
          tingkat: initK.tingkat,
          kitabIds: item.kitabIds && item.kitabIds.length > 0 ? item.kitabIds : initK.kitabIds,
        };
      } else {
        if (!item.semester) {
          hasUpdated = true;
          item.semester = initK?.semester || 'Semester 1';
        }
        if (!item.kitabIds && initK?.kitabIds) {
          hasUpdated = true;
          item.kitabIds = initK.kitabIds;
        }
      }

      const matchedGuru = guruUsers.find(
        (g) =>
          g.nama === item.waliKelas ||
          (g.nama && item.waliKelas && (item.waliKelas.includes(g.nama) || g.nama.includes(item.waliKelas)))
      );
      if (matchedGuru && item.waliKelas !== matchedGuru.nama) {
        hasUpdated = true;
        item.waliKelas = matchedGuru.nama;
      }
      return item;
    });

    if (isLegacySchema) {
      for (const initK of INITIAL_KELAS) {
        if (!migrated.some((k) => k.id === initK.id)) {
          migrated.push(initK);
          hasUpdated = true;
        }
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.KELAS, migrated);
      return migrated;
    }
    return list;
  }

  static saveKelas(kelas: Kelas): void {
    const list = this.getKelas();
    const idx = list.findIndex((k) => k.id === kelas.id);
    if (idx >= 0) list[idx] = kelas;
    else list.push(kelas);
    setStoredItem(STORAGE_KEYS.KELAS, list);
  }

  static deleteKelas(id: string): void {
    const list = this.getKelas().filter((k) => k.id !== id);
    setStoredItem(STORAGE_KEYS.KELAS, list);
  }

  // Mata Pelajaran (Kitab)
  static getKitab(): MataPelajaran[] {
    const list = getStoredItem<MataPelajaran[]>(STORAGE_KEYS.KITAB, INITIAL_KITAB);
    const users = this.getUsers();
    const guruUsers = users.filter((u) => u.role === 'guru');
    let hasUpdated = false;
    const migrated = list.map((k) => {
      const initKitab = INITIAL_KITAB.find((ik) => ik.id === k.id);

      // 1. Check if any active teacher has this kitab in their spesialisasi
      const teacherBySpesialisasi = guruUsers.find((g) => {
        if (!g.spesialisasi) return false;
        const spec = g.spesialisasi.toLowerCase();
        const kTitle = k.namaKitab.toLowerCase();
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
        if (kTitle.includes('fuadi') && spec.includes('fuadi')) return true;
        if (kTitle.includes('akhlaq') && spec.includes('akhlaq')) return true;
        return false;
      });

      // 2. Or check if teacher matches by ID or Name
      const matchedTeacher =
        teacherBySpesialisasi ||
        guruUsers.find((g) => g.id === k.guruId) ||
        guruUsers.find((g) => g.nama && k.guruNama && g.nama.toLowerCase().replace(/[^a-z]/g, '') === k.guruNama.toLowerCase().replace(/[^a-z]/g, '')) ||
        guruUsers.find((g) => g.id === initKitab?.guruId);

      const targetGuruId = matchedTeacher?.id || k.guruId || initKitab?.guruId || '';
      const expectedGuruNama = matchedTeacher?.nama || k.guruNama || initKitab?.guruNama || '';

      let item = { ...k };
      if (k.id === 'kitab-10' && (k.namaKitab === 'Duror' || !k.namaKitab.includes('Durorul Bahiyah'))) {
        hasUpdated = true;
        item = {
          ...item,
          namaKitab: 'Durorul Bahiyah',
          arabTitle: 'الدرر البهية في المسائل الفقهية',
          mushannif: 'Al-Imam Muhammad bin Ali Asy-Syaukani',
          kategori: 'Fiqih & Ushul Fiqih' as const,
          deskripsi: 'Kitab matan fiqih ringkas nan padat yang merangkum dalil-dalil hukum ibadah thaharah, shalat, zakat, puasa, dan muamalah berlandaskan Al-Qur\'an dan As-Sunnah ash-Shahihah.',
          warnaTema: 'amber',
          jumlahBab: 22,
        };
      }
      if (item.guruId !== targetGuruId || item.guruNama !== expectedGuruNama) {
        hasUpdated = true;
        item = {
          ...item,
          guruId: targetGuruId,
          guruNama: expectedGuruNama,
        };
      }
      return item;
    });
    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.KITAB, migrated);
      return migrated;
    }
    return list;
  }

  static saveKitab(kitab: MataPelajaran): void {
    const list = this.getKitab();
    const idx = list.findIndex((k) => k.id === kitab.id);
    if (idx >= 0) list[idx] = kitab;
    else list.push(kitab);
    setStoredItem(STORAGE_KEYS.KITAB, list);
  }

  static deleteKitab(id: string): void {
    const list = this.getKitab().filter((k) => k.id !== id);
    setStoredItem(STORAGE_KEYS.KITAB, list);
  }

  // Materi
  static getMateri(): Materi[] {
    const list = getStoredItem<Materi[]>(STORAGE_KEYS.MATERI, INITIAL_MATERI);
    const users = this.getUsers();
    const kelasList = this.getKelas();
    const guruUsers = users.filter((u) => u.role === 'guru');
    let hasUpdated = false;
    let migrated = list.map((m) => {
      let item = { ...m };
      const initM = INITIAL_MATERI.find((im) => im.id === m.id);

      if (item.mapelId === 'kitab-10' && item.mapelNama === 'Duror') {
        hasUpdated = true;
        item.mapelNama = 'Durorul Bahiyah';
      }

      if (initM && (!item.semester || item.kelasNama?.startsWith('Tingkat '))) {
        hasUpdated = true;
        item.kelasId = initM.kelasId;
        item.kelasNama = initM.kelasNama;
        item.semester = initM.semester;
      } else if (!item.semester) {
        const matchedKelas = kelasList.find((k) => k.id === item.kelasId);
        if (matchedKelas) {
          hasUpdated = true;
          item.semester = matchedKelas.semester;
          item.kelasNama = matchedKelas.nama;
        }
      }

      const matchedGuru = guruUsers.find((g) => g.id === item.guruId);
      if (matchedGuru && item.guruNama !== matchedGuru.nama) {
        hasUpdated = true;
        item.guruNama = matchedGuru.nama;
      }
      return item;
    });

    for (const initM of INITIAL_MATERI) {
      if (!migrated.some((m) => m.id === initM.id)) {
        migrated.push(initM);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.MATERI, migrated);
      return migrated;
    }
    return list;
  }

  static saveMateri(materi: Materi): void {
    const list = this.getMateri();
    const idx = list.findIndex((m) => m.id === materi.id);
    if (idx >= 0) {
      list[idx] = materi;
    } else {
      list.unshift(materi); // Add to top
    }
    setStoredItem(STORAGE_KEYS.MATERI, list);

    // Record activity
    const currentUser = this.getCurrentUser();
    if (currentUser) {
      this.logActivity({
        id: `act-${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.nama,
        userRole: currentUser.role,
        aksi: idx >= 0 ? 'Memperbarui materi' : 'Mengunggah materi baru',
        target: `${materi.judul} (${materi.mapelNama})`,
        waktu: new Date().toISOString().replace('T', ' ').substring(0, 16),
      });
    }
  }

  static deleteMateri(id: string): void {
    const list = this.getMateri().filter((m) => m.id !== id);
    setStoredItem(STORAGE_KEYS.MATERI, list);
  }

  static incrementMateriViews(id: string): void {
    const list = this.getMateri();
    const idx = list.findIndex((m) => m.id === id);
    if (idx >= 0) {
      list[idx].viewsCount = (list[idx].viewsCount || 0) + 1;
      setStoredItem(STORAGE_KEYS.MATERI, list);
    }
  }

  // Tugas
  static getTugas(): Tugas[] {
    const list = getStoredItem<Tugas[]>(STORAGE_KEYS.TUGAS, INITIAL_TUGAS);
    const users = this.getUsers();
    const kelasList = this.getKelas();
    const guruUsers = users.filter((u) => u.role === 'guru');
    const kitabList = this.getKitab();
    let hasUpdated = false;

    let migrated = list.map((t) => {
      let item = { ...t };
      const initT = INITIAL_TUGAS.find((it) => it.id === t.id);

      if (initT && (!item.semester || item.kelasNama?.startsWith('Tingkat '))) {
        hasUpdated = true;
        item.kelasId = initT.kelasId;
        item.kelasNama = initT.kelasNama;
        item.semester = initT.semester;
      } else if (!item.semester) {
        const matchedKelas = kelasList.find((k) => k.id === item.kelasId);
        if (matchedKelas) {
          hasUpdated = true;
          item.semester = matchedKelas.semester;
          item.kelasNama = matchedKelas.nama;
        }
      }

      // 1. Sync with kitab's official pengampu
      const matchedKitab = kitabList.find((k) => k.id === item.mapelId || k.namaKitab.toLowerCase() === (item.mapelNama || '').toLowerCase());
      if (matchedKitab) {
        if (item.guruId !== matchedKitab.guruId || item.guruNama !== matchedKitab.guruNama || item.mapelNama !== matchedKitab.namaKitab) {
          hasUpdated = true;
          item = {
            ...item,
            guruId: matchedKitab.guruId,
            guruNama: matchedKitab.guruNama,
            mapelNama: matchedKitab.namaKitab,
          };
        }
      } else {
        const matchedGuru = guruUsers.find((g) => g.id === item.guruId);
        if (matchedGuru && item.guruNama !== matchedGuru.nama) {
          hasUpdated = true;
          item = { ...item, guruNama: matchedGuru.nama };
        }
      }
      return item;
    });

    for (const initT of INITIAL_TUGAS) {
      if (!migrated.some((t) => t.id === initT.id)) {
        migrated.push(initT);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.TUGAS, migrated);
      return migrated;
    }
    return list;
  }

  static saveTugas(tugas: Tugas): void {
    const list = this.getTugas();
    const idx = list.findIndex((t) => t.id === tugas.id);
    if (idx >= 0) list[idx] = tugas;
    else list.unshift(tugas);
    setStoredItem(STORAGE_KEYS.TUGAS, list);

    // Notify santri
    this.addNotification({
      id: `notif-${Date.now()}`,
      targetRole: 'santri',
      judul: `Tugas Baru: ${tugas.judul}`,
      pesan: `Tugas baru untuk mata pelajaran ${tugas.mapelNama} telah ditambahkan oleh ${tugas.guruNama}.`,
      waktu: 'Baru saja',
      dibaca: false,
      kategori: 'tugas',
      linkTab: 'tugas',
    });
  }

  static deleteTugas(id: string): void {
    const list = this.getTugas().filter((t) => t.id !== id);
    setStoredItem(STORAGE_KEYS.TUGAS, list);
  }

  // Pengumpulan Tugas
  static getPengumpulan(): PengumpulanTugas[] {
    const list = getStoredItem<PengumpulanTugas[]>(STORAGE_KEYS.PENGUMPULAN, INITIAL_PENGUMPULAN);
    const users = this.getUsers();
    const kelasList = this.getKelas();
    const santriUsers = users.filter((u) => u.role === 'santri');
    let hasUpdated = false;

    let migrated = list.map((p) => {
      const initP = INITIAL_PENGUMPULAN.find((ip) => ip.id === p.id);

      // Migrate legacy kumpul-3 (Ana fiki Sem 7 moved from tgs-1 to tgs-10)
      if (p.id === 'kumpul-3' && initP && p.tugasId !== initP.tugasId) {
        hasUpdated = true;
        return { ...initP };
      }

      // 1. Resolve and sanitize student names & class against registered santri
      const matched = santriUsers.find((s) => s.id === p.santriId);
      if (matched) {
        const santriKelas = getSantriKelas(matched, kelasList);
        const expectedKelasNama = santriKelas?.nama || matched.semester || p.kelasNama;
        if (
          p.santriNama !== matched.nama ||
          (matched.nomorInduk && p.santriNis !== matched.nomorInduk) ||
          (p.kelasNama.startsWith('Tingkat ') && p.kelasNama !== expectedKelasNama)
        ) {
          hasUpdated = true;
          p = {
            ...p,
            santriNama: matched.nama,
            santriNis: matched.nomorInduk || p.santriNis,
            kelasNama: expectedKelasNama,
          };
        }
      } else {
        // Fallback mapping for any old placeholder names
        if (p.santriNama === 'Zaid bin Tsabit' || p.santriNama?.includes('Zaid')) {
          const s1 = santriUsers[0];
          if (s1) {
            hasUpdated = true;
            p = {
              ...p,
              santriId: s1.id,
              santriNama: s1.nama,
              santriNis: s1.nomorInduk || 'NIS-20240101',
            };
          }
        } else if (p.santriNama === 'Abdullah Azzam' || p.santriNama?.includes('Azzam')) {
          const s2 = santriUsers[1] || santriUsers[0];
          if (s2) {
            hasUpdated = true;
            p = {
              ...p,
              santriId: s2.id,
              santriNama: s2.nama,
              santriNis: s2.nomorInduk || 'NIS-20240102',
            };
          }
        }
      }

      if (initP && p.catatanEvaluasi !== initP.catatanEvaluasi) {
        hasUpdated = true;
        p = { ...p, catatanEvaluasi: initP.catatanEvaluasi };
      }
      return p;
    });

    for (const initP of INITIAL_PENGUMPULAN) {
      if (!migrated.some((p) => p.id === initP.id)) {
        migrated.push(initP);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.PENGUMPULAN, migrated);
      return migrated;
    }
    return list;
  }

  static savePengumpulan(submission: PengumpulanTugas): void {
    const list = this.getPengumpulan();
    const idx = list.findIndex((p) => p.id === submission.id);
    if (idx >= 0) {
      list[idx] = submission;
    } else {
      list.unshift(submission);
    }
    setStoredItem(STORAGE_KEYS.PENGUMPULAN, list);

    // If it was submitted by santri
    if (submission.status === 'menunggu_diperiksa') {
      this.addNotification({
        id: `notif-${Date.now()}`,
        targetRole: 'guru',
        judul: `Tugas Dikumpulkan: ${submission.santriNama}`,
        pesan: `Santri ${submission.santriNama} (${submission.santriNis}) telah mengumpulkan tugas yang menunggu pemeriksaan.`,
        waktu: 'Baru saja',
        dibaca: false,
        kategori: 'tugas',
        linkTab: 'tugas',
      });
    } else if (submission.status === 'sudah_dinilai') {
      this.addNotification({
        id: `notif-${Date.now()}`,
        targetRole: 'santri',
        userId: submission.santriId,
        judul: `Nilai Tugas Keluar`,
        pesan: `Tugas Anda telah dinilai: ${submission.nilai}/100. Evaluasi: ${submission.catatanEvaluasi || 'Alhamdulillah'}`,
        waktu: 'Baru saja',
        dibaca: false,
        kategori: 'nilai',
        linkTab: 'tugas',
      });
    }
  }

  // Kuis
  static getKuis(): Kuis[] {
    const list = getStoredItem<Kuis[]>(STORAGE_KEYS.KUIS, INITIAL_KUIS);
    const users = this.getUsers();
    const kelasList = this.getKelas();
    const guruUsers = users.filter((u) => u.role === 'guru');
    const kitabList = this.getKitab();
    let hasUpdated = false;

    let migrated = list.map((k) => {
      let item = { ...k };
      const initK = INITIAL_KUIS.find((ik) => ik.id === k.id);

      if (initK && (!item.semester || item.kelasNama?.startsWith('Tingkat '))) {
        hasUpdated = true;
        item.kelasId = initK.kelasId;
        item.kelasNama = initK.kelasNama;
        item.semester = initK.semester;
      } else if (!item.semester || item.kelasId === item.semester) {
        const matchedKelas = kelasList.find(
          (kl) => kl.id === item.kelasId || kl.semester.toLowerCase() === (item.semester || item.kelasId || '').toLowerCase()
        );
        if (matchedKelas) {
          hasUpdated = true;
          item.kelasId = matchedKelas.id;
          item.kelasNama = matchedKelas.nama;
          item.semester = matchedKelas.semester;
        }
      }

      // 1. Strictly align quiz pengampu with the official kitab definition
      const matchedKitab = kitabList.find(
        (ktb) => ktb.id === item.mapelId || ktb.namaKitab.toLowerCase() === (item.mapelNama || '').toLowerCase()
      );
      if (matchedKitab) {
        if (item.guruId !== matchedKitab.guruId || item.guruNama !== matchedKitab.guruNama || item.mapelNama !== matchedKitab.namaKitab) {
          hasUpdated = true;
          item = {
            ...item,
            mapelId: matchedKitab.id,
            mapelNama: matchedKitab.namaKitab,
            guruId: matchedKitab.guruId,
            guruNama: matchedKitab.guruNama,
          };
        }
      } else {
        const matchedGuru = guruUsers.find((g) => g.id === item.guruId);
        if (matchedGuru && item.guruNama !== matchedGuru.nama) {
          hasUpdated = true;
          item = { ...item, guruNama: matchedGuru.nama };
        }
      }
      return item;
    });

    for (const initK of INITIAL_KUIS) {
      if (!migrated.some((k) => k.id === initK.id)) {
        migrated.push(initK);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.KUIS, migrated);
      return migrated;
    }
    return list;
  }

  static saveKuis(kuis: Kuis): void {
    const list = this.getKuis();
    const idx = list.findIndex((k) => k.id === kuis.id);
    if (idx >= 0) list[idx] = kuis;
    else list.unshift(kuis);
    setStoredItem(STORAGE_KEYS.KUIS, list);
  }

  static deleteKuis(id: string): void {
    const list = this.getKuis().filter((k) => k.id !== id);
    setStoredItem(STORAGE_KEYS.KUIS, list);
  }

  // Jawaban Kuis Santri
  static getJawabanKuis(): JawabanKuisSantri[] {
    const list = getStoredItem<JawabanKuisSantri[]>(STORAGE_KEYS.JAWABAN_KUIS, INITIAL_JAWABAN_KUIS);
    const users = this.getUsers();
    const santriUsers = users.filter((u) => u.role === 'santri');
    let hasUpdated = false;

    let migrated = list.map((j) => {
      const matched = santriUsers.find((s) => s.id === j.santriId);
      if (matched && j.santriNama !== matched.nama) {
        hasUpdated = true;
        j = { ...j, santriNama: matched.nama };
      } else if (j.santriNama === 'Zaid bin Tsabit' || j.santriNama?.includes('Zaid')) {
        const s1 = santriUsers[0];
        if (s1) {
          hasUpdated = true;
          j = { ...j, santriId: s1.id, santriNama: s1.nama };
        }
      }
      const initJ = INITIAL_JAWABAN_KUIS.find((ij) => ij.id === j.id);
      if (initJ && j.catatanGuru !== initJ.catatanGuru) {
        hasUpdated = true;
        j = { ...j, catatanGuru: initJ.catatanGuru };
      }
      return j;
    });

    for (const initJ of INITIAL_JAWABAN_KUIS) {
      if (!migrated.some((j) => j.id === initJ.id)) {
        migrated.push(initJ);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.JAWABAN_KUIS, migrated);
      return migrated;
    }
    return list;
  }

  static saveJawabanKuis(jwb: JawabanKuisSantri): void {
    const list = this.getJawabanKuis();
    const idx = list.findIndex((j) => j.id === jwb.id);
    if (idx >= 0) list[idx] = jwb;
    else list.unshift(jwb);
    setStoredItem(STORAGE_KEYS.JAWABAN_KUIS, list);
  }

  // Nilai
  static getNilai(): NilaiSantri[] {
    const isInitial = !localStorage.getItem(STORAGE_KEYS.NILAI);
    const list = getStoredItem<NilaiSantri[]>(STORAGE_KEYS.NILAI, INITIAL_NILAI);
    const users = this.getUsers();
    const kelasList = this.getKelas();
    const santriUsers = users.filter((u) => u.role === 'santri');
    const kitabList = getStoredItem<MataPelajaran[]>(STORAGE_KEYS.KITAB, INITIAL_KITAB);
    let hasUpdated = false;

    // 1. Sync names, NIS, and kelas from active santri users
    let result = list.map((n) => {
      const matched = santriUsers.find((s) => s.id === n.santriId);
      if (matched) {
        const santriKelas = getSantriKelas(matched, kelasList);
        const expectedKelasId = santriKelas?.id || matched.kelasId || n.kelasId;
        const expectedKelasNama = santriKelas?.nama || matched.semester || n.kelasNama;
        if (
          n.santriNama !== matched.nama ||
          (matched.nomorInduk && n.santriNis !== matched.nomorInduk) ||
          n.kelasId !== expectedKelasId ||
          n.kelasNama !== expectedKelasNama
        ) {
          hasUpdated = true;
          return {
            ...n,
            santriNama: matched.nama,
            santriNis: matched.nomorInduk || n.santriNis,
            kelasId: expectedKelasId,
            kelasNama: expectedKelasNama,
          };
        }
      }
      return n;
    });

    // 2. Only on very first app load, seed initial records if completely empty
    if (isInitial && result.length === 0) {
      for (const santri of santriUsers) {
        const santriKelas = getSantriKelas(santri, kelasList);
        const classKitab = santriKelas?.kitabIds
          ? kitabList.filter((ktb) => santriKelas.kitabIds!.includes(ktb.id))
          : kitabList;
        for (const ktb of classKitab) {
          hasUpdated = true;
          result.push({
            id: `nil-${santri.id}-${ktb.id}`,
            santriId: santri.id,
            santriNama: santri.nama,
            santriNis: santri.nomorInduk || 'NIS-202401',
            kelasId: santriKelas?.id || santri.kelasId,
            kelasNama: santriKelas?.nama || santri.semester || 'Semester 1',
            mapelId: ktb.id,
            mapelNama: ktb.namaKitab,
            nilaiTugasRata: 85,
            nilaiKuisRata: 88,
            nilaiHafalanSetoran: 90,
            nilaiUjianAkhir: 87,
            nilaiAkhir: 88,
            predikat: 'Jayyid Jiddan (B+)',
            catatan: `Pemahaman santri terhadap materi kitab ${ktb.namaKitab} cukup baik. (${ktb.guruNama})`,
          });
        }
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.NILAI, result);
      return result;
    }
    return list;
  }

  static saveNilai(nilai: NilaiSantri): void {
    const list = this.getNilai();
    const idx = list.findIndex((n) => n.id === nilai.id);
    if (idx >= 0) list[idx] = nilai;
    else list.unshift(nilai);
    setStoredItem(STORAGE_KEYS.NILAI, list);
  }

  static deleteNilai(id: string): void {
    const list = this.getNilai().filter((n) => n.id !== id);
    setStoredItem(STORAGE_KEYS.NILAI, list);
  }

  static deletePengumpulan(id: string): void {
    const list = this.getPengumpulan().filter((p) => p.id !== id);
    setStoredItem(STORAGE_KEYS.PENGUMPULAN, list);
  }

  // Jadwal Halaqah
  static getJadwal(): JadwalHalaqah[] {
    const list = getStoredItem<JadwalHalaqah[]>(STORAGE_KEYS.JADWAL, INITIAL_JADWAL);
    const users = this.getUsers();
    const kelasList = this.getKelas();
    const guruUsers = users.filter((u) => u.role === 'guru');
    let hasUpdated = false;
    let migrated = list.map((j) => {
      let item = { ...j };
      const initJ = INITIAL_JADWAL.find((ij) => ij.id === j.id);

      if (initJ && (!item.semester || !item.kelasId || item.kelasNama?.startsWith('Tingkat '))) {
        hasUpdated = true;
        item.kelasId = initJ.kelasId;
        item.kelasNama = initJ.kelasNama;
        item.semester = initJ.semester;
      } else if (!item.semester && item.kelasId) {
        const matchedKelas = kelasList.find((k) => k.id === item.kelasId);
        if (matchedKelas) {
          hasUpdated = true;
          item.semester = matchedKelas.semester;
          item.kelasNama = matchedKelas.nama;
        }
      }

      const matchedGuru = guruUsers.find(
        (g) =>
          g.id === item.guruId ||
          (g.nama && (item.guruNama === g.nama || item.guruNama.includes(g.nama) || g.nama.includes(item.guruNama)))
      );
      if (matchedGuru && item.guruNama !== matchedGuru.nama) {
        hasUpdated = true;
        item = { ...item, guruNama: matchedGuru.nama, guruId: matchedGuru.id };
      }
      return item;
    });

    for (const initJ of INITIAL_JADWAL) {
      if (!migrated.some((j) => j.id === initJ.id)) {
        migrated.push(initJ);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.JADWAL, migrated);
      return migrated;
    }
    return list;
  }

  static saveJadwal(jadwal: JadwalHalaqah): void {
    const list = this.getJadwal();
    const idx = list.findIndex((j) => j.id === jadwal.id);
    if (idx >= 0) list[idx] = jadwal;
    else list.push(jadwal);
    setStoredItem(STORAGE_KEYS.JADWAL, list);
  }

  static deleteJadwal(id: string): void {
    const list = this.getJadwal().filter((j) => j.id !== id);
    setStoredItem(STORAGE_KEYS.JADWAL, list);
  }

  // Aktivitas Log
  static getAktivitas(): AktivitasLog[] {
    return getStoredItem<AktivitasLog[]>(STORAGE_KEYS.AKTIVITAS, INITIAL_AKTIVITAS);
  }

  static logActivity(log: AktivitasLog): void {
    const list = this.getAktivitas();
    list.unshift(log);
    if (list.length > 50) list.pop(); // Keep 50
    setStoredItem(STORAGE_KEYS.AKTIVITAS, list);
  }

  // Notifikasi
  static getNotifikasi(): Notifikasi[] {
    const list = getStoredItem<Notifikasi[]>(STORAGE_KEYS.NOTIFIKASI, INITIAL_NOTIFIKASI);
    let hasUpdated = false;
    let migrated = list.map((n) => {
      const initN = INITIAL_NOTIFIKASI.find((inItem) => inItem.id === n.id);
      if (initN && (n.pesan !== initN.pesan || n.judul !== initN.judul)) {
        hasUpdated = true;
        return { ...n, pesan: initN.pesan, judul: initN.judul };
      }
      // Sanitize old placeholder student names
      if (n.pesan.includes('Zaid') || n.pesan.includes('Azzam')) {
        hasUpdated = true;
        return {
          ...n,
          pesan: n.pesan
            .replace(/Zaid bin Tsabit/g, 'Aini Muftichah')
            .replace(/Abdullah Azzam/g, 'Ana fiki hidayatul m')
            .replace(/Zaid/g, 'Aini Muftichah')
            .replace(/Azzam/g, 'Ana fiki hidayatul m'),
        };
      }
      return n;
    });

    for (const initN of INITIAL_NOTIFIKASI) {
      if (!migrated.some((n) => n.id === initN.id)) {
        migrated.push(initN);
        hasUpdated = true;
      }
    }

    if (hasUpdated) {
      setStoredItem(STORAGE_KEYS.NOTIFIKASI, migrated);
      return migrated;
    }
    return list;
  }

  static addNotification(notif: Notifikasi): void {
    const list = this.getNotifikasi();
    list.unshift(notif);
    if (list.length > 30) list.pop();
    setStoredItem(STORAGE_KEYS.NOTIFIKASI, list);
  }

  static markNotifAsRead(id: string): void {
    const list = this.getNotifikasi();
    const item = list.find((n) => n.id === id);
    if (item) {
      item.dibaca = true;
      setStoredItem(STORAGE_KEYS.NOTIFIKASI, list);
    }
  }

  static markAllNotifsAsRead(): void {
    const list = this.getNotifikasi().map((n) => ({ ...n, dibaca: true }));
    setStoredItem(STORAGE_KEYS.NOTIFIKASI, list);
  }

  // Export SQL
  static getMySqlDump(): string {
    return MYSQL_DATABASE_SCHEMA_SQL;
  }

  // Reset database to initial seed data
  static resetToDefault(): void {
    setStoredItem(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
    setStoredItem(STORAGE_KEYS.USERS, INITIAL_USERS);
    setStoredItem(STORAGE_KEYS.KELAS, INITIAL_KELAS);
    setStoredItem(STORAGE_KEYS.KITAB, INITIAL_KITAB);
    setStoredItem(STORAGE_KEYS.MATERI, INITIAL_MATERI);
    setStoredItem(STORAGE_KEYS.TUGAS, INITIAL_TUGAS);
    setStoredItem(STORAGE_KEYS.PENGUMPULAN, INITIAL_PENGUMPULAN);
    setStoredItem(STORAGE_KEYS.KUIS, INITIAL_KUIS);
    setStoredItem(STORAGE_KEYS.JAWABAN_KUIS, INITIAL_JAWABAN_KUIS);
    setStoredItem(STORAGE_KEYS.NILAI, INITIAL_NILAI);
    setStoredItem(STORAGE_KEYS.JADWAL, INITIAL_JADWAL);
    setStoredItem(STORAGE_KEYS.AKTIVITAS, INITIAL_AKTIVITAS);
    setStoredItem(STORAGE_KEYS.NOTIFIKASI, INITIAL_NOTIFIKASI);
  }
}
