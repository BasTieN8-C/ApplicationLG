const NIGHT_ORDER = [
    'VOLEUR',
    'COMEDIEN',
    'CUPIDON',
    'AMOUREUX',
    'VOYANTE',
    'RENARD',
    'JUGE',
    'SOEURS',
    'FRERES',
    'ENFANT',
    'CHIEN',
    'MONTREUR',
    'CORBEAU',
    'PYROMANE',
    'SALVATEUR',
    'LOUPS',
    'LGBLANC',
    'INFECT',
    'GMLOUP',
    'SORCIERE_VIE',
    'SORCIERE_POISON',
    'GITANE',
    'FLUTE',
    'CHARMES'
];

const MJ_PROMPTS = {
    VOLEUR: {
        say:  'Le village s’endort. J’appelle le Voleur à se réveiller.',
        ask:  'Veut-il échanger sa carte avec l’une des 2 cartes du centre ?',
        ok:   'Échanger',
        skip: 'Passer'
    },
    COMEDIEN: {
        say:  'J’appelle le Comédien à se réveiller.',
        ask:  'Quel pouvoir choisit-il pour cette nuit ?',
        ok:   'Valider',
        skip: 'Passer'
    },
    CUPIDON: {
        say:  'J’appelle Cupidon à se réveiller.',
        ask:  'Désigne 2 joueurs qui forment le couple des amoureux.',
        ok:   'Valider le couple',
        skip: 'Passer'
    },
    AMOUREUX: {
        say:  'Les amoureux se réveillent, se regardent et se rendorment.',
        ask:  'Vérifie que les 2 amoureux se sont bien reconnus.',
        ok:   'Passer',
        skip: null
    },
    VOYANTE: {
        say:  'J’appelle la Voyante à se réveiller.',
        ask:  'Qui veut-elle observer ?',
        ok:   'Voir le rôle',
        skip: 'Passer'
    },
    RENARD: {
        say:  'J’appelle le Renard à se réveiller.',
        ask:  'Désigne le joueur central d’un groupe de 3 joueurs.',
        ok:   'Sonder le groupe',
        skip: 'Passer'
    },
    JUGE: {
        say:  'J’appelle le Juge Bègue à se réveiller.',
        ask:  'Veut-il préparer son signe secret pour le vote du jour ?',
        ok:   'Valider',
        skip: 'Passer'
    },
    SOEURS: {
        say:  'J’appelle les Deux Sœurs à se réveiller.',
        ask:  'Elles se reconnaissent et se rendorment.',
        ok:   'Passer',
        skip: null
    },
    FRERES: {
        say:  'J’appelle les Trois Frères à se réveiller.',
        ask:  'Ils se reconnaissent et se rendorment.',
        ok:   'Passer',
        skip: null
    },
    ENFANT: {
        say:  'J’appelle l’Enfant Sauvage à se réveiller.',
        ask:  'Qui choisit-il comme modèle ?',
        ok:   'Valider le modèle',
        skip: 'Passer'
    },
    CHIEN: {
        say:  'J’appelle le Chien-Loup à se réveiller.',
        ask:  'Quel camp choisit-il ?',
        ok:   'Devient Loup',
        skip: 'Rester Villageois'
    },
    MONTREUR: {
        say:  'J’appelle le Montreur d’Ours à se réveiller.',
        ask:  'L’ours grogne-t-il si un voisin vivant est un loup ?',
        ok:   'Valider',
        skip: 'Passer'
    },
    CORBEAU: {
        say:  'J’appelle le Corbeau à se réveiller.',
        ask:  'Sur quel joueur pose-t-il sa malédiction (+2 voix) ?',
        ok:   'Valider la cible',
        skip: 'Passer'
    },
    PYROMANE: {
        say:  'J’appelle le Pyromane à se réveiller.',
        ask:  'Veut-il déclencher l’incendie cette nuit ?',
        ok:   'Allumer le feu',
        skip: 'Passer'
    },
    SALVATEUR: {
        say:  'J’appelle le Salvateur à se réveiller.',
        ask:  'Qui veut-il protéger cette nuit ?',
        ok:   'Protéger',
        skip: 'Passer'
    },
    LOUPS: {
        say:  'J’appelle les Loups-Garous à se réveiller.',
        ask:  'Clique sur la carte du joueur que les loups veulent tuer.',
        ok:   'Désigner la victime',
        skip: 'Passer'
    },
    LGBLANC: {
        say:  'J’appelle le Loup-Garou Blanc à se réveiller.',
        ask:  'Veut-il éliminer un loup cette nuit ?',
        ok:   'Éliminer ce loup',
        skip: 'Passer'
    },
    INFECT: {
        say:  'J’appelle l’Infect Père des Loups à se réveiller.',
        ask:  'Veut-il infecter la victime des loups ?',
        ok:   'Infecter',
        skip: 'Passer'
    },
    GMLOUP: {
        say:  'J’appelle le Grand-Méchant-Loup à se réveiller.',
        ask:  'Veut-il dévorer une victime supplémentaire ?',
        ok:   'Dévorer',
        skip: 'Passer'
    },
    SORCIERE_VIE: {
        say:  'J’appelle la Sorcière à se réveiller.',
        ask:  'Veut-elle soigner la victime de la nuit ?',
        ok:   'Soigner',
        skip: 'Passer'
    },
    SORCIERE_POISON: {
        say:  'La Sorcière est toujours réveillée.',
        ask:  'Veut-elle empoisonner un joueur ?',
        ok:   'Empoisonner',
        skip: 'Passer'
    },
    GITANE: {
        say:  'J’appelle la Gitane à se réveiller.',
        ask:  'Veut-elle poser sa question aux esprits ?',
        ok:   'Valider',
        skip: 'Passer'
    },
    FLUTE: {
        say:  'J’appelle le Joueur de Flûte à se réveiller.',
        ask:  'Quels joueurs charme-t-il cette nuit ?',
        ok:   'Charmer',
        skip: 'Passer'
    },
    CHARMES: {
        say:  'Les joueurs charmés se réveillent et se rendorment.',
        ask:  'Ils se reconnaissent discrètement.',
        ok:   'Passer',
        skip: null
    }
};