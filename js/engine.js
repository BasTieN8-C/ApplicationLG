function startGame()
{
    const count = Math.max(4, parseInt(S.playerCount, 10) || 0);
    const rawNames = [];

    for (let i = 0; i < count; i++)
    {
        const n = (S.names[i] || '').trim() || `Joueur ${i + 1}`;
        rawNames.push(n);
    }

    const pool = [];
    for (const r in S.cnt)
    {
        const qty = Math.max(0, parseInt(S.cnt[r], 10) || 0) * (MULT[r] || 1);
        for (let i = 0; i < qty; i++)
        {
            pool.push(r);
        }
    }

    if (pool.length > count)
    {
        return {
            ok: false,
            error: 'Il y a plus de rôles sélectionnés que de joueurs.'
        };
    }

    if (!hasThreatRole(pool))
    {
        return {
            ok: false,
            error: 'Sécurité : ajoute au moins un Loup-Garou ou un rôle hors village (Loup Blanc, Flûte, Pyromane, Sectaire).'
        };
    }

    const extra = pool.includes('VOLEUR') ? 2 : 0;
    while (pool.length < count + extra)
    {
        pool.push('VILLAGEOIS');
    }

    const shuffledRoles = shuffle(pool);
    const numbers       = shuffle(Array.from({ length: count }, (_, idx) => idx + 1));
    const seatOrder     = shuffle(rawNames.map((_, idx) => idx));

    const players = seatOrder.map((origIdx, seatIdx) =>
    {
        const role = shuffledRoles[seatIdx];
        return {
            id:      origIdx,
            number:  numbers[seatIdx],
            name:    rawNames[origIdx],
            photo:   S.photos[origIdx] || null,
            role,
            alive:   true,
            wolf:    WOLF.includes(role),
            charmed: false,
            hit:     false
        };
    });

    G = {
        players,
        center:          shuffledRoles.slice(count),
        phase:           'Distribution',
        night:           0,
        cur:             null,
        sel:             [],
        queue:           [],
        hunters:         [],
        log:             [],
        recap:           [],
        recapOpen:       false,
        showRoles:       true,
        revealDead:      true,
        note:            '',
        endTitle:        '',
        modal:           null,
        healUsed:        false,
        poisonUsed:      false,
        infectUsed:      false,
        pyroUsed:        false,
        foxLost:         false,
        lastProt:        null,
        wolfTarget:      null,
        wolf2Target:     null,
        whiteWolfTarget: null,
        protTarget:      null,
        poisTarget:      null,
        healedTonight:   false,
        l1:              null,
        l2:              null,
        model:           null,
        pk:              ''
    };

    writeLog('Distribution : ' + G.players.map(p => `#${p.number} ${p.name} = ${ROLES[p.role]}`).join(' | '));
    if (typeof draw === 'function')
    {
        draw();
    }
    return { ok: true };
}

function writeLog(text)
{
    G.log.push(text);
}

function aliveByRole(roleKey)
{
    return G.players.filter(p => p.alive && p.role === roleKey);
}

function hasAliveRole(roleKey)
{
    return aliveByRole(roleKey).length > 0;
}

function hasRoleInGame(roleKey)
{
    return G.players.some(p => p.role === roleKey);
}

function fmtPlayer(p)
{
    return `#${p.number} ${p.name} (${ROLES[p.role]})`;
}

function openModal(msg, cb, privateNote)
{
    G.modal = { msg, cb: cb || null };
    if (!privateNote)
    {
        G.note = msg;
    }
    if (typeof draw === 'function')
    {
        draw();
    }
}

function makeStep(stepKey, title, text, roleKey, need, showList)
{
    const pr = MJ_PROMPTS[stepKey] || {
        say:  `J’appelle ${title} à se réveiller.`,
        ask:  text,
        ok:   'Valider',
        skip: 'Passer'
    };

    return {
        key:    stepKey,
        title:  pr.say,
        text:   pr.ask || text,
        role:   roleKey || null,
        need:   need || 0,
        show:   Array.isArray(showList) ? showList : (roleKey ? [...aliveByRole(roleKey)] : []),
        ok:     pr.ok,
        skip:   pr.skip,
        onOk:   () => nextStep(),
        onSkip: () => nextStep()
    };
}

function setCurrentStep(step)
{
    G.cur = step;
    G.sel = [];
    if (typeof draw === 'function')
    {
        draw();
    }
}

function nextStep()
{
    while (G.queue.length > 0)
    {
        const buildNext = G.queue.shift();
        const step = buildNext();
        if (step)
        {
            setCurrentStep(step);
            return;
        }
    }
    resolveDawn();
}

function startNight()
{
    if (!G)
    {
        return;
    }

    G.night          += 1;
    G.phase           = `Nuit ${G.night}`;
    G.wolfTarget      = null;
    G.wolf2Target     = null;
    G.whiteWolfTarget = null;
    G.protTarget      = null;
    G.poisTarget      = null;
    G.healedTonight   = false;
    G.recap           = [];
    G.recapOpen       = false;
    G.note            = '';
    G.queue           = [];

    writeLog(`\n=== Nuit ${G.night} ===`);

    const firstNight = G.night === 1;
    const enqueue = (stepKey, fn) =>
    {
        G.queue.push(fn || (() => buildGenericStep(stepKey)));
    };

    for (const key of NIGHT_ORDER)
    {
        if (key === 'VOLEUR')
        {
            if (firstNight && hasRoleInGame('VOLEUR'))
            {
                enqueue('VOLEUR', stepVoleur);
            }
        }
        else if (key === 'COMEDIEN')
        {
            if (hasAliveRole('COMEDIEN'))
            {
                enqueue('COMEDIEN', () => buildGenericStep('COMEDIEN', 0));
            }
        }
        else if (key === 'CUPIDON')
        {
            if (firstNight && hasRoleInGame('CUPIDON'))
            {
                enqueue('CUPIDON', stepCupidon);
            }
        }
        else if (key === 'AMOUREUX')
        {
            if (firstNight && G.l1 && G.l2)
            {
                enqueue('AMOUREUX', stepAmoureux);
            }
        }
        else if (key === 'VOYANTE')
        {
            if (hasAliveRole('VOYANTE'))
            {
                enqueue('VOYANTE', stepVoyante);
            }
        }
        else if (key === 'RENARD')
        {
            if (hasAliveRole('RENARD') && !G.foxLost)
            {
                enqueue('RENARD', stepRenard);
            }
        }
        else if (key === 'JUGE')
        {
            if (firstNight && hasAliveRole('JUGE'))
            {
                enqueue('JUGE', () => buildGenericStep('JUGE', 0));
            }
        }
        else if (key === 'SOEURS')
        {
            if (firstNight && aliveByRole('SOEURS').length >= 2)
            {
                enqueue('SOEURS', () => buildGenericStep('SOEURS', 0));
            }
        }
        else if (key === 'FRERES')
        {
            if (firstNight && aliveByRole('FRERES').length >= 2)
            {
                enqueue('FRERES', () => buildGenericStep('FRERES', 0));
            }
        }
        else if (key === 'ENFANT')
        {
            if (firstNight && hasRoleInGame('ENFANT'))
            {
                enqueue('ENFANT', stepEnfant);
            }
        }
        else if (key === 'CHIEN')
        {
            if (firstNight && hasRoleInGame('CHIEN'))
            {
                enqueue('CHIEN', stepChien);
            }
        }
        else if (key === 'MONTREUR')
        {
            if (firstNight && hasAliveRole('MONTREUR'))
            {
                enqueue('MONTREUR', stepMontreur);
            }
        }
        else if (key === 'CORBEAU')
        {
            if (hasAliveRole('CORBEAU'))
            {
                enqueue('CORBEAU', () => buildGenericStep('CORBEAU', 1));
            }
        }
        else if (key === 'PYROMANE')
        {
            if (hasAliveRole('PYROMANE'))
            {
                enqueue('PYROMANE', stepPyromane);
            }
        }
        else if (key === 'SALVATEUR')
        {
            if (hasAliveRole('SALVATEUR'))
            {
                enqueue('SALVATEUR', stepSalvateur);
            }
        }
        else if (key === 'LOUPS')
        {
            if (G.players.some(p => p.alive && p.wolf))
            {
                enqueue('LOUPS', stepLoups);
            }
        }
        else if (key === 'LGBLANC')
        {
            if (hasAliveRole('LGBLANC') && G.night % 2 === 0)
            {
                enqueue('LGBLANC', stepLoupBlanc);
            }
        }
        else if (key === 'INFECT')
        {
            if (hasAliveRole('INFECT') && G.wolfTarget)
            {
                enqueue('INFECT', stepInfect);
            }
        }
        else if (key === 'GMLOUP')
        {
            if (hasAliveRole('GMLOUP') && !G.players.some(p => !p.alive && p.wolf))
            {
                enqueue('GMLOUP', stepGrandMechantLoup);
            }
        }
        else if (key === 'SORCIERE_VIE')
        {
            if (hasAliveRole('SORCIERE'))
            {
                enqueue('SORCIERE_VIE', stepSorciereVie);
            }
        }
        else if (key === 'SORCIERE_POISON')
        {
            if (hasAliveRole('SORCIERE'))
            {
                enqueue('SORCIERE_POISON', stepSorcierePoison);
            }
        }
        else if (key === 'GITANE')
        {
            if (hasAliveRole('GITANE'))
            {
                enqueue('GITANE', () => buildGenericStep('GITANE', 0));
            }
        }
        else if (key === 'FLUTE')
        {
            if (hasAliveRole('FLUTE'))
            {
                enqueue('FLUTE', stepFlute);
            }
        }
        else if (key === 'CHARMES')
        {
            if (hasAliveRole('FLUTE') && G.players.some(p => p.alive && p.charmed))
            {
                enqueue('CHARMES', stepCharmes);
            }
        }
    }

    nextStep();
}

function buildGenericStep(key, need)
{
    const centerTxt = key === 'VOLEUR' && G.center.length
        ? ` Cartes au centre : ${G.center.map(r => ROLES[r]).join(' / ')}.`
        : '';
    const step = makeStep(key, ROLES[key] || key, centerTxt.trim(), key, need || 0);

    step.onOk = sel =>
    {
        if (key === 'CORBEAU' && sel[0])
        {
            writeLog(`Corbeau vise #${sel[0].number} ${sel[0].name} (+2 voix)`);
        }
        else
        {
            writeLog(`${ROLES[key] || key} : action validée`);
        }
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog(`${ROLES[key] || key} : passe son tour`);
        nextStep();
    };

    return step;
}

function stepVoleur()
{
    const step = makeStep('VOLEUR', 'Voleur', '', 'VOLEUR', 0);
    step.text = `Cartes au centre : ${G.center.map(r => ROLES[r]).join(' / ')}. Utilise « Changer un rôle » si le Voleur échange.`;

    step.onOk = () =>
    {
        writeLog('Voleur : fin de tour');
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Voleur : garde sa carte');
        nextStep();
    };

    return step;
}

function stepCupidon()
{
    const step = makeStep('CUPIDON', 'Cupidon', '', 'CUPIDON', 2);

    step.onOk = sel =>
    {
        G.l1 = sel[0];
        G.l2 = sel[1];
        writeLog(`Cupidon lie #${sel[0].number} ${sel[0].name} et #${sel[1].number} ${sel[1].name}`);
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Cupidon : aucun couple désigné');
        nextStep();
    };

    return step;
}

function stepAmoureux()
{
    const step = makeStep('AMOUREUX', 'Amoureux', '', null, 0, [G.l1, G.l2].filter(Boolean));

    step.onOk = () =>
    {
        writeLog('Les amoureux se sont reconnus');
        nextStep();
    };

    return step;
}

function stepVoyante()
{
    const step = makeStep('VOYANTE', 'Voyante', '', 'VOYANTE', 1);

    step.onOk = sel =>
    {
        const target = sel[0];
        writeLog(`Voyante regarde ${fmtPlayer(target)}`);
        openModal(`#${target.number} ${target.name} est : ${ROLES[target.role]}`, nextStep, true);
    };

    step.onSkip = () =>
    {
        writeLog('Voyante : passe son tour');
        nextStep();
    };

    return step;
}

function stepRenard()
{
    const step = makeStep('RENARD', 'Renard', '', 'RENARD', 1);

    step.onOk = sel =>
    {
        const alive   = G.players.filter(p => p.alive);
        const idx     = alive.indexOf(sel[0]);
        const group   = [
            alive[(idx - 1 + alive.length) % alive.length],
            sel[0],
            alive[(idx + 1) % alive.length]
        ];
        const hasWolf = group.some(p => p.wolf);

        if (!hasWolf)
        {
            G.foxLost = true;
        }

        writeLog(`Renard sonde autour de #${sel[0].number} ${sel[0].name} : ${hasWolf ? 'loup présent' : 'aucun loup'}`);
        openModal(
            hasWolf
                ? 'Oui : il y a au moins un loup dans ce groupe de 3.'
                : 'Non : aucun loup dans ce groupe. Le Renard perd son pouvoir.',
            nextStep,
            true
        );
    };

    step.onSkip = () =>
    {
        writeLog('Renard : passe son tour');
        nextStep();
    };

    return step;
}

function stepEnfant()
{
    const step = makeStep('ENFANT', 'Enfant Sauvage', '', 'ENFANT', 1);

    step.onOk = sel =>
    {
        G.model = sel[0];
        writeLog(`Enfant Sauvage choisit #${sel[0].number} ${sel[0].name} comme modèle`);
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Enfant Sauvage : aucun modèle choisi');
        nextStep();
    };

    return step;
}

function stepChien()
{
    const step = makeStep('CHIEN', 'Chien-Loup', '', 'CHIEN', 0);

    step.onOk = () =>
    {
        aliveByRole('CHIEN').forEach(p =>
        {
            p.wolf = true;
        });
        writeLog('Chien-Loup choisit le camp des Loups');
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Chien-Loup reste côté Village');
        nextStep();
    };

    return step;
}

function stepMontreur()
{
    const alive  = G.players.filter(p => p.alive);
    const growls = aliveByRole('MONTREUR').some(m =>
    {
        const i     = alive.indexOf(m);
        const left  = alive[(i - 1 + alive.length) % alive.length];
        const right = alive[(i + 1) % alive.length];
        return (left && left.wolf) || (right && right.wolf);
    });

    const step = makeStep('MONTREUR', 'Montreur d’Ours', '', 'MONTREUR', 0);
    step.text = growls ? 'L’ours GROGNE (un voisin vivant est loup).' : 'L’ours ne grogne pas.';

    step.onOk = () =>
    {
        writeLog(`Montreur d’Ours : ${growls ? 'l’ours grogne' : 'calme'}`);
        nextStep();
    };

    return step;
}

function stepPyromane()
{
    const step = makeStep('PYROMANE', 'Pyromane', '', 'PYROMANE', 0);

    step.onOk = () =>
    {
        if (!G.pyroUsed)
        {
            G.pyroUsed = true;
            writeLog('Pyromane : incendie déclenché cette nuit');
            G.recap.push('Le Pyromane a déclenché un incendie.');
        }
        else
        {
            writeLog('Pyromane : pouvoir déjà utilisé (bluff / passage)');
        }
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Pyromane : passe son tour');
        nextStep();
    };

    return step;
}

function stepSalvateur()
{
    const step = makeStep('SALVATEUR', 'Salvateur', '', 'SALVATEUR', 1);

    step.onOk = sel =>
    {
        if (sel[0] === G.lastProt)
        {
            return openModal(
                'Impossible de protéger deux nuits de suite le même joueur.',
                () => setCurrentStep(step),
                true
            );
        }
        G.protTarget = G.lastProt = sel[0];
        writeLog(`Salvateur protège #${sel[0].number} ${sel[0].name}`);
        nextStep();
    };

    step.onSkip = () =>
    {
        G.lastProt = null;
        writeLog('Salvateur : ne protège personne');
        nextStep();
    };

    return step;
}

function stepLoups()
{
    const wolves = G.players.filter(p => p.alive && p.wolf);
    const step   = makeStep('LOUPS', 'Loups-Garous', '', null, 1, wolves);

    step.onOk = sel =>
    {
        G.wolfTarget = sel[0];
        writeLog(`Loups ciblent ${fmtPlayer(sel[0])}`);
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Loups : aucune victime choisie');
        nextStep();
    };

    return step;
}

function stepLoupBlanc()
{
    const step = makeStep('LGBLANC', 'Loup-Garou Blanc', '', 'LGBLANC', 1);

    step.onOk = sel =>
    {
        G.whiteWolfTarget = sel[0];
        writeLog(`Loup-Garou Blanc cible ${fmtPlayer(sel[0])}`);
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Loup-Garou Blanc : passe son tour');
        nextStep();
    };

    return step;
}

function stepInfect()
{
    const target = G.wolfTarget;
    const info   = target
        ? `Victime désignée par les loups : #${target.number} ${target.name}.`
        : 'Aucune victime désignée.';
    const step   = makeStep('INFECT', 'Infect Père des Loups', info, 'INFECT', 0, target ? [target] : []);

    step.onOk = () =>
    {
        if (!G.infectUsed && G.wolfTarget)
        {
            G.infectUsed       = true;
            G.wolfTarget.wolf  = true;
            writeLog(`Infect transforme #${G.wolfTarget.number} ${G.wolfTarget.name} en Loup`);
            G.recap.push(`#${G.wolfTarget.number} ${G.wolfTarget.name} a été infecté.`);
            G.wolfTarget       = null;
        }
        else
        {
            writeLog('Infect : pouvoir déjà utilisé ou pas de cible');
        }
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Infect : n’infecte personne');
        nextStep();
    };

    return step;
}

function stepGrandMechantLoup()
{
    const step = makeStep('GMLOUP', 'Grand-Méchant-Loup', '', 'GMLOUP', 1);

    step.onOk = sel =>
    {
        G.wolf2Target = sel[0];
        writeLog(`Grand-Méchant-Loup cible ${fmtPlayer(sel[0])}`);
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Grand-Méchant-Loup : passe son tour');
        nextStep();
    };

    return step;
}

function stepSorciereVie()
{
    const victim    = G.wolfTarget;
    const victimTxt = victim
        ? `Victime des loups : #${victim.number} ${victim.name}.`
        : 'Aucune victime des loups cette nuit.';
    const step      = makeStep('SORCIERE_VIE', 'Sorcière — Soin', victimTxt, 'SORCIERE', 0, victim ? [victim] : []);

    step.onOk = () =>
    {
        if (!G.healUsed && G.wolfTarget)
        {
            G.healUsed      = true;
            G.healedTonight = true;
            writeLog(`Sorcière soigne #${G.wolfTarget.number} ${G.wolfTarget.name}`);
            G.recap.push(`La potion de vie a sauvé #${G.wolfTarget.number} ${G.wolfTarget.name}.`);
        }
        else
        {
            writeLog('Sorcière (soin) : potion déjà utilisée ou sans effet');
        }
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Sorcière : n’utilise pas la potion de vie');
        nextStep();
    };

    return step;
}

function stepSorcierePoison()
{
    const step = makeStep('SORCIERE_POISON', 'Sorcière — Poison', '', 'SORCIERE', 1);

    step.onOk = sel =>
    {
        if (!G.poisonUsed)
        {
            G.poisonUsed = true;
            G.poisTarget = sel[0];
            writeLog(`Sorcière empoisonne ${fmtPlayer(sel[0])}`);
        }
        else
        {
            writeLog('Sorcière (poison) : potion déjà utilisée (bluff / passage)');
        }
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Sorcière : n’utilise pas la potion de mort');
        nextStep();
    };

    return step;
}

function stepFlute()
{
    const step = makeStep('FLUTE', 'Joueur de Flûte', '', 'FLUTE', 2);

    step.onOk = sel =>
    {
        sel.forEach(p =>
        {
            p.charmed = true;
        });
        writeLog('Joueur de Flûte charme : ' + sel.map(p => `#${p.number} ${p.name}`).join(', '));
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Joueur de Flûte : passe son tour');
        nextStep();
    };

    return step;
}

function stepCharmes()
{
    const charmedAlive = G.players.filter(p => p.alive && p.charmed);
    const step         = makeStep('CHARMES', 'Joueurs charmés', '', null, 0, charmedAlive);

    step.onOk = () =>
    {
        writeLog('Joueurs charmés : fin de reconnaissance');
        nextStep();
    };

    return step;
}

function applyAttack(target, deadList, reason)
{
    if (!target || !target.alive)
    {
        return;
    }

    if (target.role === 'ANCIEN' && !target.hit)
    {
        target.hit = true;
        writeLog(`#${target.number} ${target.name} (Ancien) survit à ${reason}`);
        G.recap.push(`#${target.number} ${target.name} (Ancien) a survécu à une attaque.`);
        return;
    }

    eliminatePlayer(target, deadList, reason);
}

function eliminatePlayer(player, deadList, reason)
{
    if (!player || !player.alive)
    {
        return;
    }

    player.alive = false;
    deadList.push(player);
    G.recap.push(`Mort (${reason}) : ${fmtPlayer(player)}`);

    if (player.role === 'CHASSEUR')
    {
        G.hunters.push(player);
    }

    if (G.model === player)
    {
        G.players.filter(q => q.alive && q.role === 'ENFANT').forEach(q =>
        {
            q.wolf = true;
            writeLog(`#${q.number} ${q.name} (Enfant Sauvage) devient Loup`);
            G.recap.push(`#${q.number} ${q.name} est devenu Loup (modèle éliminé).`);
        });
    }

    if (player === G.l1 && G.l2 && G.l2.alive)
    {
        eliminatePlayer(G.l2, deadList, 'chagrin amoureux');
    }
    else if (player === G.l2 && G.l1 && G.l1.alive)
    {
        eliminatePlayer(G.l1, deadList, 'chagrin amoureux');
    }
}

function resolveDawn()
{
    G.phase = `Jour ${G.night}`;
    G.cur   = null;
    G.sel   = [];
    writeLog(`--- Jour ${G.night} ---`);

    const dead = [];

    if (G.wolfTarget && G.wolfTarget !== G.protTarget && !G.healedTonight)
    {
        applyAttack(G.wolfTarget, dead, 'attaque des loups');
    }
    else if (G.wolfTarget && G.wolfTarget === G.protTarget)
    {
        G.recap.push(`#${G.wolfTarget.number} ${G.wolfTarget.name} a été protégé par le Salvateur.`);
    }

    if (G.wolf2Target && G.wolf2Target !== G.protTarget)
    {
        applyAttack(G.wolf2Target, dead, 'Grand-Méchant-Loup');
    }

    if (G.whiteWolfTarget)
    {
        eliminatePlayer(G.whiteWolfTarget, dead, 'Loup-Garou Blanc');
    }

    if (G.poisTarget)
    {
        eliminatePlayer(G.poisTarget, dead, 'potion de la Sorcière');
    }

    const summary = dead.length
        ? 'Morts de la nuit : ' + dead.map(p => `#${p.number} ${p.name}`).join(', ')
        : 'Personne n’est mort cette nuit.';
    writeLog(summary);

    openModal(summary, () => resolveHunters(() =>
    {
        if (!checkVictory())
        {
            startDayVote();
        }
    }));
}

function resolveHunters(afterHunters)
{
    if (!G.hunters.length)
    {
        return afterHunters();
    }

    const hunter = G.hunters.shift();
    const step   = {
        key:    'CHASSEUR',
        title:  `Le Chasseur #${hunter.number} ${hunter.name} tire son dernier coup`,
        text:   'Clique sur le joueur visé par le Chasseur.',
        role:   null,
        need:   1,
        show:   [hunter],
        ok:     'Tirer',
        skip:   'Ne pas tirer',
        onOk:   sel =>
        {
            const extraDead = [];
            eliminatePlayer(sel[0], extraDead, 'tir du Chasseur');
            const msg = `#${hunter.number} ${hunter.name} élimine : ` + extraDead.map(p => `#${p.number} ${p.name}`).join(', ');
            writeLog(msg);
            openModal(msg, () => resolveHunters(afterHunters));
        },
        onSkip: () =>
        {
            writeLog(`Chasseur #${hunter.number} ${hunter.name} ne tire pas`);
            resolveHunters(afterHunters);
        }
    };

    setCurrentStep(step);
}

function startDayVote()
{
    const step = {
        key:    'VOTE',
        title:  `Vote du village — Jour ${G.night}`,
        text:   'Sélectionne le joueur éliminé par le village.',
        role:   null,
        need:   1,
        show:   [],
        ok:     'Éliminer',
        skip:   'Pas d’élimination',
        onOk:   sel =>
        {
            const target = sel[0];
            if (target.role === 'IDIOT' && !target.hit)
            {
                target.hit = true;
                writeLog(`#${target.number} ${target.name} (Idiot) est gracié et perd son droit de vote`);
                return openModal(
                    `#${target.number} ${target.name} est l’Idiot du Village : il est gracié mais ne votera plus.`,
                    () => resolveHunters(() =>
                    {
                        if (!checkVictory())
                        {
                            startNight();
                        }
                    })
                );
            }

            const dead = [];
            eliminatePlayer(target, dead, 'vote du village');
            const msg = 'Éliminé par le village : ' + dead.map(p => `#${p.number} ${p.name}`).join(', ');
            writeLog(msg);

            openModal(msg, () => resolveHunters(() =>
            {
                if (!checkVictory())
                {
                    startNight();
                }
            }));
        },
        onSkip: () =>
        {
            writeLog('Vote du village : aucun joueur éliminé');
            startNight();
        }
    };

    setCurrentStep(step);
}

function checkVictory()
{
    const wolves    = G.players.filter(p => p.alive && p.wolf).length;
    const nonWolves = G.players.filter(p => p.alive && !p.wolf).length;
    const whiteWolf = G.players.filter(p => p.alive && p.role === 'LGBLANC').length;
    const piper     = G.players.find(p => p.alive && p.role === 'FLUTE');

    let result = null;

    if (G.l1 && G.l2 && G.l1.alive && G.l2.alive && wolves + nonWolves === 2 && G.l1.wolf !== G.l2.wolf)
    {
        result = 'Les amoureux gagnent la partie !';
    }
    else if (wolves === 0 && nonWolves === 0)
    {
        result = 'Égalité : tout le monde est éliminé.';
    }
    else if (whiteWolf && wolves + nonWolves === 1)
    {
        result = 'Le Loup-Garou Blanc gagne la partie !';
    }
    else if (piper && G.players.every(p => !p.alive || p === piper || p.charmed))
    {
        result = 'Le Joueur de Flûte gagne la partie !';
    }
    else if (wolves === 0)
    {
        result = 'Le Village gagne la partie !';
    }
    else if (!whiteWolf && wolves >= nonWolves)
    {
        result = 'Les Loups-Garous gagnent la partie !';
    }

    if (!result)
    {
        return false;
    }

    G.cur      = null;
    G.sel      = [];
    G.phase    = 'Fin de partie';
    G.endTitle = result;
    writeLog(`\n*** ${result} ***`);
    openModal(result);
    return true;
}