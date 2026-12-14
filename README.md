# ALTARYS GROUP — V235

**Commencez par [README-LOCAL-FR.md](README-LOCAL-FR.md).**

Node.js 24 LTS, puis dans ce dossier :

```sh
npm ci
npm run setup:local
npm run dev
```

Ouvrir **http://localhost:5173**. Administration : **http://localhost:5173/admin**.
Choisir **Accès principal** ; mot de passe créé localement dans `LOCAL-ADMIN.txt`.

Ce projet est un site complet avec backend Cloudflare Workers, D1 et R2.
`npm run build` compile l’application ; `npm run start` permet de la tester.

Voir [DEPLOY-CLOUDFLARE-FR.md](DEPLOY-CLOUDFLARE-FR.md) pour préparer un déploiement
indépendant. Aucun déploiement n’est effectué par l’installation locale.
