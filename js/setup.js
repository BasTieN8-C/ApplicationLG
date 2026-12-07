function setup()
{
    try
    {
        localStorage.removeItem('lgmj');
    }
    catch (e)
    {
    }

    if (ch)
    {
        ch.postMessage({
            t:  Date.now(),
            ph: 'wait'
        });
    }

    G = null;
    ensurePlayerSlots();

    const groupsHtml = ROLE_GROUPS.map(group =>
    {
        const itemsHtml = group.roles.map(r =>
            `<label>${esc(ROLES[r])}${MULT[r] ? ` ×${MULT[r]}` : ''}
                <input type="number" min="0" max="10" value="${S.cnt[r] || 0}" data-k="${r}">
            </label>`
        ).join('');

        return `<div class="role-group">
            <h3>${esc(group.title)}</h3>
            <div class="roles">${itemsHtml}</div>
        </div>`;
    }).join('');

    app.innerHTML = `<div class="wrap">
        <h1>Loup-Garou — Préparation</h1>

        <section>
            <h2>Nombre de joueurs et noms</h2>
            <div class="row">
                <label>Joueurs :
                    <input id="pcount" type="number" min="4" max="40" value="${S.playerCount}">
                </label>
                <span class="mut">Les numéros et rôles seront tirés au sort.</span>
            </div>
            <ul id="pl"></ul>
        </section>

        <section>
            <h2>Rôles <small>(le reste = Simple Villageois)</small></h2>
            <div class="role-groups">${groupsHtml}</div>
        </section>

        <section>
            <h2>Options</h2>
            <label class="opt-check">
                <input id="voyante-bavarde" type="checkbox" ${S.voyanteBavarde ? 'checked' : ''}>
                <span>Voyante bavarde : affiche sur l’écran public pendant toute la journée le rôle vu par la Voyante cette nuit</span>
            </label>
        </section>

        <p id="err" class="err"></p>
        <button class="big" data-a="start">Tirer les numéros et rôles</button>
    </div>`;

    renderPlayerInputs();
}

function ensurePlayerSlots()
{
    const count = Math.max(4, Math.min(40, parseInt(S.playerCount, 10) || 4));
    S.playerCount = count;

    while (S.names.length < count)
    {
        S.names.push('');
    }
    if (S.names.length > count)
    {
        S.names.length = count;
    }

    while (S.photos.length < count)
    {
        S.photos.push(null);
    }
    if (S.photos.length > count)
    {
        S.photos.length = count;
    }
}

function renderPlayerInputs()
{
    ensurePlayerSlots();
    const listEl = $('#pl');
    if (!listEl)
    {
        return;
    }

    listEl.innerHTML = Array.from({ length: S.playerCount }, (_, idx) =>
    {
        const currentName   = S.names[idx] || '';
        const currentPhoto  = S.photos[idx] || null;
        const previewPlayer = {
            name:  currentName || `Joueur ${idx + 1}`,
            photo: currentPhoto
        };

        return `<li>
            <strong>Joueur ${idx + 1}</strong>
            ${av(previewPlayer, 36)}
            <input type="text" data-pidx="${idx}" placeholder="Nom du joueur ${idx + 1}" value="${esc(currentName)}" autocomplete="off">
            <label class="btn">Photo<input type="file" accept="image/*" data-fidx="${idx}" hidden></label>
        </li>`;
    }).join('');
}

function setPlayerCount(val)
{
    S.playerCount = Math.max(4, Math.min(40, parseInt(val, 10) || 4));
    renderPlayerInputs();
}

function setPlayerName(idx, name)
{
    ensurePlayerSlots();
    if (idx >= 0 && idx < S.playerCount)
    {
        S.names[idx] = name;
    }
}

function pickPlayerPhoto(idx, file)
{
    ensurePlayerSlots();
    if (!file || idx < 0 || idx >= S.playerCount)
    {
        return;
    }

    const reader = new FileReader();
    reader.onload = () =>
    {
        const img = new Image();
        img.onload = () =>
        {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 256;
            const size = Math.min(img.width, img.height);
            canvas.getContext('2d').drawImage(
                img,
                (img.width - size) / 2,
                (img.height - size) / 2,
                size,
                size,
                0,
                0,
                256,
                256
            );
            S.photos[idx] = canvas.toDataURL('image/jpeg', 0.8);
            renderPlayerInputs();
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
}

function triggerStartGame()
{
    ensurePlayerSlots();
    const errEl = $('#err');
    const res   = startGame();

    if (!res.ok)
    {
        if (errEl)
        {
            errEl.textContent = res.error;
        }
        return;
    }

    if (errEl)
    {
        errEl.textContent = '';
    }
}