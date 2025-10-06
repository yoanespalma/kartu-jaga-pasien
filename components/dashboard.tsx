"use client"
import React, { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
// Update the import path below if your Tabs component is located elsewhere, e.g.:
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
// Or, if the file does not exist, create it or install the required UI library.
import { Badge } from "@/components/ui/badge";
import { XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from "recharts";
import { Plus, RotateCcw, Download, CheckCircle2, Users, IdCard, History } from "lucide-react";
import { TypingText } from "@/components/TypingText";





// ==========================================================
//  Aplikasi Peminjaman Kartu Jaga Pasien (Frontend-Only Demo)
//  - Dashboard (kartu, grafik status, tren harian, daftar terlambat)
//  - Peminjaman (form dengan validasi ringan)
//  - Pengembalian (lookup transaksi/kartu)
//  - Riwayat (tabel, filter, ekspor CSV)
//  - Kartu (CRUD sederhana di sisi client)
// ==========================================================

// Util sederhana
const toIDR = (n:number) => new Intl.NumberFormat("id-ID").format(n);
const today = () => new Date().toISOString().slice(0,10);
const nowTime = () => new Date().toTimeString().slice(0,5);


const ROOM_OPTIONS = [
  "Ruang Anyelir",
  "Ruang Sakura",
  "Ruang Krissan",
  "Ruang Mawar",
  "Ruang Melati",
  "Ruang Tulip",
  "Ruang Teratai",
  "Ruang ICU Interna",
  "Ruang ICU Bedah",
  "Ruang Kamar Bedah",
  "Ruang Cempaka",
  "Ruang Lily",
  "Ruang Kamar Bersalin",
  "Ruang Anggrek",
  "Ruang Adelia",
  "Ruang Dahlia",
  "Ruang Aster",
  "Ruang Bougenville",
  "Ruang Flamboyan",
  "Ruang Seruni",
];

const PAGE_SIZE = 50;

const buildPinjamDate = (tgl?: string, jam?: string) => {
  if (!tgl) return null;
  const base = new Date(tgl);
  if (Number.isNaN(base.getTime())) return null;
  if (jam) {
    const [h = "0", m = "0"] = jam.split(":");
    base.setHours(Number(h), Number(m), 0, 0);
  }
  return base;
};

const toDateKey = (tgl?: string, jam?: string) => {
  const dt = buildPinjamDate(tgl, jam) ?? (tgl ? new Date(tgl) : null);
  if (!dt || Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
};

// Tipe data
type KartuRelasi = {
  id: string;
  code: string;
  status: string;
};

type Transaksi = {
  id: string;
  nama: string;
  nik: string;
  telepon: string;
  alamat: string;
  kartu: string | KartuRelasi | null; // KJ-001 atau objek relasi
  tglPinjam: string; // YYYY-MM-DD
  jamPinjam: string; // HH:mm
  tglKembali?: string;
  jamKembali?: string;
  status: "Dipinjam" | "Dikembalikan" | "Terlambat";
  noRM: string;
  namaPasien: string;
  ruangan?: string;
};

const getKartuCode = (kartu: string | KartuRelasi | null): string =>
  typeof kartu === "string" ? kartu : kartu?.code ?? "";

export default function AppKartuJaga() {
  // ======= Data Dummy Awal =======
  const [kartu, setKartu] = useState<KartuRelasi[]>([]);
  const [trans, setTrans] = useState<Transaksi[]>([]);
  

  useEffect(() => {
    // Ambil semua kartu
    fetch("/api/cards")
      .then(res => res.json())
      .then((data) => {
        setKartu(data);
      })
      .catch(err => console.error("Gagal load kartu", err));

    // Ambil semua transaksi
    fetch("/api/transactions")
    .then(async res => {
        const text = await res.text();
        console.log("Raw /api/transactions response:", text);
        return text ? JSON.parse(text) : [];
    })
    .then((data) => setTrans(data))
    .catch(err => console.error("Fetch transactions error:", err));
  }, []);

  // (Removed duplicate TypingText definition. Use the imported TypingText component.)


  const withLate = useMemo(
    () =>
      trans.map((t) => {
        if (t.status !== "Dikembalikan") {
          const pinjamDate = buildPinjamDate(t.tglPinjam, t.jamPinjam);
          if (pinjamDate) {
            const diffDays = (Date.now() - pinjamDate.getTime()) / 86400000;
            if (diffDays > 3) {
              return { ...t, status: "Terlambat" as const };
            }
          }
        }
        return t;
      }),
    [trans],
  );



  // ======= Derived =======
  const total = trans.length;
  
  const availableCards = useMemo(() => {
      const terpakai = withLate
        .filter((t) => t.status !== "Dikembalikan")
        .map((t) => getKartuCode(t.kartu))
        .filter(Boolean);

      return kartu
        // hanya ambil kartu aktif
        .filter((k) => k.status !== "Nonaktif")
        // hanya ambil kartu yang tidak sedang dipakai
        .filter((k) => !terpakai.includes(k.code))
        .map((k) => k.code); // FormPinjam butuh string[]
    }, [kartu, withLate]);


  const tersedia = availableCards.length;

  

  const overdue = withLate.filter(t=>t.status==="Terlambat");

  // Data grafik pie status
  const pieDataToday = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);

    const dipinjam = withLate.filter(
      (t) => t.status === "Dipinjam" && toDateKey(t.tglPinjam, t.jamPinjam) === todayKey,
    ).length;

    const dikembalikan = withLate.filter(
      (t) => t.status === "Dikembalikan" && toDateKey(t.tglKembali, t.jamKembali) === todayKey,
    ).length;

    const terlambat = withLate.filter((t) => t.status === "Terlambat").length;

    return [
      { name: "Dipinjam", value: dipinjam },
      { name: "Dikembalikan", value: dikembalikan },
      { name: "Terlambat", value: terlambat },
    ];
  }, [withLate]);

  const trend7Hari = useMemo(() => {
    const today = new Date();
    const days: { tanggal: string; pinjam: number; kembali: number }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10); // format YYYY-MM-DD

      const pinjam = trans.filter(
        t => new Date(t.tglPinjam).toISOString().slice(0, 10) === key
      ).length;

      const kembali = trans.filter(
        t => t.tglKembali && new Date(t.tglKembali).toISOString().slice(0, 10) === key
      ).length;

      days.push({
        tanggal: key,
        pinjam,
        kembali,
      });
    }

    return days;
  }, [trans]);

  // ======= State UI =======
  const [tab, setTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("Semua");

  // ======= Aksi =======
  const handlePinjam = async (payload: Omit<Transaksi, "id"|"status">) => {
  try {
    // gabung tglPinjam + jamPinjam jadi ISO Date
    const tglPinjamISO = new Date(`${payload.tglPinjam}T${payload.jamPinjam}:00`).toISOString();

    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        ...payload, 
        tglPinjam: tglPinjamISO, // kirim ISO string
        status: "Dipinjam" 
      }),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || "Gagal simpan transaksi");
    }

    const newT: Transaksi = await res.json();
    setTrans(prev => [newT, ...prev]);
    alert("Peminjaman berhasil disimpan ✅");
  } catch (err) {
    console.error("handlePinjam error:", err);
    alert("Terjadi kesalahan saat menyimpan data ❌");
  }
};

  const handleKembaliBy = async (noKartuOrId: string) => {
  try {
    const trx = trans.find(
      t =>
        t.id === noKartuOrId ||
        (getKartuCode(t.kartu)) === noKartuOrId
    );
    if (!trx) {
      alert("Transaksi tidak ditemukan ❌");
      return;
    }

    // ✅ Cek kalau sudah dikembalikan
    if (trx.status === "Dikembalikan") {
      alert("Kartu ini sudah dikembalikan sebelumnya ⚠️");
      return;
    }

    const now = new Date();
    const tglKembali = now.toISOString();
    const jamKembali = now.toTimeString().slice(0, 5);

    const res = await fetch(`/api/transactions/${trx.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Dikembalikan", tglKembali, jamKembali }),
    });

    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || "Gagal update transaksi");
    }

    const updated = await res.json();
    setTrans(prev => prev.map(t => (t.id === updated.id ? updated : t)));

    // ✅ Notifikasi sukses
    alert(`Kartu ${getKartuCode(updated.kartu)} berhasil dikembalikan ✅`);
  } catch (err) {
    console.error("handleKembaliBy error:", err);
    alert("Terjadi kesalahan saat update data ❌");
  }
};


  const handleTambahKartu = async (no: string) => {
  if (!no) return;

  // ✅ cek dulu di state apakah sudah ada
  if (!no || kartu.some(k => k.code === no)) {
   alert(`⚠️ Kartu dengan kode ${no} sudah ada!`);
   return;
 }

  try {
    const res = await fetch("/api/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: no }),
    });

    const text = await res.text();
    if (!res.ok) throw new Error(text || "Gagal tambah kartu");

    const newCard = text ? JSON.parse(text) : null;
    if (newCard) {
      setKartu(prev => [...prev, newCard]);
      //alert("✅ Kartu berhasil ditambahkan!");
    }
  } catch (err) {
    console.error(err);
    alert("❌ Terjadi kesalahan saat tambah kartu");
  }
};

const handleHapusKartu = async (id: string) => {
  if (!confirm("Yakin ingin menonaktifkan kartu ini?")) return;

  try {
    const res = await fetch(`/api/cards/${id}`, { method: "DELETE" });
    const text = await res.text();

    if (!res.ok) {
      console.error("Soft delete failed:", text);
      throw new Error(text || "Gagal menonaktifkan kartu");
    }

    const updated = text ? JSON.parse(text) : null;
    if (updated) {
      setKartu(prev =>
        prev.map(k => (k.id === updated.id ? { ...k, status: "Nonaktif" } : k))
      );
      //alert("✅ Kartu berhasil dinonaktifkan!");
    }
  } catch (err) {
    console.error("Error di handleHapusKartu:", err);
    alert("❌ Gagal menonaktifkan kartu");
  }
};

    

  const filtered = withLate.filter(t => {
    const kartuCode = getKartuCode(t.kartu);

    const matchText = [t.id, t.nama, t.nik, kartuCode]
      .some(x => x.toLowerCase().includes(search.toLowerCase()));

    const matchStatus = filterStatus === "Semua" || t.status === filterStatus;

    return matchText && matchStatus;
  });

  // Ekspor CSV sederhana (client-side)
  const exportCSV = () => {
    const header = [
      "id","nama","nik","telepon","alamat","kartu","tglPinjam","jamPinjam","tglKembali","jamKembali","status"
    ];
    const rows = trans.map(t=> header.map(h=> (t[h as keyof Transaksi] ?? "")));
    const csv = [header.join(","), ...rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `riwayat_kartu_jaga_${today()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Topbar */}
      <div className="sticky top-0 z-10 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <IdCard className="w-6 h-6" />
          <span className="font-semibold">Kartu Jaga App</span>
          <TypingText />
          <div className="ml-auto hidden md:flex items-center gap-2">
            <Input placeholder="Cari transaksi/kartu/NIK" className="w-72" value={search} onChange={e=>setSearch(e.target.value)} />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Semua">Semua</SelectItem>
                <SelectItem value="Dipinjam">Dipinjam</SelectItem>
                <SelectItem value="Terlambat">Terlambat</SelectItem>
                <SelectItem value="Dikembalikan">Dikembalikan</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={exportCSV}><Download className="w-4 h-4 mr-2"/>Ekspor CSV</Button>
          </div>
        </div>
      </div>

      {/* Nav Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="dashboard"><Users className="w-4 h-4 mr-2"/>Dashboard</TabsTrigger>
            <TabsTrigger value="pinjam"><Plus className="w-4 h-4 mr-2"/>Peminjaman</TabsTrigger>
            <TabsTrigger value="kembali"><RotateCcw className="w-4 h-4 mr-2"/>Pengembalian</TabsTrigger>
            <TabsTrigger value="riwayat"><History className="w-4 h-4 mr-2"/>Riwayat</TabsTrigger>
            <TabsTrigger value="kartu"><IdCard className="w-4 h-4 mr-2"/>Kartu</TabsTrigger>
          </TabsList>

          {/* ===== DASHBOARD ===== */}
          <TabsContent value="dashboard" className="mt-6 space-y-6">
            <div className="grid md:grid-cols-4 gap-4">
              <StatCard title="Kartu Tersedia" value={toIDR(tersedia)} accent="bg-green-50"/>
              <StatCard title="Sedang Dipinjam" value={toIDR(withLate.filter(t=>t.status==="Dipinjam").length)} accent="bg-blue-50"/>
              <StatCard title="Terlambat" value={toIDR(overdue.length)} accent="bg-amber-50"/>
              <StatCard title="Total Transaksi" value={toIDR(total)} accent="bg-gray-50"/>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="shadow-sm">
                <CardHeader><CardTitle>Distribusi Transaksi Hari Ini</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieDataToday}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label
                        >
                          <Cell fill="#3b82f6" /> {/* Biru untuk Dipinjam */}
                          <Cell fill="#10b981" /> {/* Hijau untuk Dikembalikan */}
                          <Cell fill="#f59e0b" /> {/* Kuning/Oranye untuk Terlambat */}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm">
              <CardHeader><CardTitle>Tren 7 Hari Terakhir</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trend7Hari}>
                    <XAxis dataKey="tanggal" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="pinjam" stroke="#2563eb" name="Dipinjam" />
                    <Line type="monotone" dataKey="kembali" stroke="#16a34a" name="Dikembalikan" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            </div>

            <Card className="shadow-sm">
              <CardHeader><CardTitle>Daftar Terlambat</CardTitle></CardHeader>
              <CardContent>
                {overdue.length===0 ? (
                  <p className="text-sm text-gray-500">Tidak ada peminjaman terlambat. Mantap! ✅</p>
                ):(
                  <div className="overflow-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b">
                          <th className="py-2">Nama Peminjam</th>
                          <th>No HP</th>
                          <th>No Kartu</th>
                          <th>No RM Pasien</th>
                          <th>Nama Pasien</th>
                          <th>Ruangan</th>
                          <th>Tgl/Jam Pinjam</th>
                          <th>Status</th>
                          <th className="text-right pr-2">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overdue.map((t) => {
                          const kodeKartu =
                            (getKartuCode(t.kartu)) ?? "";
                          return (
                            <tr key={t.id} className="border-b">
                              <td className="py-2 font-medium">{t.nama}</td>
                              <td>{t.telepon}</td>
                              <td>{kodeKartu || "-"}</td>
                              <td>{t.noRM}</td>
                              <td>{t.namaPasien}</td>
                              <td>{t.ruangan ?? "-"}</td>
                              <td>{formatDateTime(t.tglPinjam, t.jamPinjam)}</td>
                              <td>
                                <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                                  {t.status}
                                </Badge>
                              </td>
                              <td className="text-right">
                                <Button size="sm" onClick={() => handleKembaliBy(kodeKartu || t.id)}>
                                  Tandai Kembali
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== PEMINJAMAN ===== */}
          <TabsContent value="pinjam" className="mt-6">
            <Card className="shadow-sm">
              <CardHeader><CardTitle>Form Peminjaman</CardTitle></CardHeader>
              <CardContent>
                <FormPinjam onSubmit={handlePinjam} cards={availableCards} rooms={ROOM_OPTIONS} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== PENGEMBALIAN ===== */}
          <TabsContent value="kembali" className="mt-6">
            <Card className="shadow-sm">
              <CardHeader><CardTitle>Form Pengembalian</CardTitle></CardHeader>
              <CardContent>
                <FormKembali onReturn={handleKembaliBy} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== RIWAYAT ===== */}
          <TabsContent value="riwayat" className="mt-6 space-y-4">
            <Card className="shadow-sm">
              <CardHeader><CardTitle>Riwayat Transaksi</CardTitle></CardHeader>
              <CardContent>
                <TableRiwayat data={filtered} />
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== KARTU ===== */}
          <TabsContent value="kartu" className="mt-6 space-y-4">
            <Card className="shadow-sm">
              <CardHeader><CardTitle>Manajemen Kartu</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <TambahKartu onAdd={handleTambahKartu} />
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {
                    kartu.map((item) => {
                      const kode = item.code;
                      let status = item.status;
                      if (status !== "Nonaktif") {
                        status =
                          withLate.find((t) => {
                            const kodeTrans = getKartuCode(t.kartu);
                            return kodeTrans === kode && t.status !== "Dikembalikan";
                          })?.status ?? "Tersedia";
                      }

                      return (
                        <Card key={item.id} className="border-dashed">
                          <CardContent className="p-4 flex justify-between items-center">
                            <div>
                              <div className="font-semibold">{kode}</div>
                              <div className="text-xs text-gray-500">{status}</div>
                            </div>
                            <div className="flex gap-2">
                              {status !== "Tersedia" ? (
                                <Badge
                                  variant="secondary"
                                  className={
                                    status === "Dipinjam"
                                      ? "bg-blue-100 text-blue-700"
                                      : "bg-amber-100 text-amber-700"
                                  }
                                >
                                  {status}
                                </Badge>
                              ) : (
                                <Badge
                                  className="bg-green-100 text-green-700"
                                  variant="secondary"
                                >
                                  Tersedia
                                </Badge>
                              )}
                              {status === "Tersedia" && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleHapusKartu(item.id)}
                                >
                                  Hapus
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  }

                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// =================== Komponen Kecil ===================
function StatCard({title, value, accent}:{title:string; value:string; accent?:string}){
  return (
    <Card className={`shadow-sm ${accent??""}`}>
      <CardContent className="p-5">
        <div className="text-sm text-gray-500">{title}</div>
        <div className="text-2xl font-bold mt-1">{value}</div>
      </CardContent>
    </Card>
  );
}

function FormPinjam({ onSubmit, cards, rooms }: { onSubmit: (p: Omit<Transaksi, "id"|"status">) => void; cards: string[]; rooms: string[] }) {
  const createInitialState = () => ({
    nama: "",
    nik: "",
    telepon: "",
    alamat: "",
    kartu: "",
    tgl: today(),
    jam: nowTime(),
    noRM: "",
    namaPasien: "",
    ruangan: rooms[0] ?? "",
  });
  const [f, setF] = useState(createInitialState);

  useEffect(() => {
    if (rooms.length === 0) return;
    setF((prev) => {
      if (rooms.includes(prev.ruangan)) {
        return prev;
      }
      return { ...prev, ruangan: rooms[0] ?? "" };
    });
  }, [rooms]);

  const valid =
    f.nama &&
    /^\d{16}$/.test(f.nik) &&
    /^\d{9,15}$/.test(f.telepon) &&
    f.kartu &&
    f.noRM &&
    f.namaPasien &&
    f.ruangan;

  const submit = (e:React.FormEvent)=>{
    e.preventDefault();
    if (!valid)
      return alert("Cek kembali input Anda. NIK 16 digit, telepon 9-15 digit, kartu dan ruangan wajib.");
    onSubmit({ nama:f.nama, nik:f.nik, telepon:f.telepon, alamat:f.alamat, kartu:f.kartu, tglPinjam:f.tgl, jamPinjam:f.jam, noRM: f.noRM, namaPasien:f.namaPasien, ruangan: f.ruangan });
    setF(createInitialState());
    //alert("Peminjaman disimpan ✅");
  };

  return (
    <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
      <div>
        <Label>Nama</Label>
        <Input value={f.nama} onChange={e=>setF({...f, nama:e.target.value})} required />
      </div>
      <div>
        <Label>NIK (16 digit)</Label>
        <Input value={f.nik} maxLength={16} onChange={e=>setF({...f, nik:e.target.value.replace(/[^0-9]/g,'')})} placeholder="3301xxxxxxxxxxxx" required />
      </div>
      <div>
        <Label>No. Telepon</Label>
        <Input value={f.telepon} onChange={e=>setF({...f, telepon:e.target.value.replace(/[^0-9]/g,'')})} placeholder="08xxxxxxxxxx" required />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label>No. Rekam Medis Pasien</Label>
          <Input
            value={f.noRM} maxLength={6}
            onChange={(e) => setF({ ...f, noRM: e.target.value.replace(/[^0-9]/g,'') })}
            placeholder="xxxxxx" required
          />
        </div>
        <div>
          <Label>Nama Pasien</Label>
          <Input
            value={f.namaPasien}
            onChange={(e) => setF({ ...f, namaPasien: e.target.value })}
            placeholder="Nama lengkap pasien" required
          />
        </div>
    </div>
      <div className="md:col-span-2">
        <Label>Alamat Penjaga</Label>
        <Textarea value={f.alamat} onChange={e=>setF({...f, alamat:e.target.value})} rows={2} required />
      </div>
      <div>
        <Label>Nama Ruangan</Label>
        <Select value={f.ruangan} onValueChange={(v) => setF({ ...f, ruangan: v })}>
          <SelectTrigger><SelectValue placeholder="Pilih ruangan" /></SelectTrigger>
          <SelectContent>
            {rooms.length === 0 ? (
              <div className="px-3 py-1 text-sm text-gray-500">Tidak ada ruangan tersedia</div>
            ) : (
              rooms.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>No. Kartu Jaga</Label>
        <Select value={f.kartu} onValueChange={(v)=>setF({...f, kartu:v})}>
          <SelectTrigger><SelectValue placeholder="Pilih kartu tersedia" /></SelectTrigger>
          <SelectContent>
            {cards.length===0 ? <div className="px-3 py-1 text-sm text-gray-500">Tidak ada kartu tersedia</div> :
            cards.map(k=> (<SelectItem key={k} value={k}>{k}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Tanggal Peminjaman</Label>
        <Input type="date" value={f.tgl} onChange={e=>setF({...f, tgl:e.target.value})} />
      </div>
      <div>
        <Label>Jam Peminjaman</Label>
        <Input type="time" value={f.jam} onChange={e=>setF({...f, jam:e.target.value})} />
      </div>
      <div className="md:col-span-2 flex gap-2 justify-end mt-2">
        <Button type="reset" variant="outline" onClick={() => setF(createInitialState())}>Reset</Button>
        <Button type="submit"><CheckCircle2 className="w-4 h-4 mr-2"/>Simpan</Button>
      </div>
    </form>
  );
}

function FormKembali({ onReturn }:{ onReturn: (idOrCard:string)=>void }){
  const [q, setQ] = useState("");
  const submit = (e:React.FormEvent)=>{ e.preventDefault(); if(!q) return; onReturn(q.trim()); setQ("");  };
  return (
    <form onSubmit={submit} className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-2">
        <Label>Masukkan No. Transaksi atau No. Kartu</Label>
        <Input placeholder="Contoh: TRX-002 atau KJ-002" value={q} onChange={e=>setQ(e.target.value)} />
      </div>
      <div className="flex items-end"><Button type="submit" className="w-full">Tandai Kembali</Button></div>
    </form>
  );
}

const formatDateTime = (dateStr?: string, timeStr?: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const hhmm = timeStr ?? d.toTimeString().slice(0, 5); // pakai jamKembali/jamPinjam kalau ada
    return `${dd}-${mm}-${yyyy} ${hhmm}`;
  };

function TableRiwayat({ data }: { data: Transaksi[] }) {
  const [page, setPage] = useState(0);

  useEffect(() => {
    const lastPage = Math.max(0, Math.ceil(data.length / PAGE_SIZE) - 1);
    if (page > lastPage) {
      setPage(lastPage);
    }
  }, [data.length, page]);

  const start = page * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, data.length);
  const visible = data.slice(start, end);
  const canPrev = page > 0;
  const canNext = end < data.length;
  const totalPages = Math.ceil(data.length / PAGE_SIZE);
  const displayPage = totalPages === 0 ? 0 : page + 1;

  return (
    <div className="overflow-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left border-b bg-gray-50">
            <th className="py-2 px-2">Nama Peminjam</th>
            <th className="px-2">NIK</th>
            <th className="px-2">Kartu</th>
            <th className="px-2">No. RM</th>
            <th className="px-2">Nama Pasien</th>
            <th className="px-2">Ruangan</th>
            <th className="px-2">Pinjam</th>
            <th className="px-2">Kembali</th>
            <th className="px-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((t) => {
            const kodeKartu = getKartuCode(t.kartu);
            return (
              <tr key={t.id} className="border-b">
                <td className="py-2 px-2 font-medium">{t.nama}</td>
                <td className="px-2">{t.nik}</td>
                <td className="px-2">{kodeKartu}</td>
                <td className="px-2">{t.noRM ?? "-"}</td>
                <td className="px-2">{t.namaPasien ?? "-"}</td>
                <td className="px-2">{t.ruangan ?? "-"}</td>
                <td className="px-2">{formatDateTime(t.tglPinjam, t.jamPinjam)}</td>
                <td className="px-2">{formatDateTime(t.tglKembali, t.jamKembali)}</td>
                <td className="px-2">
                  {t.status === "Dikembalikan" && (
                    <Badge variant="secondary" className="bg-green-100 text-green-700">
                      Dikembalikan
                    </Badge>
                  )}
                  {t.status === "Dipinjam" && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                      Dipinjam
                    </Badge>
                  )}
                  {t.status === "Terlambat" && (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                      Terlambat
                    </Badge>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {data.length === 0 ? (
        <p className="text-sm text-gray-500 py-6 text-center">Tidak ada data untuk filter saat ini.</p>
      ) : (
        <div className="flex flex-col gap-2 mt-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-gray-500">
            Menampilkan {start + 1}-{end} dari {data.length} transaksi
          </p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => canPrev && setPage((prev) => Math.max(0, prev - 1))}
              disabled={!canPrev}
            >
              Sebelumnya
            </Button>
            <span className="text-sm text-gray-500">
              Halaman {displayPage} dari {totalPages === 0 ? 0 : totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => canNext && setPage((prev) => prev + 1)}
              disabled={!canNext}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
function TambahKartu({ onAdd }: { onAdd: (no: string) => void }) {
  const [no, setNo] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!no.trim()) return;
    onAdd(no.trim());
    setNo("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-end">
      <div className="flex-1">
        <Label>Tambah No. Kartu Baru</Label>
        <Input
          placeholder="Mis. KJ-011"
          value={no}
          onChange={(e) => setNo(e.target.value.toUpperCase())}
        />
      </div>
      <Button type="submit">Tambah</Button>
    </form>
  );
}






























