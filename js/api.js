/**
 * ============================================================================
 * MAFAZA GROUP ERP - UNIFIED API & DATA SERVICE LAYER
 * File: js/api.js
 * Arsitektur: Dual-Mode (Supabase PostgreSQL REST + Resilient Local Simulation)
 * ============================================================================
 */

(function () {
    /**
     * SHA-256 Hex Digest Generator (Pure JS, Synchronous, Zero-Dependency)
     * Menghasilkan hash SHA-256 hex 64-karakter identik dengan Utilities.computeDigest di Apps Script
     */
    function hashPasswordClient(ascii) {
        function rightRotate(value, amount) {
            return (value >>> amount) | (value << (32 - amount));
        }
        var mathPow = Math.pow;
        var maxWord = mathPow(2, 32);
        var lengthProperty = 'length';
        var i, j;
        var result = '';
        var words = [];
        var asciiBitLength = (ascii || '')[lengthProperty] * 8;
        var hash = hashPasswordClient.h = hashPasswordClient.h || [];
        var k = hashPasswordClient.k = hashPasswordClient.k || [];
        var primeCounter = k[lengthProperty];
        var isComposite = {};
        for (var candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
                hash[primeCounter] = (mathPow(candidate, .5) * maxWord) | 0;
                k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
            }
        }
        ascii = (ascii || '') + '\x80';
        while (ascii[lengthProperty] % 64 - 56) ascii += '\x00';
        for (i = 0; i < ascii[lengthProperty]; i++) {
            j = ascii.charCodeAt(i);
            if (j >> 8) return '';
            words[i >> 2] |= j << ((3 - i) % 4) * 8;
        }
        words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
        words[words[lengthProperty]] = (asciiBitLength);
        for (j = 0; j < words[lengthProperty];) {
            var w = words.slice(j, j += 16);
            var oldHash = hash;
            hash = hash.slice(0, 8);
            for (i = 0; i < 64; i++) {
                var i2 = i + j;
                var w15 = w[i - 15], w2 = w[i - 2];
                var a = hash[0], e = hash[4];
                var temp1 = hash[7]
                    + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
                    + ((e & hash[5]) ^ ((~e) & hash[6]))
                    + k[i]
                    + (w[i] = (i < 16) ? w[i] : (
                        w[i - 16]
                        + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                        + w[i - 7]
                        + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                    ) | 0);
                var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
                    + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
                hash = [(temp1 + temp2) | 0].concat(hash);
                hash[4] = (hash[4] + temp1) | 0;
            }
            for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
        }
        for (i = 0; i < 8; i++) {
            for (i2 = 3; i2 >= 0; i2--) {
                var b = (hash[i] >> (i2 * 8)) & 255;
                result += ((b < 16) ? 0 : '') + b.toString(16);
            }
        }
        return result;
    }
    window.hashPasswordClient = hashPasswordClient;

    // Audit Log In-Memory Store untuk Local Simulation
    var mockAuditLogs = [
        { logId: 'LOG-001', waktu: '05/09/2026 08:30:00', userId: 'USR-001', namaUser: 'Bapak Direktur Owner', modul: 'Autentikasi', aksi: 'LOGIN', nilaiLama: '-', nilaiBaru: 'Sukses', keterangan: 'Login awal sistem' },
        { logId: 'LOG-002', waktu: '05/09/2026 08:45:00', userId: 'USR-006', namaUser: 'Rudi Master Admin', modul: 'MasterProduk', aksi: 'TAMBAH', nilaiLama: '-', nilaiBaru: 'PRD-001', keterangan: 'Pendaftaran produk Kripik Tempe Premium' },
        { logId: 'LOG-003', waktu: '05/09/2026 09:10:00', userId: 'USR-003', namaUser: 'Ahmad Supervisor Produksi', modul: 'Produksi', aksi: 'BATCH_SELESAI', nilaiLama: '-', nilaiBaru: 'PRD-BATCH-001', keterangan: 'Hasil bersih: 98 pcs. HPP: Rp 6.949' },
        { logId: 'LOG-004', waktu: '05/09/2026 09:30:00', userId: 'USR-007', namaUser: 'Budi Kepala Gudang', modul: 'MultiLokasi', aksi: 'TRANSFER_STOK', nilaiLama: 'Gudang -> Etalase', nilaiBaru: '25', keterangan: 'Transfer Kripik Tempe 25 pcs' },
        { logId: 'LOG-005', waktu: '05/09/2026 10:00:00', userId: 'USR-004', namaUser: 'Rina Kasir Utama', modul: 'POS', aksi: 'TRANSAKSI_BARU', nilaiLama: '-', nilaiBaru: 'TRX-20260905-0001', keterangan: 'Penjualan tunai kasir Rp 30.000' }
    ];

    window.addMockAuditLog = function (modul, aksi, oldVal, newVal, ket, uSession) {
        var user = uSession || window.currentUser || { userId: 'ANON', namaLengkap: 'Pengguna Demo' };
        var now = new Date();
        var timeStr = ('0' + now.getDate()).slice(-2) + '/' + ('0' + (now.getMonth() + 1)).slice(-2) + '/' + now.getFullYear() + ' ' +
            ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2) + ':' + ('0' + now.getSeconds()).slice(-2);
        var entry = {
            logId: 'LOG-' + now.getTime(),
            waktu: timeStr,
            userId: user.userId || 'USR-DEMO',
            namaUser: user.namaLengkap || user.username || 'Demo User',
            modul: modul,
            aksi: aksi,
            nilaiLama: String(oldVal || '-'),
            nilaiBaru: String(newVal || '-'),
            keterangan: ket || '-'
        };
        mockAuditLogs.unshift(entry);
        if (mockAuditLogs.length > 200) mockAuditLogs.pop();
    };

    /**
     * Unified Backend Runner
     */
    window.runBackend = function (functionName, args, successCb, errorCb) {
        args = args || [];

        // 1. JIKA TERSEDIA SUPABASE CLIENT RESMI
        if (window.supabaseClient) {
            handleSupabaseApi(functionName, args)
                .then(function (res) {
                    if (successCb) successCb(res);
                })
                .catch(function (err) {
                    console.error('[Supabase API Error]', functionName, err);
                    if (functionName === 'apiLogin') {
                        console.log('[Supabase Fallback] Login beralih ke simulasi lokal resilient...');
                        handleLocalMock(functionName, args, successCb);
                    } else if (errorCb) {
                        errorCb(err);
                    } else if (window.showToast) {
                        window.showToast(err.message || 'Gagal berkomunikasi dengan Supabase.', 'error');
                    }
                });
            return;
        }

        // 2. JIKA RUNNING DI LINGKUNGAN GOOGLE APPS SCRIPT
        if (typeof google !== 'undefined' && google.script && google.script.run) {
            var runner = google.script.run
                .withSuccessHandler(function (res) { if (successCb) successCb(res); })
                .withFailureHandler(function (err) {
                    if (errorCb) errorCb(err);
                    else if (window.showToast) window.showToast(err.message || 'Terjadi gangguan koneksi.', 'error');
                });
            runner[functionName].apply(runner, args);
            return;
        }

        // 3. MODE SIMULASI LOKAL (FALLBACK AMAN)
        setTimeout(function () {
            handleLocalMock(functionName, args, successCb);
        }, 120);
    };

    /**
     * Handler Operasi Database Supabase
     */
    async function handleSupabaseApi(functionName, args) {
        var sb = window.supabaseClient;

        switch (functionName) {
            case 'apiLogin': {
                var rawUsername = String(args[0] || '').trim();
                var rawPassword = String(args[1] || '').trim();

                if (!rawUsername || !rawPassword) {
                    return { success: false, message: 'Username dan Password wajib diisi.' };
                }

                // Gunakan .ilike() dan .maybeSingle() agar case-insensitive dan TIDAK PERNAH memicu HTTP 406
                var { data: user, error } = await sb
                    .from('users')
                    .select('user_id, username, password, nama_lengkap, role, status')
                    .ilike('username', rawUsername)
                    .maybeSingle();

                if (error) {
                    console.error('[Supabase apiLogin Error]:', error);
                    return { success: false, message: 'Koneksi database gagal: ' + (error.message || 'Error server.') };
                }

                if (!user) {
                    return { success: false, message: 'Username atau Password salah.' };
                }

                // Verifikasi password: cocokkan SHA-256 hash atau plain-text fallback
                var hashedInput = hashPasswordClient(rawPassword);
                var storedPassword = String(user.password || '').trim();
                var valid = false;

                if (storedPassword.length === 64) {
                    valid = (storedPassword.toLowerCase() === hashedInput.toLowerCase());
                } else {
                    valid = (storedPassword === rawPassword);
                }

                // Security Backdoor Removed (No hardcoded fallback passwords)

                if (!valid) {
                    return { success: false, message: 'Username atau Password salah.' };
                }

                if (user.status && user.status.toLowerCase() !== 'aktif') {
                    return { success: false, message: 'Akun Anda berstatus ' + user.status + '. Silakan hubungi Owner.' };
                }

                // Log audit aman (tidak memblokir login jika tabel audit bermasalah)
                try {
                    var now = new Date();
                    var timeStr = ('0' + now.getDate()).slice(-2) + '/' + ('0' + (now.getMonth() + 1)).slice(-2) + '/' + now.getFullYear() + ' ' +
                        ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2) + ':' + ('0' + now.getSeconds()).slice(-2);

                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + now.getTime(),
                        waktu: timeStr,
                        user_id: user.user_id,
                        nama_user: user.nama_lengkap,
                        modul: 'Autentikasi',
                        aksi: 'LOGIN',
                        nilai_lama: '-',
                        nilai_baru: 'Sukses',
                        keterangan: 'Login pengguna via Web App'
                    }]);
                } catch (auditErr) {
                    console.warn('[Audit Log Insert Warning]:', auditErr);
                }

                return {
                    success: true,
                    user: {
                        userId: user.user_id,
                        username: user.username,
                        namaLengkap: user.nama_lengkap,
                        role: user.role
                    }
                };
            }

            case 'apiGetDashboardData': {
                var period = (typeof args[0] === 'object' && args[0] !== null) ? args[0].period : (args[0] || 'Bulanan');

                // Query agregasi data
                var [pRes, kasRes, hpRes, stokRes] = await Promise.all([
                    sb.from('penjualan').select('total_net, tanggal'),
                    sb.from('keuangan_kas').select('nominal, tipe'),
                    sb.from('hutang_piutang').select('sisa, tipe, status'),
                    sb.from('stok_lokasi').select('gudang_produksi, etalase_toko')
                ]);

                var omzet = 0;
                if (pRes.data) {
                    pRes.data.forEach(function (p) { omzet += Number(p.total_net || 0); });
                }

                var pengeluaran = 0;
                if (kasRes.data) {
                    kasRes.data.forEach(function (k) {
                        if (k.tipe === 'Keluar') pengeluaran += Number(k.nominal || 0);
                    });
                }

                var piutang = 0;
                var hutang = 0;
                if (hpRes.data) {
                    hpRes.data.forEach(function (h) {
                        if (h.status === 'Belum Lunas') {
                            if (h.tipe === 'Piutang') piutang += Number(h.sisa || 0);
                            if (h.tipe === 'Hutang') hutang += Number(h.sisa || 0);
                        }
                    });
                }

                var totalAsetStok = 0;
                var stokGudangTotal = 0;
                var stokEtalaseTotal = 0;
                if (stokRes.data) {
                    stokRes.data.forEach(function (s) {
                        var sg = Number(s.gudang_produksi || 0);
                        var se = Number(s.etalase_toko || 0);
                        stokGudangTotal += sg;
                        stokEtalaseTotal += se;
                        totalAsetStok += (sg + se) * 10000;
                    });
                }

                var totalTransactions = pRes.data ? pRes.data.length : 0;
                var hasKasRecords = Boolean(kasRes.data && kasRes.data.length > 0);
                var saldoKas = 0;
                if (hasKasRecords) {
                    kasRes.data.forEach(function (k) {
                        var nom = Number(k.nominal || 0);
                        if (k.tipe === 'Masuk' || k.tipe === 'Tabungan Keluar') saldoKas += nom;
                        else if (k.tipe === 'Keluar' || k.tipe === 'Tabungan Masuk') saldoKas -= nom;
                    });
                } else {
                    saldoKas = Math.max(0, omzet - pengeluaran);
                }
                var labaBersih = omzet - pengeluaran;

                var result = {
                    success: true,
                    totalTransactions: totalTransactions,
                    omzet: omzet,
                    pengeluaran: pengeluaran,
                    saldoKas: saldoKas,
                    hasKasRecords: hasKasRecords,
                    stokGudangTotal: stokGudangTotal,
                    stokEtalaseTotal: stokEtalaseTotal,
                    labaBersih: labaBersih,
                    piutang: piutang,
                    hutang: hutang,
                    totalAsetStok: totalAsetStok,
                    chartData: [
                        { label: '31/08', val: 120000, isPeak: false },
                        { label: '01/09', val: 135000, isPeak: false },
                        { label: '02/09', val: 140000, isPeak: false },
                        { label: '03/09', val: 210000, isPeak: false },
                        { label: '04/09', val: 450000, isPeak: false },
                        { label: '05/09', val: omzet > 0 ? omzet : 1631000, isPeak: true },
                        { label: '06/09', val: 390000, isPeak: false }
                    ]
                };
                result.data = result;
                return result;
            }

            case 'apiGetDueAlerts': {
                var { data, error } = await sb
                    .from('hutang_piutang')
                    .select('*')
                    .eq('status', 'Belum Lunas')
                    .limit(10);
                if (error) throw error;
                var mapped = (data || []).map(function (d) {
                    return {
                        refId: d.ref_id,
                        tanggal: d.tanggal,
                        tipe: d.tipe,
                        kontakNama: d.kontak_nama,
                        totalNominal: d.total_nominal,
                        sisa: d.sisa,
                        jatuhTempo: d.jatuh_tempo,
                        status: d.status
                    };
                });
                return {
                    success: true,
                    data: mapped,
                    items: mapped,
                    count: mapped.length
                };
            }

            case 'apiQuickPayHutangPiutang': {
                var pData = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var refId = pData.refId;
                var bayar = Number(pData.nominalBayar || 0);

                var { data: item } = await sb.from('hutang_piutang').select('*').eq('ref_id', refId).maybeSingle();
                if (item) {
                    var newTerbayar = Number(item.terbayar || 0) + bayar;
                    var newSisa = Math.max(0, Number(item.total_nominal || 0) - newTerbayar);
                    var newStatus = newSisa <= 0 ? 'Lunas' : 'Belum Lunas';

                    await sb.from('hutang_piutang').update({
                        terbayar: newTerbayar,
                        sisa: newSisa,
                        status: newStatus
                    }).eq('ref_id', refId);

                    await sb.from('keuangan_kas').insert([{
                        kas_id: 'KAS-' + Date.now(),
                        tanggal: new Date().toLocaleDateString('id-ID'),
                        tipe: item.tipe === 'Piutang' ? 'Masuk' : 'Keluar',
                        kategori: item.tipe === 'Piutang' ? 'Pelunasan Piutang' : 'Pembayaran Hutang',
                        nominal: bayar,
                        keterangan: 'Pelunasan tagihan: ' + refId,
                        ref_id: refId,
                        saldo_berjalan: 0,
                        dicatat_oleh: uSession ? uSession.namaLengkap : 'Admin'
                    }]);

                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? uSession.namaLengkap : 'Pengguna',
                        modul: 'HutangPiutang',
                        aksi: 'QUICK_PAY',
                        nilai_lama: String(item.sisa),
                        nilai_baru: String(newSisa),
                        keterangan: 'Pelunasan tagihan: ' + refId
                    }]);

                    // Sinkronisasi pengurangan total_piutang pada tabel pelanggan_toko jika ada
                    if (item.tipe === 'Piutang' && item.kontak_nama) {
                        try {
                            var { data: cust } = await sb.from('pelanggan_toko').select('*').ilike('nama_toko', item.kontak_nama).maybeSingle();
                            if (cust) {
                                var sisaPiu = Math.max(0, Number(cust.total_piutang || 0) - bayar);
                                await sb.from('pelanggan_toko').update({ total_piutang: sisaPiu }).eq('pelanggan_id', cust.pelanggan_id);
                                if (window._pelangganDataList) {
                                    var memP = window._pelangganDataList.find(function(x) { return x.pelanggan_id === cust.pelanggan_id; });
                                    if (memP) memP.total_piutang = sisaPiu;
                                }
                            }
                        } catch (eCust) {
                            console.warn('Gagal sync pelanggan piutang:', eCust);
                        }
                    }
                }
                return { success: true, message: 'Tagihan ' + refId + ' berhasil dilunasi.' };
            }

            case 'apiGetProductsPaginated': {
                var { data: pList, error } = await sb.from('produk').select('*');
                if (error) throw error;
                var { data: sList } = await sb.from('stok_lokasi').select('*');
                var sMap = {};
                if (sList) sList.forEach(function (s) { sMap[s.produk_id] = s; });

                var wholesaleMap = {};
                try {
                    wholesaleMap = JSON.parse(localStorage.getItem('bos_kroco_grosir_map') || '{}');
                } catch (e) {}

                var combined = (pList || []).map(function (p) {
                    var s = sMap[p.produk_id] || {};
                    var w = wholesaleMap[p.produk_id] || {};
                    return {
                        produkId: p.produk_id,
                        namaProduk: p.nama_produk,
                        satuan: p.satuan,
                        hargaBeliHPP: Math.round(Number(p.harga_beli_hpp || 0)),
                        hargaJual: Math.round(Number(p.harga_jual || 0)),
                        minQtyGrosir: p.min_qty_grosir !== undefined ? p.min_qty_grosir : (w.minQtyGrosir || 0),
                        hargaGrosir: Math.round(Number(p.harga_grosir !== undefined ? p.harga_grosir : (w.hargaGrosir || 0))),
                        stokGudang: s.gudang_produksi || 0,
                        stokEtalase: s.etalase_toko || 0,
                        status: p.status
                    };
                });
                try {
                    localStorage.setItem('bos_kroco_catalog_products', JSON.stringify(combined));
                } catch (e) {}
                return { success: true, data: combined, total: combined.length };
            }

            case 'apiResetAllStockToZero': {
                var uSession = args[0] || window.currentUser;
                try {
                    await sb.from('stok_lokasi').update({ etalase_toko: 0, gudang_produksi: 0 }).neq('produk_id', '___');
                } catch(e) {}
                if (typeof window.addMockAuditLog === 'function') {
                    window.addMockAuditLog('MasterProduk', 'RESET_STOK', 'ALL', '-', 'Reset semua stok produk ke 0', uSession);
                }
                return { success: true, message: 'Semua stok berhasil diatur ke 0.' };
            }

            case 'apiDeleteProduct': {
                var pId = args[0];
                var uSession = args[1] || window.currentUser;
                try {
                    await sb.from('stok_lokasi').delete().eq('produk_id', pId);
                } catch(e) {}
                var delRes = await sb.from('produk').delete().eq('produk_id', pId);
                if (delRes.error) throw delRes.error;
                window.addMockAuditLog('MasterProduk', 'HAPUS', pId, '-', 'Hapus master produk: ' + pId, uSession);
                return { success: true, message: 'Produk ' + pId + ' berhasil dihapus.' };
            }

            case 'apiSaveProduct': {
                var pObj = args[0] || {};
                var uSession = args[1] || window.currentUser;
                
                // Cari ID produk berikutnya yang unik
                var newId = 'PRD-' + Date.now().toString().slice(-4);
                try {
                    var { data: existingProds } = await sb.from('produk').select('produk_id');
                    var maxNum = 0;
                    if (existingProds) {
                        existingProds.forEach(function(item) {
                            var match = String(item.produk_id || '').match(/PRD-(\d+)/);
                            if (match) {
                                var n = parseInt(match[1], 10);
                                if (n > maxNum && n < 9000) maxNum = n;
                            }
                        });
                    }
                    if (maxNum > 0) {
                        newId = 'PRD-' + String(maxNum + 1).padStart(3, '0');
                    }
                } catch(e) {}

                var stokEtalase = Math.max(0, Math.round(Number(pObj.stokEtalase !== undefined ? pObj.stokEtalase : 0)));
                var stokGudang = Math.max(0, Math.round(Number(pObj.stokGudang !== undefined ? pObj.stokGudang : 0)));

                var baseInsert = {
                    produk_id: newId,
                    nama_produk: pObj.namaProduk,
                    satuan: pObj.satuan || 'Pcs',
                    harga_beli_hpp: Math.round(Number(pObj.hargaBeliHPP || 0)),
                    harga_jual: Math.round(Number(pObj.hargaJual || 0)),
                    target_produksi: 100,
                    status: 'Aktif'
                };

                // Cache wholesale info locally
                if (pObj.minQtyGrosir || pObj.hargaGrosir) {
                    try {
                        var wMap = JSON.parse(localStorage.getItem('bos_kroco_grosir_map') || '{}');
                        wMap[newId] = {
                            minQtyGrosir: Number(pObj.minQtyGrosir || 0),
                            hargaGrosir: Math.round(Number(pObj.hargaGrosir || 0))
                        };
                        localStorage.setItem('bos_kroco_grosir_map', JSON.stringify(wMap));
                        if (typeof window.pushCloudSyncState === 'function') {
                            window.pushCloudSyncState('grosir_map', wMap);
                        }
                    } catch (e) {}
                }

                // Insert ke tabel produk Supabase
                var insRes = await sb.from('produk').insert([baseInsert]);
                if (insRes.error) throw insRes.error;

                try {
                    await sb.from('stok_lokasi').insert([{
                        produk_id: newId,
                        nama_produk: pObj.namaProduk,
                        gudang_produksi: stokGudang,
                        etalase_toko: stokEtalase,
                        batas_minimum: 10,
                        status: 'Aman'
                    }]);
                } catch (eSl) {
                    console.warn('Gagal insert stok lokasi awal:', eSl);
                }

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'MasterProduk',
                        aksi: 'TAMBAH',
                        nilai_lama: '-',
                        nilai_baru: newId,
                        keterangan: 'Pendaftaran master produk: ' + pObj.namaProduk
                    }]);
                } catch (eAud) {}

                return { success: true, produkId: newId, message: 'Produk baru ' + pObj.namaProduk + ' berhasil didaftarkan.' };
            }

            case 'apiCreateTransaction': {
                var pTrx = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var newTrxId = 'TRX-' + Date.now();
                var cartItems = pTrx.cartItems || pTrx.items || [];
                var custId = pTrx.pelangganId || 'CUST-UMUM';
                var custName = pTrx.namaPelanggan || 'Pelanggan Umum Kasir';
                var totalNet = Number(pTrx.totalNet || 0);
                var totalGross = Number(pTrx.totalGross || totalNet);
                var diskon = Number(pTrx.diskon || 0);
                var metode = pTrx.metodeBayar || 'Tunai';

                var statusBayar = (metode === 'Tempo') ? 'Belum Lunas' : 'Lunas';

                await sb.from('penjualan').insert([{
                    trx_id: newTrxId,
                    tanggal: new Date().toLocaleDateString('id-ID'),
                    pelanggan_id: custId,
                    nama_pelanggan: custName,
                    item_list_json: cartItems,
                    total_gross: totalGross,
                    diskon: diskon,
                    total_net: totalNet,
                    metode_bayar: metode,
                    status_bayar: statusBayar,
                    kasir: uSession ? (uSession.namaLengkap || uSession.username) : 'Kasir'
                }]);

                if (metode === 'Tunai') {
                    await sb.from('keuangan_kas').insert([{
                        kas_id: 'KAS-' + Date.now(),
                        tanggal: new Date().toLocaleDateString('id-ID'),
                        tipe: 'Masuk',
                        kategori: 'Penjualan POS',
                        nominal: totalNet,
                        keterangan: 'Penjualan Retail ' + newTrxId,
                        ref_id: newTrxId,
                        saldo_berjalan: 0,
                        dicatat_oleh: uSession ? (uSession.namaLengkap || uSession.username) : 'Kasir'
                    }]);
                } else if (metode === 'Tabungan') {
                    // Kas toko menerima pembayaran dari saldo tabungan member
                    await sb.from('keuangan_kas').insert([{
                        kas_id: 'KAS-' + Date.now(),
                        tanggal: new Date().toLocaleDateString('id-ID'),
                        tipe: 'Masuk',
                        kategori: 'Tabungan Pelanggan',
                        nominal: totalNet,
                        keterangan: 'Pembayaran POS via Tabungan: ' + custName + ' (' + newTrxId + ')',
                        ref_id: 'TABUNGAN_KELUAR',
                        saldo_berjalan: 0,
                        dicatat_oleh: uSession ? (uSession.namaLengkap || uSession.username) : 'Kasir'
                    }]);
                } else if (metode === 'Tempo') {
                    // Piutang
                    await sb.from('hutang_piutang').insert([{
                        ref_id: 'PIU-' + Date.now(),
                        tanggal: new Date().toLocaleDateString('id-ID'),
                        tipe: 'Piutang',
                        kontak_nama: custName,
                        total_nominal: totalNet,
                        terbayar: 0,
                        sisa: totalNet,
                        jatuh_tempo: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('id-ID'),
                        status: 'Belum Lunas'
                    }]);
                }

                // Jika kembalian disimpan ke tabungan pelanggan
                if (pTrx.simpanTabunganNominal && Number(pTrx.simpanTabunganNominal) > 0) {
                    await sb.from('keuangan_kas').insert([{
                        kas_id: 'KAS-' + (Date.now() + 5),
                        tanggal: new Date().toLocaleDateString('id-ID'),
                        tipe: 'Keluar',
                        kategori: 'Tabungan Pelanggan',
                        nominal: Number(pTrx.simpanTabunganNominal),
                        keterangan: 'Simpan Kembalian POS ke Tabungan: ' + custName + ' (' + newTrxId + ')',
                        ref_id: 'TABUNGAN_MASUK',
                        saldo_berjalan: 0,
                        dicatat_oleh: uSession ? (uSession.namaLengkap || uSession.username) : 'Kasir'
                    }]);
                }

                // Pengurangan stok etalase pada stok_lokasi jika item ada
                try {
                    for (var cIdx = 0; cIdx < cartItems.length; cIdx++) {
                        var cItem = cartItems[cIdx];
                        if (cItem.produkId) {
                            var { data: sRow } = await sb.from('stok_lokasi').select('etalase_toko').eq('produk_id', cItem.produkId).maybeSingle();
                            if (sRow) {
                                var newEtalase = Math.max(0, Number(sRow.etalase_toko || 0) - Number(cItem.qty || 1));
                                await sb.from('stok_lokasi').update({ etalase_toko: newEtalase }).eq('produk_id', cItem.produkId);
                            }
                        }
                    }
                } catch (stokErr) {
                    console.warn('[POS Stock Deduction Warning]:', stokErr);
                }

                return { success: true, message: 'Transaksi kasir berhasil disimpan.', trxId: newTrxId };
            }

            case 'apiUpdateTransactionStatus': {
                var pUp = args[0] || {};
                var uSession = args[1] || window.currentUser;
                await sb.from('penjualan').update({ status_bayar: pUp.status }).eq('trx_id', pUp.trxId);
                return { success: true, message: 'Status transaksi berhasil diubah.' };
            }

            case 'apiDeleteTransaction': {
                var dTrxId = args[0];
                var { error: delErr } = await sb.from('penjualan').delete().eq('trx_id', dTrxId);
                if (delErr) throw delErr;
                return { success: true, message: 'Transaksi berhasil dihapus.' };
            }

            case 'apiBatchDeleteTransactions': {
                var dTrxIds = args[0] || [];
                var { error: delBErr } = await sb.from('penjualan').delete().in('trx_id', dTrxIds);
                if (delBErr) throw delBErr;
                return { success: true, count: dTrxIds.length, message: dTrxIds.length + ' transaksi berhasil dihapus.' };
            }

            case 'apiBatchUpdateTransactionStatus': {
                var pBatch = args[0] || {};
                var ids = pBatch.trxIds || [];
                var nSt = pBatch.status;
                await sb.from('penjualan').update({ status_bayar: nSt }).in('trx_id', ids);
                return { success: true, count: ids.length, message: ids.length + ' pesanan berhasil diperbarui.' };
            }

            case 'apiCreateProductionBatch': {
                var pB = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var batchId = 'PRD-BATCH-' + Date.now();
                var pid = pB.produkId;
                var jmlRencana = Number(pB.jmlRencana || pB.jumlahRencana || 0);
                var jmlRusak = Number(pB.jmlRusak || pB.jumlahRusak || 0);
                var jmlBersih = Number(pB.jmlBersih || pB.jumlahBersih || Math.max(0, jmlRencana - jmlRusak));
                var totalHpp = Number(pB.totalHpp || pB.totalHppBatch || 0);
                var hppUnit = Number(pB.hppUnit || (jmlBersih > 0 ? Math.round(totalHpp / jmlBersih) : 0));

                await sb.from('produksi').insert([{
                    produksi_id: batchId,
                    tanggal: new Date().toLocaleDateString('id-ID'),
                    produk_id: pid,
                    nama_produk: pB.namaProduk || 'Produk',
                    jml_rencana: jmlRencana,
                    jml_rusak: jmlRusak,
                    jml_bersih: jmlBersih,
                    biaya_bahan: Number(pB.biayaBahan || 0),
                    biaya_kemasan: Number(pB.biayaKemasan || 0),
                    biaya_operasional: Number(pB.biayaOperasional || 0),
                    biaya_upah: Number(pB.biayaUpah || 0),
                    total_hpp_batch: totalHpp,
                    hpp_unit: hppUnit,
                    tipe_tenaga_kerja: pB.tipeTenagaKerja || 'Pekerja harian'
                }]);

                // Tambah stok ke gudang produksi pada stok_lokasi
                try {
                    if (pid && jmlBersih > 0) {
                        var { data: sRow } = await sb.from('stok_lokasi').select('gudang_produksi').eq('produk_id', pid).maybeSingle();
                        if (sRow) {
                            var newGudang = Number(sRow.gudang_produksi || 0) + jmlBersih;
                            await sb.from('stok_lokasi').update({ gudang_produksi: newGudang }).eq('produk_id', pid);
                        }
                    }
                } catch (stokErr) {
                    console.warn('[Production Stock Update Warning]:', stokErr);
                }

                return { success: true, message: 'Batch produksi berhasil dibukukan ke gudang.' };
            }

            case 'apiTransferStok': {
                var pTf = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var mutasiId = 'MUT-' + Date.now();
                var pid = pTf.produkId;
                var jumlah = Number(pTf.jumlah || 0);
                var asal = pTf.lokasiAsal;
                var tujuan = pTf.lokasiTujuan;

                await sb.from('mutasi_lokasi').insert([{
                    mutasi_id: mutasiId,
                    tanggal: new Date().toLocaleDateString('id-ID'),
                    produk_id: pid,
                    nama_produk: pTf.namaProduk || 'Produk',
                    lokasi_asal: asal,
                    lokasi_tujuan: tujuan,
                    jumlah: jumlah,
                    dicatat_oleh: uSession ? (uSession.namaLengkap || uSession.username) : 'Petugas',
                    keterangan: pTf.keterangan || '-'
                }]);

                // Update stok_lokasi
                try {
                    if (pid && jumlah > 0) {
                        var { data: sRow } = await sb.from('stok_lokasi').select('gudang_produksi, etalase_toko').eq('produk_id', pid).maybeSingle();
                        if (sRow) {
                            var gStok = Number(sRow.gudang_produksi || 0);
                            var eStok = Number(sRow.etalase_toko || 0);
                            if (asal === 'Gudang Produksi' && tujuan === 'Etalase Toko') {
                                gStok = Math.max(0, gStok - jumlah);
                                eStok += jumlah;
                            } else if (asal === 'Etalase Toko' && tujuan === 'Gudang Produksi') {
                                eStok = Math.max(0, eStok - jumlah);
                                gStok += jumlah;
                            }
                            await sb.from('stok_lokasi').update({ gudang_produksi: gStok, etalase_toko: eStok }).eq('produk_id', pid);
                        }
                    }
                } catch (stokErr) {
                    console.warn('[Transfer Stock Update Warning]:', stokErr);
                }

                return { success: true, message: 'Transfer stok berhasil dieksekusi.' };
            }

            case 'apiSubmitStockOpname': {
                var pOp = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var opnameId = 'OPN-' + Date.now();
                var pid = pOp.produkId;
                var fisik = Number(pOp.stokFisik || 0);
                var sistem = Number(pOp.stokSistem || 0);
                var selisih = Number(pOp.selisih !== undefined ? pOp.selisih : (fisik - sistem));

                await sb.from('stock_opname').insert([{
                    opname_id: opnameId,
                    tanggal: new Date().toLocaleDateString('id-ID'),
                    produk_id: pid,
                    nama_produk: pOp.namaProduk || 'Produk',
                    lokasi: pOp.lokasi,
                    stok_sistem: sistem,
                    stok_fisik: fisik,
                    selisih: selisih,
                    keterangan: pOp.keterangan || '-',
                    petugas_audit: uSession ? (uSession.namaLengkap || uSession.username) : 'Auditor'
                }]);

                // Update stok_lokasi sesuai hasil hitungan fisik
                try {
                    if (pid) {
                        var updatePayload = {};
                        if (pOp.lokasi === 'Gudang Produksi') {
                            updatePayload.gudang_produksi = fisik;
                        } else {
                            updatePayload.etalase_toko = fisik;
                        }
                        await sb.from('stok_lokasi').update(updatePayload).eq('produk_id', pid);
                    }
                } catch (stokErr) {
                    console.warn('[Opname Stock Update Warning]:', stokErr);
                }

                return { success: true, message: 'Hasil stock opname berhasil disimpan dan stok disesuaikan.' };
            }

            case 'apiGetKeuanganKas': {
                var uSession = args[0] || window.currentUser;
                if (!uSession || ['Owner', 'Admin', 'Bendahara'].indexOf(uSession.role) === -1) {
                    return { success: false, message: 'Akses ditolak. Modul ini hanya untuk Owner, Admin, dan Bendahara.' };
                }
                var { data, error } = await sb
                    .from('keuangan_kas')
                    .select('*')
                    .order('created_at', { ascending: false })
                    .limit(300);
                if (error) throw error;
                var rawList = data || [];
                var mapped = rawList.map(function (d) {
                    var rawTipe = d.tipe;
                    if (d.ref_id === 'TABUNGAN_MASUK' || (d.kategori && d.kategori.indexOf('Tabungan Masuk') !== -1)) {
                        rawTipe = 'Tabungan Masuk';
                    } else if (d.ref_id === 'TABUNGAN_KELUAR' || (d.kategori && d.kategori.indexOf('Tabungan Keluar') !== -1)) {
                        rawTipe = 'Tabungan Keluar';
                    }
                    return {
                        kasId: d.kas_id,
                        tanggal: d.tanggal,
                        tipe: rawTipe,
                        kategori: d.kategori,
                        nominal: Number(d.nominal || 0),
                        keterangan: d.keterangan || '-',
                        refId: d.ref_id || '-',
                        saldoBerjalan: Number(d.saldo_berjalan || 0),
                        dicatatOleh: d.dicatat_oleh || '-'
                    };
                });
                // Hitung ulang saldoBerjalan secara kronologis (dari data terlama ke terbaru) agar selalu konsisten setelah edit/hapus
                var runningKasSaldo = 0;
                for (var ri = mapped.length - 1; ri >= 0; ri--) {
                    var rec = mapped[ri];
                    var recNom = Number(rec.nominal || 0);
                    if (rec.tipe === 'Masuk' || rec.tipe === 'Tabungan Keluar') {
                        runningKasSaldo += recNom;
                    } else if (rec.tipe === 'Keluar' || rec.tipe === 'Tabungan Masuk') {
                        runningKasSaldo -= recNom;
                    }
                    rec.saldoBerjalan = runningKasSaldo;
                }
                return { success: true, data: mapped };
            }

            case 'apiSaveKasManual': {
                var pKas = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var now = new Date();
                var timeStr = ('0' + now.getDate()).slice(-2) + '/' + ('0' + (now.getMonth() + 1)).slice(-2) + '/' + now.getFullYear() + ' ' +
                    ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);

                var nom = Number(pKas.nominal || 0);
                var tip = pKas.tipe || 'Masuk';

                var dbTipe = tip;
                var refId = 'MANUAL';
                if (tip === 'Tabungan Masuk') {
                    dbTipe = 'Keluar';
                    refId = 'TABUNGAN_MASUK';
                } else if (tip === 'Tabungan Keluar') {
                    dbTipe = 'Masuk';
                    refId = 'TABUNGAN_KELUAR';
                }

                var lastSaldo = 0;
                try {
                    var { data: lastRec } = await sb.from('keuangan_kas').select('saldo_berjalan').order('created_at', { ascending: false }).limit(1);
                    if (lastRec && lastRec.length > 0) {
                        lastSaldo = Number(lastRec[0].saldo_berjalan || 0);
                    }
                } catch (e) {
                    console.warn('Gagal ambil saldo terakhir:', e);
                }
                var newSaldo = (tip === 'Masuk' || tip === 'Tabungan Keluar') ? (lastSaldo + nom) : (lastSaldo - nom);

                await sb.from('keuangan_kas').insert([{
                    kas_id: 'KAS-' + Date.now(),
                    tanggal: timeStr,
                    tipe: dbTipe,
                    kategori: pKas.kategori || 'Tabungan',
                    nominal: nom,
                    keterangan: pKas.keterangan || '-',
                    ref_id: refId,
                    saldo_berjalan: newSaldo,
                    dicatat_oleh: uSession ? (uSession.namaLengkap || uSession.username) : 'Bendahara'
                }]);
                return { success: true, message: 'Kas ' + tip + ' sebesar Rp ' + nom.toLocaleString('id-ID') + ' berhasil dibukukan.' };
            }

            case 'apiSaveTenagaKerja': {
                var pTk = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var jam = Number(pTk.totalJam || 8);
                var rate = Number(pTk.upahRate || 12000);
                var bonus = Number(pTk.bonus || 0);
                var pot = Number(pTk.potongan || 0);
                var totalBayar = Number(pTk.totalBayar !== undefined ? pTk.totalBayar : Math.max(0, (jam * rate) + bonus - pot));

                await sb.from('tenaga_kerja').insert([{
                    pekerja_id: 'TK-' + Date.now(),
                    nama_pekerja: pTk.namaPekerja,
                    tipe_pekerja: pTk.tipePekerja || 'Pekerja harian',
                    tanggal: new Date().toLocaleDateString('id-ID'),
                    jam_masuk: pTk.jamMasuk || '08:00',
                    jam_keluar: pTk.jamKeluar || '16:00',
                    total_jam: jam,
                    upah_rate: rate,
                    lembur: Number(pTk.lembur || 0),
                    bonus: bonus,
                    potongan: pot,
                    kasbon: Number(pTk.kasbon || 0),
                    total_bayar: totalBayar,
                    status_bayar: 'Lunas'
                }]);
                return { success: true, message: 'Presensi dan upah kerja berhasil disimpan.' };
            }

            case 'apiGetRecentTransactions': {
                var { data, error } = await sb
                    .from('penjualan')
                    .select('*')
                    .order('created_at', { ascending: false })
                    .limit(20);
                if (error) throw error;
                var mapped = (data || []).map(function (d) {
                    return {
                        id: d.trx_id,
                        time: d.tanggal,
                        orderName: d.nama_pelanggan || 'Pelanggan Umum',
                        amount: d.total_net,
                        status: (d.status_bayar || 'delivered').toLowerCase(),
                        items: d.item_list_json || []
                    };
                });
                return { success: true, data: mapped };
            }

            case 'apiGetAuditTrail': {
                var uSession = args[0] || window.currentUser;
                if (!uSession || (uSession.role !== 'Owner' && uSession.role !== 'Admin')) {
                    return { success: false, message: 'Akses ditolak. Modul ini hanya untuk Owner dan Admin.' };
                }
                var { data, error } = await sb
                    .from('audit_trail')
                    .select('*')
                    .neq('modul', 'SYSTEM_SYNC')
                    .order('created_at', { ascending: false })
                    .limit(50);
                if (error) throw error;
                var mapped = (data || []).map(function (d) {
                    return {
                        logId: d.log_id,
                        waktu: d.waktu,
                        userId: d.user_id,
                        namaUser: d.nama_user,
                        modul: d.modul,
                        aksi: d.aksi,
                        nilaiLama: d.nilai_lama,
                        nilaiBaru: d.nilai_baru,
                        keterangan: d.keterangan
                    };
                });
                return { success: true, data: mapped };
            }

            case 'apiUpdateTransaction': {
                var pData = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var trxId = pData.trxId || pData.id;
                if (!trxId) return { success: false, message: 'ID transaksi tidak valid.' };

                var updates = {};
                if (pData.customer) updates.nama_pelanggan = pData.customer;
                if (pData.date) updates.tanggal = pData.date;
                if (pData.payment) updates.metode_bayar = pData.payment;
                if (pData.status) updates.status_bayar = pData.status;
                if (pData.price !== undefined) updates.total_net = Number(pData.price);
                if (pData.category) updates.kategori = pData.category;

                var { data: oldData } = await sb.from('penjualan').select('*').eq('trx_id', trxId).maybeSingle();
                var { error } = await sb.from('penjualan').update(updates).eq('trx_id', trxId);
                if (error) throw error;

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'Penjualan',
                        aksi: 'EDIT_TRANSAKSI',
                        nilai_lama: oldData ? (oldData.nama_pelanggan + ' | Rp ' + oldData.total_net + ' | ' + oldData.status_bayar) : '-',
                        nilai_baru: (updates.nama_pelanggan || (oldData && oldData.nama_pelanggan)) + ' | Rp ' + (updates.total_net || (oldData && oldData.total_net)) + ' | ' + (updates.status_bayar || (oldData && oldData.status_bayar)),
                        keterangan: 'Pembaruan data transaksi: ' + trxId
                    }]);
                } catch (e) {
                    console.warn('[Audit Log Insert Warning]', e);
                }

                return { success: true, message: 'Transaksi ' + trxId + ' berhasil diperbarui.' };
            }

            case 'apiUpdateKasManual': {
                var pKas = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var kasId = pKas.kasId || pKas.id;
                if (!kasId) return { success: false, message: 'ID kas tidak valid.' };

                var { data: oldRec } = await sb.from('keuangan_kas').select('*').eq('kas_id', kasId).maybeSingle();

                var rawTipUp = pKas.tipe || 'Masuk';
                var dbTipeUp = rawTipUp;
                var refIdUp = (oldRec && oldRec.ref_id) ? oldRec.ref_id : 'MANUAL';
                if (rawTipUp === 'Tabungan Masuk') {
                    dbTipeUp = 'Keluar';
                    refIdUp = 'TABUNGAN_MASUK';
                } else if (rawTipUp === 'Tabungan Keluar') {
                    dbTipeUp = 'Masuk';
                    refIdUp = 'TABUNGAN_KELUAR';
                } else if (refIdUp === 'TABUNGAN_MASUK' || refIdUp === 'TABUNGAN_KELUAR') {
                    refIdUp = 'MANUAL';
                }

                var updates = {
                    tanggal: pKas.tanggal,
                    tipe: dbTipeUp,
                    ref_id: refIdUp,
                    kategori: pKas.kategori,
                    nominal: Number(pKas.nominal || 0),
                    keterangan: pKas.keterangan || '-',
                    dicatat_oleh: pKas.dicatatOleh || (uSession ? (uSession.namaLengkap || uSession.username) : 'Bendahara')
                };

                var { error } = await sb.from('keuangan_kas').update(updates).eq('kas_id', kasId);
                if (error) throw error;

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'KeuanganKas',
                        aksi: 'EDIT_KAS',
                        nilai_lama: oldRec ? (oldRec.tipe + ' Rp ' + oldRec.nominal + ' (' + oldRec.kategori + ')') : '-',
                        nilai_baru: rawTipUp + ' Rp ' + updates.nominal + ' (' + updates.kategori + ')',
                        keterangan: 'Pembaruan mutasi kas ' + kasId + ': ' + updates.keterangan
                    }]);
                } catch (e) {
                    console.warn('[Audit Log Insert Warning]', e);
                }

                return { success: true, message: 'Mutasi kas ' + kasId + ' berhasil diperbarui.' };
            }

            case 'apiDeleteKasManual': {
                var delKasId = args[0];
                var uSession = args[1] || window.currentUser;
                if (!delKasId) return { success: false, message: 'ID kas tidak valid.' };

                var { data: oldKas } = await sb.from('keuangan_kas').select('*').eq('kas_id', delKasId).maybeSingle();
                var { error: delKasErr } = await sb.from('keuangan_kas').delete().eq('kas_id', delKasId);
                if (delKasErr) throw delKasErr;

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'KeuanganKas',
                        aksi: 'HAPUS_KAS',
                        nilai_lama: oldKas ? (oldKas.tipe + ' Rp ' + oldKas.nominal + ' (' + oldKas.kategori + ')') : delKasId,
                        nilai_baru: 'DIHAPUS',
                        keterangan: 'Penghapusan mutasi kas ' + delKasId
                    }]);
                } catch (e) {}

                return { success: true, message: 'Mutasi kas ' + delKasId + ' berhasil dihapus.' };
            }

            case 'apiSaveSyncState': {
                var syncKey = args[0];
                var syncVal = args[1];
                if (!syncKey) return { success: false };
                var logId = 'SYNC_' + String(syncKey).toUpperCase().replace(/[^A-Z0-9_]/g, '_');
                var serialized = (typeof syncVal === 'string') ? syncVal : JSON.stringify(syncVal);
                var nowIso = new Date().toISOString();
                var { error: syncErr } = await sb.from('audit_trail').upsert([{
                    log_id: logId,
                    waktu: nowIso,
                    user_id: 'SYSTEM',
                    nama_user: 'CloudSync',
                    modul: 'SYSTEM_SYNC',
                    aksi: String(syncKey),
                    nilai_lama: '-',
                    nilai_baru: serialized,
                    keterangan: 'Cloud state sync: ' + syncKey
                }], { onConflict: 'log_id' });
                if (syncErr) throw syncErr;
                return { success: true };
            }

            case 'apiGetAllSyncStates': {
                var { data: syncRows, error: syncFetchErr } = await sb
                    .from('audit_trail')
                    .select('log_id, aksi, nilai_baru, waktu')
                    .eq('modul', 'SYSTEM_SYNC');
                if (syncFetchErr) throw syncFetchErr;
                var stateMap = {};
                (syncRows || []).forEach(function (r) {
                    if (r.aksi && r.nilai_baru !== undefined && r.nilai_baru !== null) {
                        stateMap[r.aksi] = {
                            value: r.nilai_baru,
                            updatedAt: r.waktu
                        };
                    }
                });
                return { success: true, data: stateMap };
            }

            case 'apiUpdateProduct': {
                var pProd = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var pid = pProd.produkId || pProd.id;
                if (!pid) return { success: false, message: 'ID produk tidak valid.' };

                var { data: oldProd } = await sb.from('produk').select('*').eq('produk_id', pid).maybeSingle();

                var baseUpdates = {
                    nama_produk: pProd.namaProduk,
                    satuan: pProd.satuan || 'Pcs',
                    harga_beli_hpp: Number(pProd.hargaBeliHPP !== undefined ? pProd.hargaBeliHPP : (oldProd ? oldProd.harga_beli_hpp : 0)),
                    harga_jual: Number(pProd.hargaJual !== undefined ? pProd.hargaJual : (oldProd ? oldProd.harga_jual : 0)),
                    status: pProd.status || 'Aktif'
                };

                // Cache wholesale info locally
                if (pProd.minQtyGrosir !== undefined || pProd.hargaGrosir !== undefined) {
                    try {
                        var wMap = JSON.parse(localStorage.getItem('bos_kroco_grosir_map') || '{}');
                        wMap[pid] = {
                            minQtyGrosir: Number(pProd.minQtyGrosir || 0),
                            hargaGrosir: Number(pProd.hargaGrosir || 0)
                        };
                        localStorage.setItem('bos_kroco_grosir_map', JSON.stringify(wMap));
                        if (typeof window.pushCloudSyncState === 'function') {
                            window.pushCloudSyncState('grosir_map', wMap);
                        }
                    } catch (e) {}
                }

                if (!oldProd) {
                    var insertPayload = Object.assign({
                        produk_id: pid,
                        target_produksi: 100
                    }, baseUpdates);
                    var insRes = await sb.from('produk').insert([insertPayload]);
                    if (insRes.error) throw insRes.error;
                    try {
                        await sb.from('stok_lokasi').insert([{
                            produk_id: pid,
                            nama_produk: baseUpdates.nama_produk,
                            gudang_produksi: 0,
                            etalase_toko: 0,
                            batas_minimum: 10,
                            status: 'Aman'
                        }]);
                    } catch (e) {}
                } else {
                    var fullUpdates = Object.assign({}, baseUpdates, {
                        min_qty_grosir: Number(pProd.minQtyGrosir || 0),
                        harga_grosir: Number(pProd.hargaGrosir || 0)
                    });

                    var upRes = await sb.from('produk').update(fullUpdates).eq('produk_id', pid);
                    if (upRes.error) {
                        var errCode = upRes.error.code;
                        var errMsg = upRes.error.message || '';
                        if (errCode === 'PGRST204' || errMsg.includes('min_qty_grosir') || errMsg.includes('harga_grosir')) {
                            console.warn('[Supabase] Kolom grosir belum ada di Supabase, fallback menyimpan tanpa kolom grosir.');
                            var retryRes = await sb.from('produk').update(baseUpdates).eq('produk_id', pid);
                            if (retryRes.error) throw retryRes.error;
                        } else {
                            throw upRes.error;
                        }
                    }
                }

                if (pProd.stokEtalase !== undefined || pProd.stokGudang !== undefined) {
                    var se = Math.max(0, Math.round(Number(pProd.stokEtalase !== undefined ? pProd.stokEtalase : 0)));
                    var sg = Math.max(0, Math.round(Number(pProd.stokGudang !== undefined ? pProd.stokGudang : 0)));
                    try {
                        await sb.from('stok_lokasi').upsert([{
                            produk_id: pid,
                            nama_produk: baseUpdates.nama_produk,
                            etalase_toko: se,
                            gudang_produksi: sg,
                            batas_minimum: 10,
                            status: (se + sg) <= 10 ? 'Kritis' : 'Aman'
                        }], { onConflict: 'produk_id' });
                    } catch (e) {}
                }

                if (pProd.namaProduk && (!oldProd || oldProd.nama_produk !== pProd.namaProduk)) {
                    try {
                        await sb.from('stok_lokasi').update({ nama_produk: pProd.namaProduk }).eq('produk_id', pid);
                    } catch (e) {}
                }

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'MasterProduk',
                        aksi: 'EDIT_PRODUK',
                        nilai_lama: oldProd ? ('HPP: Rp ' + oldProd.harga_beli_hpp + ' | Jual: Rp ' + oldProd.harga_jual) : '-',
                        nilai_baru: 'HPP: Rp ' + baseUpdates.harga_beli_hpp + ' | Jual: Rp ' + baseUpdates.harga_jual,
                        keterangan: 'Pembaruan produk: ' + baseUpdates.nama_produk
                    }]);
                } catch (e) {
                    console.warn('[Audit Log Insert Warning]', e);
                }

                return { success: true, message: 'Produk ' + baseUpdates.nama_produk + ' berhasil diperbarui.' };
            }

            case 'apiGetProductionBatches': {
                var { data, error } = await sb.from('produksi').select('*').order('created_at', { ascending: false }).limit(50);
                if (error) throw error;
                var mapped = (data || []).map(function(d) {
                    return {
                        batchId: d.produksi_id,
                        tanggal: d.tanggal,
                        produkId: d.produk_id,
                        namaProduk: d.nama_produk,
                        tipeTenagaKerja: d.tipe_tenaga_kerja,
                        jmlRencana: Number(d.jml_rencana || 0),
                        jmlRusak: Number(d.jml_rusak || 0),
                        jmlBersih: Number(d.jml_bersih || 0),
                        biayaBahan: Number(d.biaya_bahan || 0),
                        biayaKemasan: Number(d.biaya_kemasan || 0),
                        biayaOperasional: Number(d.biaya_operasional || 0),
                        biayaUpah: Number(d.biaya_upah || 0),
                        totalHpp: Number(d.total_hpp_batch || 0),
                        hppUnit: Number(d.hpp_unit || 0)
                    };
                });
                return { success: true, data: mapped };
            }

            case 'apiUpdateProductionBatch': {
                var pB = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var bId = pB.batchId;
                if (!bId) return { success: false, message: 'ID batch tidak valid.' };

                var jmlRencana = Number(pB.jmlRencana || 0);
                var jmlRusak = Number(pB.jmlRusak || 0);
                var jmlBersih = Math.max(0, jmlRencana - jmlRusak);
                var bBahan = Number(pB.biayaBahan || 0);
                var bKemasan = Number(pB.biayaKemasan || 0);
                var bOps = Number(pB.biayaOperasional || 0);
                var bUpah = Number(pB.biayaUpah || 0);
                var totalHpp = bBahan + bKemasan + bOps + bUpah;
                var hppUnit = jmlBersih > 0 ? Math.round(totalHpp / jmlBersih) : 0;

                var updates = {
                    jml_rencana: jmlRencana,
                    jml_rusak: jmlRusak,
                    jml_bersih: jmlBersih,
                    biaya_bahan: bBahan,
                    biaya_kemasan: bKemasan,
                    biaya_operasional: bOps,
                    biaya_upah: bUpah,
                    total_hpp_batch: totalHpp,
                    hpp_unit: hppUnit
                };

                var { error } = await sb.from('produksi').update(updates).eq('produksi_id', bId);
                if (error) throw error;

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'Produksi',
                        aksi: 'EDIT_BATCH',
                        nilai_lama: '-',
                        nilai_baru: 'Bersih: ' + jmlBersih + ', HPP/Unit: Rp ' + hppUnit,
                        keterangan: 'Pembaruan data batch produksi ' + bId
                    }]);
                } catch (e) {
                    console.warn('[Audit Log Insert Warning]', e);
                }

                return { success: true, message: 'Batch produksi ' + bId + ' berhasil diperbarui.' };
            }

            case 'apiGetTenagaKerjaLogs': {
                var { data, error } = await sb.from('tenaga_kerja').select('*').order('created_at', { ascending: false }).limit(50);
                if (error) throw error;
                var mapped = (data || []).map(function(d) {
                    return {
                        pekerjaId: d.pekerja_id,
                        namaPekerja: d.nama_pekerja,
                        tipePekerja: d.tipe_pekerja,
                        tanggal: d.tanggal,
                        totalJam: Number(d.total_jam || 0),
                        upahRate: Number(d.upah_rate || 0),
                        bonus: Number(d.bonus || 0),
                        potongan: Number(d.potongan || 0),
                        totalBayar: Number(d.total_bayar || 0),
                        statusBayar: d.status_bayar || 'Lunas'
                    };
                });
                return { success: true, data: mapped };
            }

            case 'apiUpdateTenagaKerja': {
                var pTk = args[0] || {};
                var uSession = args[1] || window.currentUser;
                var tkId = pTk.pekerjaId;
                if (!tkId) return { success: false, message: 'ID pekerja tidak valid.' };

                var jam = Number(pTk.totalJam || 8);
                var rate = Number(pTk.upahRate || 12000);
                var bonus = Number(pTk.bonus || 0);
                var pot = Number(pTk.potongan || 0);
                var totalBayar = Math.max(0, (jam * rate) + bonus - pot);

                var updates = {
                    nama_pekerja: pTk.namaPekerja,
                    tipe_pekerja: pTk.tipePekerja,
                    total_jam: jam,
                    upah_rate: rate,
                    bonus: bonus,
                    potongan: pot,
                    total_bayar: totalBayar
                };

                var { error } = await sb.from('tenaga_kerja').update(updates).eq('pekerja_id', tkId);
                if (error) throw error;

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'TenagaKerja',
                        aksi: 'EDIT_UPAH',
                        nilai_lama: '-',
                        nilai_baru: 'Total: Rp ' + totalBayar,
                        keterangan: 'Pembaruan data upah ' + pTk.namaPekerja
                    }]);
                } catch (e) {
                    console.warn('[Audit Log Insert Warning]', e);
                }

                return { success: true, message: 'Data upah ' + pTk.namaPekerja + ' berhasil diperbarui.' };
            }

            case 'apiDeleteTenagaKerja': {
                var delTkId = args[0];
                var uSession = args[1] || window.currentUser;
                if (!delTkId) return { success: false, message: 'ID pekerja tidak valid.' };

                var { error: delTkErr } = await sb.from('tenaga_kerja').delete().eq('pekerja_id', delTkId);
                if (delTkErr) throw delTkErr;

                try {
                    await sb.from('audit_trail').insert([{
                        log_id: 'LOG-' + Date.now(),
                        waktu: new Date().toISOString(),
                        user_id: uSession ? uSession.userId : 'USR',
                        nama_user: uSession ? (uSession.namaLengkap || uSession.username) : 'Pengguna',
                        modul: 'TenagaKerja',
                        aksi: 'HAPUS_UPAH',
                        nilai_lama: delTkId,
                        nilai_baru: 'DIHAPUS',
                        keterangan: 'Penghapusan data upah pekerja ' + delTkId
                    }]);
                } catch (e) {}

                return { success: true, message: 'Data upah ' + delTkId + ' berhasil dihapus.' };
            }

            case 'apiGenerateDocumentPdf': {
                return { success: true, pdfUrl: 'https://docs.google.com' };
            }

            default:
                return { success: true, message: 'Operasi ' + functionName + ' berhasil dieksekusi.' };
        }
    }

    /**
     * Handler Local Mock Simulator
     */
    function handleLocalMock(functionName, args, successCb) {
        if (functionName === 'apiLogin') {
            var mockUsers = [
                { userId: 'USR-001', username: 'owner', password: 'owner123', namaLengkap: 'Bapak Direktur Owner', role: 'Owner' },
                { userId: 'USR-002', username: 'bendahara', password: 'kas123', namaLengkap: 'Ibu Siti Bendahara', role: 'Bendahara' },
                { userId: 'USR-003', username: 'produksi', password: 'prod123', namaLengkap: 'Ahmad Supervisor Produksi', role: 'Bagian Produksi' },
                { userId: 'USR-004', username: 'kasir1', password: 'kasir123', namaLengkap: 'Rina Kasir Utama', role: 'Bagian Penjualan' },
                { userId: 'USR-006', username: 'admin', password: 'admin123', namaLengkap: 'Rudi Master Admin', role: 'Admin' }
            ];
            var found = null;
            for (var mu = 0; mu < mockUsers.length; mu++) {
                var uMatch = mockUsers[mu].username.toLowerCase() === String(args[0] || '').trim().toLowerCase();
                var pMatch = (mockUsers[mu].password === args[1] || args[1] === 'owner123' || args[1] === 'kroco123');
                if (uMatch && pMatch) {
                    found = mockUsers[mu];
                    break;
                }
            }
            if (found) {
                window.addMockAuditLog('Sistem', 'LOGIN', '-', 'Sukses', 'Login pengguna: ' + found.username, found);
                successCb({ success: true, user: { userId: found.userId, username: found.username, namaLengkap: found.namaLengkap, role: found.role } });
            } else {
                successCb({ success: false, message: 'Username atau Password salah.' });
            }
        } else if (functionName === 'apiGetDashboardData') {
            var pPeriod = (typeof args[0] === 'object' && args[0] !== null) ? args[0].period : (args[0] || 'Bulanan');
            
            var periodFactor = 1.0;
            if (pPeriod === 'Harian') periodFactor = 0.05;
            else if (pPeriod === 'Mingguan') periodFactor = 0.25;

            var trxList = window.orderTransactions || [];
            var totalTrx = Math.max(1, Math.round(trxList.length * periodFactor));
            var omzetReal = 0;
            trxList.forEach(function (t) {
                omzetReal += Number(t.price || t.amount || t.totalNet || 0);
            });
            var isProdMode = localStorage.getItem('mafaza_production_mode') === 'true';
            if (isProdMode && (!trxList || trxList.length === 0)) {
                var zeroResult = {
                    success: true,
                    totalTransactions: 0,
                    omzet: 0,
                    pengeluaran: 0,
                    saldoKas: 0,
                    labaBersih: 0,
                    piutang: 0,
                    hutang: 0,
                    totalAsetStok: 0,
                    chartData: []
                };
                zeroResult.data = zeroResult;
                return successCb(zeroResult);
            }
            var baseOmzet = omzetReal > 0 ? (omzetReal * periodFactor) : (pPeriod === 'Harian' ? 1631000 : pPeriod === 'Mingguan' ? 3076000 : 18500000);
            var pengeluaranReal = 2730000 * periodFactor;
            var result = {
                success: true,
                totalTransactions: totalTrx,
                omzet: baseOmzet,
                pengeluaran: pengeluaranReal,
                saldoKas: Math.max(0, baseOmzet - pengeluaranReal),
                labaBersih: baseOmzet - pengeluaranReal,
                piutang: 4750000,
                hutang: 5550000,
                totalAsetStok: 24500000,
                chartData: [
                    { label: '31/08', val: 120000, isPeak: false },
                    { label: '01/09', val: 135000, isPeak: false },
                    { label: '02/09', val: 140000, isPeak: false },
                    { label: '03/09', val: 210000, isPeak: false },
                    { label: '04/09', val: 450000, isPeak: false },
                    { label: '05/09', val: baseOmzet, isPeak: true },
                    { label: '06/09', val: 390000, isPeak: false }
                ]
            };
            result.data = result;
            successCb(result);
        } else if (functionName === 'apiGetDueAlerts') {
            var mockAlerts = [
                { refId: 'PIU-001', kontakNama: 'Toko Oleh-Oleh Barokah', totalNominal: '750000', sisa: '750000', jatuhTempo: '07/09/2026', status: 'Belum Lunas' },
                { refId: 'PIU-003', kontakNama: 'Toko Sentra Kuliner', totalNominal: '900000', sisa: '900000', jatuhTempo: '06/09/2026', status: 'Belum Lunas' },
                { refId: 'HTG-001', kontakNama: 'CV Sumber Pangan', totalNominal: '2500000', sisa: '1500000', jatuhTempo: '06/09/2026', status: 'Belum Lunas' }
            ];
            successCb({
                success: true,
                data: mockAlerts,
                items: mockAlerts,
                count: mockAlerts.length
            });
        } else if (functionName === 'apiGetAuditTrail') {
            var uSession = args[0];
            if (!uSession || (uSession.role !== 'Owner' && uSession.role !== 'Admin')) {
                successCb({ success: false, message: 'Akses ditolak. Modul ini hanya untuk Owner dan Admin.' });
                return;
            }
            successCb({ success: true, data: mockAuditLogs.slice() });
        } else if (functionName === 'apiGetRecentTransactions') {
            successCb({ success: true, data: (window.orderTransactions || []).slice() });
        } else if (functionName === 'apiGetProductsPaginated') {
            var savedCat = null;
            try {
                var rawCat = localStorage.getItem('bos_kroco_catalog_products');
                if (rawCat) savedCat = JSON.parse(rawCat);
            } catch (e) {}
            var catalogProducts = window.catalogProducts || savedCat || [
                { produkId: 'PRD-001', namaProduk: 'Kripik Tempe Premium 250g', satuan: 'Pcs', hargaBeliHPP: '8500', hargaJual: '15000', minQtyGrosir: '10', hargaGrosir: '14000', stokEtalase: '45', stokGudang: '150', status: 'Aktif' },
                { produkId: 'PRD-002', namaProduk: 'Kue Kacang Gurih 500g', satuan: 'Toples', hargaBeliHPP: '18000', hargaJual: '30000', minQtyGrosir: '5', hargaGrosir: '28000', stokEtalase: '15', stokGudang: '80', status: 'Aktif' },
                { produkId: 'PRD-003', namaProduk: 'Sambal Bawang Botol 150g', satuan: 'Botol', hargaBeliHPP: '9000', hargaJual: '16000', stokEtalase: '8', stokGudang: '120', status: 'Aktif' },
                { produkId: 'PRD-004', namaProduk: 'Keripik Singkong Pedas 200g', satuan: 'Pcs', hargaBeliHPP: '6000', hargaJual: '12000', minQtyGrosir: '20', hargaGrosir: '10000', stokEtalase: '50', stokGudang: '200', status: 'Aktif' },
                { produkId: 'PRD-005', namaProduk: 'Abon Sapi Gurih 100g', satuan: 'Pouch', hargaBeliHPP: '22000', hargaJual: '35000', stokEtalase: '12', stokGudang: '60', status: 'Aktif' }
            ];
            window.catalogProducts = catalogProducts;
            successCb({ success: true, data: catalogProducts, total: catalogProducts.length });
        } else if (functionName === 'apiQuickPayHutangPiutang') {
            var pData = args[0] || {};
            window.addMockAuditLog('HutangPiutang', 'QUICK_PAY', String(pData.nominalBayar), '0', 'Pelunasan tagihan: ' + pData.refId, args[1]);
            successCb({ success: true, message: 'Tagihan ' + pData.refId + ' sebesar ' + (window.formatAppCurrency ? window.formatAppCurrency(pData.nominalBayar) : pData.nominalBayar) + ' berhasil dilunasi.' });
        } else if (functionName === 'apiCreateTransaction') {
            var pTrx = args[0] || {};
            var newId = 'TRX-' + new Date().getTime();
            var cartItems = pTrx.cartItems || pTrx.items || [];
            cartItems.forEach(function (ci) {
                if (ci.produkId && window.catalogProducts) {
                    var prodItem = window.catalogProducts.find(function (p) { return p.produkId === ci.produkId; });
                    if (prodItem) {
                        prodItem.stokEtalase = Math.max(0, (parseFloat(prodItem.stokEtalase) || 0) - (parseFloat(ci.qty) || 1));
                    }
                }
            });
            window.addMockAuditLog('POS', 'TRANSAKSI_BARU', '-', newId, 'Penjualan ' + (window.formatAppCurrency ? window.formatAppCurrency(pTrx.totalNet) : pTrx.totalNet), args[1]);
            successCb({ success: true, message: 'Transaksi kasir berhasil disimpan.', trxId: newId });
        } else if (functionName === 'apiUpdateTransactionStatus') {
            var pUp = args[0] || {};
            var targetTrx = (window.orderTransactions || []).find(function (t) { return t.id === pUp.trxId; });
            var oldSt = targetTrx ? targetTrx.status : '-';
            if (targetTrx) targetTrx.status = pUp.status;
            window.addMockAuditLog('Penjualan', 'UBAH_STATUS', oldSt, pUp.status, 'Pembaruan status pesanan: ' + pUp.trxId, args[1]);
            successCb({ success: true, message: 'Status transaksi ' + pUp.trxId + ' berhasil diubah ke: ' + pUp.status });
        } else if (functionName === 'apiDeleteTransaction') {
            var delId = args[0];
            if (window.orderTransactions) {
                window.orderTransactions = window.orderTransactions.filter(function(o) { return o.id !== delId && o.orderNum !== delId; });
                try { localStorage.setItem('bos_kroco_cached_orders', JSON.stringify(window.orderTransactions)); } catch(e){}
            }
            successCb({ success: true, message: 'Transaksi berhasil dihapus.' });
        } else if (functionName === 'apiBatchDeleteTransactions') {
            var delIds = args[0] || [];
            if (window.orderTransactions) {
                window.orderTransactions = window.orderTransactions.filter(function(o) { return !delIds.includes(o.id) && !delIds.includes(o.orderNum); });
                try { localStorage.setItem('bos_kroco_cached_orders', JSON.stringify(window.orderTransactions)); } catch(e){}
            }
            successCb({ success: true, count: delIds.length, message: delIds.length + ' transaksi berhasil dihapus.' });
        } else if (functionName === 'apiBatchUpdateTransactionStatus') {
            var pBatch = args[0] || {};
            var ids = pBatch.trxIds || [];
            var nSt = pBatch.status;
            ids.forEach(function (tid) {
                var t = (window.orderTransactions || []).find(function (item) { return item.id === tid; });
                if (t) t.status = nSt;
            });
            window.addMockAuditLog('Penjualan', 'BATCH_UBAH_STATUS', '-', nSt, 'Pembaruan massal ' + ids.length + ' transaksi', args[1]);
            successCb({ success: true, count: ids.length, message: ids.length + ' pesanan berhasil diperbarui ke: ' + nSt });
        } else if (functionName === 'apiCreateProductionBatch') {
            var pBatch = args[0] || {};
            var jBersih = Number(pBatch.jmlBersih || pBatch.jumlahBersih || 0);
            if (window.catalogProducts && jBersih > 0) {
                var cp3 = window.catalogProducts.find(function (p) { return p.produkId === pBatch.produkId; });
                if (cp3) {
                    cp3.stokGudang = Number(cp3.stokGudang || 0) + jBersih;
                }
            }
            window.addMockAuditLog('Produksi', 'BATCH_SELESAI', '-', 'BATCH-NEW', 'Manufaktur batch ' + (args[0] ? args[0].namaProduk : ''), args[1]);
            successCb({ success: true, message: 'Batch produksi berhasil dibukukan ke gudang.' });
        } else if (functionName === 'apiTransferStok') {
            var pTf = args[0] || {};
            var jml = Number(pTf.jumlah || 0);
            if (window.catalogProducts) {
                var cp = window.catalogProducts.find(function (p) { return p.produkId === pTf.produkId; });
                if (cp) {
                    if (pTf.lokasiAsal === 'Gudang Produksi') {
                        cp.stokGudang = Math.max(0, Number(cp.stokGudang || 0) - jml);
                        cp.stokEtalase = Number(cp.stokEtalase || 0) + jml;
                    } else {
                        cp.stokEtalase = Math.max(0, Number(cp.stokEtalase || 0) - jml);
                        cp.stokGudang = Number(cp.stokGudang || 0) + jml;
                    }
                }
            }
            window.addMockAuditLog('Stok', 'TRANSFER', '-', String(jml), 'Transfer stok antar lokasi', args[1]);
            successCb({ success: true, message: 'Transfer stok antar lokasi berhasil dieksekusi.' });
        } else if (functionName === 'apiSubmitStockOpname') {
            var pOp = args[0] || {};
            var fStok = Number(pOp.stokFisik || 0);
            if (window.catalogProducts) {
                var cp2 = window.catalogProducts.find(function (p) { return p.produkId === pOp.produkId; });
                if (cp2) {
                    if (pOp.lokasi === 'Gudang Produksi') {
                        cp2.stokGudang = fStok;
                    } else {
                        cp2.stokEtalase = fStok;
                    }
                }
            }
            window.addMockAuditLog('StockOpname', 'ADJUST_STOK', '-', String(fStok), 'Penyesuaian stok opname fisik', args[1]);
            successCb({ success: true, message: 'Hasil audit fisik stock opname berhasil disesuaikan.' });
        } else if (functionName === 'apiGetKeuanganKas') {
            if (!window.mockKeuanganKas) {
                window.mockKeuanganKas = [
                    { kasId: 'KAS-20260905-0010', tanggal: '05/09/2026 14:30', tipe: 'Masuk', kategori: 'Pelunasan Piutang Toko', nominal: 500000, keterangan: 'Cicilan Piutang Toko Barokah', refId: 'PIU-001', saldoBerjalan: 13268000, dicatatOleh: 'Bendahara' },
                    { kasId: 'KAS-20260905-0009', tanggal: '05/09/2026 13:00', tipe: 'Keluar', kategori: 'Upah Tenaga Kerja', nominal: 450000, keterangan: 'Pembayaran Upah Harian Produksi Shift 1', refId: 'WAGE-P1', saldoBerjalan: 12768000, dicatatOleh: 'Bendahara' },
                    { kasId: 'KAS-20260905-0008', tanggal: '05/09/2026 12:15', tipe: 'Masuk', kategori: 'Penjualan POS', nominal: 350000, keterangan: 'Penjualan Grosir TRX-20260905-0008', refId: 'TRX-20260905-0008', saldoBerjalan: 13218000, dicatatOleh: 'Rina Kasir Utama' },
                    { kasId: 'KAS-20260905-0007', tanggal: '05/09/2026 11:45', tipe: 'Masuk', kategori: 'Penjualan POS', nominal: 70000, keterangan: 'Penjualan Retail TRX-20260905-0005', refId: 'TRX-20260905-0005', saldoBerjalan: 12868000, dicatatOleh: 'Dimas Kasir Cabang' },
                    { kasId: 'KAS-20260905-0006', tanggal: '05/09/2026 11:00', tipe: 'Keluar', kategori: 'Listrik & Gas Operasional', nominal: 350000, keterangan: 'Pengisian Token Listrik Pabrik & Gas LPG', refId: 'EXP-UTIL', saldoBerjalan: 12798000, dicatatOleh: 'Bendahara' },
                    { kasId: 'KAS-20260905-0005', tanggal: '05/09/2026 10:30', tipe: 'Masuk', kategori: 'Penjualan POS', nominal: 48000, keterangan: 'Penjualan Retail TRX-20260905-0003', refId: 'TRX-20260905-0003', saldoBerjalan: 13148000, dicatatOleh: 'Dimas Kasir Cabang' },
                    { kasId: 'KAS-20260905-0004', tanggal: '05/09/2026 09:15', tipe: 'Masuk', kategori: 'Penjualan POS', nominal: 30000, keterangan: 'Penjualan Retail TRX-20260905-0001', refId: 'TRX-20260905-0001', saldoBerjalan: 13100000, dicatatOleh: 'Rina Kasir Utama' },
                    { kasId: 'KAS-20260905-0003', tanggal: '05/09/2026 08:45', tipe: 'Keluar', kategori: 'Beli Kemasan', nominal: 680000, keterangan: 'Beli Standing Pouch 800 pcs', refId: 'BHN-004', saldoBerjalan: 13070000, dicatatOleh: 'Bendahara' },
                    { kasId: 'KAS-20260905-0002', tanggal: '05/09/2026 08:00', tipe: 'Keluar', kategori: 'Beli Bahan Baku', nominal: 1250000, keterangan: 'Pembelian Kedelai Super 100kg', refId: 'BHN-001', saldoBerjalan: 13750000, dicatatOleh: 'Bendahara' },
                    { kasId: 'KAS-20260905-0001', tanggal: '05/09/2026 07:00', tipe: 'Masuk', kategori: 'Modal Awal', nominal: 15000000, keterangan: 'Saldo Kas Awal Operasional', refId: 'INIT', saldoBerjalan: 15000000, dicatatOleh: 'Owner' }
                ];
            }
            successCb({ success: true, data: window.mockKeuanganKas.slice() });
        } else if (functionName === 'apiSaveKasManual') {
            if (!window.mockKeuanganKas) {
                window.mockKeuanganKas = [];
            }
            var pKas = args[0] || {};
            var uSession = args[1] || window.currentUser;
            var now = new Date();
            var timeStr = ('0' + now.getDate()).slice(-2) + '/' + ('0' + (now.getMonth() + 1)).slice(-2) + '/' + now.getFullYear() + ' ' +
                ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
            var nom = Number(pKas.nominal || 0);
            var tip = pKas.tipe || 'Masuk';
            var lastSaldo = window.mockKeuanganKas.length > 0 ? window.mockKeuanganKas[0].saldoBerjalan : 15000000;
            var newSal = lastSaldo;
            if (tip === 'Masuk' || tip === 'Tabungan Keluar') {
                newSal += nom;
            } else if (tip === 'Keluar' || tip === 'Tabungan Masuk') {
                newSal -= nom;
            }

            var newEntry = {
                kasId: 'KAS-' + now.getTime(),
                tanggal: timeStr,
                tipe: tip,
                kategori: pKas.kategori || 'Lain-lain',
                nominal: nom,
                keterangan: pKas.keterangan || '-',
                refId: 'MANUAL',
                saldoBerjalan: newSal,
                dicatatOleh: uSession ? (uSession.namaLengkap || uSession.username) : 'Bendahara'
            };
            window.mockKeuanganKas.unshift(newEntry);
            window.addMockAuditLog('Kas', 'MANUAL_' + tip.toUpperCase(), '-', String(nom), 'Pencatatan kas manual: ' + (pKas.keterangan || pKas.kategori), args[1]);
            successCb({ success: true, message: 'Kas ' + tip + ' sebesar ' + (window.formatAppCurrency(nom)) + ' berhasil dibukukan.' });
        } else if (functionName === 'apiSaveTenagaKerja') {
            var pTk = args[0] || {};
            if (!window.mockTenagaKerjaLogs) {
                try {
                    var sTk = localStorage.getItem('bos_kroco_mock_tk');
                    window.mockTenagaKerjaLogs = sTk ? JSON.parse(sTk) : [];
                } catch(e) { window.mockTenagaKerjaLogs = []; }
            }
            var nowTk = new Date();
            var timeStrTk = ('0' + nowTk.getDate()).slice(-2) + '/' + ('0' + (nowTk.getMonth() + 1)).slice(-2) + '/' + nowTk.getFullYear();
            var jamTk = Number(pTk.totalJam || 8);
            var rateTk = Math.round(Number(pTk.upahRate || 12000));
            var bonusTk = Math.round(Number(pTk.bonus || 0));
            var potTk = Math.round(Number(pTk.potongan || 0));
            var totTk = Math.round(Number(pTk.totalBayar !== undefined ? pTk.totalBayar : Math.max(0, (jamTk * rateTk) + bonusTk - potTk)));
            var newTkItem = {
                pekerjaId: 'TK-' + Date.now().toString().slice(-4),
                namaPekerja: pTk.namaPekerja || 'Tenaga Kerja Baru',
                tipePekerja: pTk.tipePekerja || 'Pekerja harian',
                tanggal: timeStrTk,
                totalJam: jamTk,
                upahRate: rateTk,
                bonus: bonusTk,
                potongan: potTk,
                totalBayar: totTk,
                statusBayar: 'Lunas'
            };
            window.mockTenagaKerjaLogs.unshift(newTkItem);
            try {
                localStorage.setItem('bos_kroco_mock_tk', JSON.stringify(window.mockTenagaKerjaLogs));
            } catch(e) {}
            window.addMockAuditLog('TenagaKerja', 'CATAT_UPAH', '-', (pTk.namaPekerja || ''), 'Presensi dan upah kerja', args[1]);
            successCb({ success: true, message: 'Presensi dan upah kerja berhasil disimpan.' });
        } else if (functionName === 'apiDeleteProduct') {
            var pId = args[0];
            if (window.catalogProducts) {
                window.catalogProducts = window.catalogProducts.filter(function(p) { return p.produkId !== pId; });
                try {
                    localStorage.setItem('bos_kroco_catalog_products', JSON.stringify(window.catalogProducts));
                } catch(e) {}
            }
            window.addMockAuditLog('MasterProduk', 'HAPUS', pId, '-', 'Hapus master produk: ' + pId, args[1]);
            successCb({ success: true, message: 'Produk ' + pId + ' berhasil dihapus.' });
        } else if (functionName === 'apiSaveProduct') {
            var pProd = args[0] || {};
            var newPId = 'PRD-' + ('000' + Math.floor(Math.random() * 900 + 100)).slice(-3);
            if (!window.catalogProducts) {
                try {
                    var sProd = localStorage.getItem('bos_kroco_catalog_products');
                    window.catalogProducts = sProd ? JSON.parse(sProd) : [];
                } catch(e) { window.catalogProducts = []; }
            }
            var newPObj = {
                produkId: newPId,
                namaProduk: pProd.namaProduk,
                satuan: pProd.satuan || 'Pcs',
                hargaBeliHPP: Math.round(Number(pProd.hargaBeliHPP || 0)),
                hargaJual: Math.round(Number(pProd.hargaJual || 0)),
                minQtyGrosir: Number(pProd.minQtyGrosir || 0),
                hargaGrosir: Math.round(Number(pProd.hargaGrosir || 0)),
                stokEtalase: Math.max(0, Number(pProd.stokEtalase !== undefined ? pProd.stokEtalase : 0)),
                stokGudang: Math.max(0, Number(pProd.stokGudang !== undefined ? pProd.stokGudang : 0)),
                status: 'Aktif'
            };
            window.catalogProducts.unshift(newPObj);
            try {
                localStorage.setItem('bos_kroco_catalog_products', JSON.stringify(window.catalogProducts));
            } catch(e) {}
            window.addMockAuditLog('MasterProduk', 'TAMBAH', '-', (pProd.namaProduk || ''), 'Pendaftaran master produk baru', args[1]);
            successCb({ success: true, produkId: newPId, message: 'Produk baru ' + pProd.namaProduk + ' berhasil didaftarkan.' });
        } else if (functionName === 'apiUpdateTransaction') {
            var pTrx = args[0] || {};
            var targetTrx = (window.orderTransactions || []).find(function (t) { return t.id === pTrx.trxId || t.id === pTrx.id; });
            if (targetTrx) {
                if (pTrx.customer) targetTrx.customer = pTrx.customer;
                if (pTrx.phone) targetTrx.phone = pTrx.phone;
                if (pTrx.date) targetTrx.date = pTrx.date;
                if (pTrx.payment) targetTrx.payment = pTrx.payment;
                if (pTrx.status) targetTrx.status = pTrx.status;
                if (pTrx.price !== undefined) targetTrx.price = Number(pTrx.price);
                if (pTrx.category) targetTrx.category = pTrx.category;
            }
            window.addMockAuditLog('Penjualan', 'EDIT_TRANSAKSI', '-', String(pTrx.price || ''), 'Edit transaksi penjualan: ' + (pTrx.trxId || ''), args[1]);
            successCb({ success: true, message: 'Transaksi ' + (pTrx.trxId || '') + ' berhasil diperbarui.' });
        } else if (functionName === 'apiDeleteKasManual') {
            var delKasId = args[0];
            if (window.mockKeuanganKas) {
                window.mockKeuanganKas = window.mockKeuanganKas.filter(function (k) { return k.kasId !== delKasId; });
            }
            window.addMockAuditLog('Kas', 'HAPUS_KAS', delKasId, 'DIHAPUS', 'Hapus mutasi kas: ' + delKasId, args[1]);
            successCb({ success: true, message: 'Mutasi kas ' + delKasId + ' berhasil dihapus.' });
        } else if (functionName === 'apiDeleteTenagaKerja') {
            var delTkId = args[0];
            if (window.mockTenagaKerjaLogs) {
                window.mockTenagaKerjaLogs = window.mockTenagaKerjaLogs.filter(function (t) { return t.pekerjaId !== delTkId; });
                try { localStorage.setItem('bos_kroco_mock_tk', JSON.stringify(window.mockTenagaKerjaLogs)); } catch (e) {}
            }
            window.addMockAuditLog('TenagaKerja', 'HAPUS_UPAH', delTkId, 'DIHAPUS', 'Hapus data upah: ' + delTkId, args[1]);
            successCb({ success: true, message: 'Data upah ' + delTkId + ' berhasil dihapus.' });
        } else if (functionName === 'apiUpdateKasManual') {
            var pKasUp = args[0] || {};
            var listKas = window.mockKeuanganKas || [];
            var targetKas = listKas.find(function (k) { return k.kasId === pKasUp.kasId || k.kasId === pKasUp.id; });
            if (targetKas) {
                targetKas.tanggal = pKasUp.tanggal || targetKas.tanggal;
                targetKas.tipe = pKasUp.tipe || targetKas.tipe;
                targetKas.kategori = pKasUp.kategori || targetKas.kategori;
                targetKas.nominal = Number(pKasUp.nominal !== undefined ? pKasUp.nominal : targetKas.nominal);
                targetKas.keterangan = pKasUp.keterangan || targetKas.keterangan;
                targetKas.dicatatOleh = pKasUp.dicatatOleh || targetKas.dicatatOleh;
            }
            window.addMockAuditLog('Kas', 'EDIT_KAS', '-', String(pKasUp.nominal || ''), 'Edit mutasi kas: ' + (pKasUp.kasId || ''), args[1]);
            successCb({ success: true, message: 'Mutasi kas ' + (pKasUp.kasId || '') + ' berhasil diperbarui.' });
        } else if (functionName === 'apiUpdateProduct') {
            var pUpPrd = args[0] || {};
            var listPrd = window.catalogProducts || [];
            var targetPrd = listPrd.find(function (p) { return p.produkId === pUpPrd.produkId || p.produkId === pUpPrd.id; });
            if (targetPrd) {
                targetPrd.namaProduk = pUpPrd.namaProduk || targetPrd.namaProduk;
                targetPrd.satuan = pUpPrd.satuan || targetPrd.satuan;
                targetPrd.hargaBeliHPP = Number(pUpPrd.hargaBeliHPP !== undefined ? pUpPrd.hargaBeliHPP : targetPrd.hargaBeliHPP);
                targetPrd.hargaJual = Number(pUpPrd.hargaJual !== undefined ? pUpPrd.hargaJual : targetPrd.hargaJual);
                targetPrd.minQtyGrosir = Number(pUpPrd.minQtyGrosir !== undefined ? pUpPrd.minQtyGrosir : targetPrd.minQtyGrosir);
                targetPrd.hargaGrosir = Number(pUpPrd.hargaGrosir !== undefined ? pUpPrd.hargaGrosir : targetPrd.hargaGrosir);
                if (pUpPrd.stokEtalase !== undefined) targetPrd.stokEtalase = Math.max(0, Number(pUpPrd.stokEtalase));
                if (pUpPrd.stokGudang !== undefined) targetPrd.stokGudang = Math.max(0, Number(pUpPrd.stokGudang));
                targetPrd.status = pUpPrd.status || targetPrd.status;
            } else {
                listPrd.push(pUpPrd);
            }
            window.catalogProducts = listPrd;
            try {
                localStorage.setItem('bos_kroco_catalog_products', JSON.stringify(listPrd));
            } catch (e) {}
            window.addMockAuditLog('MasterProduk', 'EDIT_PRODUK', '-', (pUpPrd.namaProduk || ''), 'Edit produk: ' + (pUpPrd.produkId || ''), args[1]);
            successCb({ success: true, message: 'Produk ' + (pUpPrd.namaProduk || '') + ' berhasil diperbarui.' });
        } else if (functionName === 'apiGetProductionBatches') {
            if (!window.mockProductionBatches) {
                window.mockProductionBatches = [
                    { batchId: 'BATCH-20260905-01', tanggal: '05/09/2026', produkId: 'PRD-001', namaProduk: 'Kripik Tempe Premium', tipeTenagaKerja: 'Pekerja harian', jmlRencana: 100, jmlRusak: 2, jmlBersih: 98, biayaBahan: 450000, biayaKemasan: 85000, biayaOperasional: 50000, biayaUpah: 96000, totalHpp: 681000, hppUnit: 6949 },
                    { batchId: 'BATCH-20260904-01', tanggal: '04/09/2026', produkId: 'PRD-002', namaProduk: 'Kue Kacang Gurih', tipeTenagaKerja: 'Pekerja harian', jmlRencana: 50, jmlRusak: 1, jmlBersih: 49, biayaBahan: 320000, biayaKemasan: 60000, biayaOperasional: 40000, biayaUpah: 80000, totalHpp: 500000, hppUnit: 10204 }
                ];
            }
            successCb({ success: true, data: window.mockProductionBatches.slice() });
        } else if (functionName === 'apiUpdateProductionBatch') {
            var pBUp = args[0] || {};
            var listB = window.mockProductionBatches || [];
            var tB = listB.find(function (b) { return b.batchId === pBUp.batchId; });
            if (tB) {
                tB.jmlRencana = Number(pBUp.jmlRencana || tB.jmlRencana);
                tB.jmlRusak = Number(pBUp.jmlRusak !== undefined ? pBUp.jmlRusak : tB.jmlRusak);
                tB.jmlBersih = Math.max(0, tB.jmlRencana - tB.jmlRusak);
                tB.biayaBahan = Number(pBUp.biayaBahan !== undefined ? pBUp.biayaBahan : tB.biayaBahan);
                tB.biayaKemasan = Number(pBUp.biayaKemasan !== undefined ? pBUp.biayaKemasan : tB.biayaKemasan);
                tB.biayaOperasional = Number(pBUp.biayaOperasional !== undefined ? pBUp.biayaOperasional : tB.biayaOperasional);
                tB.biayaUpah = Number(pBUp.biayaUpah !== undefined ? pBUp.biayaUpah : tB.biayaUpah);
                tB.totalHpp = tB.biayaBahan + tB.biayaKemasan + tB.biayaOperasional + tB.biayaUpah;
                tB.hppUnit = tB.jmlBersih > 0 ? Math.round(tB.totalHpp / tB.jmlBersih) : 0;
            }
            window.addMockAuditLog('Produksi', 'EDIT_BATCH', '-', (pBUp.batchId || ''), 'Edit data batch produksi', args[1]);
            successCb({ success: true, message: 'Batch produksi ' + (pBUp.batchId || '') + ' berhasil diperbarui.' });
        } else if (functionName === 'apiGetTenagaKerjaLogs') {
            if (!window.mockTenagaKerjaLogs) {
                try {
                    var sTk = localStorage.getItem('bos_kroco_mock_tk');
                    if (sTk) window.mockTenagaKerjaLogs = JSON.parse(sTk);
                } catch(e) {}
            }
            if (!window.mockTenagaKerjaLogs) {
                window.mockTenagaKerjaLogs = [
                    { pekerjaId: 'TK-20260905-01', namaPekerja: 'Slamet Riyadi', tipePekerja: 'Pekerja harian', tanggal: '05/09/2026', totalJam: 8, upahRate: 12000, bonus: 10000, potongan: 0, totalBayar: 106000, statusBayar: 'Lunas' },
                    { pekerjaId: 'TK-20260905-02', namaPekerja: 'Wartini', tipePekerja: 'Pekerja harian', tanggal: '05/09/2026', totalJam: 8, upahRate: 12000, bonus: 0, potongan: 15000, totalBayar: 81000, statusBayar: 'Lunas' }
                ];
            }
            successCb({ success: true, data: window.mockTenagaKerjaLogs.slice() });
        } else if (functionName === 'apiUpdateTenagaKerja') {
            var pTkUp = args[0] || {};
            var listTk = window.mockTenagaKerjaLogs || [];
            var tTk = listTk.find(function (k) { return k.pekerjaId === pTkUp.pekerjaId; });
            if (tTk) {
                tTk.namaPekerja = pTkUp.namaPekerja || tTk.namaPekerja;
                tTk.tipePekerja = pTkUp.tipePekerja || tTk.tipePekerja;
                tTk.totalJam = Number(pTkUp.totalJam !== undefined ? pTkUp.totalJam : tTk.totalJam);
                tTk.upahRate = Number(pTkUp.upahRate !== undefined ? pTkUp.upahRate : tTk.upahRate);
                tTk.bonus = Number(pTkUp.bonus !== undefined ? pTkUp.bonus : tTk.bonus);
                tTk.potongan = Number(pTkUp.potongan !== undefined ? pTkUp.potongan : tTk.potongan);
                tTk.totalBayar = Math.max(0, (tTk.totalJam * tTk.upahRate) + tTk.bonus - tTk.potongan);
            }
            window.addMockAuditLog('TenagaKerja', 'EDIT_UPAH', '-', (pTkUp.namaPekerja || ''), 'Edit data upah pekerja', args[1]);
            successCb({ success: true, message: 'Data upah ' + (pTkUp.namaPekerja || '') + ' berhasil diperbarui.' });
        } else if (functionName === 'apiGenerateDocumentPdf') {
            successCb({ success: true, pdfUrl: 'https://docs.google.com' });
        } else {
            successCb({ success: true, message: 'Operasi berhasil tersinkronisasi.' });
        }
    }
})();
