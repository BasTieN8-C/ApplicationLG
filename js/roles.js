const ROLES = {
    VILLAGEOIS:   'Simple Villageois',
    VILLAGEOIS2:  'Villageois-Villageois',
    LOUP:         'Simple Loup-Garou',
    GMLOUP:       'Grand-Méchant-Loup',
    INFECT:       'Infect Père des Loups',
    LGBLANC:      'Loup-Garou Blanc',
    VOYANTE:      'Voyante',
    SORCIERE:     'Sorcière',
    CHASSEUR:     'Chasseur',
    CUPIDON:      'Cupidon',
    PETITE_FILLE: 'Petite Fille',
    SALVATEUR:    'Salvateur',
    ANCIEN:       'Ancien',
    BOUC:         'Bouc Émissaire',
    IDIOT:        'Idiot du Village',
    SOEURS:       'Deux Sœurs',
    FRERES:       'Trois Frères',
    RENARD:       'Renard',
    MONTREUR:     'Montreur d’Ours',
    JUGE:         'Juge Bègue',
    CHEVALIER:    'Chevalier à l’Épée Rouillée',
    CORBEAU:      'Corbeau',
    PYROMANE:     'Pyromane',
    VOLEUR:       'Voleur',
    SERVANTE:     'Servante Dévouée',
    COMEDIEN:     'Comédien',
    ENFANT:       'Enfant Sauvage',
    CHIEN:        'Chien-Loup',
    FLUTE:        'Joueur de Flûte',
    ANGE:         'Ange',
    SECTAIRE:     'Abominable Sectaire',
    GITANE:       'Gitane',
    GARDE:        'Garde Champêtre',
    DICTATEUR:    'Dictateur'
};

const WOLF      = ['LOUP', 'GMLOUP', 'INFECT', 'LGBLANC'];
const SOLO_EVIL = ['LGBLANC', 'FLUTE', 'PYROMANE', 'SECTAIRE'];
const MULT      = {
    SOEURS: 2,
    FRERES: 3
};

const ROLE_GROUPS = [
    {
        title: 'Rôles du Village',
        roles: [
            'VILLAGEOIS2',
            'VOYANTE',
            'SORCIERE',
            'CHASSEUR',
            'CUPIDON',
            'PETITE_FILLE',
            'SALVATEUR',
            'ANCIEN',
            'BOUC',
            'IDIOT',
            'SOEURS',
            'FRERES',
            'RENARD',
            'MONTREUR',
            'JUGE',
            'CHEVALIER',
            'CORBEAU',
            'SERVANTE',
            'COMEDIEN',
            'GITANE',
            'GARDE',
            'DICTATEUR'
        ]
    },
    {
        title: 'Rôles Loups-Garous',
        roles: [
            'LOUP',
            'GMLOUP',
            'INFECT',
            'LGBLANC'
        ]
    },
    {
        title: 'Rôles Solitaires / Ambigus',
        roles: [
            'ENFANT',
            'CHIEN',
            'FLUTE',
            'PYROMANE',
            'VOLEUR',
            'ANGE',
            'SECTAIRE'
        ]
    }
];

const app = document.getElementById('app');
const $   = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({
    '&':  '&amp;',
    '<':  '&lt;',
    '>':  '&gt;',
    '"':  '&quot;'
}[c]));

const ch = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('lgmj')
    : null;

const S = {
    playerCount:    6,
    names:          [],
    photos:         [],
    voyanteBavarde: false,
    cnt:            {
        LOUP:     2,
        VOYANTE:  1,
        SORCIERE: 1,
        CHASSEUR: 1
    },
    photo:          null
};

let G = null;

function shuffle(arr)
{
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--)
    {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function hasThreatRole(roleList)
{
    return roleList.some(r => WOLF.includes(r) || SOLO_EVIL.includes(r));
}

function av(p, s)
{
    if (p.photo)
    {
        return `<img class="av" src="${p.photo}" style="width:${s}px;height:${s}px">`;
    }
    return `<span class="av" style="width:${s}px;height:${s}px;font-size:${s / 2}px">${esc((p.name[0] || '?').toUpperCase())}</span>`;
}