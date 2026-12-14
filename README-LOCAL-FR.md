# ALTARYS V235 — démarrage local dans VS Code

Cette archive part du code de la version publique **V235**, avec des scripts de
démarrage portables et un instantané du catalogue public. Utilisez un **nouveau
dossier** : ne mélangez pas ces fichiers avec ALTARYS-v223 ou un ancien correctif.

## 1. Préparer l’ordinateur

Installez **Node.js 24 LTS** et VS Code. Fermez puis rouvrez le terminal après
l’installation de Node. Dans VS Code, choisissez **File → Open Folder** et ouvrez
le dossier `ALTARYS-V235` qui contient `package.json`. Puis **Terminal → New Terminal**.

Le moteur Cloudflare local demande **macOS 13.5 ou plus récent**, Windows 11,
ou un Linux compatible avec glibc 2.35. Sur Mac, vérifiez la version dans
**menu Apple → À propos de ce Mac**. Un ancien macOS peut empêcher le moteur de
démarrer même si le code est correct.
Référence : https://developers.cloudflare.com/workers/wrangler/install-and-update/

Vérifiez :

```sh
node -v
npm -v
```

La version de Node doit commencer par `v24.`. L’installation initiale des
dépendances nécessite Internet. Les commandes de démarrage ci-dessous fonctionnent
sans Bash, GNU timeout, Python, Docker, compte ChatGPT ou compte Cloudflare.

## 2. Installer et démarrer

Exécutez ces trois commandes **l’une après l’autre**, et attendez la fin de chacune :

```sh
npm ci
npm run setup:local
npm run dev
```

Ouvrez exactement **http://localhost:5173** dans votre navigateur.

`setup:local` applique les migrations à une base locale, importe une seule fois
le catalogue fourni et les fichiers R2 associés, puis crée vos secrets locaux.
Le résultat doit notamment afficher **266 unités pour Targa Island** et le nom
**Altarys Palm Resort**. Les modifications que vous faites ensuite dans
l’administration locale sont conservées lors des redémarrages.

Le serveur utilise un port fixe : si le port 5173 est déjà pris, arrêtez l’ancien
serveur avec **Ctrl+C**. Le programme s’arrête avec une erreur claire au lieu de
vous envoyer vers une autre copie sur 5174. Utilisez `localhost`, pas `127.0.0.1`,
pour que les protections des formulaires reconnaissent la bonne origine.

## 3. Accès à l’administration

Ouvrez **http://localhost:5173/admin**, choisissez **Accès principal / Main access**.
Le mot de passe, généré uniquement sur votre ordinateur, est dans le fichier
`LOCAL-ADMIN.txt` à la racine du projet. Aucun mot de passe commun n’est livré.

Vous pouvez créer vos comptes e-mail depuis **Settings → Comptes administrateurs**.
Les comptes et les mots de passe du site en ligne ne sont pas copiés : les comptes
locaux utilisent un nouveau secret indépendant.

Ne publiez jamais `.dev.vars`, `LOCAL-ADMIN.txt`, `.secrets.production.json` ou
`ADMIN-PRODUCTION.txt`. Les secrets `.dev.vars` et les données `.wrangler/state`
doivent rester ensemble si vous sauvegardez vos essais locaux.

## 4. Redémarrer et tester la compilation

Pour fermer le serveur : **Ctrl+C**. Les fois suivantes :

```sh
npm run dev
```

Pour vérifier les types, les tests et la compilation :

```sh
npm test
```

Pour essayer le résultat compilé, arrêtez le serveur de développement puis :

```sh
npm run build
npm run start
```

L’adresse reste **http://localhost:5173**. N’utilisez pas `next start` : ce projet
fonctionne avec Vinext, Vite et le moteur Cloudflare Workers.

## 5. Ce qui est inclus et ce qui doit être reconnecté

- Code du site, administration, plans, maquettes, panoramas et fichiers versionnés.
- Catalogue public actuel : projets, unités, médias, visites 360 et associations.
- Médias publics enregistrés dans R2 et référencés dans ce catalogue.
- Scripts et migrations pour recréer une base locale indépendante.
- Les données privées de production (prospects, rendez-vous, comptes, sessions,
  connexions Gmail et secrets) ne sont pas incluses dans cette archive de test.
- L’assistant de questions sur les projets interroge la base locale ; aucune clé
  OpenAI n’est nécessaire.
- L’envoi réel d’e-mails nécessite votre propre configuration OAuth Google et une
  nouvelle connexion Gmail. La création d’une demande locale ne vaut pas preuve
  qu’un e-mail a été envoyé.
- Les liens externes, Google Maps, la reconnexion Gmail et l’envoi d’e-mails
  nécessitent Internet. Les panoramas/maquettes utilisent les capacités WebGL de
  votre navigateur et appareil.

## Dépannage

| Erreur | Action |
| --- | --- |
| `MODULE_NOT_FOUND` | Vérifiez que VS Code ouvre le dossier contenant `package.json`, puis lancez `npm ci`. Aucun ancien script de correctif n’est nécessaire. |
| `no such table` | Arrêtez le serveur et relancez `npm run setup:local`. |
| Mot de passe refusé | Utilisez **Accès principal** avec `LOCAL-ADMIN.txt`, et non un mot de passe du site public. |
| Port 5173 occupé | Arrêtez l’autre serveur. Vérifiez l’adresse affichée et ouvrez `http://localhost:5173`. |
| `403` sur un formulaire | Vérifiez que l’adresse du navigateur est exactement celle de `ALTARYS_SITE_ORIGIN` dans `.dev.vars`. |
| Installation interrompue | Relancez `npm ci` avec une connexion Internet stable. Ne copiez pas `node_modules` depuis un autre système. |
| Une ancienne version apparaît | Utilisez un nouveau dossier, fermez les anciens serveurs, ouvrez le bon port puis rechargez la page. |

Pour le déploiement dans votre propre compte : **DEPLOY-CLOUDFLARE-FR.md**.
