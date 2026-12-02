/**
 * ============================================================================
 * MAFAZA GROUP ERP - KEUANGAN & KAS MODULE
 * File: js/modules/keuangan.js
 * ============================================================================
 */

var allKeuanganKas = [];
var currentRawKasList = allKeuanganKas;
var currentFilteredKas = [];

// ============================================================================
// Multi-Currency Tabungan Ledger & Pertukaran Kurs (Item 8, 9 & 10)
// ============================================================================
window.getMultiTabunganBalances = function() {
    var defaults = { YER: 0, SAR: 0, USD: 0, IDR: 0 };
    try {
        var raw = localStorage.getItem("bos_kroco_multi_tabungan");
        if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
                return {
                    YER: parseFloat(parsed.YER) || 0,
                    SAR: parseFloat(parsed.SAR) || 0,
                    USD: parseFloat(parsed.USD) || 0,
                    IDR: parseFloat(parsed.IDR) || 0
                };
            }
        }
    } catch(e) {}
    return defaults;
};

window.saveMultiTabunganBalances = function(balances) {
    try {
        localStorage.setItem("bos_kroco_multi_tabungan", JSON.stringify(balances));
    } catch(e) {}
    if (typeof window.pushCloudSyncState === "function") {
        window.pushCloudSyncState("multi_tabungan", balances);
    }
    window.renderMultiTabunganUI();
};

window.getTabunganMutasiList = function() {
    try {
        var raw = localStorage.getItem("bos_kroco_tabungan_mutasi");
        if (raw) {
            var parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch(e) {}
    return [];
};

window.addTabunganMutasi = function(mutasi) {
    var list = window.getTabunganMutasiList();
    var now = new Date();
    var timeStr = ("0" + now.getDate()).slice(-2) + "/" + ("0" + (now.getMonth() + 1)).slice(-2) + "/" + now.getFullYear() + " " +
        ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
    
    var record = {
        id: "TAB-" + Date.now(),
        tanggal: timeStr,
        tipe: mutasi.tipe || "Tukar Kurs",
        keluar: mutasi.keluar || "-",
        masuk: mutasi.masuk || "-",
        keterangan: mutasi.keterangan || "-",
        dicatatOleh: (window.currentUser && (window.currentUser.namaLengkap || window.currentUser.username)) || "Bendahara"
    };
    list.unshift(record);
    var trimmedList = list.slice(0, 100);
    try {
        localStorage.setItem("bos_kroco_tabungan_mutasi", JSON.stringify(trimmedList));
    } catch(e) {}
    if (typeof window.pushCloudSyncState === "function") {
        window.pushCloudSyncState("tabungan_mutasi", trimmedList);
    }
    window.renderTabunganMutasiTable();
};

window.renderMultiTabunganUI = function() {
    var bal = window.getMultiTabunganBalances();
    var lblYer = document.getElementById("lblTabunganValYER");
    var lblSar = document.getElementById("lblTabunganValSAR");
    var lblUsd = document.getElementById("lblTabunganValUSD");
    var lblIdr = document.getElementById("lblTabunganValIDR");

    if (lblYer) lblYer.textContent = bal.YER.toLocaleString("id-ID") + " ﷼";
    if (lblSar) lblSar.textContent = bal.SAR.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ﷼";
    if (lblUsd) lblUsd.textContent = "$ " + bal.USD.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (lblIdr) lblIdr.textContent = "Rp " + Math.round(bal.IDR).toLocaleString("id-ID");

    // Update preview di kartu Saldo Tabungan halaman kas
    var elPreview = document.getElementById("keuanganMultiTabunganPreview");
    if (elPreview) {
        elPreview.innerHTML = "<b>YER:</b> " + bal.YER.toLocaleString("id-ID") + " ﷼ &bull; <b>SAR:</b> " + bal.SAR.toLocaleString("id-ID") + " ﷼ &bull; <b>USD:</b> $" + bal.USD.toLocaleString("id-ID") + " &bull; <b>IDR:</b> Rp " + Math.round(bal.IDR).toLocaleString("id-ID");
    }

    // Hitung total ekuivalen tabungan dalam mata uang aktif
    var cfg = window.getAppCurrencyConfig ? window.getAppCurrencyConfig() : { currency: "IDR", exchangeRate: 1 };
    var totalEquivalentIdr = (bal.YER * 62) + (bal.SAR * 4400) + (bal.USD * 16000) + bal.IDR;
    var elTotalTabungan = document.getElementById("keuanganSaldoTabungan");
    if (elTotalTabungan) {
        elTotalTabungan.textContent = window.formatAppCurrency(totalEquivalentIdr);
    }
};

window.renderTabunganMutasiTable = function() {
    var tbody = document.getElementById("tblRiwayatTabunganKhusus");
    if (!tbody) return;
    var list = window.getTabunganMutasiList();
    if (!list || list.length === 0) {
        tbody.innerHTML = "<tr><td colspan=\"6\" style=\"text-align: center; color: #94a3b8; padding: 18px;\">Belum ada mutasi tabungan tercatat.</td></tr>";
        return;
    }

    var html = "";
    list.forEach(function(m) {
        var tipeColor = "#3b82f6";
        if (m.tipe === "Tukar Kurs") tipeColor = "#8b5cf6";
        else if (m.tipe.indexOf("Tarik") !== -1) tipeColor = "#dc2626";
        else if (m.tipe.indexOf("Setor") !== -1) tipeColor = "#16a34a";

        html += "<tr>"
            + "<td>" + escapeHtml(m.tanggal) + "</td>"
            + "<td><span style=\"background: #f1f5f9; color: " + tipeColor + "; font-weight: 700; font-size: 11px; padding: 2px 8px; border-radius: 6px;\">" + escapeHtml(m.tipe) + "</span></td>"
            + "<td style=\"color: #dc2626; font-weight: 700;\">" + escapeHtml(m.keluar) + "</td>"
            + "<td style=\"color: #16a34a; font-weight: 700;\">" + escapeHtml(m.masuk) + "</td>"
            + "<td style=\"font-size: 11.5px; max-width: 220px;\">" + escapeHtml(m.keterangan) + "</td>"
            + "<td><small style=\"font-weight: 600;\">" + escapeHtml(m.dicatatOleh) + "</small></td>"
            + "</tr>";
    });
    tbody.innerHTML = html;
};

window.openModalTabunganKhusus = function() {
    var modal = document.getElementById("modalTabunganKhusus");
    if (modal) {
        modal.style.display = "flex";
        window.renderMultiTabunganUI();
        window.renderTabunganMutasiTable();
    }
};

window.closeModalTabunganKhusus = function() {
    var modal = document.getElementById("modalTabunganKhusus");
    if (modal) modal.style.display = "none";
};

window.submitTukarKursTabungan = function() {
    var dariCurr = document.getElementById("tukarDariCurr") ? document.getElementById("tukarDariCurr").value : "YER";
    var dariNom = parseFloat(document.getElementById("tukarDariNominal").value) || 0;
    var keCurr = document.getElementById("tukarKeCurr") ? document.getElementById("tukarKeCurr").value : "SAR";
    var keNom = parseFloat(document.getElementById("tukarKeNominal").value) || 0;
    var ket = (document.getElementById("tukarKeterangan") ? document.getElementById("tukarKeterangan").value : "").trim();

    if (dariNom <= 0 || keNom <= 0) {
        if (window.showToast) window.showToast("Jumlah ditukar dan diterima harus lebih dari 0.", "error");
        return;
    }
    if (dariCurr === keCurr) {
        if (window.showToast) window.showToast("Mata uang asal dan tujuan pertukaran tidak boleh sama.", "error");
        return;
    }

    var balances = window.getMultiTabunganBalances();
    if ((balances[dariCurr] || 0) < dariNom) {
        if (window.showToast) window.showToast("Saldo tabungan " + dariCurr + " tidak mencukupi! Tersedia: " + (balances[dariCurr] || 0).toLocaleString("id-ID"), "error");
        return;
    }

    // Eksekusi pertukaran saldo
    balances[dariCurr] -= dariNom;
    balances[keCurr] = (balances[keCurr] || 0) + keNom;

    window.saveMultiTabunganBalances(balances);

    var note = ket || ("Tukar kurs tabungan: " + dariNom.toLocaleString("id-ID") + " " + dariCurr + " menjadi " + keNom.toLocaleString("id-ID") + " " + keCurr);
    window.addTabunganMutasi({
        tipe: "Tukar Kurs",
        keluar: "-" + dariNom.toLocaleString("id-ID") + " " + dariCurr,
        masuk: "+" + keNom.toLocaleString("id-ID") + " " + keCurr,
        keterangan: note
    });

    // Reset input
    if (document.getElementById("tukarDariNominal")) document.getElementById("tukarDariNominal").value = "";
    if (document.getElementById("tukarKeNominal")) document.getElementById("tukarKeNominal").value = "";
    if (document.getElementById("tukarKeterangan")) document.getElementById("tukarKeterangan").value = "";

    if (window.showToast) window.showToast("Berhasil menukarkan " + dariNom.toLocaleString("id-ID") + " " + dariCurr + " ke " + keNom.toLocaleString("id-ID") + " " + keCurr + "!", "success");
};

window.submitSetorTarikTabungan = function() {
    var aksi = document.getElementById("setorTarikAksi") ? document.getElementById("setorTarikAksi").value : "Setor";
    var curr = document.getElementById("setorTarikCurr") ? document.getElementById("setorTarikCurr").value : "SAR";
    var nom = parseFloat(document.getElementById("setorTarikNominal").value) || 0;
    var ket = (document.getElementById("setorTarikKeterangan") ? document.getElementById("setorTarikKeterangan").value : "").trim();

    if (nom <= 0) {
        if (window.showToast) window.showToast("Nominal harus lebih dari 0.", "error");
        return;
    }

    var balances = window.getMultiTabunganBalances();
    if (aksi === "Tarik") {
        if ((balances[curr] || 0) < nom) {
            if (window.showToast) window.showToast("Saldo tabungan " + curr + " tidak cukup untuk ditarik. Tersedia: " + (balances[curr] || 0).toLocaleString("id-ID"), "error");
            return;
        }
        balances[curr] -= nom;
        window.addTabunganMutasi({
            tipe: "Tarik Tabungan",
            keluar: "-" + nom.toLocaleString("id-ID") + " " + curr,
            masuk: "-",
            keterangan: ket || ("Penarikan saldo tabungan " + curr)
        });
    } else {
        balances[curr] = (balances[curr] || 0) + nom;
        window.addTabunganMutasi({
            tipe: "Setor Tabungan",
            keluar: "-",
            masuk: "+" + nom.toLocaleString("id-ID") + " " + curr,
            keterangan: ket || ("Setoran saldo tabungan " + curr)
        });
    }

    window.saveMultiTabunganBalances(balances);

    if (document.getElementById("setorTarikNominal")) document.getElementById("setorTarikNominal").value = "";
    if (document.getElementById("setorTarikKeterangan")) document.getElementById("setorTarikKeterangan").value = "";

    if (window.showToast) window.showToast("Berhasil " + aksi + " " + nom.toLocaleString("id-ID") + " " + curr + "!", "success");
};

window.onKasTipeChanged = function() {
    var tipe = document.getElementById("kasTipe") ? document.getElementById("kasTipe").value : "";
    var colMataUang = document.getElementById("colPilihMataUangTabungan");
    if (colMataUang) {
        if (tipe === "Tabungan Masuk" || tipe === "Tabungan Keluar") {
            colMataUang.style.display = "block";
        } else {
            colMataUang.style.display = "none";
        }
    }
};
var escapeHtml = function (text) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(text);
    if (!text && text !== 0) return '';
    return String(text).replace(/[&<>"']/g, function (m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
};

function parseKasDate(dateStr) {
    if (!dateStr) return null;
    var clean = String(dateStr).trim().split(' ')[0];
    var parts = clean.split('/');
    if (parts.length === 3) {
        var d = parseInt(parts[0], 10);
        var m = parseInt(parts[1], 10) - 1;
        var y = parseInt(parts[2], 10);
        return new Date(y, m, d);
    }
    var parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
}

function initKeuanganPage() {
    if (typeof window.renderMultiTabunganUI === "function") window.renderMultiTabunganUI();
    if (typeof window.updateAppCurrencyUI === 'function') window.updateAppCurrencyUI();
    fetchKeuanganKas();
}

function fetchKeuanganKas() {
    var tbody = document.getElementById('tblKeuanganKas');
    if (tbody && allKeuanganKas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 24px; color: var(--text-muted);">'
            + '<div class="sync-spinner-ring" style="display:inline-block; margin-right:8px; vertical-align:middle; width:16px; height:16px;"></div>'
            + 'Memuat data mutasi kas...</td></tr>';
    }

    runBackend('apiGetKeuanganKas', [window.currentUser], function (res) {
        if (!res.success) {
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px; color:var(--coral-pink); font-weight:700;">'
                    + escapeHtml(res.message || 'Gagal mengambil data buku kas.') + '</td></tr>';
            }
            return;
        }

        allKeuanganKas = res.data || [];
        currentRawKasList = allKeuanganKas;
        window.allKeuanganKas = allKeuanganKas;
        window.currentRawKasList = currentRawKasList;

        // Perbarui saldo kas riil dan metrik
        filterKeuanganKas();

        filterKeuanganKas();
    });
}

function filterKeuanganKas() {
    var qInput = document.getElementById('searchKasTable');
    var q = (qInput ? qInput.value : '').toLowerCase().trim();

    var tipeSelect = document.getElementById('filterKasTipe');
    var filterTipe = (tipeSelect && tipeSelect.value) ? tipeSelect.value : 'all';

    var periodeSelect = document.getElementById('filterKasPeriode');
    var filterPeriode = (periodeSelect && periodeSelect.value) ? periodeSelect.value : 'all';

    var now = new Date();
    var todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
    var thisMonth = now.getMonth();
    var thisYear = now.getFullYear();

    var filtered = (allKeuanganKas || []).filter(function (item) {
        // Filter Tipe
        if (filterTipe !== 'all' && item.tipe !== filterTipe) {
            return false;
        }

        // Filter Periode Tanggal
        if (filterPeriode !== 'all') {
            var itemDate = parseKasDate(item.tanggal);
            if (itemDate) {
                if (filterPeriode === 'today') {
                    if (itemDate.toDateString() !== now.toDateString()) return false;
                } else if (filterPeriode === 'last7') {
                    if (itemDate < sevenDaysAgo || itemDate > now) return false;
                } else if (filterPeriode === 'thisMonth') {
                    if (itemDate.getMonth() !== thisMonth || itemDate.getFullYear() !== thisYear) return false;
                }
            }
        }

        // Filter Pencarian Query
        if (q) {
            var hay = (
                (item.kasId || '') + ' ' +
                (item.refId || '') + ' ' +
                (item.kategori || '') + ' ' +
                (item.keterangan || '') + ' ' +
                (item.dicatatOleh || '') + ' ' +
                (item.nominal || '')
            ).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }

        return true;
    });

    currentFilteredKas = filtered;
    renderKeuanganTable(filtered);
    updateKeuanganMetrics(filtered);
}

function renderKeuanganTable(items) {
    var tbody = document.getElementById('tblKeuanganKas');
    var countBadge = document.getElementById('kasCountBadge');
    if (countBadge) {
        countBadge.textContent = items.length + ' Transaksi';
    }

    if (!tbody) return;
    tbody.innerHTML = '';

    if (!items || items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 32px; color: var(--text-muted); font-size: 12.5px;">'
            + '<svg class="svg-icon" viewBox="0 0 24 24" style="color: var(--text-muted); opacity: 0.5; width: 32px; height: 32px; margin-bottom: 8px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg><br>'
            + 'Tidak ada data transaksi kas yang sesuai filter.</td></tr>';
        return;
    }

    items.forEach(function (k) {
        var isMasuk = (k.tipe === 'Masuk' || k.tipe === 'Tabungan Keluar');
        var isKeluar = (k.tipe === 'Keluar' || k.tipe === 'Tabungan Masuk');
        var tr = document.createElement('tr');

        var nominalMasukHtml = isMasuk
            ? '<span style="color: #059669; font-weight: 800;">+ ' + window.formatAppCurrency(k.nominal || 0) + '</span>'
            : '<span style="color: var(--text-muted);">-</span>';

        var nominalKeluarHtml = isKeluar
            ? '<span style="color: #dc2626; font-weight: 800;">- ' + window.formatAppCurrency(k.nominal || 0) + '</span>'
            : '<span style="color: var(--text-muted);">-</span>';

        var tipePill = '';
        if (k.tipe === 'Masuk') tipePill = '<span class="prog-status-pill green">MASUK</span>';
        else if (k.tipe === 'Keluar') tipePill = '<span class="prog-status-pill coral">KELUAR</span>';
        else if (k.tipe === 'Tabungan Masuk') tipePill = '<span class="prog-status-pill blue" style="background: #eff6ff; color: #3b82f6;">NABUNG</span>';
        else if (k.tipe === 'Tabungan Keluar') tipePill = '<span class="prog-status-pill orange" style="background: #fff7ed; color: #ea580c;">TARIK TAB</span>';

        var refBadge = (k.refId && k.refId !== '-' && k.refId !== 'MANUAL')
            ? '<br><small style="color: var(--text-muted); font-size: 10px; font-family: monospace;">Ref: ' + escapeHtml(k.refId) + '</small>'
            : '';

        tr.innerHTML = '<td>' + escapeHtml(k.tanggal || '-') + '</td>'
            + '<td><b>' + escapeHtml(k.kasId || '-') + '</b>' + refBadge + '</td>'
            + '<td style="text-align: center;">' + tipePill + '</td>'
            + '<td><span style="background: #f1f5f9; color: var(--text-main); font-weight: 700; font-size: 11px; padding: 2px 8px; border-radius: 6px; border: 1px solid #e2e8f0;">' + escapeHtml(k.kategori || '-') + '</span></td>'
            + '<td style="font-size: 12px; color: var(--text-main); max-width: 240px; word-break: break-word;">' + escapeHtml(k.keterangan || '-') + '</td>'
            + '<td style="text-align: right;">' + nominalMasukHtml + '</td>'
            + '<td style="text-align: right;">' + nominalKeluarHtml + '</td>'
            + '<td style="text-align: right; font-weight: 800; color: var(--violet-main);">' + window.formatAppCurrency(k.saldoBerjalan || 0) + '</td>'
            + '<td><small style="font-weight: 600; color: var(--text-main);">' + escapeHtml(k.dicatatOleh || '-') + '</small></td>'
            + '<td class="sticky-action-col" style="text-align: center; white-space: nowrap;">'
            + '<div style="display: inline-flex; gap: 4px; align-items: center;">'
            + '<button class="btn-pill-action btn-pill-secondary" style="padding: 2px 8px;" onclick="openModalEditKas(\'' + escapeHtml(k.kasId) + '\')" title="Edit Transaksi Kas">'
            + '<svg class="svg-icon-xs" viewBox="0 0 24 24"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg> Edit'
            + '</button>'
            + '<button class="btn-pill-action" style="padding: 2px 8px; background: #fff1f2; color: #dc2626; border: 1px solid #fecdd3;" onclick="deleteKasManual(\'' + escapeHtml(k.kasId) + '\')" title="Hapus Transaksi Kas">'
            + '<svg class="svg-icon-xs" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg> Hapus'
            + '</button>'
            + '</div>'
            + '</td>';

        tbody.appendChild(tr);
    });
}

function updateKeuanganMetrics(items) {
    var totalMasuk = 0;
    var totalKeluar = 0;
    var countMasuk = 0;
    var countKeluar = 0;

    // Poin 4: Tabungan Keluar & Tabungan Masuk JANGAN dihitung ke Total Kas Masuk / Keluar Operasional
    (items || []).forEach(function (k) {
        var nom = Number(k.nominal || 0);
        if (k.tipe === 'Masuk') {
            totalMasuk += nom;
            countMasuk++;
        } else if (k.tipe === 'Keluar') {
            totalKeluar += nom;
            countKeluar++;
        }
    });

    // Poin 3: Hitung Saldo Kas Operasional Riil (Total Masuk Murni + Tarik Tabungan - Total Keluar Murni - Setor Tabungan)
    var saldoKasOperasional = 0;
    var allMutasi = window.allKeuanganKas || allKeuanganKas || [];
    allMutasi.forEach(function(k) {
        var nom = Number(k.nominal || 0);
        if (k.tipe === 'Masuk' || k.tipe === 'Tabungan Keluar') {
            saldoKasOperasional += nom;
        } else if (k.tipe === 'Keluar' || k.tipe === 'Tabungan Masuk') {
            saldoKasOperasional -= nom;
        }
    });

    // Jika mutasi kas belum tercatat namun ada riwayat transaksi kasir tunai
    if (saldoKasOperasional === 0 && window.orderTransactions && window.orderTransactions.length > 0) {
        var sumTrxCash = 0;
        window.orderTransactions.forEach(function(o) {
            var pay = String(o.payment || o.metodeBayar || 'Tunai').toLowerCase();
            if (pay === 'tunai' || pay === 'cash' || !pay) {
                sumTrxCash += Number(o.price || o.amount || o.totalNet || 0);
            }
        });
        if (sumTrxCash > 0) {
            saldoKasOperasional = sumTrxCash;
            if (totalMasuk === 0) {
                totalMasuk = sumTrxCash;
                countMasuk = window.orderTransactions.length;
            }
        }
    }

    window._currentSaldoKasOperasional = saldoKasOperasional;

    var elSaldoKas = document.getElementById('keuanganSaldoKas');
    if (elSaldoKas) {
        elSaldoKas.textContent = window.formatAppCurrency(saldoKasOperasional);
    }

    var limitKas = 2000000;
    try {
        var rawSettings = localStorage.getItem('bos_kroco_app_settings');
        if (rawSettings) {
            var c = JSON.parse(rawSettings);
            if (c && c.limitKas) limitKas = parseFloat(c.limitKas) || 2000000;
        }
    } catch(e) {}

    var elLimit = document.getElementById('keuanganLimitKas');
    if (elLimit) elLimit.textContent = window.formatAppCurrency(limitKas);

    var isKritis = saldoKasOperasional < limitKas;
    var badgeKritis = document.getElementById('badgeKeuanganKasKritis');
    var alertBox = document.getElementById('alertKasKritisBox');
    if (badgeKritis) badgeKritis.style.display = isKritis ? 'inline-flex' : 'none';
    if (alertBox) alertBox.style.display = isKritis ? 'block' : 'none';

    var tabunganTotal = 0;
    var hasKasTabungan = false;
    (window.allKeuanganKas || []).forEach(function (k) {
        if (k.tipe === 'Tabungan Masuk') {
            tabunganTotal += Number(k.nominal || 0);
            hasKasTabungan = true;
        }
        if (k.tipe === 'Tabungan Keluar') {
            tabunganTotal -= Number(k.nominal || 0);
            hasKasTabungan = true;
        }
    });

    if (!hasKasTabungan) {
        var custList = window._pelangganDataList || window.allPelanggan || [];
        var sumMemberTab = 0;
        custList.forEach(function(p) {
            sumMemberTab += Number(p.tabungan || 0);
        });
        if (sumMemberTab > 0) {
            tabunganTotal = sumMemberTab;
        }
    }

    var elTabungan = document.getElementById('keuanganSaldoTabungan');
    if (elTabungan) elTabungan.textContent = window.formatAppCurrency(tabunganTotal);

    var netFlow = totalMasuk - totalKeluar;

    var elTotalMasuk = document.getElementById('keuanganTotalMasuk');
    var elSubMasuk = document.getElementById('keuanganSubMasuk');
    var elTotalKeluar = document.getElementById('keuanganTotalKeluar');
    var elSubKeluar = document.getElementById('keuanganSubKeluar');
    var elNetFlow = document.getElementById('keuanganNetFlow');

    if (elTotalMasuk) elTotalMasuk.textContent = window.formatAppCurrency(totalMasuk);
    if (elSubMasuk) elSubMasuk.textContent = countMasuk + ' transaksi masuk';

    if (elTotalKeluar) elTotalKeluar.textContent = window.formatAppCurrency(totalKeluar);
    if (elSubKeluar) elSubKeluar.textContent = countKeluar + ' transaksi keluar';

    if (elNetFlow) {
        if (netFlow > 0) {
            elNetFlow.textContent = '+' + window.formatAppCurrency(netFlow);
            if (elNetFlow.style) elNetFlow.style.color = '#059669';
        } else if (netFlow < 0) {
            elNetFlow.textContent = '-' + window.formatAppCurrency(Math.abs(netFlow));
            if (elNetFlow.style) elNetFlow.style.color = '#dc2626';
        } else {
            elNetFlow.textContent = 'Rp 0';
            if (elNetFlow.style) elNetFlow.style.color = 'var(--text-main)';
        }
    }
}

function toggleKasFormCollapse() {
    var body = document.getElementById('kasFormCollapseBody');
    var lbl = document.getElementById('lblToggleKasForm');
    if (!body) return;

    if (body.style.display === 'none') {
        body.style.display = 'block';
        if (lbl) lbl.textContent = 'Sembunyikan Form';
    } else {
        body.style.display = 'none';
        if (lbl) lbl.textContent = 'Buka Form Input';
    }
}

function resetKasForm(preserveTipe) {
    var nominalInput = document.getElementById('kasNominal');
    var kategoriInput = document.getElementById('kasKategori');
    var keteranganInput = document.getElementById('kasKeterangan');
    var tipeSelect = document.getElementById('kasTipe');

    if (nominalInput) nominalInput.value = '';
    if (kategoriInput) kategoriInput.value = '';
    if (keteranganInput) keteranganInput.value = '';
    if (tipeSelect && !preserveTipe) {
        tipeSelect.value = 'Keluar';
    }
    if (typeof window.onKasTipeChanged === 'function') {
        window.onKasTipeChanged();
    }
}

function submitKasManual() {
    var tipe = document.getElementById('kasTipe').value;
    var nominalInput = parseFloat(document.getElementById('kasNominal').value) || 0;
    if (nominalInput <= 0) return showToast('Nominal kas harus lebih dari 0.', 'error');

    // Konversi nominal mata uang aktif ke base IDR untuk penyimpanan database
    var nominal = Math.round(window.fromAppCurrency ? window.fromAppCurrency(nominalInput) : nominalInput);
    var payload = {
        tipe: tipe,
        kategori: document.getElementById('kasKategori').value,
        nominal: nominal,
        keterangan: document.getElementById('kasKeterangan').value
    };

    showToast('Menyimpan transaksi kas...', 'success');

    runBackend('apiSaveKasManual', [payload, window.currentUser], function (res) {
        if (!res.success) {
            showToast(res.message || 'Gagal mencatat kas.', 'error');
            return;
        }
        showToast(res.message, 'success');
        resetKasForm(true);

        // Refresh tabel mutasi kas dan metrik
        fetchKeuanganKas();

        // Refresh data dashboard jika modul aktif
        if (typeof loadDashboardData === 'function') loadDashboardData();

        // Notifikasi Telegram untuk pencatatan kas
        if (typeof window.sendTelegramNotification === 'function') {
            var userNama = (window.currentUser && (window.currentUser.namaLengkap || window.currentUser.username)) || 'Petugas Kas';
            var icon = tipe === 'Masuk' ? '🟢' : '🔴';
            var teleMsg = icon + ' *TRANSAKSI KAS ' + tipe.toUpperCase() + ' - MAFAZA GROUP ERP*\n'
                + '━━━━━━━━━━━━━━━━━━━━\n'
                + '📂 *Kategori:* ' + payload.kategori + '\n'
                + '💰 *Nominal:* ' + (window.formatAppCurrency(nominal)) + '\n'
                + '📝 *Keterangan:* ' + (payload.keterangan || '-') + '\n'
                + '👨‍💼 *Petugas:* ' + userNama + '\n'
                + '📅 *Waktu:* ' + new Date().toLocaleString('id-ID');
            window.sendTelegramNotification(teleMsg);
        }
    });
}

function exportKeuanganCSV() {
    var dataToExport = currentFilteredKas && currentFilteredKas.length > 0 ? currentFilteredKas : allKeuanganKas;
    if (!dataToExport || dataToExport.length === 0) {
        return showToast('Tidak ada data transaksi kas untuk diekspor.', 'error');
    }

    var headers = ['Tanggal', 'No Kas', 'Referensi', 'Tipe', 'Kategori', 'Keterangan', 'Kas Masuk (Rp)', 'Kas Keluar (Rp)', 'Saldo Berjalan (Rp)', 'Dicatat Oleh'];
    var csvRows = [];

    // Header dengan delimiter titik koma (;) ramah Microsoft Excel Indonesia
    csvRows.push(headers.map(function (h) { return '"' + h + '"'; }).join(';'));

    dataToExport.forEach(function (item) {
        var isMasuk = (item.tipe === 'Masuk');
        var nom = Number(item.nominal || 0);
        var masukVal = isMasuk ? nom : 0;
        var keluarVal = !isMasuk ? nom : 0;

        var cleanKet = String(item.keterangan || '-').replace(/"/g, '""');
        var cleanKat = String(item.kategori || '-').replace(/"/g, '""');

        var row = [
            '"' + (item.tanggal || '-') + '"',
            '"' + (item.kasId || '-') + '"',
            '"' + (item.refId || '-') + '"',
            '"' + (item.tipe || '-') + '"',
            '"' + cleanKat + '"',
            '"' + cleanKet + '"',
            masukVal,
            keluarVal,
            Number(item.saldoBerjalan || 0),
            '"' + (item.dicatatOleh || '-') + '"'
        ];
        csvRows.push(row.join(';'));
    });

    var csvString = '\uFEFF' + csvRows.join('\r\n'); // \uFEFF BOM UTF-8
    var blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    var now = new Date();
    var dateStamp = now.getFullYear() + ('0' + (now.getMonth() + 1)).slice(-2) + ('0' + now.getDate()).slice(-2);
    var filename = 'Laporan_Mutasi_Kas_MafazaGroup_' + dateStamp + '.csv';

    if (navigator.msSaveBlob) {
        navigator.msSaveBlob(blob, filename);
    } else {
        var link = document.createElement('a');
        var url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    showToast('Laporan mutasi kas berhasil diunduh (CSV).', 'success');
}

function openModalEditKas(kasId) {
    var item = (allKeuanganKas || []).find(function (k) { return k.kasId === kasId; })
        || (currentFilteredKas || []).find(function (k) { return k.kasId === kasId; });
    if (!item) {
        showToast('Data transaksi kas tidak ditemukan.', 'error');
        return;
    }

    var elId = document.getElementById('editKasId');
    if (elId) elId.value = item.kasId;
    var elBadge = document.getElementById('editKasIdBadge');
    if (elBadge) elBadge.textContent = item.kasId;
    var elRef = document.getElementById('editKasRefBadge');
    if (elRef) elRef.textContent = 'Ref: ' + (item.refId || '-');
    var elTgl = document.getElementById('editKasTanggal');
    if (elTgl) elTgl.value = item.tanggal || '';
    var elTipe = document.getElementById('editKasTipe');
    if (elTipe) elTipe.value = item.tipe || 'Masuk';
    var elKat = document.getElementById('editKasKategori');
    if (elKat) elKat.value = item.kategori || '';
    var elNom = document.getElementById('editKasNominal');
    if (elNom) {
        var nomInCurr = (typeof window.toAppCurrency === 'function') ? window.toAppCurrency(item.nominal || 0) : (item.nominal || 0);
        elNom.value = nomInCurr;
    }
    var elKet = document.getElementById('editKasKeterangan');
    if (elKet) elKet.value = item.keterangan || '';
    var elOleh = document.getElementById('editKasDicatatOleh');
    if (elOleh) elOleh.value = item.dicatatOleh || '';

    var modal = document.getElementById('modalEditKas');
    if (modal) modal.classList.add('active');
}

function closeModalEditKas() {
    var modal = document.getElementById('modalEditKas');
    if (modal) modal.classList.remove('active');
}

function submitEditKas() {
    var kasId = document.getElementById('editKasId').value;
    var rawNominal = parseFloat(document.getElementById('editKasNominal').value) || 0;
    var baseNominal = Math.round((typeof window.fromAppCurrency === 'function') ? window.fromAppCurrency(rawNominal) : rawNominal);
    var payload = {
        kasId: kasId,
        tanggal: document.getElementById('editKasTanggal').value.trim(),
        tipe: document.getElementById('editKasTipe').value,
        kategori: document.getElementById('editKasKategori').value.trim(),
        nominal: baseNominal,
        keterangan: document.getElementById('editKasKeterangan').value.trim(),
        dicatatOleh: document.getElementById('editKasDicatatOleh').value.trim()
    };

    showToast('Menyimpan perubahan kas ' + kasId + '...', 'success');

    runBackend('apiUpdateKasManual', [payload, window.currentUser], function (res) {
        if (!res.success) {
            showToast(res.message || 'Gagal memperbarui mutasi kas.', 'error');
            return;
        }

        closeModalEditKas();
        fetchKeuanganKas();
        showToast(res.message || 'Mutasi kas berhasil diperbarui.', 'success');

        // Muat ulang ringkasan keuangan dashboard jika ada
        if (typeof window.loadDashboardData === 'function') {
            window.loadDashboardData();
        }
    }, function (err) {
        showToast('Gagal update kas: ' + (err.message || 'Koneksi terganggu'), 'error');
    });
}

function deleteKasManual(kasId) {
    var item = (allKeuanganKas || []).find(function (k) { return k.kasId === kasId; })
        || (currentFilteredKas || []).find(function (k) { return k.kasId === kasId; });

    var nomText = item && typeof window.formatAppCurrency === 'function' ? window.formatAppCurrency(item.nominal || 0) : (item ? item.nominal : '');
    var label = item ? ((item.kategori || '-') + ' (' + (item.tipe || '-') + ' - ' + nomText + ')') : kasId;
    if (!window.confirm('Yakin ingin MENGHAPUS transaksi kas:\n\n' + label + '\nID: ' + kasId + '\n\nSaldo kas operasional akan dihitung ulang otomatis.')) {
        return;
    }

    showToast('Menghapus transaksi kas...', 'success');
    runBackend('apiDeleteKasManual', [kasId, window.currentUser], function (res) {
        if (!res.success) {
            showToast(res.message || 'Gagal menghapus mutasi kas.', 'error');
            return;
        }

        allKeuanganKas = (allKeuanganKas || []).filter(function (k) { return k.kasId !== kasId; });
        window.allKeuanganKas = allKeuanganKas;
        fetchKeuanganKas();
        showToast(res.message || 'Mutasi kas berhasil dihapus.', 'success');

        if (typeof window.loadDashboardData === 'function') {
            window.loadDashboardData();
        }
    }, function (err) {
        showToast('Gagal menghapus kas: ' + (err.message || 'Koneksi terganggu'), 'error');
    });
}

function deleteKasFromEditModal() {
    var kasId = document.getElementById('editKasId') ? document.getElementById('editKasId').value : '';
    if (!kasId) return;
    closeModalEditKas();
    deleteKasManual(kasId);
}

// Export functions to global window
window.initKeuanganPage = initKeuanganPage;
window.fetchKeuanganKas = fetchKeuanganKas;
window.filterKeuanganKas = filterKeuanganKas;
window.renderKeuanganTable = renderKeuanganTable;
window.updateKeuanganMetrics = updateKeuanganMetrics;
window.toggleKasFormCollapse = toggleKasFormCollapse;
window.resetKasForm = resetKasForm;
window.submitKasManual = submitKasManual;
window.exportKeuanganCSV = exportKeuanganCSV;
window.openModalEditKas = openModalEditKas;
window.closeModalEditKas = closeModalEditKas;
window.submitEditKas = submitEditKas;
window.deleteKasManual = deleteKasManual;
window.deleteKasFromEditModal = deleteKasFromEditModal;

window.getSaldoKasOperasional = function() {
    if (typeof window._currentSaldoKasOperasional === 'number') {
        return window._currentSaldoKasOperasional;
    }
    var bal = 0;
    (window.allKeuanganKas || []).forEach(function(k) {
        var nom = Number(k.nominal || 0);
        if (k.tipe === 'Masuk' || k.tipe === 'Tabungan Keluar') bal += nom;
        else if (k.tipe === 'Keluar' || k.tipe === 'Tabungan Masuk') bal -= nom;
    });
    if (bal === 0 && window.orderTransactions && window.orderTransactions.length > 0) {
        window.orderTransactions.forEach(function(o) {
            var pay = String(o.payment || o.metodeBayar || 'Tunai').toLowerCase();
            if (pay === 'tunai' || pay === 'cash' || !pay) {
                bal += Number(o.price || o.amount || o.totalNet || 0);
            }
        });
    }
    return bal;
};
