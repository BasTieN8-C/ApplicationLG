app.addEventListener('input', e =>
{
    const target = e.target;

    if (target.id === 'pcount')
    {
        setPlayerCount(target.value);
        return;
    }

    if (target.id === 'voyante-bavarde')
    {
        S.voyanteBavarde = !!target.checked;
        return;
    }

    if (target.dataset.pidx !== undefined)
    {
        setPlayerName(parseInt(target.dataset.pidx, 10), target.value);
        return;
    }

    if (target.dataset.k)
    {
        const key = target.dataset.k;
        S.cnt[key] = Math.max(0, parseInt(target.value, 10) || 0);
    }
});

app.addEventListener('change', e =>
{
    const target = e.target;

    if (target.dataset.fidx !== undefined)
    {
        const idx  = parseInt(target.dataset.fidx, 10);
        const file = target.files && target.files[0];
        pickPlayerPhoto(idx, file);
        return;
    }

    if (target.id === 'pcount')
    {
        setPlayerCount(target.value);
        return;
    }

    if (target.id === 'voyante-bavarde')
    {
        S.voyanteBavarde = !!target.checked;
        return;
    }

    if (target.dataset.k)
    {
        const key = target.dataset.k;
        S.cnt[key] = Math.max(0, parseInt(target.value, 10) || 0);
    }
});

app.addEventListener('click', e =>
{
    const actionEl = e.target.closest('[data-a]');
    if (actionEl)
    {
        handleAction(actionEl.dataset.a);
        return;
    }

    const cardEl = e.target.closest('[data-pid]');
    if (cardEl)
    {
        const pid = parseInt(cardEl.dataset.pid, 10);
        if (typeof togglePlayerSelection === 'function')
        {
            togglePlayerSelection(pid);
        }
    }
});

function handleAction(act)
{
    if (act === 'start')
    {
        triggerStartGame();
        return;
    }

    if (act === 'back-setup')
    {
        dictatorMode = false;
        setup();
        return;
    }

    if (act === 'begin-night')
    {
        dictatorMode = false;
        startNight();
        return;
    }

    if (act === 'dictator-mode' && G)
    {
        dictatorMode = true;
        if (typeof draw === 'function')
        {
            draw();
        }
        return;
    }

    if (act === 'cancel-dictator')
    {
        dictatorMode = false;
        if (typeof draw === 'function')
        {
            draw();
        }
        return;
    }

    if (act === 'witch-heal-yes' && G && G.cur && G.cur.isHealChoice)
    {
        G.cur.onOk([]);
        return;
    }

    if (act === 'witch-heal-no' && G && G.cur && G.cur.isHealChoice)
    {
        G.cur.onSkip();
        return;
    }

    if (act === 'confirm-yes' && G && G.pendingConfirm)
    {
        const fn = G.pendingConfirm.onConfirm;
        G.pendingConfirm = null;
        if (typeof fn === 'function')
        {
            fn();
        }
        else if (typeof draw === 'function')
        {
            draw();
        }
        return;
    }

    if (act === 'confirm-no' && G && G.pendingConfirm)
    {
        G.pendingConfirm = null;
        if (typeof draw === 'function')
        {
            draw();
        }
        return;
    }

    if (act === 'toggle-recap' && G)
    {
        G.recapOpen = !G.recapOpen;
        if (typeof draw === 'function')
        {
            draw();
        }
        return;
    }

    if (act === 'toggle-roles' && G)
    {
        G.showRoles = !G.showRoles;
        if (typeof draw === 'function')
        {
            draw();
        }
        return;
    }

    if (act === 'ok' && G && G.cur)
    {
        const need = G.cur.need || 0;
        if (need > 0 && G.sel.length < need)
        {
            openModal(`Sélectionne ${need} joueur(s) avant de valider.`, null, true);
            return;
        }
        const chosen = [...G.sel];
        if (!G.cur.directOk && typeof validateCurrentStep === 'function')
        {
            validateCurrentStep(chosen);
        }
        else
        {
            G.sel = [];
            G.cur.onOk(chosen);
        }
        return;
    }

    if (act === 'next-after-valid' && G && G.stepValidated)
    {
        if (typeof proceedAfterValidation === 'function')
        {
            proceedAfterValidation();
        }
        return;
    }

    if (act === 'skip' && G && G.cur)
    {
        G.sel = [];
        if (typeof G.cur.onSkip === 'function')
        {
            G.cur.onSkip();
        }
        else
        {
            nextStep();
        }
        return;
    }

    if (act === 'close-modal' && G && G.modal)
    {
        const cb = G.modal.cb;
        G.modal = null;
        if (typeof draw === 'function')
        {
            draw();
        }
        if (typeof cb === 'function')
        {
            cb();
        }
        return;
    }

    if (act === 'open-proj')
    {
        window.open(location.href.split('#')[0] + '#proj', 'lgmj_proj', 'width=1100,height=720');
    }
}

window.addEventListener('hashchange', () =>
{
    if (location.hash === '#proj' && typeof runProjector === 'function')
    {
        runProjector();
    }
});

if (location.hash === '#proj' && typeof runProjector === 'function')
{
    runProjector();
}
else
{
    setup();
}