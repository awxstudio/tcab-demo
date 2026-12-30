'use strict';
// Réglages faciles à modifier : textes, listes de choix et version.
const VERSION = '0.7.1';
const LOGO = './assets/images/logo-cachet.png';

// Même clé que la V0.6 : les dossiers fictifs existants sont repris.
const KEY = 'tcab_prototype_v1';
const KEY_ILLISIBLE = 'tcab_donnees_illisibles';
const KEY_SAUVEGARDE = 'tcab_derniere_sauvegarde';
const TAILLE_MAX_PDF = 20 * 1024 * 1024;

const ROOM_TYPES = ['Entrée', 'Salon / Séjour', 'Cuisine', 'Chambre', 'Salle de bains', 'WC', 'Buanderie', 'Dressing', 'Bureau', 'Garage', 'Grenier', 'Cave', 'Réserve / Stockage', 'Autre'];
const PESTS = ['Blattes / Cafards', 'Rats', 'Souris', 'Puces', 'Punaises de lit', 'Fourmis', 'Mites', 'Autre nuisible'];
const WORK = ['Tri / Désencombrement', 'Rangement', 'Nettoyage', 'Organisation', 'Optimisation de l’espace', 'Montage de mobilier', 'Évacuation à prévoir', 'Autre intervention'];
const FLAGS = ['Odeurs fortes', 'Humidité visible', 'Moisissures visibles', 'Accès difficile', 'Objets fragiles', 'Surfaces abîmées'];

// Listes [valeur enregistrée, texte affiché]. Ne pas changer les valeurs enregistrées.
const CLEAN = [['non_evalue', 'Non évalué'], ['bon', 'Bon'], ['moyen', 'Moyen'], ['a_nettoyer', 'À nettoyer'], ['degrade', 'Très dégradé']];
const CLUTTER = [['non_evalue', 'Non évalué'], ['faible', 'Faible'], ['modere', 'Modéré'], ['important', 'Important'], ['tres_important', 'Très important']];
const PEST_STATUS = [['suspecte', 'Suspecté'], ['observe', 'Observé'], ['signale', 'Signalé par le client']];
const CLIENT_TYPES = [['particulier', 'Particulier'], ['professionnel', 'Professionnel']];
const CIVILITIES = [['', 'Non précisée'], ['mme', 'Mme'], ['m', 'M.']];
const DOC_TYPES = [['devis', 'Devis'], ['facture', 'Facture'], ['autre', 'Autre document']];
