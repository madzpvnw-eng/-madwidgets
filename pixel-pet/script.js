(function () {
    const STORAGE_KEY = 'madwidgets-pixel-pet-v1';

    const cardEl = document.getElementById('pp-card');
    const nameBtn = document.getElementById('pp-name-btn');
    const dayBtn = document.getElementById('pp-day-btn');
    const catBtn = document.getElementById('pp-cat-btn');
    const canvas = document.getElementById('pp-canvas');
    const ctx = canvas.getContext('2d');
    const fxEl = document.getElementById('pp-fx');
    const moodTextEl = document.getElementById('pp-mood-text');

    const btnFood = document.getElementById('btn-food');
    const btnMood = document.getElementById('btn-mood');
    const btnEnergy = document.getElementById('btn-energy');
    const btnHealth = document.getElementById('btn-health');

    const valFood = document.getElementById('val-food');
    const valMood = document.getElementById('val-mood');
    const valEnergy = document.getElementById('val-energy');
    const valHealth = document.getElementById('val-health');

    const params = new URLSearchParams(window.location.search);
    const paramName = (params.get('name') || '').trim().slice(0, 12);
    const paramCat = (params.get('cat') || '').toLowerCase();
    const paramHat = (params.get('hat') || '').toLowerCase();
    const paramScreen = (params.get('screen') || '').toLowerCase();

    const COATS = {
        black:    { label: 'Black',  o: '#141210', f: '#2D2A27', s: '#211E1C', p: '#C97B7C', e: '#E7B46E', w: '#E8DFCF', b: '#D8827C' },
        orange:   { label: 'Orange', o: '#3B2214', f: '#DF8A43', s: '#C46828', p: '#E3A4A0', e: '#5D9B5E', w: '#FAF1E2', b: '#E59782' },
        white:    { label: 'White',  o: '#4B4842', f: '#F3EFE6', s: '#DCD5C6', p: '#E6A7AA', e: '#6CA2C9', w: '#FFFFFF', b: '#EBA8AA' },
        gray:     { label: 'Gray',   o: '#25272B', f: '#8D929A', s: '#6D727A', p: '#D9999B', e: '#E6C165', w: '#ECEFF2', b: '#DD9595' },
        calico:   { label: 'Calico', o: '#3C2B20', f: '#F4E4C8', s: '#C97A3E', p: '#E09794', e: '#5D9B6E', w: '#FFF9EE', b: '#DE8F87' },
        lavender: { label: 'Lilac',  o: '#33293F', f: '#B8A6D6', s: '#9683B8', p: '#E5A3BD', e: '#F2C96B', w: '#F6F2FB', b: '#E08FA8' }
    };

    const HAT_COLORS = {
        k: '#1E1A18', // dark outline
        g: '#F0C04A', // gold
        d: '#C48A1E', // gold shade
        r: '#D94B4B', // red / ruby
        c: '#F5EFE2', // cream / pom
        i: '#464C9E', // indigo wizard
        l: '#2C306E', // wizard shade
        t: '#4A8C4F', // sprout stem
        n: '#74C062', // sprout leaf
        m: '#5EC2B7', // party mint
        y: '#F7D969', // yellow star/pom
        p: '#EE7D9F', // bow pink
        q: '#C85678'  // bow shade
    };

    // Compact pixel-art hats anchored to row 0 (centered over the cat head, drawn with per-pose offset)
    const HATS = {
        none: { label: 'None', grid: [] },
        crown: {
            label: 'Crown',
            offsetY: 2,
            grid: [
                ".k...k...k.",
                "kgk.kgk.kgk",
                "kggkgggkkdk",
                "kggrgggngdk",
                "kddddddddd.",
                ".kkkkkkkkk."
            ]
        },
        beanie: {
            label: 'Beanie',
            offsetY: 0,
            grid: [
                ".....kk.....",
                "....kcck....",
                "...krrrrk...",
                "..krrrrrrk..",
                ".krrrrrrrrk.",
                "kcccccccccck",
                "kkkkkkkkkkkk"
            ]
        },
        wizard: {
            label: 'Wizard',
            offsetY: -1,
            grid: [
                ".....kk.....",
                "....kiik....",
                "...kiyiik...",
                "..kiiiiiik..",
                "..kiggggik..",
                ".klliiiillk.",
                "kllllllllllk",
                "kkkkkkkkkkkk"
            ]
        },
        sprout: {
            label: 'Sprout',
            offsetY: 2,
            grid: [
                ".kkk...kkk.",
                "knnnk.knnnk",
                ".knnktknnk.",
                "..kkkskkk..",
                ".....tk....",
                ".....tk...."
            ]
        },
        party: {
            label: 'Party',
            offsetY: 0,
            grid: [
                "....kk....",
                "...kyyk...",
                "...kmmk...",
                "..krmmrk..",
                "..kmmmmk..",
                ".kymmmmyk.",
                "kkkkkkkkkk"
            ]
        },
        bow: {
            label: 'Bow',
            offsetY: 3,
            offsetX: 5,
            grid: [
                ".kk...kk.",
                "kppkkkppk",
                "kpqpqqqpk",
                "kppkkkppk",
                ".kk...kk."
            ]
        }
    };
    const HAT_KEYS = Object.keys(HATS);
    const COAT_KEYS = Object.keys(COATS);
    const SCREENS = ['sage', 'cream', 'dark', 'auto'];

    // Crisp retro pixel icons (inline SVG, crispEdges)
    const PIXEL_ICONS = {
        food: `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3 2h1v4h1V2h1v4h1V2h1v5H6v7H5V7H3V2zm8 0h2v12h-1V9h-1V2z"/></svg>`,
        happy: `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 2h6v1H5V2zM3 3h2v1H3V3zm8 0h2v1h-2V3zM2 5h1v6H2V5zm11 0h1v6h-1V5zM3 11h2v1H3v-1zm8 0h2v1h-2v-1zm-6 1h6v1H5v-1zM5 6h2v2H5V6zm4 0h2v2H9V6zm-3 3h4v1H6V9zm-1 0h1v1H5V9zm5 0h1v1h-1V9z"/></svg>`,
        sad: `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 2h6v1H5V2zM3 3h2v1H3V3zm8 0h2v1h-2V3zM2 5h1v6H2V5zm11 0h1v6h-1V5zM3 11h2v1H3v-1zm8 0h2v1h-2v-1zm-6 1h6v1H5v-1zM5 6h2v2H5V6zm4 0h2v2H9V6zm-3 3h4v1H6V9zm-1 1h1v1H5v-1zm5 0h1v1h-1v-1z"/></svg>`,
        energy: `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1h3l-2 5h4l-6 9 1-6H4l4-8z"/></svg>`,
        health: `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 3h3v1H4V3zm5 0h3v1H9V3zM2 4h2v1H2V4zm5 0h2v1H7V4zm5 0h2v1h-2V4zM2 5h1v3H2V5zm11 0h1v3h-1V5zM3 8h1v2H3V8zm9 0h1v2h-1V8zm-8 2h2v1H4v-1zm6 0h2v1h-2v-1zm-5 1h6v1H5v-1zm2 1h2v1H7v-1z"/></svg>`
    };

    document.getElementById('icon-food').innerHTML = PIXEL_ICONS.food;
    document.getElementById('icon-mood').innerHTML = PIXEL_ICONS.happy;
    document.getElementById('icon-energy').innerHTML = PIXEL_ICONS.energy;
    document.getElementById('icon-health').innerHTML = PIXEL_ICONS.health;

    // 32x26 handcrafted pixel-art cat sprites:
    // o=outline, f=fur, s=shade, p=pink ear, e=eye iris, w=white glint/cheek, b=nose/blush, .=empty
    const SPRITE_HAPPY = [
        "................................",
        ".........oo.........oo..........",
        "........opfo.......ofpo.........",
        "........opffo.....offpo.........",
        "........opfffooooofffpo.........",
        "........offfffffffffff0.........".replace(/0/g, 'o'),
        "........offfffffffffff0.........".replace(/0/g, 'o'),
        ".......offfffffffffffffo........",
        ".......offfffffffffffffo........",
        ".......ofoooffffffoooffo........",
        "......oofoeooffffoeooffoo.......",
        ".......ofewesffffsewefo.........",
        ".......ofeeesffbfseeefo.........",
        ".......offoooffffoooffo....oo...",
        "........osssffffffssso....offo..",
        ".........ooffffffffoo.....osfo..",
        "..........offfffffso......osfo..",
        "..........offfffffso.....osfo...",
        "..........offfffffsso...osfo....",
        "..........offssfffsssoosffo.....",
        "..........offosffosffssffo......",
        "..........offosffosffffoo.......",
        "..........osssossosssoo.........",
        "...........ooo..ooo..oo.........",
        "................................",
        "................................"
    ];

    const SPRITE_BLINK = SPRITE_HAPPY.map((row, y) => {
        if (y === 10 || y === 12) return ".......offfffffffffffffo........";
        if (y === 11) return ".......ofooofffbfsoooffo........";
        return row;
    });

    const SPRITE_BACK = [
        "................................",
        ".........oo.........oo..........",
        "........offo.......offo.........",
        "........offfo.....offfo.........",
        "........offffoooooffffo.........",
        "........offfffffffffff0.........".replace(/0/g, 'o'),
        "........offfffffffffff0.........".replace(/0/g, 'o'),
        ".......offfffffffffffffo........",
        ".......offfffffffffffffo........",
        ".......offfffffffffffffo........",
        "......oofssffffffffssffoo.......",
        ".......offsffffffffsffo.........",
        ".......offffffffffffsfo.........",
        ".......offffffffffffffo.........",
        "........osssffffffssso..........",
        ".........ooffffffffoo...........",
        "..........offffffffo...ooo......",
        "..........offffffffo..offfo.....",
        "..........offffffffo..offo......",
        "..........offssffffo..offo......",
        "..........osssffffss..offo......",
        "..........offffffffssosfo.......",
        "..........osssffffssssfo........",
        "...........oooooooooooo.........",
        "................................",
        "................................"
    ];

    const SPRITE_SLEEP = [
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "........oo........oo............",
        ".......opfo......ofpo...........",
        ".......opffo....offpo...........",
        ".......opfffoooofffpo...........",
        ".......offfffffffff0o...........".replace(/0/g, 'o'),
        "......offffffffffffffoo...ooo...",
        "......offffffffffffffffo.offfo..",
        "......offfffffffffffffffoofffo..",
        ".....offfoooffffooofffffffffo...",
        ".....offseweffffewesffffffffo...",
        ".....offfssffbbffsssffffffffo...",
        ".....osssffffffffffssssssssfo...",
        "......ossffffffffffffsssssfo....",
        "......oossfffffffffffffssssso...",
        ".......oooosssffffssssssssso....",
        "..........ooooooooooooooooo.....",
        "................................",
        "................................",
        "................................"
    ];

    const SPRITE_HUNGRY = SPRITE_HAPPY.map((row, y) => {
        if (y === 12) return ".......ofeeesfwwfseeefo.........";
        if (y === 13) return ".......offoooffbfoooffo....oo...";
        return row;
    });

    function defaultState() {
        return {
            name: paramName || 'Mochi',
            cat: COATS[paramCat] ? paramCat : 'black',
            hat: HATS[paramHat] ? paramHat : 'none',
            createdAt: Date.now(),
            lastUpdatedAt: Date.now(),
            sleeping: false,
            stats: {
                food: 92,
                mood: 89,
                energy: 90,
                health: 85
            }
        };
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultState();
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.stats) return defaultState();
            return {
                ...defaultState(),
                ...parsed,
                name: paramName || parsed.name || 'Mochi',
                cat: COATS[paramCat] ? paramCat : (COATS[parsed.cat] ? parsed.cat : 'black'),
                hat: HATS[paramHat] ? paramHat : (HATS[parsed.hat] ? parsed.hat : 'none'),
                stats: {
                    food: clamp(parsed.stats.food ?? 90),
                    mood: clamp(parsed.stats.mood ?? 90),
                    energy: clamp(parsed.stats.energy ?? 90),
                    health: clamp(parsed.stats.health ?? 85)
                }
            };
        } catch (_) {
            return defaultState();
        }
    }

    function clamp(v) {
        return Math.max(0, Math.min(100, Number(v) || 0));
    }

    let state = loadState();
    let blinkFrame = false;
    let tailTick = 0;

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {}
    }

    // Gentle real-time decay based on elapsed time since last check
    function applyTimeDecay() {
        const now = Date.now();
        const elapsedHours = Math.max(0, (now - (state.lastUpdatedAt || now)) / 3600000);
        if (elapsedHours > 0.01) {
            if (state.sleeping) {
                state.stats.energy = clamp(state.stats.energy + elapsedHours * 18);
                state.stats.food = clamp(state.stats.food - elapsedHours * 1.1);
                state.stats.health = clamp(state.stats.health + elapsedHours * 1.5);
                if (state.stats.energy >= 100) {
                    state.sleeping = false;
                }
            } else {
                state.stats.food = clamp(state.stats.food - elapsedHours * 2.1);
                state.stats.mood = clamp(state.stats.mood - elapsedHours * 2.4);
                state.stats.energy = clamp(state.stats.energy - elapsedHours * 1.8);
                if (state.stats.food < 25 || state.stats.energy < 20) {
                    state.stats.health = clamp(state.stats.health - elapsedHours * 2.2);
                }
            }
            state.lastUpdatedAt = now;
            saveState();
        }
    }

    function getPetMoodState() {
        const { food, mood, energy, health } = state.stats;
        if (state.sleeping) return { key: 'sleep', label: 'SLEEPING' };
        if (energy < 35) return { key: 'sleep', label: 'WANTS SLEEP' };
        if (mood < 35) return { key: 'back', label: 'WANTS LOVE' };
        if (food < 35) return { key: 'hungry', label: 'HUNGRY' };
        if (health < 35) return { key: 'hungry', label: 'NEEDS CARE' };
        return { key: 'happy', label: 'HAPPY' };
    }

    function drawHat(targetCtx, hatKey, isSleep, bobY = 0) {
        const hat = HATS[hatKey];
        if (!hat || !hat.grid || hat.grid.length === 0) return;
        const rows = hat.grid;
        const cols = rows[0].length;
        const headCenterX = isSleep ? 13 : 15;
        const startX = Math.round(headCenterX - cols / 2) + (hat.offsetX || 0);
        // Cat sprite sits +4px lower on 32x30 canvas; sleep ears sit ~6px lower than standing ears
        const baseTopY = isSleep ? 6 : 0;
        const startY = Math.max(0, baseTopY + (hat.offsetY || 0) + bobY);

        for (let y = 0; y < rows.length; y++) {
            const row = rows[y];
            for (let x = 0; x < row.length; x++) {
                const ch = row[x];
                if (ch === '.') continue;
                const col = ch === 's' ? HAT_COLORS.t : HAT_COLORS[ch];
                if (!col) continue;
                targetCtx.fillStyle = col;
                targetCtx.fillRect(startX + x, startY + y, 1, 1);
            }
        }
    }

    function drawSpriteTo(targetCtx, targetCanvas, grid, palette, hatKey, isSleep, bobY = 0, shiftTail = false) {
        const SPRITE_OFFSET_Y = 4;
        targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
        for (let y = 0; y < grid.length; y++) {
            const row = grid[y];
            for (let x = 0; x < row.length; x++) {
                const ch = row[x];
                if (ch === '.' || !palette[ch]) continue;
                let drawX = x;
                if (shiftTail && x >= 22 && y >= 13 && y <= 20) {
                    drawX += 1;
                }
                targetCtx.fillStyle = palette[ch];
                targetCtx.fillRect(drawX, y + SPRITE_OFFSET_Y + bobY, 1, 1);
            }
        }
        drawHat(targetCtx, hatKey, isSleep, bobY);
    }

    function renderCat() {
        const petState = getPetMoodState();
        const palette = COATS[state.cat] || COATS.black;
        let sprite = SPRITE_HAPPY;
        if (petState.key === 'back') sprite = SPRITE_BACK;
        else if (petState.key === 'sleep') sprite = SPRITE_SLEEP;
        else if (petState.key === 'hungry') sprite = SPRITE_HUNGRY;
        else if (blinkFrame) sprite = SPRITE_BLINK;

        const isSleep = petState.key === 'sleep';
        const bob = isSleep ? 0 : (tailTick % 2 === 0 ? 0 : 1);
        const wag = tailTick % 2 === 1;
        drawSpriteTo(ctx, canvas, sprite, palette, state.hat || 'none', isSleep, bob, wag && !isSleep);
    }

    function renderUI() {
        const { food, mood, energy, health } = state.stats;
        const petState = getPetMoodState();
        const dayNum = Math.max(1, Math.floor((Date.now() - (state.createdAt || Date.now())) / 86400000) + 1);

        nameBtn.textContent = state.name;
        dayBtn.textContent = `DAY ${String(dayNum).padStart(2, '0')}`;
        moodTextEl.textContent = petState.label;

        valFood.textContent = `${Math.round(food)}%`;
        valMood.textContent = `${Math.round(mood)}%`;
        valEnergy.textContent = `${Math.round(energy)}%`;
        valHealth.textContent = `${Math.round(health)}%`;

        btnFood.classList.toggle('is-low', food < 35);
        btnMood.classList.toggle('is-low', mood < 35);
        btnEnergy.classList.toggle('is-low', energy < 35);
        btnHealth.classList.toggle('is-low', health < 35);
        btnEnergy.classList.toggle('is-active', state.sleeping);

        document.getElementById('icon-mood').innerHTML = mood < 35 ? PIXEL_ICONS.sad : PIXEL_ICONS.happy;

        renderCat();
    }

    function spawnFx(text, isHeart = false) {
        const el = document.createElement('span');
        el.className = 'pp-particle' + (isHeart ? ' is-heart' : '');
        el.textContent = text;
        el.style.left = `${40 + Math.random() * 24}%`;
        el.style.top = `${26 + Math.random() * 14}%`;
        fxEl.appendChild(el);
        setTimeout(() => el.remove(), 980);
    }

    function boopCat() {
        catBtn.classList.remove('is-boop');
        void catBtn.offsetWidth;
        catBtn.classList.add('is-boop');
        setTimeout(() => catBtn.classList.remove('is-boop'), 160);
    }

    function actFeed() {
        if (state.sleeping) state.sleeping = false;
        state.stats.food = clamp(state.stats.food + 22);
        state.stats.health = clamp(state.stats.health + 4);
        state.lastUpdatedAt = Date.now();
        saveState();
        boopCat();
        spawnFx('+YUM');
        window.playChime?.('pet');
        renderUI();
    }

    function actPet() {
        if (state.sleeping) state.sleeping = false;
        state.stats.mood = clamp(state.stats.mood + 20);
        state.lastUpdatedAt = Date.now();
        saveState();
        boopCat();
        spawnFx('♥', true);
        window.playChime?.('pet');
        renderUI();
    }

    function actToggleSleep() {
        state.sleeping = !state.sleeping;
        if (state.sleeping) {
            state.stats.energy = clamp(state.stats.energy + 8);
            spawnFx('Zzz');
        } else {
            spawnFx('HI!');
        }
        state.lastUpdatedAt = Date.now();
        saveState();
        boopCat();
        window.playChime?.('toggle');
        renderUI();
    }

    function actCare() {
        state.stats.health = clamp(state.stats.health + 18);
        state.stats.mood = clamp(state.stats.mood + 5);
        state.lastUpdatedAt = Date.now();
        saveState();
        boopCat();
        spawnFx('★');
        window.playChime?.('check');
        renderUI();
    }

    btnFood.addEventListener('click', actFeed);
    btnMood.addEventListener('click', actPet);
    catBtn.addEventListener('click', actPet);
    btnEnergy.addEventListener('click', actToggleSleep);
    btnHealth.addEventListener('click', actCare);

    // ==========================================
    // CUSTOMIZE MODAL: COAT COLOR PICKER & HAT SELECTOR
    // ==========================================
    const modalBackdrop = document.getElementById('pp-custom-modal');
    const modalClose = document.getElementById('pp-modal-close');
    const modalCancel = document.getElementById('pp-modal-cancel');
    const customForm = document.getElementById('pp-custom-form');
    const nameInput = document.getElementById('pp-name-input');
    const nameChips = document.getElementById('pp-name-chips');
    const coatGrid = document.getElementById('pp-coat-grid');
    const hatGrid = document.getElementById('pp-hat-grid');
    const previewCanvas = document.getElementById('pp-preview-canvas');
    const previewCtx = previewCanvas.getContext('2d');
    const previewMeta = document.getElementById('pp-preview-meta');
    const modalError = document.getElementById('pp-modal-error');

    let draftCat = state.cat;
    let draftHat = state.hat || 'none';

    function renderModalPreview() {
        const palette = COATS[draftCat] || COATS.black;
        const hatObj = HATS[draftHat] || HATS.none;
        const displayName = (nameInput.value || state.name || 'Mochi').trim().slice(0, 12);
        drawSpriteTo(previewCtx, previewCanvas, SPRITE_HAPPY, palette, draftHat, false, 0, false);
        const hatSuffix = draftHat !== 'none' ? ` · ${hatObj.label}` : '';
        previewMeta.textContent = `${displayName} · ${palette.label}${hatSuffix}`;
    }

    function syncPickerActive() {
        coatGrid.querySelectorAll('.pp-coat-option').forEach((btn) => {
            const active = btn.dataset.coat === draftCat;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
        hatGrid.querySelectorAll('.pp-hat-option').forEach((btn) => {
            const active = btn.dataset.hat === draftHat;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
        renderModalPreview();
    }

    function buildPickerOptions() {
        // Coat Color Swatches
        coatGrid.innerHTML = '';
        COAT_KEYS.forEach((key) => {
            const coat = COATS[key];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pp-coat-option';
            btn.dataset.coat = key;
            btn.setAttribute('role', 'radio');
            btn.innerHTML = `<span class="pp-coat-dot" style="--coat-fur:${coat.f};--coat-outline:${coat.o}"></span><span>${coat.label}</span>`;
            btn.addEventListener('click', () => {
                draftCat = key;
                window.playChime?.('tick');
                syncPickerActive();
            });
            coatGrid.appendChild(btn);
        });

        // Pixel Hat Selector Buttons
        hatGrid.innerHTML = '';
        HAT_KEYS.forEach((key) => {
            const hat = HATS[key];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pp-hat-option';
            btn.dataset.hat = key;
            btn.setAttribute('role', 'radio');

            if (key === 'none') {
                const ph = document.createElement('span');
                ph.className = 'pp-hat-none';
                ph.textContent = '∅';
                btn.appendChild(ph);
            } else {
                const iconCanvas = document.createElement('canvas');
                iconCanvas.width = 14;
                iconCanvas.height = 10;
                const ictx = iconCanvas.getContext('2d');
                const rows = hat.grid;
                const cols = rows[0].length;
                const ox = Math.floor((14 - cols) / 2);
                const oy = Math.floor((10 - rows.length) / 2);
                for (let y = 0; y < rows.length; y++) {
                    for (let x = 0; x < rows[y].length; x++) {
                        const ch = rows[y][x];
                        if (ch === '.') continue;
                        const col = ch === 's' ? HAT_COLORS.t : HAT_COLORS[ch];
                        if (!col) continue;
                        ictx.fillStyle = col;
                        ictx.fillRect(ox + x, oy + y, 1, 1);
                    }
                }
                btn.appendChild(iconCanvas);
            }

            const label = document.createElement('span');
            label.textContent = hat.label;
            btn.appendChild(label);

            btn.addEventListener('click', () => {
                draftHat = key;
                window.playChime?.('tick');
                syncPickerActive();
            });
            hatGrid.appendChild(btn);
        });
    }

    function openCustomizeModal() {
        draftCat = COATS[state.cat] ? state.cat : 'black';
        draftHat = HATS[state.hat] ? state.hat : 'none';
        nameInput.value = state.name;
        modalError.hidden = true;
        syncPickerActive();
        modalBackdrop.hidden = false;
        modalBackdrop.setAttribute('aria-hidden', 'false');
        if (window.lucide) window.lucide.createIcons();
        window.playChime?.('tick');
        requestAnimationFrame(() => modalBackdrop.classList.add('open'));
        setTimeout(() => nameInput.focus(), 60);
    }

    function closeCustomizeModal() {
        modalBackdrop.classList.remove('open');
        setTimeout(() => {
            modalBackdrop.hidden = true;
            modalBackdrop.setAttribute('aria-hidden', 'true');
        }, 180);
    }

    buildPickerOptions();

    nameBtn.addEventListener('click', openCustomizeModal);
    modalClose.addEventListener('click', () => {
        window.playChime?.('tick');
        closeCustomizeModal();
    });
    modalCancel.addEventListener('click', () => {
        window.playChime?.('tick');
        closeCustomizeModal();
    });
    modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeCustomizeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modalBackdrop.hidden) closeCustomizeModal();
    });

    nameInput.addEventListener('input', () => {
        if (!modalError.hidden) modalError.hidden = true;
        renderModalPreview();
    });

    nameChips.querySelectorAll('button').forEach((chip) => {
        chip.addEventListener('click', () => {
            nameInput.value = chip.dataset.name;
            modalError.hidden = true;
            window.playChime?.('tick');
            renderModalPreview();
        });
    });

    customForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nextName = nameInput.value.trim().slice(0, 12);
        if (!nextName) {
            modalError.textContent = 'Please enter a pet name.';
            modalError.hidden = false;
            window.playChime?.('error');
            nameInput.focus();
            return;
        }
        state.name = nextName;
        state.cat = COATS[draftCat] ? draftCat : 'black';
        state.hat = HATS[draftHat] ? draftHat : 'none';
        saveState();
        renderUI();
        closeCustomizeModal();
        window.playChime?.('success');
        window.showToast?.(`Saved ${state.name}!`, 'check');
    });

    dayBtn.addEventListener('click', async () => {
        if (!window.showConfirmModal) return;
        const ok = await window.showConfirmModal({
            title: 'Reset pet?',
            message: `Start fresh from DAY 01 with ${state.name}?`,
            confirmText: 'Reset',
            danger: true
        });
        if (!ok) return;
        const keepName = state.name;
        const keepCat = state.cat;
        const keepHat = state.hat;
        state = defaultState();
        state.name = keepName;
        state.cat = keepCat;
        state.hat = keepHat;
        saveState();
        renderUI();
        window.playChime?.('reset');
        window.showToast?.('Pet reset to DAY 01', 'rotate-ccw');
    });

    // Apply LCD screen preset from URL
    if (SCREENS.includes(paramScreen)) {
        cardEl.setAttribute('data-screen', paramScreen);
    }

    // Gentle idle animation loop (wag + occasional blink + floating Zzz while sleeping)
    setInterval(() => {
        tailTick++;
        if (state.sleeping && tailTick % 3 === 0) {
            spawnFx('z');
        }
        renderCat();
    }, 850);

    setInterval(() => {
        if (getPetMoodState().key === 'happy') {
            blinkFrame = true;
            renderCat();
            setTimeout(() => {
                blinkFrame = false;
                renderCat();
            }, 180);
        }
    }, 4200);

    // Periodic decay check every minute while open
    setInterval(() => {
        applyTimeDecay();
        renderUI();
    }, 60000);

    applyTimeDecay();
    renderUI();
})();
