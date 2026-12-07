function startGame()
{
    const count    = Math.max(4, parseInt(S.playerCount, 10) || 0);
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
            ok:    false,
            error: 'Il y a plus de rôles sélectionnés que de joueurs.'
        };
    }

    if (!hasThreatRole(pool))
    {
        return {
            ok:    false,
            error: 'Sécurité : ajoute au moins un Loup-Garou ou un rôle hors village.'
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
        stepValidated:   false,
        _pendingNext:    null,
        note:            '',
        endTitle:        '',
        modal:           null,
        pendingConfirm:  null,
        healUsed:        false,
        poisonUsed:      false,
        infectUsed:      false,
        dictatorUsed:    false,
        pyroUsed:        false,
        foxLost:         false,
        lastProt:        null,
        wolfTarget:      null,
        wolf2Target:     null,
        whiteWolfTarget: null,
        protTarget:      null,
        poisTarget:      null,
        dictatorTarget:  null,
        witchHealChoice:    null,
        witchHealTarget:    null,
        witchKillTarget:    null,
        voyanteBavarde:     !!S.voyanteBavarde,
        voyanteCurrentRole: null,
        voyanteNightRole:   null,
        healedTonight:      false,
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

function requestConfirm(msg, onConfirm)
{
    G.pendingConfirm = {
        msg,
        onConfirm
    };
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
    G.cur           = step;
    G.sel           = [];
    G.stepValidated = false;
    G._pendingNext  = null;
    if (typeof draw === 'function')
    {
        draw();
    }
}

function validateCurrentStep(chosen)
{
    if (!G || !G.cur)
    {
        return;
    }

    G.sel = Array.isArray(chosen)
        ? chosen.slice()
        : (G.sel || []).slice();

    const onOkFn = G.cur.onOk;
    G.stepValidated = true;
    G._pendingNext = typeof onOkFn === 'function'
        ? () => onOkFn(G.sel.slice())
        : () => nextStep();

    if (typeof draw === 'function')
    {
        draw();
    }
}

function proceedAfterValidation()
{
    if (!G || !G.stepValidated)
    {
        return;
    }

    const runNext = G._pendingNext;
    G.stepValidated = false;
    G._pendingNext  = null;

    if (typeof runNext === 'function')
    {
        runNext();
    }
    else
    {
        nextStep();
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
    G.dictatorTarget  = null;
    G.witchHealChoice    = null;
    G.witchHealTarget    = null;
    G.witchKillTarget    = null;
    G.voyanteCurrentRole = null;
    G.voyanteNightRole   = null;
    G.healedTonight      = false;
    G.stepValidated   = false;
    G._pendingNext    = null;
    G.recap           = [];
    G.recapOpen       = false;
    G.note            = '';
    G.queue           = [];

    writeLog(`\n=== Nuit ${G.night} ===`);

    const firstNight = G.night === 1;
    const enqueue    = fn => G.queue.push(fn);

    if (firstNight)
    {
        for (const pKey of PREP_ORDER)
        {
            if (pKey === 'VOLEUR' && hasRoleInGame('VOLEUR'))
            {
                enqueue(stepVoleur);
            }
            else if (pKey === 'CUPIDON' && hasRoleInGame('CUPIDON'))
            {
                enqueue(stepCupidon);
            }
            else if (pKey === 'AMOUREUX' && G.l1 && G.l2)
            {
                enqueue(stepAmoureux);
            }
            else if (pKey === 'FRATRIE' && (aliveByRole('SOEURS').length >= 2 || aliveByRole('FRERES').length >= 2))
            {
                enqueue(stepFratrie);
            }
            else if (pKey === 'ENFANT' && hasRoleInGame('ENFANT'))
            {
                enqueue(stepEnfant);
            }
            else if (pKey === 'CHIEN' && hasRoleInGame('CHIEN'))
            {
                enqueue(stepChien);
            }
            else if (pKey === 'COMEDIEN' && hasAliveRole('COMEDIEN'))
            {
                enqueue(() => buildGenericStep('COMEDIEN', 0));
            }
        }
    }

    for (const key of NIGHT_ORDER)
    {
        if (key === 'SALVATEUR' && hasAliveRole('SALVATEUR'))
        {
            enqueue(stepSalvateur);
        }
        else if (key === 'VOYANTE' && hasAliveRole('VOYANTE'))
        {
            enqueue(stepVoyante);
        }
        else if (key === 'LOUPS' && G.players.some(p => p.alive && p.wolf))
        {
            enqueue(stepLoups);
        }
        else if (key === 'INFECT' && hasAliveRole('INFECT') && G.wolfTarget)
        {
            enqueue(stepInfect);
        }
        else if (key === 'GMLOUP' && hasAliveRole('GMLOUP') && !G.players.some(p => !p.alive && p.wolf))
        {
            enqueue(stepGrandMechantLoup);
        }
        else if (key === 'LGBLANC' && hasAliveRole('LGBLANC') && G.night % 2 === 0)
        {
            enqueue(stepLoupBlanc);
        }
        else if (key === 'SORCIERE' && hasAliveRole('SORCIERE'))
        {
            enqueue(stepSorciere);
        }
        else if (key === 'RENARD' && hasAliveRole('RENARD') && !G.foxLost)
        {
            enqueue(stepRenard);
        }
        else if (key === 'CORBEAU' && hasAliveRole('CORBEAU'))
        {
            enqueue(() => buildGenericStep('CORBEAU', 1));
        }
        else if (key === 'FLUTE' && hasAliveRole('FLUTE'))
        {
            enqueue(stepFlute);
        }
        else if (key === 'CHARMES' && hasAliveRole('FLUTE') && G.players.some(p => p.alive && p.charmed))
        {
            enqueue(stepCharmes);
        }
        else if (key === 'DICTATEUR' && hasAliveRole('DICTATEUR') && !G.dictatorUsed)
        {
            enqueue(stepDictateur);
        }
    }

    nextStep();
}

function buildGenericStep(key, need)
{
    const step = makeStep(key, ROLES[key] || key, '', key, need || 0);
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
    const step = makeStep(
        'VOLEUR',
        'Voleur',
        `Cartes au centre : ${G.center.map(r => ROLES[r]).join(' / ') || 'aucune'}.`,
        'VOLEUR',
        0
    );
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
        writeLog('Les Amoureux se sont reconnus');
        nextStep();
    };
    return step;
}

function stepFratrie()
{
    const members = G.players.filter(p => p.alive && (p.role === 'SOEURS' || p.role === 'FRERES'));
    const step    = makeStep('FRATRIE', 'Deux Sœurs / Trois Frères', '', null, 0, members);
    step.onOk = () =>
    {
        writeLog('Deux Sœurs / Trois Frères se sont reconnus');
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
        writeLog('Chien-Loup rejoint les Loups-Garous');
        nextStep();
    };
    step.onSkip = () =>
    {
        writeLog('Chien-Loup reste au Village');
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
                'Impossible de protéger la même personne deux nuits de suite.',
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

function stepVoyante()
{
    const step = makeStep('VOYANTE', 'Voyante', '', 'VOYANTE', 1);
    step.directOk = true;

    step.onOk = sel =>
    {
        const target = sel[0];
        if (!target)
        {
            return nextStep();
        }

        const roleName = ROLES[target.role];
        G.voyanteCurrentRole = roleName;
        G.voyanteNightRole   = roleName;

        writeLog(`Voyante regarde ${fmtPlayer(target)}`);
        step.seenText = `#${target.number} ${target.name} est : ${roleName}`;
        step.title    = 'Voyante — Rôle découvert';
        step.text     = `${step.seenText} — Veux-tu passer le tour de la Voyante ?`;
        step.need     = 0;
        step.ok       = null;
        step.skip     = 'Passer le tour';
        step.onSkip   = () =>
        {
            G.voyanteCurrentRole = null;
            nextStep();
        };

        setCurrentStep(step);
    };
    step.onSkip = () =>
    {
        G.voyanteCurrentRole = null;
        writeLog('Voyante : passe son tour');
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

function stepInfect()
{
    const target = G.wolfTarget;
    const info   = target
        ? `Victime des loups : #${target.number} ${target.name}.`
        : 'Aucune victime des loups.';
    const step   = makeStep('INFECT', 'Infect Père des Loups', info, 'INFECT', 0, target ? [target] : []);
    step.onOk = () =>
    {
        if (!G.infectUsed && G.wolfTarget)
        {
            G.infectUsed      = true;
            G.wolfTarget.wolf = true;
            writeLog(`Infect infecte #${G.wolfTarget.number} ${G.wolfTarget.name} (devient Loup)`);
            G.recap.push(`#${G.wolfTarget.number} ${G.wolfTarget.name} a été infecté.`);
            G.wolfTarget      = null;
        }
        else
        {
            writeLog('Infect : pouvoir déjà utilisé ou sans cible');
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

function stepLoupBlanc()
{
    const wolves = G.players.filter(p => p.alive && p.wolf && p.role !== 'LGBLANC');
    const step   = makeStep('LGBLANC', 'Loup-Garou Blanc', '', 'LGBLANC', 1, wolves);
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

function stepSorciere()
{
    const victim      = G.wolfTarget;
    const isProtected = victim && victim === G.protTarget;
    const canHeal     = !G.healUsed && victim && !isProtected;

    if (!canHeal)
    {
        return stepSorciereKill();
    }

    const step = makeStep(
        'SORCIERE',
        'Sorcière — Potion de soin',
        '',
        'SORCIERE',
        0,
        [victim]
    );

    step.isHealChoice = true;
    step.title        = 'Sorcière — Potion de soin';
    step.text         = `Ce joueur est mort : ${victim.name} (#${victim.number}). Veux-tu le sauver ?`;
    step.ok           = 'Oui';
    step.skip         = 'Non';

    step.onOk = () =>
    {
        G.healUsed        = true;
        G.healedTonight   = true;
        G.witchHealTarget = victim;
        G.witchHealChoice = 'sauvé';
        writeLog(`Sorcière sauve #${victim.number} ${victim.name}`);
        G.recap.push(`La Sorcière a soigné #${victim.number} ${victim.name}.`);

        const killStep = stepSorciereKill();
        if (killStep)
        {
            setCurrentStep(killStep);
        }
        else
        {
            nextStep();
        }
    };

    step.onSkip = () =>
    {
        G.witchHealTarget = victim;
        G.witchHealChoice = 'non sauvé';
        writeLog('Sorcière : ne sauve pas la victime');
        const killStep = stepSorciereKill();
        if (killStep)
        {
            setCurrentStep(killStep);
        }
        else
        {
            nextStep();
        }
    };

    return step;
}

function stepSorciereKill()
{
    if (G.poisonUsed)
    {
        return null;
    }

    const step = makeStep(
        'SORCIERE',
        'Sorcière — Potion de mort',
        '',
        'SORCIERE',
        1,
        []
    );

    step.title = 'Sorcière — Potion de mort';
    step.text  = 'Veux-tu tuer quelqu’un ? Si oui, désigne la cible puis valide.';
    step.ok    = 'Oui, tuer cette cible';
    step.skip  = 'Non, ne tuer personne';

    step.onOk = sel =>
    {
        const targetToKill = sel && sel[0] ? sel[0] : null;
        if (targetToKill)
        {
            G.poisonUsed      = true;
            G.poisTarget      = targetToKill;
            G.witchKillTarget = targetToKill;
            writeLog(`Sorcière empoisonne ${fmtPlayer(targetToKill)}`);
            G.recap.push(`La Sorcière a empoisonné #${targetToKill.number} ${targetToKill.name}.`);
        }
        nextStep();
    };

    step.onSkip = () =>
    {
        writeLog('Sorcière : n’utilise pas sa potion de mort');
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
        writeLog(`Renard sonde #${sel[0].number} ${sel[0].name} : ${hasWolf ? 'loup présent' : 'aucun loup'}`);
        openModal(
            hasWolf ? 'Oui : un loup est présent dans ce groupe de 3.' : 'Non : aucun loup dans ce groupe.',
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
    const step         = makeStep('CHARMES', 'Joueurs Charmés', '', null, 0, charmedAlive);
    step.onOk = () =>
    {
        writeLog('Joueurs Charmés : fin de reconnaissance');
        nextStep();
    };
    return step;
}

function stepDictateur()
{
    const step = makeStep('DICTATEUR', 'Dictateur', '', 'DICTATEUR', 1);
    step.onOk = sel =>
    {
        const target = sel[0];
        if (!target)
        {
            return nextStep();
        }
        G.dictatorUsed   = true;
        G.dictatorTarget = target;
        writeLog(`Dictateur active son pouvoir sur ${fmtPlayer(target)} (mort au réveil)`);
        G.recap.push(`Le Dictateur a désigné #${target.number} ${target.name} (mort au réveil).`);
        nextStep();
    };
    step.onSkip = () =>
    {
        writeLog('Dictateur : n’active pas son pouvoir cette nuit');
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
        G.recap.push(`#${target.number} ${target.name} (Ancien) a survécu.`);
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
            writeLog(`#${q.number} ${q.name} (Enfant Sauvage) devient Loup-Garou`);
            G.recap.push(`#${q.number} ${q.name} est devenu Loup-Garou.`);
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
    G.phase         = `Jour ${G.night}`;
    G.cur           = null;
    G.sel           = [];
    G.stepValidated = false;
    G._pendingNext  = null;
    writeLog(`--- Jour ${G.night} ---`);

    const dead = [];

    if (G.wolfTarget && G.wolfTarget !== G.protTarget && !G.healedTonight)
    {
        applyAttack(G.wolfTarget, dead, 'attaque des loups');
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

    if (G.dictatorTarget)
    {
        eliminatePlayer(G.dictatorTarget, dead, 'pouvoir du Dictateur');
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
        title:  `Chasseur #${hunter.number} ${hunter.name} : choisit sa cible`,
        text:   'Clique sur le joueur à éliminer (confirmation demandée).',
        role:   null,
        need:   1,
        show:   [hunter],
        ok:     'Valider le tir',
        skip:   'Ne pas tirer',
        onOk:   sel =>
        {
            const target = sel[0];
            requestConfirm(
                `Confirmer l’élimination de #${target.number} ${target.name} par le Chasseur ?`,
                () =>
                {
                    const extraDead = [];
                    eliminatePlayer(target, extraDead, 'tir du Chasseur');
                    const msg = 'Éliminé par le Chasseur : ' + extraDead.map(p => `#${p.number} ${p.name}`).join(', ');
                    writeLog(msg);
                    openModal(msg, () => resolveHunters(afterHunters));
                }
            );
        },
        onSkip: () =>
        {
            writeLog(`Chasseur #${hunter.number} ${hunter.name} ne tire pas`);
            resolveHunters(afterHunters);
        }
    };

    setCurrentStep(step);
}

function triggerDictatorShot(targetId)
{
    if (!G)
    {
        return;
    }
    const target = G.players.find(p => p.id === targetId && p.alive);
    if (!target)
    {
        return;
    }

    requestConfirm(
        `Dictateur : confirmer l’élimination immédiate de #${target.number} ${target.name} ?`,
        () =>
        {
            const dead = [];
            eliminatePlayer(target, dead, 'décision du Dictateur');
            const msg = 'Éliminé par le Dictateur : ' + dead.map(p => `#${p.number} ${p.name}`).join(', ');
            writeLog(msg);
            openModal(msg, () => resolveHunters(() =>
            {
                checkVictory();
            }));
        }
    );
}

function startDayVote()
{
    const step = {
        key:    'VOTE',
        title:  `Jour ${G.night} — Vote du village`,
        text:   'Clique sur le joueur éliminé par le vote (confirmation requise).',
        role:   null,
        need:   1,
        show:   [],
        ok:     'Éliminer',
        skip:   'Passer la nuit suivante',
        onOk:   sel =>
        {
            const target = sel[0];
            requestConfirm(
                `Confirmer l’élimination de #${target.number} ${target.name} au vote ?`,
                () =>
                {
                    if (target.role === 'IDIOT' && !target.hit)
                    {
                        target.hit = true;
                        writeLog(`#${target.number} ${target.name} (Idiot du Village) est gracié`);
                        return openModal(
                            `#${target.number} ${target.name} (Idiot du Village) est gracié.`,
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
                }
            );
        },
        onSkip: () =>
        {
            writeLog('Vote du village : passage à la nuit suivante');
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
        result = 'Les Amoureux gagnent la partie !';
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

    G.cur           = null;
    G.sel           = [];
    G.stepValidated = false;
    G._pendingNext  = null;
    G.phase         = 'Fin de partie';
    G.endTitle      = result;
    writeLog(`\n*** ${result} ***`);
    openModal(result);
    return true;
}