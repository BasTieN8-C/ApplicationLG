function syncProjector(snap)
{
    if (!snap)
    {
        return;
    }

    try
    {
        localStorage.setItem('lgmj', JSON.stringify(snap));
    }
    catch (e)
    {
    }

    if (ch)
    {
        ch.postMessage({
            t:    Date.now(),
            snap
        });
    }
}

function buildProjectorSnapshot()
{
    if (!G)
    {
        return {
            ph:             'wait',
            phase:          'En attente',
            players:        [],
            note:           '',
            endTitle:       '',
            voyanteRole:    null,
            voyanteDayRole: null
        };
    }

    const isEnded = G.phase === 'Fin de partie';
    const isDay   = typeof G.phase === 'string' && G.phase.startsWith('Jour ');
    const voyanteRole = (G.cur && G.cur.key === 'VOYANTE' && G.voyanteCurrentRole)
        ? G.voyanteCurrentRole
        : null;
    const voyanteDayRole = (G.voyanteBavarde && isDay && G.voyanteNightRole)
        ? G.voyanteNightRole
        : null;

    return {
        ph:             'game',
        phase:          G.phase,
        note:           G.note || '',
        endTitle:       isEnded ? (G.endTitle || '') : '',
        voyanteRole,
        voyanteDayRole,
        players:        G.players.map(p => ({
            id:      p.id,
            number:  p.number,
            name:    p.name,
            photo:   p.photo || null,
            alive:   p.alive,
            role:    (isEnded || (!p.alive && G.revealDead)) ? ROLES[p.role] : null
        }))
    };
}

function renderProjectorView(snap)
{
    if (!snap || snap.ph === 'wait')
    {
        app.innerHTML = `<div class="wrap proj">
            <h1>Loup-Garou — Écran public</h1>
            <p class="mut">En attente du lancement de la partie par le MJ…</p>
        </div>`;
        return;
    }

    const cards = (snap.players || []).map(p =>
    {
        const deadClass = p.alive ? '' : ' dead';
        const roleBadge = p.role
            ? `<div class="role">${esc(p.role)}</div>`
            : `<div class="role">${p.alive ? 'Vivant' : 'Éliminé'}</div>`;

        return `<div class="card${deadClass}">
            ${av(p, 56)}
            <div class="num">#${p.number}</div>
            <div class="pname">${esc(p.name)}</div>
            ${roleBadge}
        </div>`;
    }).join('');

    const endBanner = snap.endTitle
        ? `<div class="banner"><h2>${esc(snap.endTitle)}</h2></div>`
        : '';

    const noteBanner = snap.note
        ? `<div class="note">${esc(snap.note)}</div>`
        : '';

    const publicBanner = snap.publicInfo && snap.publicInfo.length
        ? `<div class="public-info">${snap.publicInfo.map(info =>
            `<p>${esc(info)}</p>`).join('')}</div>`
        : '';

    const voyanteBigBanner = snap.voyanteRole
        ? `<div class="seer-big-banner">
            <div class="seer-big-label">Voyante — Rôle regardé</div>
            <div class="seer-big-role">${esc(snap.voyanteRole)}</div>
        </div>`
        : '';

    const voyanteDayBanner = snap.voyanteDayRole
        ? `<div class="seer-day-banner">
            <div class="seer-day-label">Voyante bavarde — Rôle vu cette nuit</div>
            <div class="seer-day-role">${esc(snap.voyanteDayRole)}</div>
        </div>`
        : '';

    app.innerHTML = `<div class="wrap proj">
        <header class="row">
            <h1>Loup-Garou</h1>
            <span class="tag">${esc(snap.phase || '')}</span>
        </header>
        ${endBanner}
        ${voyanteBigBanner}
        ${voyanteDayBanner}
        ${noteBanner}
        ${publicBanner}
        <div class="grid">${cards}</div>
    </div>`;
}

function runProjector()
{
    try
    {
        const saved = localStorage.getItem('lgmj');
        if (saved)
        {
            renderProjectorView(JSON.parse(saved));
        }
        else
        {
            renderProjectorView({ ph: 'wait' });
        }
    }
    catch (e)
    {
        renderProjectorView({ ph: 'wait' });
    }

    if (ch)
    {
        ch.onmessage = ev =>
        {
            const data = ev.data;
            if (!data)
            {
                return;
            }
            if (data.ph === 'wait')
            {
                renderProjectorView({ ph: 'wait' });
                return;
            }
            if (data.snap)
            {
                renderProjectorView(data.snap);
            }
        };
    }

    window.addEventListener('storage', ev =>
    {
        if (ev.key === 'lgmj' && ev.newValue)
        {
            try
            {
                renderProjectorView(JSON.parse(ev.newValue));
            }
            catch (e)
            {
            }
        }
    });
}