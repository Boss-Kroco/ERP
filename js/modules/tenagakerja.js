/**
 * ============================================================================
 * MAFAZA GROUP ERP - TENAGA KERJA & UPAH MODULE
 * File: js/modules/tenagakerja.js
 * ============================================================================
 */

function hitungLiveUpahPreview() {
    var elJam = document.getElementById('tkTotalJam');
    var elRate = document.getElementById('tkRate');
    var elBonus = document.getElementById('tkBonus');
    var elPot = document.getElementById('tkPotongan');

    var jam = elJam ? (parseFloat(elJam.value) || 0) : 0;
    var rateCurr = elRate ? (parseFloat(elRate.value) || 0) : 0;
    var bonusCurr = elBonus ? (parseFloat(elBonus.value) || 0) : 0;
    var potCurr = elPot ? (parseFloat(elPot.value) || 0) : 0;
    var totalCurr = Math.max(0, (jam * rateCurr) + bonusCurr - potCurr);

    var elLbl = document.getElementById('lblLiveTotalUpah');
    if (elLbl) elLbl.textContent = window.formatAppCurrencyValue ? window.formatAppCurrencyValue(totalCurr) : window.formatAppCurrency(totalCurr);
    return totalCurr;
}

window.initTenagaKerjaPage = function() {
    var elRate = document.getElementById('tkRate');
    if (elRate && (!elRate.dataset.currInitialized || elRate.value === '12000')) {
        var baseRateIdr = 12000;
        var cfg = window.getAppCurrencyConfig ? window.getAppCurrencyConfig() : { fraction: 0 };
        var rateCurr = window.toAppCurrency ? window.toAppCurrency(baseRateIdr) : baseRateIdr;
        elRate.value = cfg.fraction > 0 ? parseFloat(rateCurr.toFixed(cfg.fraction)) : Math.round(rateCurr);
        elRate.dataset.currInitialized = 'true';
    }
    if (typeof window.updateAppCurrencyUI === 'function') window.updateAppCurrencyUI();
    hitungLiveUpahPreview();
    fetchTenagaKerjaLogs();
};

function submitPresensiUpah() {
    var elNama = document.getElementById('tkNama');
    var nama = elNama ? elNama.value.trim() : '';
    if (!nama) {
        return showToast('Nama pekerja harus diisi.', 'error');
    }

    var elJam = document.getElementById('tkTotalJam');
    var elRate = document.getElementById('tkRate');
    var elBonus = document.getElementById('tkBonus');
    var elPot = document.getElementById('tkPotongan');
    var elTipe = document.getElementById('tkTipe');

    var jam = elJam ? (parseFloat(elJam.value) || 8) : 8;
    var rateInput = elRate ? (parseFloat(elRate.value) || 0) : 0;
    var bonusInput = elBonus ? (parseFloat(elBonus.value) || 0) : 0;
    var potInput = elPot ? (parseFloat(elPot.value) || 0) : 0;

    // Konversi nilai input dari mata uang aktif ke basis database IDR
    var rateIdr = window.fromAppCurrency ? Math.round(window.fromAppCurrency(rateInput)) : rateInput;
    var bonusIdr = window.fromAppCurrency ? Math.round(window.fromAppCurrency(bonusInput)) : bonusInput;
    var potIdr = window.fromAppCurrency ? Math.round(window.fromAppCurrency(potInput)) : potInput;
    var totalBayarIdr = Math.max(0, (jam * rateIdr) + bonusIdr - potIdr);

    var payload = {
        namaPekerja: nama,
        tipePekerja: elTipe ? elTipe.value : 'Pekerja harian',
        totalJam: jam,
        upahRate: rateIdr,
        bonus: bonusIdr,
        potongan: potIdr,
        totalBayar: totalBayarIdr
    };

    showToast('Mencatat data upah kerja...', 'success');
    runBackend('apiSaveTenagaKerja', [payload, window.currentUser], function (res) {
        if (!res.success) {
            showToast(res.message || 'Gagal menyimpan data tenaga kerja.', 'error');
            return;
        }
        showToast(res.message, 'success');
        if (elNama) elNama.value = '';
        hitungLiveUpahPreview();
        fetchTenagaKerjaLogs();
    });
}

var tenagaKerjaLogs = [];

function fetchTenagaKerjaLogs() {
    runBackend('apiGetTenagaKerjaLogs', [], function (res) {
        if (res.success && res.data) {
            tenagaKerjaLogs = res.data;
            renderTenagaKerjaTable();
        }
    });
}

function renderTenagaKerjaTable() {
    var tbody = document.getElementById('tblTenagaKerjaBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!tenagaKerjaLogs || tenagaKerjaLogs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" style="text-align: center; padding: 24px; color: var(--text-muted); font-size: 12px;">'
            + 'Belum ada catatan upah kerja. Silakan input di formulir atas.</td></tr>';
        return;
    }

    tenagaKerjaLogs.forEach(function (t) {
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + escapeHtml(t.tanggal || '-') + '</td>'
            + '<td><b>' + escapeHtml(t.pekerjaId || '-') + '</b></td>'
            + '<td><b>' + escapeHtml(t.namaPekerja || '-') + '</b></td>'
            + '<td><span style="font-size: 11px; font-weight: 600; background: #f1f5f9; padding: 2px 8px; border-radius: 6px;">' + escapeHtml(t.tipePekerja || '-') + '</span></td>'
            + '<td style="text-align: right;">' + (t.totalJam || 0) + ' Jam</td>'
            + '<td style="text-align: right;">' + window.formatAppCurrency(t.upahRate || 0) + '</td>'
            + '<td style="text-align: right; color: var(--emerald); font-weight: 600;">+ ' + window.formatAppCurrency(t.bonus || 0) + '</td>'
            + '<td style="text-align: right; color: #dc2626; font-weight: 600;">- ' + window.formatAppCurrency(t.potongan || 0) + '</td>'
            + '<td style="text-align: right; font-weight: 800; color: var(--violet-main);">' + window.formatAppCurrency(t.totalBayar || 0) + '</td>'
            + '<td style="text-align: center;"><span class="prog-status-pill green">' + escapeHtml(t.statusBayar || 'Lunas') + '</span></td>'
            + '<td style="text-align: center; white-space: nowrap;">'
            + '<div style="display: inline-flex; gap: 4px; align-items: center;">'
            + '<button class="btn-pill-action btn-pill-secondary" style="padding: 2px 8px;" onclick="openModalEditTenagaKerja(\'' + escapeHtml(t.pekerjaId) + '\')" title="Edit Data Upah">'
            + '<svg class="svg-icon-xs" viewBox="0 0 24 24"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg> Edit'
            + '</button>'
            + '<button class="btn-pill-action" style="padding: 2px 8px; background: #fff1f2; color: #dc2626; border: 1px solid #fecdd3;" onclick="deleteTenagaKerja(\'' + escapeHtml(t.pekerjaId) + '\')" title="Hapus Data Upah">'
            + '<svg class="svg-icon-xs" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg> Hapus'
            + '</button>'
            + '</div>'
            + '</td>';
        tbody.appendChild(tr);
    });
}

function hitungEditUpahPreview() {
    var jam = parseFloat((document.getElementById('editTkTotalJam') || {}).value) || 0;
    var rate = parseFloat((document.getElementById('editTkRate') || {}).value) || 0;
    var bonus = parseFloat((document.getElementById('editTkBonus') || {}).value) || 0;
    var pot = parseFloat((document.getElementById('editTkPotongan') || {}).value) || 0;
    var total = Math.max(0, (jam * rate) + bonus - pot);

    var elLbl = document.getElementById('editTkTotalBayarLbl');
    if (elLbl) elLbl.textContent = window.formatAppCurrency(total);
}

function openModalEditTenagaKerja(pekerjaId) {
    var item = (tenagaKerjaLogs || []).find(function (t) { return t.pekerjaId === pekerjaId; });
    if (!item) {
        showToast('Data pekerja ' + pekerjaId + ' tidak ditemukan.', 'error');
        return;
    }

    var elId = document.getElementById('editTkId');
    if (elId) elId.value = item.pekerjaId;
    var elBadge = document.getElementById('editTkIdBadge');
    if (elBadge) elBadge.textContent = item.pekerjaId + ' • ' + (item.tanggal || '');
    var elNama = document.getElementById('editTkNama');
    if (elNama) elNama.value = item.namaPekerja || '';
    var elTipe = document.getElementById('editTkTipe');
    if (elTipe) elTipe.value = item.tipePekerja || 'Pekerja harian';
    var elJam = document.getElementById('editTkTotalJam');
    if (elJam) elJam.value = item.totalJam || 8;
    
    var cfg = window.getAppCurrencyConfig ? window.getAppCurrencyConfig() : { fraction: 0 };
    var rateCurr = window.toAppCurrency ? window.toAppCurrency(item.upahRate || 12000) : (item.upahRate || 12000);
    var bonusCurr = window.toAppCurrency ? window.toAppCurrency(item.bonus || 0) : (item.bonus || 0);
    var potCurr = window.toAppCurrency ? window.toAppCurrency(item.potongan || 0) : (item.potongan || 0);

    var elRate = document.getElementById('editTkRate');
    if (elRate) elRate.value = cfg.fraction > 0 ? parseFloat(rateCurr.toFixed(cfg.fraction)) : Math.round(rateCurr);
    var elBonus = document.getElementById('editTkBonus');
    if (elBonus) elBonus.value = cfg.fraction > 0 ? parseFloat(bonusCurr.toFixed(cfg.fraction)) : Math.round(bonusCurr);
    var elPot = document.getElementById('editTkPotongan');
    if (elPot) elPot.value = cfg.fraction > 0 ? parseFloat(potCurr.toFixed(cfg.fraction)) : Math.round(potCurr);

    hitungEditUpahPreview();

    var modal = document.getElementById('modalEditTenagaKerja');
    if (modal) modal.classList.add('active');
}

function closeModalEditTenagaKerja() {
    var modal = document.getElementById('modalEditTenagaKerja');
    if (modal) modal.classList.remove('active');
}

function submitEditTenagaKerja() {
    var tkId = document.getElementById('editTkId').value;
    var totalJam = parseFloat(document.getElementById('editTkTotalJam').value) || 0;
    var rateInput = parseFloat(document.getElementById('editTkRate').value) || 0;
    var bonusInput = parseFloat(document.getElementById('editTkBonus').value) || 0;
    var potInput = parseFloat(document.getElementById('editTkPotongan').value) || 0;

    var rateIdr = window.fromAppCurrency ? Math.round(window.fromAppCurrency(rateInput)) : rateInput;
    var bonusIdr = window.fromAppCurrency ? Math.round(window.fromAppCurrency(bonusInput)) : bonusInput;
    var potIdr = window.fromAppCurrency ? Math.round(window.fromAppCurrency(potInput)) : potInput;
    var totalBayarIdr = Math.max(0, (totalJam * rateIdr) + bonusIdr - potIdr);

    var payload = {
        pekerjaId: tkId,
        namaPekerja: document.getElementById('editTkNama').value.trim(),
        tipePekerja: document.getElementById('editTkTipe').value,
        totalJam: totalJam,
        upahRate: rateIdr,
        bonus: bonusIdr,
        potongan: potIdr,
        totalBayar: totalBayarIdr
    };

    showToast('Menyimpan perubahan upah ' + payload.namaPekerja + '...', 'success');

    runBackend('apiUpdateTenagaKerja', [payload, window.currentUser], function (res) {
        if (!res.success) {
            showToast(res.message || 'Gagal memperbarui data upah.', 'error');
            return;
        }

        // Update lokal
        for (var i = 0; i < tenagaKerjaLogs.length; i++) {
            if (tenagaKerjaLogs[i].pekerjaId === tkId) {
                tenagaKerjaLogs[i].namaPekerja = payload.namaPekerja;
                tenagaKerjaLogs[i].tipePekerja = payload.tipePekerja;
                tenagaKerjaLogs[i].totalJam = payload.totalJam;
                tenagaKerjaLogs[i].upahRate = payload.upahRate;
                tenagaKerjaLogs[i].bonus = payload.bonus;
                tenagaKerjaLogs[i].potongan = payload.potongan;
                tenagaKerjaLogs[i].totalBayar = Math.max(0, (payload.totalJam * payload.upahRate) + payload.bonus - payload.potongan);
                break;
            }
        }

        renderTenagaKerjaTable();
        closeModalEditTenagaKerja();
        showToast(res.message || 'Data upah berhasil diperbarui.', 'success');
    }, function (err) {
        showToast('Gagal update upah: ' + (err.message || 'Koneksi terganggu'), 'error');
    });
}

function deleteTenagaKerja(pekerjaId) {
    var item = (tenagaKerjaLogs || []).find(function (t) { return t.pekerjaId === pekerjaId; });
    var label = item ? (item.namaPekerja + ' (' + (window.formatAppCurrency ? window.formatAppCurrency(item.totalBayar || 0) : item.totalBayar) + ')') : pekerjaId;
    if (!window.confirm('Yakin ingin menghapus data upah kerja "' + label + '"?\nTindakan ini tidak dapat dibatalkan.')) {
        return;
    }
    showToast('Menghapus data upah...', 'success');
    runBackend('apiDeleteTenagaKerja', [pekerjaId, window.currentUser], function (res) {
        if (!res.success) {
            showToast(res.message || 'Gagal menghapus data upah.', 'error');
            return;
        }
        tenagaKerjaLogs = (tenagaKerjaLogs || []).filter(function (t) { return t.pekerjaId !== pekerjaId; });
        renderTenagaKerjaTable();
        showToast(res.message || 'Data upah berhasil dihapus.', 'success');
    }, function (err) {
        showToast('Gagal menghapus data upah: ' + (err.message || 'Koneksi terganggu'), 'error');
    });
}

// Auto-fetch saat modul siap
if (typeof document !== 'undefined') {
    setTimeout(fetchTenagaKerjaLogs, 300);
}

// Export functions to window
window.hitungLiveUpahPreview = hitungLiveUpahPreview;
window.submitPresensiUpah = submitPresensiUpah;
window.fetchTenagaKerjaLogs = fetchTenagaKerjaLogs;
window.renderTenagaKerjaTable = renderTenagaKerjaTable;
window.hitungEditUpahPreview = hitungEditUpahPreview;
window.openModalEditTenagaKerja = openModalEditTenagaKerja;
window.closeModalEditTenagaKerja = closeModalEditTenagaKerja;
window.submitEditTenagaKerja = submitEditTenagaKerja;
window.deleteTenagaKerja = deleteTenagaKerja;
