/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Calendar,
  CheckSquare,
  Award,
  Clock,
  ArrowRight,
  Play,
} from 'lucide-react';
import {
  User as UserType,
  MataPelajaran,
  Materi,
  Tugas,
  PengumpulanTugas,
  JadwalHalaqah,
  NilaiSantri,
  Kelas,
  Kuis,
  getSantriKelas,
  isBelongsToSantriClass,
  isKitabInSantriClass,
} from '../../types';

interface SantriDashboardProps {
  currentUser: UserType;
  allKitab: MataPelajaran[];
  allMateri: Materi[];
  allTugas: Tugas[];
  allPengumpulan: PengumpulanTugas[];
  allJadwal: JadwalHalaqah[];
  allNilai: NilaiSantri[];
  allKuis?: Kuis[];
  kelasList?: Kelas[];
  onOpenMateriViewer: (materi: Materi) => void;
  onOpenSubmitTugas: (tugas: Tugas, submission?: PengumpulanTugas) => void;
  onNavigateTab: (tab: string, meta?: any) => void;
}

export const SantriDashboard: React.FC<SantriDashboardProps> = ({
  currentUser,
  allKitab,
  allMateri,
  allTugas,
  allPengumpulan,
  allJadwal,
  allNilai,
  allKuis = [],
  kelasList = [],
  onOpenMateriViewer,
  onOpenSubmitTugas,
  onNavigateTab,
}) => {
  const santriKelas = getSantriKelas(currentUser, kelasList);
  const displaySemester = santriKelas?.semester || currentUser.semester || 'Semester 1';
  const displayKelasNama = santriKelas?.nama || `Kelas ${displaySemester}`;

  // Strict class-only scoping for Santri
  const classMateri = allMateri.filter(
    (m) => m.statusPublikasi === 'publik' && isBelongsToSantriClass(m, currentUser, kelasList)
  );
  const classTugas = allTugas.filter((t) =>
    isBelongsToSantriClass(t, currentUser, kelasList)
  );
  const classKuis = allKuis.filter(
    (k) => k.status !== 'draft' && isBelongsToSantriClass(k, currentUser, kelasList)
  );
  const classKitab = allKitab.filter((ktb) =>
    isKitabInSantriClass(ktb, currentUser, kelasList, classMateri, classTugas, classKuis)
  );
  const classJadwal = allJadwal.filter((j) =>
    isBelongsToSantriClass(j, currentUser, kelasList)
  );

  // Submissions and grades by this student
  const classTugasIds = classTugas.map((t) => t.id);
  const mySubmissions = allPengumpulan.filter(
    (p) => p.santriId === currentUser.id && classTugasIds.includes(p.tugasId)
  );
  const myGrades = allNilai.filter((n) => n.santriId === currentUser.id);

  // Compute tasks status strictly for tasks in this santri's class
  const taskStatusList = classTugas.map((tugas) => {
    const submission = mySubmissions.find((s) => s.tugasId === tugas.id);
    const isSubmitted = Boolean(submission);
    const isGraded = submission?.status === 'sudah_dinilai';
    return {
      tugas,
      submission,
      isSubmitted,
      isGraded,
    };
  });

  const pendingTasks = taskStatusList.filter((item) => !item.isSubmitted);

  // Average score
  const avgGrade =
    myGrades.length > 0
      ? Math.round(myGrades.reduce((acc, curr) => acc + curr.nilaiAkhir, 0) / myGrades.length)
      : 0;

  const getPredikatLabel = (score: number) => {
    if (score >= 90) return 'Mumtaz (A)';
    if (score >= 80) return 'Jayyid Jiddan (B+)';
    if (score >= 70) return 'Jayyid (B)';
    if (score >= 60) return 'Maqbul (C)';
    return score > 0 ? 'Rasib (D)' : 'Belum Ada Nilai';
  };

  const nextJadwal = classJadwal[0];

  return (
    <div className="space-y-6">
      {/* Student Profile Banner */}
      <div className="bg-gradient-to-r from-sky-950 via-sky-900 to-teal-950 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs bg-teal-400/20 text-teal-300 px-2.5 py-0.5 rounded-full font-medium">
              Santri Mukim Aktif • {currentUser.nomorInduk || 'NIS-20240101'}
            </span>
            <span className="text-xs bg-white/15 text-white px-2.5 py-0.5 rounded-full font-semibold">
              {displayKelasNama}
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">
            Ahlan wa Sahlan, {currentUser.nama}
          </h2>
          <p className="text-xs text-sky-200/80 mt-1 max-w-xl leading-relaxed">
            Semester: <strong>{displaySemester}</strong> • Kamar:{' '}
            <strong>{currentUser.kamar || 'Asrama Santri'}</strong>.
            Anda mengakses pelajaran dan tugas khusus untuk <strong>{displayKelasNama}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/15 text-center">
            <span className="text-[10px] uppercase tracking-wider text-teal-300 block font-semibold">
              Rata-Rata Nilai
            </span>
            <span className="text-2xl font-bold text-white font-mono">
              {myGrades.length > 0 ? avgGrade : '-'}
            </span>
            <span className="text-[10px] text-teal-200 block font-medium">
              {getPredikatLabel(avgGrade)}
            </span>
          </div>
        </div>
      </div>

      {/* Action Shortcut Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTab('kitab')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-sky-300 transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Kitab Kelas Saya</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-bold text-slate-900 font-mono">
                {classKitab.length}
              </span>
              <span className="text-xs text-slate-500">Kitab {displaySemester}</span>
            </div>
            <p className="text-[11px] text-sky-700 mt-2 font-medium">Lihat Silabus & Materi</p>
          </div>
          <div className="p-3 rounded-xl bg-sky-50 text-sky-700 border border-sky-200">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('tugas')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Tugas Belum Dikerjakan</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-bold text-amber-700 font-mono">
                {pendingTasks.length}
              </span>
              <span className="text-xs text-slate-500">Tugas / Setoran</span>
            </div>
            <p className="text-[11px] text-amber-600 mt-2 font-medium">
              {pendingTasks.length > 0 ? 'Perlu dikerjakan segera' : 'Semua tugas selesai'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('kuis')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-teal-300 transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Kuis & Ujian Tersedia</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-bold text-teal-700 font-mono">
                {classKuis.length}
              </span>
              <span className="text-xs text-slate-500">Kuis Online</span>
            </div>
            <p className="text-[11px] text-teal-600 mt-2 font-medium truncate max-w-[160px]">
              {classKuis.length > 0
                ? classKuis
                    .slice(0, 2)
                    .map((k) => k.mapelNama)
                    .join(' & ')
                : `Belum ada kuis ${displaySemester}`}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
            <CheckSquare className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('nilai')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 transition-all cursor-pointer flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">Rapor & Transkrip</p>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-bold text-indigo-700 font-mono">
                {myGrades.length}
              </span>
              <span className="text-xs text-slate-500">Nilai Kitab</span>
            </div>
            <p className="text-[11px] text-indigo-600 mt-2 font-medium">Cek Evaluasi Ustadz</p>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Pending Tasks to Submit & Latest Materials */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Tugas yang Harus Dikerjakan */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Tugas & Setoran {displaySemester}
              </h3>
              <p className="text-xs text-slate-500">
                Tugas yang diberikan khusus untuk {displayKelasNama}
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('tugas')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1 cursor-pointer"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {taskStatusList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                Belum ada tugas untuk {displayKelasNama}.
              </div>
            ) : (
              taskStatusList.slice(0, 4).map(({ tugas, submission, isSubmitted, isGraded }) => (
                <div
                  key={tugas.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-slate-50/50 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded">
                        {tugas.mapelNama}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Batas: {new Date(tugas.batasWaktu).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900">{tugas.judul}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{tugas.deskripsi}</p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {isGraded ? (
                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md block">
                          Nilai: {submission?.nilai} / 100
                        </span>
                      </div>
                    ) : isSubmitted ? (
                      <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                        Menunggu Penilaian
                      </span>
                    ) : (
                      <button
                        onClick={() => onOpenSubmitTugas(tugas)}
                        className="px-3.5 py-1.5 bg-sky-800 hover:bg-sky-900 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        Kumpulkan Tugas
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Materi Terbaru Siap Dibaca */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Materi Pelajaran {displaySemester}
              </h3>
              <p className="text-xs text-slate-500">
                Matan kitab digital khusus untuk kelas Anda
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('materi')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1 cursor-pointer"
            >
              <span>Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {classMateri.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                Belum ada materi yang diterbitkan untuk {displayKelasNama}.
              </div>
            ) : (
              classMateri.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  onClick={() => onOpenMateriViewer(m)}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/20 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 truncate">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-1.5 py-0.2 rounded">
                        {m.mapelNama}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">
                        {m.jenisMateri}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 group-hover:text-teal-900 truncate">
                      {m.judul}
                    </h4>
                    <p className="text-[10px] text-slate-400">Pengampu: {m.guruNama}</p>
                  </div>

                  <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-teal-700 group-hover:text-white text-slate-600 flex items-center justify-center shrink-0 transition-colors">
                    <Play className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Class Halaqah Quick Reminder */}
          <div
            onClick={() => onNavigateTab('jadwal')}
            className="p-3.5 bg-sky-50 border border-sky-200 rounded-xl text-xs space-y-1 mt-4 cursor-pointer hover:border-sky-300 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-sky-950 font-bold">
              <Calendar className="w-4 h-4 text-sky-700" />
              <span>
                {nextJadwal
                  ? `Jadwal Halaqah ${displaySemester} (${nextJadwal.hari}):`
                  : `Jadwal Halaqah ${displaySemester}:`}
              </span>
            </div>
            <p className="text-sky-900 font-medium">
              {nextJadwal
                ? `${nextJadwal.mapelNama} bersama ${nextJadwal.guruNama} pukul ${nextJadwal.waktu} di ${nextJadwal.tempat}.`
                : `Lihat seluruh jadwal halaqah untuk ${displayKelasNama}.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
