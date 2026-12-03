/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Clock, MapPin, User as UserIcon, Trash2 } from 'lucide-react';
import {
  JadwalHalaqah,
  User,
  Kelas,
  SEMESTER_LIST,
  getSantriKelas,
  isBelongsToSantriClass,
} from '../../types';

interface JadwalHalaqahViewProps {
  jadwalList: JadwalHalaqah[];
  kelasList?: Kelas[];
  currentUser?: User;
  onDeleteJadwal?: (id: string) => void;
}

export const JadwalHalaqahView: React.FC<JadwalHalaqahViewProps> = ({
  jadwalList,
  kelasList = [],
  currentUser,
  onDeleteJadwal,
}) => {
  const [selectedHari, setSelectedHari] = useState<string>('all');
  const [selectedSemester, setSelectedSemester] = useState<string>('all');

  const days = ['all', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];
  const santriKelas = getSantriKelas(currentUser, kelasList);

  const roleScoped =
    currentUser?.role === 'santri'
      ? jadwalList.filter((j) => isBelongsToSantriClass(j, currentUser, kelasList))
      : jadwalList;

  const filtered = roleScoped.filter((j) => {
    const matchHari = selectedHari === 'all' || j.hari === selectedHari;
    const jSem = j.semester || kelasList.find((k) => k.id === j.kelasId)?.semester || '';
    const matchSem =
      currentUser?.role === 'santri' ||
      selectedSemester === 'all' ||
      jSem === selectedSemester;
    return matchHari && matchSem;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-800">
                {currentUser?.role === 'santri'
                  ? `Jadwal Halaqah ${santriKelas?.semester || currentUser.semester || 'Kelas Saya'}`
                  : 'Jadwal Halaqah Pengajian Kitab & Sorogan'}
              </h2>
              {currentUser?.role === 'santri' && (
                <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2.5 py-0.5 rounded-full">
                  {santriKelas?.nama || currentUser.semester || 'Kelas Saya'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {currentUser?.role === 'santri'
                ? `Menampilkan jadwal pengajian kitab khusus untuk ${santriKelas?.nama || currentUser.semester || 'kelas Anda'}.`
                : 'Waktu pengajian santri mukim Ponpes El Bayan 2 disesuaikan dengan waktu shalat fardhu berjama\'ah di masjid pesantren.'}
            </p>
          </div>

          {currentUser?.role !== 'santri' && (
            <div className="shrink-0">
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
              >
                <option value="all">Semua Semester ({roleScoped.length})</option>
                {SEMESTER_LIST.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Day Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs pt-2 border-t border-slate-100">
          <span className="text-slate-500 font-semibold mr-1 shrink-0">Hari:</span>
          {days.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedHari(d)}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 transition-all cursor-pointer ${
                selectedHari === d
                  ? 'bg-sky-800 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {d === 'all' ? 'Seluruh Hari' : d}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Schedules */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
          Tidak ada jadwal halaqah untuk filter yang dipilih.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((j) => {
            const canDelete =
              currentUser &&
              (currentUser.role === 'admin' ||
                (currentUser.role === 'guru' &&
                  (j.guruId === currentUser.id ||
                    (currentUser.nama && j.guruNama && j.guruNama.includes(currentUser.nama.split(',')[0].trim())))));

            return (
              <div
                key={j.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-teal-400 p-5 shadow-xs space-y-3 flex flex-col justify-between transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold bg-teal-50 text-teal-800 px-2.5 py-0.5 rounded-full shrink-0">
                      {j.hari}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded truncate">
                      {j.semester || j.kelasNama}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{j.mapelNama}</h3>
                    <p className="font-arabic text-base text-teal-800 dir-rtl text-right mt-0.5">
                      {j.arabKitab}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      <span className="font-medium text-slate-800">{j.waktu}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Ustadz Pengampu: <strong>{j.guruNama}</strong></span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="text-slate-500">{j.tempat}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="text-teal-700 font-bold">Wajib Bawa Kitab Kuning</span>
                  {canDelete && onDeleteJadwal && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Hapus jadwal halaqah "${j.mapelNama}" hari ${j.hari}?`)) {
                          onDeleteJadwal(j.id);
                        }
                      }}
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Hapus Jadwal Ini"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
