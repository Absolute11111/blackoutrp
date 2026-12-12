/* BlackOut RP — réglages de l'écran de chargement. Fichier modifiable sans toucher au reste. */
var BO_CONFIG = {
  // Nom affiché si Garry's Mod n'a pas encore donné le nom du serveur
  serverName: "[FR/QC] Blackout RP - DarkRP [OFFICIEL]",
  discord: "discord.gg/u5wJM4wP29",

  // Musique : volume final = volume du jeu (donné par GMod) x musicGain. Sans info du jeu : defaultVolume.
  musicGain: 0.5,
  defaultVolume: 0.3,
  musicFadeIn: 4,          // secondes de fondu d'entrée
  musicDelay: 0.6,         // secondes avant de lancer la musique

  // Diaporama de fond
  slideSeconds: 8,

  // Astuces
  tipSeconds: 9,

  // Noms lisibles des cartes
  maps: {
    "rp_glife_sunshine_v1": "GLife Sunshine"
  },

  // Facultatif : adresse d'un petit service qui renvoie {"name":"Pseudo"} pour un SteamID64 (ex. https://exemple.fr/steam?id=).
  // Vide = on affiche le SteamID (une page statique ne peut pas lire le pseudo Steam sans clé d'API).
  nameApi: "",

  tips: [
    ["MÉTIERS", "Appuie sur <b>F4</b> pour choisir ton métier : <b>SAMU</b>, gendarmerie, <b>GIGN</b>, dépanneur, avocat, restaurateur, éboueur… et des métiers <span class='hl'>illégaux</span> pour les plus audacieux."],
    ["CONCESSION", "Ta première voiture t'attend à la <b>Concession BlackOut</b>, avenue nord près du marché. Parle au vendeur avec <b>E</b> : catalogue, aperçu 3D et <b>Mon garage</b> pour sortir ou ranger tes véhicules."],
    ["PRESTIGE", "<b>BlackOut Prestige</b>, à côté du spawn, est réservée aux <span class='hl'>Élite</span> et <span class='hl'>Vétéran</span> : voitures exclusives et remise sur tout le catalogue (-10&nbsp;% Élite, -15&nbsp;% Vétéran)."],
    ["MARCHÉ NOIR", "Le <b>marché noir</b> ne se trouve pas, il se mérite. Repère les tags, ramasse les papiers, écoute ceux qui chuchotent… et ne parle de la cachette à personne."],
    ["BANQUE", "Paie en liquide ou par carte aux <b>distributeurs BlackOut</b>. Carte <b>Red</b> pour tous, <b>Black</b> pour Élite et Vétéran, <b>Gold</b> pour Vétéran : plus la carte est haute, plus les frais sont bas."],
    ["MUSÉE PHOTO", "Le <b>musée photo</b> garde les plus beaux souvenirs de la ville. Passe voir son PNJ : la prochaine photo exposée sera peut-être la tienne."],
    ["LÉGENDE DU MOIS", "Chaque mois, un joueur devient la <span class='hl'>Légende</span> de BlackOut et a droit à sa <b>statue</b> en ville. Joue fair-play, marque les esprits."],
    ["NIVEAUX", "En jouant, tu gagnes de l'expérience : grimpe de <b>Nouveau</b> à <b>Légende</b> (niveau 100) et affiche ton badge de rang au-dessus de ta tête."],
    ["PASS ÉLITE / VÉTÉRAN", "Les <span class='hl'>Pass Élite et Vétéran</span> soutiennent le serveur : pseudo coloré, plus de props (50&nbsp;/&nbsp;80&nbsp;/&nbsp;120), meilleure carte bancaire et accès à Prestige."],
    ["STAFF", "Un souci, un litige ? Le <b>staff</b> est là pour toi : repère sa tenue noire floquée BLACKOUT, ou demande de l'aide sur le Discord."],
    ["RÈGLEMENT", "Le RP avant tout : reste dans ton personnage, pas de freekill, pas de metagaming. Le <b>règlement complet</b> est sur le Discord."],
    ["DISCORD", "Annonces, événements, recrutements et support : rejoins la communauté sur <b>discord.gg/u5wJM4wP29</b>."]
  ]
};
