# OpenDisplay

Écrans e-paper OpenDisplay : envoyez des images et suivez le niveau de batterie, en local.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **OpenDisplay** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Les étiquettes OpenDisplay parlent Bluetooth Low Energy, que le conteneur isolé de l'intégration ne peut pas atteindre. Elles sont exposées en HTTP par une **passerelle** de votre réseau local (par exemple un relais Bluetooth placé près des étiquettes). Dans l'onglet **Configuration** :

- **URL de la passerelle** : adresse de la passerelle (http ou https), puis enregistrez.
- **Intervalle de rafraîchissement** : fréquence de lecture des batteries (60 s minimum, 300 s par défaut).
- **Seuil de batterie faible** : niveau sous lequel le déclencheur _Batterie faible_ se déclenche (20 % par défaut).
- Bouton **Tester la passerelle** : vérifie l'adresse et compte les écrans.

La passerelle doit répondre à `GET /displays` par une liste JSON `[{ "id": "AA:BB:CC:DD:EE:01", "name": "Cuisine", "width": 296, "height": 128, "battery_percent": 80 }]` (seul `id` est obligatoire), et accepter `POST /displays/{id}/image` avec les octets du PNG ou JPEG en corps et son type MIME en `Content-Type`.

## Utilisation

Lancez une recherche depuis l'onglet **Découverte** : chaque écran devient un appareil avec une fonction **Batterie** (pourcentage, avec historique). Ajoutez-les à vos tableaux de bord.

## Scènes et tableaux de bord

- **Déclencheur _Batterie faible_** : se déclenche une fois quand un écran passe sous le seuil, et de nouveau seulement après être repassé au-dessus. Variables : nom de l'écran et niveau de batterie.
- **Action _Envoyer une image à un écran_** : télécharge une image (PNG, JPEG, BMP ou GIF, 2 Mo maximum, http ou https) et l'envoie à l'écran choisi. Sorties : `sent` et `error`.
- **Action _Rafraîchir les écrans_** : lit la passerelle maintenant. Sorties : nombre d'écrans et `error`.
- **Widget _Écrans e-paper_** : batterie en direct de chaque écran, état de la passerelle et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-opendisplay/issues).
