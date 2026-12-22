
async function updateMasterAccess() {
    try {
        const { data, error } =
            await window.supabaseClient.auth.getSession();

        if (error) throw error;

        const isLoggedIn = !!data.session;

        let role = '';

        if (isLoggedIn) {
            const { data: profile, error: profileError } =
                await window.supabaseClient
                    .from('profiles')
                    .select('role, is_active')
                    .eq('id', data.session.user.id)
                    .single();

            if (profileError) throw profileError;

            if (profile && profile.is_active) {
                role = profile.role;
            }
        }

        const canManageMaster =
            ['ADMIN', 'SUPER_ADMIN'].includes(role);

        document.getElementById('logoutButton').style.display =
            isLoggedIn ? 'inline-block' : 'none';

        document.getElementById('masterAdminContent').style.display =
            canManageMaster ? 'block' : 'none';

        document.getElementById('masterLockMsg').style.display =
            canManageMaster ? 'none' : 'block';

        if (!canManageMaster) {
            document.getElementById('masterDetails').open = false;
        }

        return canManageMaster;

    } catch (error) {
        console.error('Gagal mengecek session:', error);

        document.getElementById('logoutButton').style.display =
            'none';

        document.getElementById('masterAdminContent').style.display =
            'none';

        document.getElementById('masterLockMsg').style.display =
            'block';

        document.getElementById('masterDetails').open = false;

        return false;
    }
}



async function requireLogin() {
    const { data, error } =
        await window.supabaseClient.auth.getSession();

    if (error || !data.session) {
        alert('Silakan login untuk mengelola Master Data.');
        await updateMasterAccess();
        return false;
    }

    const { data: profile, error: profileError } =
        await window.supabaseClient
            .from('profiles')
            .select('role, is_active')
            .eq('id', data.session.user.id)
            .single();

    if (
        profileError ||
        !profile ||
        !profile.is_active ||
        !['ADMIN', 'SUPER_ADMIN'].includes(profile.role)
    ) {
        alert('Akun tidak memiliki akses pengelolaan Master Data.');
        return false;
    }

    return true;
}

        // =====================================================
        // 10.1 VARIABEL DAN PENGATURAN AWAL
        // =====================================================

// Koneksi Supabase

const SUPABASE_URL = 'https://srnlsimvxvpxfdkxqdfk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Iy5EoWVmHU1xO6uHPEneOw_R-PULjwC';

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);


        // Menu laporan yang muncul pertama kali.
        const defaults = [
            'SBL - CILEGON',
            'LGLI'
        ];

        // Mengambil elemen HTML yang sering digunakan.
        const sections = document.getElementById('sections');
        const out = document.getElementById('out');
        const msg = document.getElementById('msg');
        const dbmsg = document.getElementById('dbmsg');

        // Nama Master Data untuk ditampilkan di pesan.
		const masterNames = {
			units: 'Unit',
			drivers: 'Driver',
			companies: 'Customer',
			cities: 'Kota',
			loading_locations: 'Lokasi Muat'
		};


        // Tempat menyimpan daftar Master Data sementara.
        let masters = {
			units: [],
			drivers: [],
			companies: [],
			cities: [],
			loading_locations: []
		};




async function loginSupabase() {
    const authMsg = document.getElementById('authMsg');

    authMsg.textContent = 'Sedang mencoba login...';

    try {
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;

        const { data, error } =
            await window.supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            authMsg.textContent = 'Login gagal: ' + error.message;
            return;
        }

        authMsg.textContent = 'Login berhasil!';
await loadMasters();
await updateMasterAccess();

document.getElementById('masterDetails').open = true;

    } catch (error) {
        authMsg.textContent = 'Terjadi error: ' + error.message;
        console.error(error);
    }
}
		


        // =====================================================
        // 10.2 DATABASE MASTER DATA
        // IndexedDB menyimpan Master Data agar tidak hilang
        // ketika halaman ditutup atau di-refresh.
        // =====================================================

        // Membuka database.
       
        // =====================================================
        // 10.2 DATABASE MASTER DATA - SUPABASE CLOUD
        // =====================================================

        // Mengambil Master Data dari Supabase.
        async function dbGet(key) {

            const { data, error } = await window.supabaseClient
                .from(key)
                .select('name')
                .order('name');

            if (error) {
                throw error;
            }

            return data.map(item => item.name);
        }


        // Menyelaraskan isi Master Data dengan Supabase.
        async function dbSet(key, items) {

            const cleaned = [...new Set(
                items.map(clean).filter(Boolean)
            )];

            // Ambil data yang saat ini ada di cloud.
            const { data: current, error: readError } =
                await window.supabaseClient
                    .from(key)
                    .select('name');

            if (readError) {
                throw readError;
            }

            // Hapus data cloud yang tidak ada di daftar baru.
            for (const item of current) {

                if (!cleaned.includes(item.name)) {

                    const { error } = await window.supabaseClient
                        .from(key)
                        .delete()
                        .eq('name', item.name);

                    if (error) {
                        throw error;
                    }
                }
            }

            // Tambahkan data yang belum ada di cloud.
            const existingNames = current.map(item => item.name);

            const newItems = cleaned
                .filter(item => !existingNames.includes(item))
                .map(name => ({ name }));

            if (newItems.length > 0) {

                const { error } = await window.supabaseClient
                    .from(key)
                    .insert(newItems);

                if (error) {
                    throw error;
                }
            }
        }



        // Memuat seluruh Master Data ketika halaman dibuka.
        
        // Memuat seluruh Master Data dari Supabase Cloud.
        async function loadMasters() {
    try {
        for (const key of Object.keys(masters)) {
            masters[key] = await dbGet(key);
        }

        renderMasterLists();
        refreshDropdowns();

        dbmsg.textContent =
            'Master Data berhasil dimuat dari Supabase Cloud.';
    } catch (error) {
        dbmsg.textContent =
            'Gagal memuat Master Data: ' + error.message;

        console.error(error);
    }
}



        // Membersihkan spasi berlebih dari input.
        function clean(value) {

            return String(value || '').trim();

        }


        // =====================================================
        // 10.3 TAMBAH DAN HAPUS MASTER DATA
        // =====================================================

        // Menambahkan data baru ke Master Data.
        
        // Menambahkan data baru ke Master Data Supabase.
        async function addMaster(key, inputId) {
    if (!await requireLogin()) return;

    let input = document.getElementById(inputId);
    let value = clean(input.value);

    if (!value) {
        alert('Isi data terlebih dahulu.');
        return;
    }

    let exists = masters[key].some(item =>
        item.toLowerCase() === value.toLowerCase()
    );

    if (exists) {
        alert('Data sudah ada di master.');
        return;
    }

    try {
        let updated = [...masters[key], value];

        updated.sort((a, b) => a.localeCompare(b, 'id'));

        await dbSet(key, updated);

        masters[key] = updated;
        input.value = '';

        renderMasterLists();
        refreshDropdowns();

        dbmsg.textContent =
            masterNames[key] + ' berhasil disimpan ke Supabase.';

    } catch (error) {
        dbmsg.textContent = 'Gagal menyimpan: ' + error.message;
        console.error(error);
    }
}



        // Menghapus data dari Master Data.
        
        // Menghapus data Master Data dari Supabase.
        async function deleteMaster(key, value) {
    if (!await requireLogin()) return;

    let confirmed = confirm(
        'Hapus ' + value + ' dari Master ' + masterNames[key] + '?'
    );

    if (!confirmed) return;

    try {
        let updated = masters[key].filter(item => item !== value);

        await dbSet(key, updated);

        masters[key] = updated;

        renderMasterLists();
        refreshDropdowns();

        dbmsg.textContent = 'Data berhasil dihapus dari Supabase.';

    } catch (error) {
        dbmsg.textContent = 'Gagal menghapus data: ' + error.message;
        console.error(error);
    }
}



        // Menampilkan Master Data dalam tabel.
        function renderMasterLists() {
            
		const labels = {
			units: 'Unit',
			drivers: 'Driver',
			companies: 'Customer',
			cities: 'Kota',
			loading_locations: 'Lokasi Muat'
		};


            for (const key of Object.keys(masters)) {
                const listId = 'list' + key.charAt(0).toUpperCase() + key.slice(1);
                const list = document.getElementById(listId);
                list.innerHTML = '';

                const wrap = document.createElement('div');
                wrap.className = 'master-table-wrap';

                const table = document.createElement('table');
                table.className = 'master-table';

                const thead = document.createElement('thead');
                const headerRow = document.createElement('tr');
                const nameHeader = document.createElement('th');
                nameHeader.textContent = labels[key] || 'Data';
                const actionHeader = document.createElement('th');
                actionHeader.textContent = 'Aksi';
                actionHeader.className = 'action-cell';
                headerRow.append(nameHeader, actionHeader);
                thead.appendChild(headerRow);
                table.appendChild(thead);

                const tbody = document.createElement('tbody');

                if (!masters[key].length) {
                    const row = document.createElement('tr');
                    const cell = document.createElement('td');
                    cell.colSpan = 2;
                    cell.className = 'master-empty';
                    cell.textContent = 'Belum ada data';
                    row.appendChild(cell);
                    tbody.appendChild(row);
                } else {
                    masters[key].forEach(value => {
                        const row = document.createElement('tr');
                        const nameCell = document.createElement('td');
                        nameCell.textContent = value;

                        const actionCell = document.createElement('td');
                        actionCell.className = 'action-cell';
                        const button = document.createElement('button');
                        button.className = 'del';
                        button.textContent = 'Hapus';
                        button.title = 'Hapus ' + value;
                        button.onclick = () => deleteMaster(key, value);
                        actionCell.appendChild(button);

                        row.append(nameCell, actionCell);
                        tbody.appendChild(row);
                    });
                }

                table.appendChild(tbody);
                wrap.appendChild(table);
                list.appendChild(wrap);
            }
        }


		// =====================================================
		// SEARCHABLE DROPDOWN - PILIH SAJA, TIDAK BISA INPUT MANUAL
		// =====================================================


function makeSelect(key, value = '') {

    const wrapper = document.createElement('div');
    wrapper.className = 'search-dropdown';

    const input = document.createElement('input');

    input.dataset.master = key;
    input.readOnly = true;
    input.autocomplete = 'off';
    input.placeholder = 'Klik untuk memilih data';
    input.value = value || '';
    input.style.cursor = 'pointer';

    const popup = document.createElement('div');
    popup.className = 'search-options';

    const search = document.createElement('input');

    search.type = 'text';
    search.dataset.searchOnly = 'true';
    search.className = 'search-input';
    search.placeholder = 'Cari data...';
    search.autocomplete = 'off';

    const optionsList = document.createElement('div');
    optionsList.className = 'search-option-list';

    popup.appendChild(search);
    popup.appendChild(optionsList);

    wrapper.appendChild(input);
    wrapper.appendChild(popup);

    /* Atur posisi popup untuk layar HP */
    function positionPopup() {

        if (window.innerWidth > 700) {
            return;
        }

        const rect = input.getBoundingClientRect();

        const popupHeight = Math.min(
            popup.scrollHeight,
            window.innerHeight - rect.bottom - 10,
            260
        );

        popup.style.position = 'fixed';
        popup.style.top = (rect.bottom + 3) + 'px';
        popup.style.left = rect.left + 'px';
        popup.style.width = rect.width + 'px';
        popup.style.maxHeight = popupHeight + 'px';
        popup.style.zIndex = '999999';
    }

    /* Render hasil pencarian */
    function showOptions() {

        optionsList.innerHTML = '';

        const keyword = search.value.toLowerCase().trim();

        const results = (masters[key] || []).filter(item =>
            item.toLowerCase().includes(keyword)
        );

        if (results.length === 0) {

            const empty = document.createElement('div');
            empty.className = 'search-empty';
            empty.textContent = 'Tidak ada data yang cocok';

            optionsList.appendChild(empty);

        } else {

            results.forEach(item => {

                const option = document.createElement('div');

                option.className = 'search-option';
                option.textContent = item;

                option.addEventListener('click', function(event) {

                    event.preventDefault();

                    input.value = item;

                    popup.style.display = 'none';

                    search.value = '';

                    input.dispatchEvent(new Event('input', {
                        bubbles: true
                    }));

                    input.dispatchEvent(new Event('change', {
                        bubbles: true
                    }));

                });

                optionsList.appendChild(option);

            });

        }

        positionPopup();
    }

    /* Buka popup */
    function openDropdown() {

        document.querySelectorAll('.search-options').forEach(otherPopup => {

            if (otherPopup !== popup) {
                otherPopup.style.display = 'none';
            }

        });

        search.value = '';

        showOptions();

        popup.style.display = 'block';

        positionPopup();

        search.focus({ preventScroll: true });
    }

    input.addEventListener('click', openDropdown);

    search.addEventListener('input', showOptions);

    /* Pilih hasil pertama dengan Enter */
    search.addEventListener('keydown', function(event) {

        if (event.key === 'Enter') {

            event.preventDefault();

            const firstOption =
                optionsList.querySelector('.search-option');

            if (firstOption) {
                firstOption.click();
            }
        }

        if (event.key === 'Escape') {
            popup.style.display = 'none';
        }

    });

    /* Tutup jika klik di luar dropdown */
    document.addEventListener('pointerdown', function(event) {

        if (!wrapper.contains(event.target)) {
            popup.style.display = 'none';
        }

    });

    /* Perbarui posisi jika layar berubah */
    window.addEventListener('resize', function() {

        if (popup.style.display === 'block') {
            positionPopup();
        }

    });

    window.addEventListener('scroll', function() {

        if (popup.style.display === 'block') {
            positionPopup();
        }

    }, true);

    return wrapper;
}



        // Memperbarui dropdown ketika Master Data berubah.
        
		function refreshDropdowns() {

			document.querySelectorAll('.search-options').forEach(popup => {
				popup.style.display = 'none';
			});

		}



        // =====================================================
        // 10.5 MENU LAPORAN DAN INPUT ARMADA
        // =====================================================

        // Membuat menu laporan.
        function makeSection(title) {

            let card = document.createElement('div');
            card.className = 'card sec';

            // Header menu.
            let head = document.createElement('div');
            head.className = 'head';

            
            // Nama Lokasi Muat menggunakan dropdown Master Data.
            let titleDropdown = makeSelect(
                'loading_locations',
                title
            );

            let titleInput = titleDropdown.querySelector('input[data-master]');
            titleInput.className = 'title';
            titleInput.placeholder = 'Pilih Lokasi Muat';

            titleDropdown.style.flex = '1';
            titleDropdown.style.minWidth = '0';

            head.appendChild(titleDropdown);



            // Tombol tambah unit.
            let addButton = document.createElement('button');

            
            addButton.textContent = '+ Unit';

            addButton.onclick = () => {
                addFleet(card);
            };

            // Tombol + Unit dipindahkan ke bawah area baris input.


            // Tombol hapus menu.
            let deleteButton = document.createElement('button');

            deleteButton.className = 'del';
            deleteButton.textContent = '×';

            deleteButton.onclick = () => {
                card.remove();
            };

            head.appendChild(deleteButton);


            // Tempat menampung baris armada.
            let rows = document.createElement('div');
            rows.className = 'rows';

            card.appendChild(head);
            card.appendChild(rows);
            addButton.className = 'alt add-fleet-button';
            card.appendChild(addButton);

            sections.appendChild(card);

        }


        // Membuat menu laporan baru.
        function newSection() {

            makeSection('Lokasi Baru');

        }


        // Menampilkan ringkasan baris saat baris dilipat.
        function updateRowSummary(row) {
            const summary = row.querySelector('.row-summary');
            const values = [...row.querySelectorAll('input')].map(input => input.value.trim()).filter(Boolean);
            summary.textContent = values.length ? values.join(' • ') : 'Data Kosong';
        }

        function setRowCollapsed(row, collapsed) {
            row.classList.toggle('is-collapsed', collapsed);
            const summary = row.querySelector('.row-summary');
            if (summary) summary.hidden = !collapsed;
            const button = row.querySelector('.collapse-row');
            if (button) {
                button.textContent = collapsed ? '↗' : '✓';
                button.title = collapsed ? 'Buka kembali baris' : 'Lipat baris setelah selesai';
                button.setAttribute('aria-expanded', String(!collapsed));
            }
            updateRowSummary(row);
        }

        function addRowActions(row, deleteButton) {
            const actions = document.createElement('div');
            actions.className = 'row-actions';

            const collapseButton = document.createElement('button');
            collapseButton.className = 'alt collapse-row';
            collapseButton.type = 'button';
            collapseButton.textContent = '✓';
            collapseButton.title = 'Lipat baris setelah selesai';

            collapseButton.onclick = () => {
                saveData();
                setRowCollapsed(
                    row,
                    !row.classList.contains('is-collapsed')
                );
            };

            const summary = document.createElement('div');
            summary.className = 'row-summary';
            summary.hidden = true;

            actions.appendChild(deleteButton);
            actions.appendChild(collapseButton);
            row.appendChild(actions);
            row.appendChild(summary);

            row.querySelectorAll('input').forEach(input => {
                input.addEventListener('input', () => updateRowSummary(row));
                input.addEventListener('change', () => updateRowSummary(row));
            });

            updateRowSummary(row);
        }

        // Membuat satu baris input armada.
        function addFleet(card, values = [], collapsed = false) {

            let row = document.createElement('div');

            row.className = 'row mainrow';


            // Daftar kolom input armada.
            let fields = [
                ['Unit', 'units'],
                ['Driver', 'drivers'],
                ['Tonase', 'number'],
                ['Customer', 'companies'],
                ['Tujuan (Kota)', 'cities'],
                ['ETA', 'date']
            ];


            // Membuat setiap kolom.
            fields.forEach(([name, type], index) => {

                let container = document.createElement('div');

                let label = document.createElement('label');
                label.textContent = name;

                let input;


                // Kolom yang menggunakan Master Data.
                if ([
                    'units',
                    'drivers',
                    'companies',
                    'cities'
                ].includes(type)) {

                    input = makeSelect(
                        type,
                        values[index] || ''
                    );

                } else {

                    // Kolom biasa seperti Tonase dan ETA.
                    input = document.createElement('input');

                    input.type = type;

					if (type === 'number') {
					//input.min = '0';
					//input.step = '0.05';
					input.placeholder = 'Jumlah Tonase';
					}
					

					if (type === 'date') {
					input.style.cursor = 'pointer';

						input.addEventListener('click', function() {
							if (this.showPicker) {
							this.showPicker();
							}
						});
					}

							

				input.value = values[index] || '';

                }

                container.appendChild(label);
                container.appendChild(input);

                row.appendChild(container);

            });


            // Tombol hapus baris.
            let deleteButton = document.createElement('button');

            deleteButton.className = 'del';
            deleteButton.textContent = 'Hapus';

            deleteButton.onclick = () => {
                row.remove();
            };
            // Tombol hapus dan centang diletakkan berdampingan di ujung baris.
            addRowActions(row, deleteButton);

// Pulihkan status lipatan saat data dimuat.
			setRowCollapsed(row, collapsed);

// Masukkan baris ke menu laporan.

			card.querySelector('.rows').appendChild(row);


        }


        // Membuat baris input sederhana.
        // Digunakan untuk Antri Muat, Box/WB, dan B-Up Bak.
        function addSimple(id, names, keys, values = [], collapsed = false) {

            let row = document.createElement('div');

            row.className = 'row simple';


            // Membuat setiap kolom.
            names.forEach((name, index) => {

                let container = document.createElement('div');

                let label = document.createElement('label');
                label.textContent = name;

                let input;


                // Jika kolom menggunakan Master Data.
                if (keys && keys[index]) {

                    input = makeSelect(
                        keys[index],
                        values[index] || ''
                    );

                } else {

                    // Jika kolom berupa input biasa.
                    input = document.createElement('input');

                    input.value = values[index] || '';

                }

                container.appendChild(label);
                container.appendChild(input);

                row.appendChild(container);

            });


            // Tombol hapus baris.
            let deleteButton = document.createElement('button');

            deleteButton.className = 'del';
            deleteButton.textContent = 'Hapus';

            deleteButton.onclick = () => {
                row.remove();
            };

            addRowActions(row, deleteButton);
            setRowCollapsed(row, collapsed);


            // Masukkan baris ke bagian yang ditentukan.
            document.getElementById(id).appendChild(row);

        }


        // Membuat menu laporan default.
        defaults.forEach(title => {
            makeSection(title);
        });


        // =====================================================
        // 10.6 FORMAT TANGGAL
        // Mengubah YYYY-MM-DD menjadi DD.MM.YY
        // =====================================================

        function datefmt(value) {

            if (!value) {
                return '';
            }

            let [year, month, day] = value.split('-');

            return day + '.' + month + '.' + year.slice(-2);

        }


        // =====================================================
        // 10.7 MENGAMBIL DATA INPUT
        // Mengumpulkan nilai input dari setiap baris.
        // =====================================================

        function getRows(element) {

            return [...element.querySelectorAll('.row')]

                .map(row => {

                    return [
                        ...row.querySelectorAll('input:not([data-search-only]), select')
                    ].map(input => input.value.trim());

                })

                // Abaikan baris yang benar-benar kosong.
                .filter(values => values.some(Boolean));

        }


        // =====================================================
        // 10.8 GENERATE LAPORAN
        // Mengubah data input menjadi teks WhatsApp.
        // =====================================================

        async function generate() {

            try {

                // Header laporan.
                let report =
                    '*' +
                    document.getElementById('city').value.trim() +
                    ' ' +
                    datefmt(document.getElementById('date').value) +
                    '*';


                // ---------- Menu armada utama ----------
                document.querySelectorAll('.sec').forEach(card => {

                    let title = card.querySelector('.title').value.trim();

                    // Nama section.
                    report += '\n*' + title + '*\n';

                    let data = getRows(
                        card.querySelector('.rows')
                    );


                    // Jika tidak ada armada.
                    if (!data.length) {

                        report += '-\n';

                        return;

                    }


                    // Format setiap armada.
                    data.forEach(values => {

                        let unit = (values[0] || '').trim();
                        let driver = (values[1] || '').trim();

                        let tonase = values[2]
                            ? ' #' + values[2] + 'T'
                            : '';


                        // Baris pertama: Unit Driver #TonaseT
                        report +=
                            unit +
                            (unit && driver ? ' ' : '') +
                            driver +
                            tonase +
                            '\n';


                        let company = (values[3] || '').trim();
                        let destination = (values[4] || '').trim();
                        let eta = datefmt(values[5]);


                        // Customer dan tujuan.
                        let companyDestination = company
                            ? (
                                destination
                                    ? company + ' (' + destination + ')'
                                    : company
                            )
                            : destination;


                        // Baris kedua: Customer (Kota) eta tanggal
                        if (companyDestination || eta) {

                            report += companyDestination;

                            if (eta) {
                                report += ' eta ' + eta;
                            }

                            report += '\n';

                        }

                    });

                });


                // ---------- Antri Muat ----------
                report += '\n*Antri Muat :*\n';

				let antriData = getRows(document.getElementById('antri'));

				if (!antriData.length) report += '-\n';

				antriData.forEach(values => {
					let unit = (values[0] || '').trim();
					let driver = (values[1] || '').trim();
					let lokasi = (values[2] || '').trim();

				report += unit + ' ' + driver + ' - ' + lokasi + '\n';
				});


                // ---------- Tunggu DO / Box-WB ----------
                report += '\n*Tunggu DO :*\n';
                report += '*Box/WB*\n';

                let wbData = getRows(
                    document.getElementById('wb')
                );

                if (!wbData.length) {
                    report += '-\n';
                }

                wbData.forEach(values => {

                    report +=
                        (values[0] || '') +
                        (values[0] && values[1] ? ' ' : '') +
                        (values[1] || '') +
                        '\n';

                });


                // ---------- Tunggu DO / B-Up Bak ----------
                report += '\n*B-Up Bak*\n';

                let bakData = getRows(
                    document.getElementById('bak')
                );

                if (!bakData.length) {
                    report += '-\n';
                }

                bakData.forEach(values => {

                    report +=
                        (values[0] || '') +
                        (values[0] && values[1] ? ' ' : '') +
                        (values[1] || '') +
                        '\n';

                });


                // Tampilkan hasil laporan.
                out.value = report.trim();

                try {
                    await navigator.clipboard.writeText(out.value);
                    msg.textContent = 'Laporan berhasil dibuat dan otomatis disalin. Siap ditempel ke WhatsApp.';
                } catch (clipboardError) {
                    out.focus();
                    out.select();
                    const copied = document.execCommand('copy');
                    msg.textContent = copied
                        ? 'Laporan berhasil dibuat dan disalin. Siap ditempel ke WhatsApp.'
                        : 'Laporan berhasil dibuat. Clipboard tidak tersedia, silakan salin manual.';
                }

            } catch (error) {

                msg.textContent =
                    'Gagal membuat laporan: ' + error.message;

            }

        }


        // =====================================================
        // 10.9 COPY LAPORAN
        // Menyalin preview agar siap ditempel ke WhatsApp.
        // =====================================================

        function copyReport() {

            // Generate otomatis jika preview masih kosong.
            if (!out.value) {
                generate();
            }

            out.focus();
            out.select();

            try {

                document.execCommand('copy');

                msg.textContent =
                    'Laporan disalin, tinggal tempel ke WhatsApp.';

            } catch (error) {

                msg.textContent =
                    'Pilih teks laporan lalu salin manual.';

            }

        }


        // =====================================================
        // 10.10 KIRIM LAPORAN KE WHATSAPP
        // Membuka WhatsApp dengan laporan yang sudah terisi.
        // =====================================================

        function sendWhatsApp() {
            if (!out.value.trim()) {
                //generate();
            }

            const reportText = out.value.trim();
            if (!reportText) {
                msg.textContent = 'Laporan belum tersedia. Silakan generate terlebih dahulu.';
                return;
            }

            const whatsappUrl = 'https://wa.me/?text=' + encodeURIComponent(reportText);
            window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
            msg.textContent = 'WhatsApp dibuka dengan laporan terisi. Pilih kontak lalu kirim.';
        }


        // =====================================================
        // 10.10 SIMPAN INPUT LAPORAN
        // Menyimpan input sementara ke LocalStorage.
        // =====================================================

        function saveData() {

            let data = {

                // Info laporan.
                city: document.getElementById('city').value,
                date: document.getElementById('date').value,

                // Menu dan armada utama.
                sections: [
                    ...document.querySelectorAll('.sec')
                ].map(card => ({

                    title: card.querySelector('.title').value,

                    rows: getRows(card.querySelector('.rows')),
                    collapsedRows: [...card.querySelectorAll('.rows .row')].map(row => row.classList.contains('is-collapsed'))

                })),

                // Bagian laporan lainnya.
                antri: getRows(document.getElementById('antri')),
                antriCollapsed: [...document.querySelectorAll('#antri .row')].map(row => row.classList.contains('is-collapsed')),
                wb: getRows(document.getElementById('wb')),
                wbCollapsed: [...document.querySelectorAll('#wb .row')].map(row => row.classList.contains('is-collapsed')),
                bak: getRows(document.getElementById('bak')),
                bakCollapsed: [...document.querySelectorAll('#bak .row')].map(row => row.classList.contains('is-collapsed'))

            };


            // Simpan data ke browser.
            localStorage.setItem(
                'fleetV5Input',
                JSON.stringify(data)
            );

            msg.textContent =
                'Input laporan tersimpan di browser.';

        }


        // =====================================================
        // 10.11 MUAT INPUT LAPORAN
        // Mengembalikan data yang sebelumnya disimpan.
        // =====================================================

        function loadData() {

            let data = JSON.parse(
                localStorage.getItem('fleetV5Input') || 'null'
            );


            // Jika belum pernah menyimpan data.
            if (!data) {

                msg.textContent =
                    'Belum ada input tersimpan.';

                return;

            }


            // Muat info laporan.
            document.getElementById('city').value =
                data.city || 'CILEGON';

            document.getElementById('date').value =
                data.date || '';


            // Kosongkan menu lama.
            sections.innerHTML = '';


            // Muat ulang menu dan armada.
            (data.sections || []).forEach(sectionData => {

                makeSection(sectionData.title);

                let card = sections.lastElementChild;

                (sectionData.rows || []).forEach((values, index) => {
                    addFleet(card, values, true);
                });

            });


            // Muat ulang Antri Muat, WB, dan B-Up Bak.
            ['antri', 'wb', 'bak'].forEach(id => {

                document.getElementById(id).innerHTML = '';

                (data[id] || []).forEach(values => {

                    let names = id === 'antri'
                        ? ['Unit', 'Driver', 'Lokasi muat']
                        : ['Unit', 'Driver'];

                    let keys = id === 'antri'
						? ['units', 'drivers', 'loading_locations']
						: ['units', 'drivers'];


                    const collapsedKey = id + 'Collapsed';
                    const rowIndex = (data[id] || []).indexOf(values);
                    addSimple(id, names, keys, values, true);

                });

            });


            msg.textContent =
                'Input laporan dimuat.';

        }


        // =====================================================
        // 10.12 RESET INPUT LAPORAN
        // Master Data tetap aman dan tidak ikut terhapus.
        // =====================================================

        function resetAll() {

            let confirmed = confirm(
                'Reset semua input laporan? Master data tidak akan dihapus.'
            );

            if (!confirmed) {
                return;
            }


            // Kembalikan menu default.
            sections.innerHTML = '';

            defaults.forEach(title => {
                makeSection(title);
            });


            // Kosongkan bagian laporan lainnya.
            ['antri', 'wb', 'bak'].forEach(id => {

                document.getElementById(id).innerHTML = '';

            });


            // Kosongkan preview.
            out.value = '';

            msg.textContent =
                'Input laporan dibersihkan. Master data tetap aman.';

        }


        // =====================================================
        // 10.13 BACKUP MASTER DATA
        // Mengunduh Master Data menjadi file JSON.
        // =====================================================

        async function exportDB() {
    if (!await requireLogin()) return;

    try {
        // Ambil data terbaru langsung dari cloud.
        let backupMasters = {};

        for (const key of Object.keys(masters)) {
            backupMasters[key] = await dbGet(key);
        }

        let backup = {
            app: 'Generator Laporan Armada',
            version: 1,
            exportedAt: new Date().toISOString(),
            masters: backupMasters
        };

        let blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: 'application/json' }
        );

        let url = URL.createObjectURL(blob);
        let link = document.createElement('a');

        link.href = url;
        link.download = 'backup_master_armada.json';
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        dbmsg.textContent = 'Backup JSON berhasil dibuat.';

    } catch (error) {
        dbmsg.textContent = 'Gagal backup: ' + error.message;
        console.error(error);
    }
}


        // =====================================================
        // 10.14 RESTORE MASTER DATA
        // Mengambil Master Data dari file backup JSON.
        // =====================================================

        

           async function importDB(event) {
    if (!await requireLogin()) {
        event.target.value = '';
        return;
    }

    let file = event.target.files[0];
    if (!file) return;

    try {
        let data = JSON.parse(await file.text());

        if (!data.masters || typeof data.masters !== 'object') {
            throw new Error('Format file tidak sesuai.');
        }

        // Validasi seluruh data terlebih dahulu.
        let importedMasters = {};

        for (const key of Object.keys(masters)) {
            let items = data.masters[key];

            if (!Array.isArray(items)) {
                throw new Error('Data ' + key + ' tidak valid.');
            }

            importedMasters[key] = [
                ...new Set(items.map(clean).filter(Boolean))
            ];

            importedMasters[key].sort((a, b) =>
                a.localeCompare(b, 'id')
            );
        }

        let confirmed = confirm(
            'Restore akan menyelaraskan seluruh Master Data cloud ' +
            'dengan isi file backup. Data cloud yang tidak ada ' +
            'dalam file dapat terhapus. Lanjutkan?'
        );

        if (!confirmed) return;

        // Terapkan setelah semua data lolos validasi.
        for (const key of Object.keys(masters)) {
            await dbSet(key, importedMasters[key]);
            masters[key] = importedMasters[key];
        }

        renderMasterLists();
        refreshDropdowns();

        dbmsg.textContent =
            'Master Data berhasil di-restore dari file JSON.';

    } catch (error) {
        alert('Gagal restore: ' + error.message);
        console.error(error);

        } finally {
        event.target.value = '';
    }
}


        // =====================================================
// 10.15 SAAT HALAMAN PERTAMA KALI DIBUKA
// =====================================================

// Isi tanggal hari ini.
const today = new Date();

document.getElementById('date').value =
    today.getFullYear() + '-' +
    String(today.getMonth() + 1).padStart(2, '0') + '-' +
    String(today.getDate()).padStart(2, '0');


// Logout Supabase.
window.logoutSupabase = async function () {
    const authMsg = document.getElementById('authMsg');

    try {
        const { error } =
            await window.supabaseClient.auth.signOut();

        if (error) {
            authMsg.textContent =
                'Logout gagal: ' + error.message;
            return;
        }

        masters = {
			units: [],
			drivers: [],
			companies: [],
			cities: [],
			loading_locations: []
		};


        renderMasterLists();
        refreshDropdowns();

        await updateMasterAccess();

        authMsg.textContent =
            'Berhasil logout. Memuat ulang halaman...';

        dbmsg.textContent =
            'Login diperlukan untuk mengakses Master Data.';

        setTimeout(() => {
            window.location.reload();
        }, 500);

    } catch (error) {
        authMsg.textContent =
            'Logout gagal: ' + error.message;

        console.error(error);
    }
};

// Enter untuk memproses login Supabase.
['loginEmail', 'loginPassword'].forEach(id => {
    const input = document.getElementById(id);

    input.addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            loginSupabase();
        }
    });
});		

// Enter untuk menambahkan Master Data.

const masterInputs = [
    ['newUnit', 'units'],
    ['newDriver', 'drivers'],
    ['newCompany', 'companies'],
    ['newCity', 'cities'],
    ['newLoadingLocation', 'loading_locations']
];


masterInputs.forEach(([inputId, key]) => {
    const input = document.getElementById(inputId);

    input.addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            addMaster(key, inputId);
        }
    });
});
		
// Inisialisasi saat halaman dibuka.
(async function initApp() {
    await updateMasterAccess();
    await loadMasters();
})();