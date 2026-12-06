let dictatorMode = false;

function draw()
{
    if (!G)
    {
        if (typeof setup === 'function')
        {
            setup();
        }
        return;
    }

    if (typeof syncProjector === 'function' && typeof buildProjectorSnapshot === 'function')
    {
        const snapshot = buildProjectorSnapshot();
        const publicInfo = [];

        if (
            G.stepValidated &&
            G.cur &&
            G.cur.key === 'VOYANTE' &&
            G.sel.length
        )
        {
            const seenPlayer = G.sel[0];
            publicInfo.push(
                `Voyante : carte vue — ${seenPlayer.name} était ${ROLES[seenPlayer.role]}.`
            );
        }

        if (G.cur && G.cur.isHealChoice && G.wolfTarget)
        {
            publicInfo.push(
                `Sorcière — potion de soin : ce joueur est mort : ${G.wolfTarget.name}.`
            );
        }

        if (G.witchHealTarget && G.witchHealChoice)
        {
            publicInfo.push(
                `Sorcière — potion de soin : ${G.witchHealTarget.name} a été ${G.witchHealChoice}.`
            );
        }

        if (
            G.stepValidated &&
            G.cur &&
            G.cur.key === 'SORCIERE' &&
            G.sel.length
        )
        {
            publicInfo.push(
                `Sorcière — potion de mort : cible ${G.sel.map(p => p.name).join(', ')}.`
            );
        }

        syncProjector({
            ...snapshot,
            publicInfo
        });
    }

    if (G.phase === 'Distribution')
    {
        renderDistributionScreen();
        return;
    }

    renderGameScreen();
}

function renderDistributionScreen()
{
    const rows = G.players.map(p => `<li class="card">
        ${av(p, 48)}
        <div class="num">#${p.number}</div>
        <div class="pname">${esc(p.name)}</div>
        <div class="role">${esc(ROLES[p.role])}</div>
    </li>`).join('');

    const centerNote = G.center && G.center.length
        ? `<p class="mut">Cartes au centre (Voleur) : ${G.center.map(r => esc(ROLES[r])).join(' / ')}</p>`
        : '';

    app.innerHTML = `<div class="wrap">
        <header class="row">
            <h1>Distribution des rôles</h1>
            <div class="row">
                <button data-a="open-proj">Écran public</button>
                <button data-a="back-setup">Modifier</button>
            </div>
        </header>
        <p class="mut">Donne à chaque joueur son rôle avant de lancer la nuit.</p>
        ${centerNote}
        <div class="grid">${rows}</div>
        <div class="actions">
            <button class="big" data-a="begin-night">Lancer la nuit</button>
        </div>
    </div>`;
}

function isPlayerSelectable(p)
{
    if (!p || !p.alive || !G || G.stepValidated)
    {
        return false;
    }
    if (G.cur && G.cur.isHealChoice)
    {
        return false;
    }
    if (dictatorMode)
    {
        return true;
    }
    if (!G.cur)
    {
        return false;
    }
    return (G.cur.need || 0) > 0;
}

function togglePlayerSelection(pid)
{
    if (!G || G.stepValidated)
    {
        return;
    }
    if (G.cur && G.cur.isHealChoice)
    {
        return;
    }

    const player = G.players.find(p => p.id === pid);
    if (!player || !player.alive)
    {
        return;
    }

    if (dictatorMode)
    {
        dictatorMode = false;
        if (typeof triggerDictatorShot === 'function')
        {
            triggerDictatorShot(pid);
        }
        return;
    }

    if (!G.cur)
    {
        return;
    }

    const need = G.cur.need || 0;
    if (need <= 0)
    {
        return;
    }

    const idx = G.sel.indexOf(player);
    if (idx !== -1)
    {
        G.sel.splice(idx, 1);
    }
    else
    {
        if (G.sel.length >= need)
        {
            G.sel.shift();
        }
        G.sel.push(player);
    }

    renderGameScreen();
}

function renderPlayerCards()
{
    return G.players.map(p =>
    {
        const isDead     = !p.alive;
        const isSelected = G.sel.includes(p);
        const canSelect  = isPlayerSelectable(p);
        const classes    = [
            'card',
            isDead ? 'dead' : '',
            isSelected ? 'sel' : '',
            canSelect ? 'pickable' : ''
        ].filter(Boolean).join(' ');

        const roleInfo = isDead
            ? `<div class="role dead-role">${esc(ROLES[p.role])}</div>`
            : (G.phase === 'Fin de partie'
                ? `<div class="role">${esc(ROLES[p.role])}</div>`
                : '<div class="role">Vivant</div>');

        const tags = [
            p.charmed ? '<span class="badge">Charmé</span>' : '',
            p.hit ? '<span class="badge">Touché</span>' : ''
        ].filter(Boolean).join('');

        return `<div class="${classes}" data-pid="${p.id}">
            ${av(p, 52)}
            <div class="num">#${p.number}</div>
            <div class="pname">${esc(p.name)}</div>
            ${roleInfo}
            ${tags ? `<div class="tags">${tags}</div>` : ''}
        </div>`;
    }).join('');
}

function renderNightRecap()
{
    const hasItems = Array.isArray(G.recap) && G.recap.length > 0;
    const bodyHtml = !G.recapOpen
        ? ''
        : `<div class="recap-body">
            ${hasItems
                ? `<ul>${G.recap.map(line => `<li>${esc(line)}</li>`).join('')}</ul>`
                : '<p class="mut">Aucun événement particulier enregistré pour cette nuit.</p>'}
        </div>`;

    return `<section class="recap">
        <button type="button" data-a="toggle-recap">
            ${G.recapOpen ? '🙈 Masquer le récapitulatif de la nuit' : '👁️ Afficher le récapitulatif de la nuit'}
        </button>
        ${bodyHtml}
    </section>`;
}

function renderStepPanel()
{
    if (dictatorMode)
    {
        return `<section class="panel alert">
            <div class="say">👑 Dictateur — Choisis une cible à éliminer</div>
            <p class="ask">Clique sur la carte d’un joueur vivant (confirmation demandée).</p>
            <div class="actions">
                <button data-a="cancel-dictator">Annuler</button>
            </div>
        </section>`;
    }

    if (G.stepValidated)
    {
        const seerStep = G.cur && /voyante/i.test(`${G.cur.title || ''} ${G.cur.text || ''}`);
        const seenPlayer = seerStep && G.sel.length ? G.sel[0] : null;

        return `<section class="panel validated">
            ${seenPlayer
                ? `<div class="say">Carte vue par la voyante</div>
                    <div class="card">
                        ${av(seenPlayer, 52)}
                        <div class="pname">${esc(seenPlayer.name)}</div>
                        <div class="role">${esc(ROLES[seenPlayer.role])}</div>
                    </div>
                    <p class="ask">Valide pour passer au tour suivant.</p>`
                : `<div class="say">✅ C’est bon, l’action est validée</div>
                    <p class="ask">Dis aux joueurs de fermer les yeux, puis passe à l’étape suivante.</p>`}
            <div class="actions">
                <button class="primary" data-a="next-after-valid">${seenPlayer ? 'Valider et passer au tour suivant' : 'Étape suivante'}</button>
            </div>
        </section>`;
    }

    if (G.cur && G.cur.isHealChoice)
    {
        return `<section class="panel">
            <div class="say">${esc(G.cur.title)}</div>
            <p class="ask">Potion de soin : réponse en cours dans la fenêtre…</p>
        </section>`;
    }

    if (!G.cur)
    {
        return `<section class="panel">
            <h2>${esc(G.phase)}</h2>
            <p class="mut">${esc(G.endTitle || 'Partie en cours.')}</p>
        </section>`;
    }

    const step    = G.cur;
    const needTxt = step.need > 0
        ? `<p class="mut">Sélection : ${G.sel.length} / ${step.need}</p>`
        : '';
    const okBtn   = step.ok
        ? `<button class="primary" data-a="ok">${esc(step.ok)}</button>`
        : '';
    const skipBtn = step.skip
        ? `<button data-a="skip">${esc(step.skip)}</button>`
        : '';

    return `<section class="panel">
        <div class="say">${esc(step.title)}</div>
        <p class="ask">${esc(step.text)}</p>
        ${needTxt}
        <div class="actions">
            ${okBtn}
            ${skipBtn}
        </div>
    </section>`;
}

function renderWitchHealModal()
{
    if (!G || !G.cur || !G.cur.isHealChoice || G.stepValidated)
    {
        return '';
    }

    const text = G.cur.text || '';
    const victim = G.players
        .filter(p => p.name && text.includes(p.name))
        .sort((a, b) => b.name.length - a.name.length)[0];
        const prompt = victim
            ? `Ce joueur est mort : ${victim.name}. Veux-tu le soigner ?`
            : text;

    return `<div class="modal-bg">
        <div class="modal">
            <p>${esc(prompt)}</p>
            <div class="actions">
                <button class="primary" data-a="witch-heal-yes">Oui</button>
                <button data-a="witch-heal-no">Non</button>
            </div>
        </div>
    </div>`;
}

function renderConfirmBox()
{
    if (!G.pendingConfirm)
    {
        return '';
    }

    return `<div class="modal-bg">
        <div class="modal">
            <p>${esc(G.pendingConfirm.msg)}</p>
            <div class="actions">
                <button class="primary" data-a="confirm-yes">Confirmer</button>
                <button data-a="confirm-no">Annuler</button>
            </div>
        </div>
    </div>`;
}

function renderModalBox()
{
    if (!G.modal)
    {
        return '';
    }

    return `<div class="modal-bg">
        <div class="modal">
            <p>${esc(G.modal.msg)}</p>
            <button class="primary" data-a="close-modal">Continuer</button>
        </div>
    </div>`;
}

function renderGameScreen()
{
    app.innerHTML = `<div class="wrap">
        <header class="row">
            <h1>Loup-Garou  — ${esc(G.phase)}</h1>
            <div class="row">
                <button data-a="dictator-mode">👑 Tir Dictateur</button>
                <button data-a="open-proj">Écran public</button>
                <button data-a="back-setup">Nouvelle partie</button>
            </div>
        </header>

        ${renderStepPanel()}
        ${renderNightRecap()}

        <section>
            <h2>Joueurs</h2>
            <div class="grid">${renderPlayerCards()}</div>
        </section>

        ${renderWitchHealModal()}
        ${renderConfirmBox()}
        ${renderModalBox()}
    </div>`;
}