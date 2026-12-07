const PREP_ORDER = [
    'VOLEUR',
    'CUPIDON',
    'AMOUREUX',
    'FRATRIE',
    'ENFANT',
    'CHIEN',
    'COMEDIEN'
];

const NIGHT_ORDER = [
    'SALVATEUR',
    'VOYANTE',
    'LOUPS',
    'INFECT',
    'GMLOUP',
    'LGBLANC',
    'SORCIERE',
    'RENARD',
    'CORBEAU',
    'FLUTE',
    'CHARMES',
    'DICTATEUR'
];

const MJ_PROMPTS = {
    VOLEUR: {
        say:  'Le village s’endort. J’appelle le Voleur à se réveiller.',
        ask:  'Regarde les 2 cartes non distribuées et échange (ou non) la sienne.',
        ok:   'Valider',
        skip: 'Passer'
    },
    CUPIDON: {
        say:  'J’appelle Cupidon à se réveiller.',
        ask:  'Désigne 2 joueurs qui deviennent amoureux.',
        ok:   'Valider le couple',
        skip: 'Passer'
    },
    AMOUREUX: {
        say:  'Les Amoureux se réveillent et se reconnaissent.',
        ask:  'Touche discrètement l’épaule des 2 élus (ils ne connaissent pas leurs rôles).',
        ok:   'Continuer',
        skip: null
    },
    FRATRIE: {
        say:  'J’appelle les Deux Sœurs et les Trois Frères à se réveiller.',
        ask:  'Ils se reconnaissent brièvement entre eux et se rendorment.',
        ok:   'Continuer',
        skip: null
    },
    ENFANT: {
        say:  'J’appelle l’Enfant Sauvage à se réveiller.',
        ask:  'Désigne son modèle (s’il meurt, l’Enfant Sauvage deviendra Loup-Garou).',
        ok:   'Valider le modèle',
        skip: 'Passer'
    },
    CHIEN: {
        say:  'J’appelle le Chien-Loup à se réveiller.',
        ask:  'Choisit s’il rejoint le camp du Village ou celui des Loups-Garous.',
        ok:   'Devient Loup',
        skip: 'Camp du Village'
    },
    COMEDIEN: {
        say:  'J’appelle le Comédien à se réveiller.',
        ask:  'Choisit un des 3 pouvoirs au centre de la table pour cette nuit.',
        ok:   'Valider le pouvoir',
        skip: 'Passer'
    },
    SALVATEUR: {
        say:  'J’appelle le Salvateur à se réveiller.',
        ask:  'Protège un joueur de l’attaque des loups (jamais 2 nuits de suite la même personne).',
        ok:   'Protéger',
        skip: 'Passer'
    },
    VOYANTE: {
        say:  'J’appelle la Voyante à se réveiller.',
        ask:  'Découvre la véritable identité d’un joueur.',
        ok:   'Voir le rôle',
        skip: 'Passer'
    },
    LOUPS: {
        say:  'J’appelle les Loups-Garous à se réveiller.',
        ask:  'Désignent ensemble une victime. (La Petite Fille peut entrouvrir les yeux discrètement).',
        ok:   'Désigner la victime',
        skip: 'Passer'
    },
    INFECT: {
        say:  'J’appelle l’Infect Père des Loups à se réveiller.',
        ask:  'Veut-il infecter la victime des loups au lieu de la tuer (1 seule fois par partie) ?',
        ok:   'Infecter',
        skip: 'Passer'
    },
    GMLOUP: {
        say:  'J’appelle le Grand-Méchant-Loup à se réveiller.',
        ask:  'Se réveille seul pour dévorer une seconde victime (tant qu’aucun loup n’est mort).',
        ok:   'Dévorer',
        skip: 'Passer'
    },
    LGBLANC: {
        say:  'J’appelle le Loup-Garou Blanc à se réveiller.',
        ask:  'Une nuit sur deux, peut éliminer un autre Loup-Garou.',
        ok:   'Éliminer ce loup',
        skip: 'Passer'
    },
    SORCIERE: {
        say:  'J’appelle la Sorcière à se réveiller.',
        ask:  'Veux-tu tuer quelqu’un ?',
        ok:   'Tuer cette cible',
        skip: 'Non / Passer'
    },
    RENARD: {
        say:  'J’appelle le Renard à se réveiller.',
        ask:  'Désigne un joueur : lui ou l’un de ses 2 voisins immédiats est-il un Loup-Garou ?',
        ok:   'Sonder',
        skip: 'Passer'
    },
    CORBEAU: {
        say:  'J’appelle le Corbeau à se réveiller.',
        ask:  'Désigne un joueur qui recevra automatiquement deux voix contre lui au prochain vote.',
        ok:   'Valider la cible',
        skip: 'Passer'
    },
    FLUTE: {
        say:  'J’appelle le Joueur de Flûte à se réveiller.',
        ask:  'Charme 2 nouveaux joueurs cette nuit.',
        ok:   'Charmer',
        skip: 'Passer'
    },
    CHARMES: {
        say:  'Les Joueurs Charmés ouvrent les yeux pour se reconnaître entre eux.',
        ask:  'Ils ne connaissent pas l’identité du Joueur de Flûte.',
        ok:   'Continuer',
        skip: null
    },
    DICTATEUR: {
        say:  'J’appelle le Dictateur à se réveiller.',
        ask:  'Active-t-il son pouvoir cette nuit ? Si oui, désigne 1 cible (mort au réveil).',
        ok:   'Oui, désigner',
        skip: 'Non / Passer'
    }
};