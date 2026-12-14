# Vérification de la livraison V235

Base : version publiée V235, commit 61a1d2a378a1f11070167e4b8223e1de1e7e0147.
Cette copie ajoute la configuration portable et le catalogue public capturé le 21 octobre 2026.

Vérifié sous Linux avec Node 24.19.0 :

- Installation neuve avec npm ci : 537 paquets installés.
- TypeScript sans erreur.
- Suite complète : 112 tests réussis, zéro échec, zéro test ignoré.
- Compilation Vinext/Vite terminée, application publique et administration présentes.
- Initialisation D1 et import R2 depuis cette archive, puis deuxième initialisation sans réimporter le catalogue.
- Intégrité des relations SQL : aucune erreur de clé étrangère.
- Catalogue actuel : Targa Island 266 unités ; Altarys Palm Resort 262 unités.
- Ouverture réelle en navigateur de l’accueil, des projets, de Targa et du tour 360 ; passage au deuxième panorama.
- Fichiers compressés des maquettes et variantes de panoramas vérifiés par les tests.

La compilation CSS ne scanne que les dossiers du code d’interface : les gros exports SQL et médias ne sont pas analysés comme des classes CSS.

Limites : aucun essai sur votre Mac ou votre téléphone, aucune publication dans votre compte Cloudflare, aucun envoi Gmail réel. Le rendu WebGL matériel des maquettes doit être essayé sur votre appareil. Les tests de l’authentification sont automatisés ; une session d’administration complète n’a pas été testée dans le navigateur de cette livraison.

L’archive contient le catalogue public et ses médias. Elle n’est pas une sauvegarde des prospects, rendez-vous, comptes, secrets ou connexions Gmail de production. Les scripts créent un accès local indépendant.

Avant de modifier les fichiers, vous pouvez contrôler l’extraction avec :

```sh
node scripts/verify-export.mjs
```

Le contrôle compare les fichiers au manifeste SHA-256 de la livraison. Après vos modifications volontaires, il est normal qu’il signale des différences.
