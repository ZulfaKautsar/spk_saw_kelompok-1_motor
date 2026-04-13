// --- ANIMASI LOADING & PROSES UTAMA SAW ---
function processSAW() {
    const btn = document.getElementById('btnHitung');
    if (btn.disabled) return;
    btn.disabled = true;

    const loadingUI = document.getElementById('loadingBarContainer');
    const progressBar = document.getElementById('progressBar');

    document.getElementById('resultContainer').innerHTML = '';
    loadingUI.style.display = 'block';

    progressBar.style.transition = 'none';
    progressBar.style.width = '0%';

    setTimeout(() => {
        progressBar.style.transition = 'width 1s linear';
        progressBar.style.width = '100%';
    }, 10);

    setTimeout(() => {
        loadingUI.style.display = 'none';
        hitungSAW();
        btn.disabled = false;
    }, 1000);
}

// Tampilkan angka desimal panjang tanpa pembulatan (maks 10 digit, trailing zero dihapus)
function formatDesimal(num) {
    if (num === null || num === undefined || isNaN(num)) return '0';
    let str = num.toFixed(10).replace(/\.?0+$/, '');
    return str;
}

// Format angka dengan 4 desimal tetap (untuk tabel normalisasi & bobot)
function fmt4(num) {
    if (num === null || num === undefined || isNaN(num)) return '0';
    return num.toFixed(4);
}

function hitungSAW() {
    const table = document.getElementById('spkTable');
    const rows = table.rows;

    let kriteria = [], bobot = [], tipe = [], alternatif = [], nilai = [];

    // Ambil nama kriteria
    for (let i = 1; i < rows[0].cells.length - 1; i++) {
        let span = rows[0].cells[i].querySelector('span[contenteditable="true"]');
        let text = span ? span.innerText.trim() : "";
        kriteria.push(text);
    }

    // Ambil bobot dan tipe
    for (let i = 1; i < rows[1].cells.length - 1; i++) {
        let bVal = unformatNumber(rows[1].cells[i].innerText.trim());
        bobot.push(isNaN(bVal) ? 0 : bVal);
        let selectEl = rows[2].cells[i].querySelector('select');
        tipe.push(selectEl ? selectEl.value : 'benefit');
    }

    // Ambil data alternatif
    for (let r = 3; r < rows.length; r++) {
        alternatif.push(rows[r].cells[0].innerText.trim());
        let rowData = [];
        for (let c = 1; c < rows[r].cells.length - 1; c++) {
            let nVal = unformatNumber(rows[r].cells[c].innerText.trim());
            rowData.push(isNaN(nVal) ? 0 : nVal);
        }
        nilai.push(rowData);
    }

    let resultHTML = '<h2 class="result-title">Hasil Perhitungan SAW — Pemilihan Motor Terbaik</h2>';

    // ===== LANGKAH 1 & 2: Ringkasan Data =====
    resultHTML += `
    <div class="step-card">
        <div class="step-header">
            <span class="step-number">1 &amp; 2</span>
            <h3>Data Alternatif, Kriteria, Bobot, dan Tipe</h3>
        </div>
        <div class="table-scroll">
        <table class="result-table">
            <thead>
                <tr>
                    <th>Kriteria</th>
                    ${kriteria.map(k => `<th>${k}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                <tr class="row-bobot">
                    <td><strong>Bobot</strong></td>
                    ${bobot.map(b => `<td><strong>${(b * 100).toFixed(0)}%</strong></td>`).join('')}
                </tr>
                <tr class="row-tipe">
                    <td><strong>Tipe</strong></td>
                    ${tipe.map(t => `<td><span class="badge-${t}">${t.toUpperCase()}</span></td>`).join('')}
                </tr>
                ${nilai.map((row, i) => `
                <tr>
                    <td class="alt-name">${alternatif[i]}</td>
                    ${row.map((v, ci) => `<td>${tipe[ci] === 'cost' && ci === 0 ? 'Rp ' + formatNumber(v) : formatNumber(v)}</td>`).join('')}
                </tr>`).join('')}
            </tbody>
        </table>
        </div>
    </div>`;

    // ===== LANGKAH 3: Cari Max/Min =====
    let maxMinVals = [];
    for (let c = 0; c < kriteria.length; c++) {
        let colVals = nilai.map(row => row[c]);
        if (tipe[c] === 'benefit') maxMinVals.push(Math.max(...colVals));
        else maxMinVals.push(Math.min(...colVals));
    }

    resultHTML += `
    <div class="step-card">
        <div class="step-header">
            <span class="step-number">3</span>
            <h3>Nilai Referensi Max / Min Tiap Kriteria</h3>
        </div>
        <p class="step-note">BENEFIT → ambil nilai <strong>terbesar</strong> &nbsp;|&nbsp; COST → ambil nilai <strong>terkecil</strong></p>
        <div class="table-scroll">
        <table class="result-table">
            <thead>
                <tr>
                    <th>No</th>
                    <th>Kriteria</th>
                    <th>Tipe</th>
                    <th>Referensi (Max / Min)</th>
                </tr>
            </thead>
            <tbody>
                ${kriteria.map((k, c) => `
                <tr>
                    <td>${c + 1}</td>
                    <td class="alt-name">${k}</td>
                    <td><span class="badge-${tipe[c]}">${tipe[c].toUpperCase()}</span></td>
                    <td><strong>${tipe[c] === 'benefit' ? 'Max' : 'Min'} = ${formatNumber(maxMinVals[c])}</strong></td>
                </tr>`).join('')}
            </tbody>
        </table>
        </div>
    </div>`;

    // ===== LANGKAH 4: Normalisasi =====
    let normalisasi = [];
    for (let r = 0; r < alternatif.length; r++) {
        let normRow = [];
        for (let c = 0; c < kriteria.length; c++) {
            let nVal = 0;
            let ref = maxMinVals[c];
            let actual = nilai[r][c];
            if (tipe[c] === 'benefit') {
                nVal = (ref === 0) ? 0 : actual / ref;
            } else {
                nVal = (actual === 0) ? 0 : ref / actual;
            }
            normRow.push(nVal);
        }
        normalisasi.push(normRow);
    }

    resultHTML += `
    <div class="step-card">
        <div class="step-header">
            <span class="step-number">4</span>
            <h3>Matriks Normalisasi (r)</h3>
        </div>
        <p class="step-note">
            COST &nbsp;: r = Min(Xj) / Xij &nbsp;&nbsp;|&nbsp;&nbsp;
            BENEFIT : r = Xij / Max(Xj)
        </p>
        <div class="table-scroll">
        <table class="result-table">
            <thead>
                <tr>
                    <th>No</th>
                    <th>Alternatif</th>
                    ${kriteria.map(k => `<th>${k}</th>`).join('')}
                </tr>
                <tr class="row-tipe-sub">
                    <th colspan="2">Tipe →</th>
                    ${tipe.map(t => `<th><span class="badge-${t}">${t.toUpperCase()}</span></th>`).join('')}
                </tr>
                <tr class="row-ref-sub">
                    <th colspan="2">Referensi →</th>
                    ${maxMinVals.map(v => `<th>${formatNumber(v)}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                ${normalisasi.map((row, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td class="alt-name">${alternatif[i]}</td>
                    ${row.map(v => `<td>${fmt4(v)}</td>`).join('')}
                </tr>`).join('')}
            </tbody>
        </table>
        </div>
    </div>`;

    // ===== LANGKAH 5: Nilai Terbobot =====
    let skorAkhir = [];
    let nilaiTerbobot = [];

    for (let r = 0; r < alternatif.length; r++) {
        let total = 0;
        let tbRow = [];
        for (let c = 0; c < kriteria.length; c++) {
            let val = normalisasi[r][c] * bobot[c];
            total += val;
            tbRow.push(val);
        }
        nilaiTerbobot.push(tbRow);
        skorAkhir.push({ nama: alternatif[r], skor: total, tbRow: tbRow });
    }

    resultHTML += `
    <div class="step-card">
        <div class="step-header">
            <span class="step-number">5</span>
            <h3>Nilai Terbobot (r × w) dan Total Skor SAW</h3>
        </div>
        <p class="step-note">Nilai V = Σ (r<sub>ij</sub> × w<sub>j</sub>) untuk setiap alternatif</p>
        <div class="table-scroll">
        <table class="result-table">
            <thead>
                <tr>
                    <th>No</th>
                    <th>Alternatif</th>
                    ${kriteria.map(k => `<th>${k}</th>`).join('')}
                    <th class="col-total">Total SAW</th>
                </tr>
                <tr class="row-bobot-sub">
                    <th colspan="2">Bobot (w) →</th>
                    ${bobot.map(b => `<th>${(b * 100).toFixed(0)}%</th>`).join('')}
                    <th>—</th>
                </tr>
            </thead>
            <tbody>
                ${skorAkhir.map((item, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td class="alt-name">${item.nama}</td>
                    ${item.tbRow.map(v => `<td>${fmt4(v)}</td>`).join('')}
                    <td class="col-total"><strong>${fmt4(item.skor)}</strong></td>
                </tr>`).join('')}
            </tbody>
        </table>
        </div>
    </div>`;

    // ===== LANGKAH 6: Perangkingan =====
    skorAkhir.sort((a, b) => b.skor - a.skor);

    const medalMap = { 0: '🏆', 1: '🥈', 2: '🥉' };
    const rowClassMap = { 0: 'rank-1', 1: 'rank-2', 2: 'rank-3' };

    resultHTML += `
    <div class="step-card">
        <div class="step-header">
            <span class="step-number">6</span>
            <h3>Perangkingan Akhir</h3>
        </div>
        <p class="step-note">Alternatif dengan nilai SAW tertinggi adalah pilihan terbaik.</p>
        <div class="table-scroll">
        <table class="result-table ranking-table">
            <thead>
                <tr>
                    <th>Peringkat</th>
                    <th>Alternatif</th>
                    <th>Total Skor SAW</th>
                    <th>Keterangan</th>
                </tr>
            </thead>
            <tbody>
                ${skorAkhir.map((item, index) => `
                <tr class="${rowClassMap[index] || ''}">
                    <td><strong>${index + 1} ${medalMap[index] || ''}</strong></td>
                    <td class="alt-name">${item.nama}</td>
                    <td><strong>${fmt4(item.skor)}</strong></td>
                    <td>${index === 0 ? '<span class="badge-best">Motor Terbaik ✓</span>' : ''}</td>
                </tr>`).join('')}
            </tbody>
        </table>
        </div>
    </div>`;

    document.getElementById('resultContainer').innerHTML = resultHTML;
}
