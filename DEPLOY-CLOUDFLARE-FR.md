# ALTARYS — déployer dans son propre compte Cloudflare

Effectuez d’abord les essais de **README-LOCAL-FR.md**. Ces instructions préparent
un **nouveau site indépendant**, avec une nouvelle base et un nouveau bucket.
Elles ne transfèrent pas automatiquement les prospects, les rendez-vous ou les
comptes de production. Le site ChatGPT existant continue de fonctionner.

La cible préparée est **Cloudflare Workers + D1 + R2**. Un hébergement PHP/cPanel
ou un simple dossier statique ne peut pas exécuter ce backend. Un autre hébergeur
nécessitera une adaptation du stockage et du runtime.

## 1. Compte et ressources

Dans le terminal du projet, connectez VOTRE compte Cloudflare :

```sh
npx wrangler login
npx wrangler whoami
npx wrangler d1 create altarys-production
npx wrangler r2 bucket create altarys-production-media
```

Cloudflare peut demander l’activation de R2 et d’un moyen de paiement. Vérifiez
les conditions et quotas affichés dans votre compte avant activation.

Copiez `wrangler.deploy.example.json` dans **wrangler.deploy.json** avec VS Code.
Renseignez :

- `name` : un nom de Worker libre dans votre compte.
- `d1_databases[0].database_id` : l’UUID retourné par la création D1.
- `d1_databases[0].database_name` : le nom réel de cette nouvelle base.
- `r2_buckets[0].bucket_name` : le nom réel du nouveau bucket.
- `vars.ALTARYS_SITE_ORIGIN` : l’origine HTTPS finale, sans chemin, par exemple
  l’adresse `workers.dev` de ce Worker ou votre domaine personnel.

Les noms de bindings **DB**, **BUCKET**, **ASSETS** et **IMAGES** sont utilisés par
le code. Ne les renommez pas. Le binding Images sert à l’optimisation des images
qui passent par `/_vinext/image` ; son disponibilité dépend de votre compte.

## 2. Initialiser uniquement la nouvelle base vide

Ces deux commandes sont destinées à la première installation dans **une base
neuve**. Le fichier `public-content.sql` remplace le catalogue public : ne le
réimportez pas sur une base que vous avez déjà commencée à administrer.

```sh
npx wrangler d1 migrations apply DB --remote --config wrangler.deploy.json
npx wrangler d1 execute DB --remote --config wrangler.deploy.json --file data/public-content.sql
npm run media:cloudflare
```

Les deux premières commandes créent les tables puis chargent le catalogue.
La dernière copie les médias R2 fournis dans **le bucket de votre configuration**.
Les fichiers statiques de `public/` seront envoyés avec la compilation du site.

## 3. Créer des accès de production indépendants

```sh
npm run secrets:production
npx wrangler secret bulk .secrets.production.json --config wrangler.deploy.json
```

Wrangler peut demander de créer le Worker s’il n’existe pas encore. Le mot de
passe principal est enregistré dans **ADMIN-PRODUCTION.txt**. Les secrets sont
créés aléatoirement, distincts de vos essais locaux. Ne les collez jamais dans
le code, le dépôt Git ou un message public.

## 4. Compiler et publier

```sh
npm run build:cloudflare
npm run deploy:cloudflare
```

`deploy:cloudflare` recompile avec votre configuration puis publie la sortie
`dist/server/wrangler.json`. Une configuration incomplète est refusée. La
commande ne cible jamais l’identifiant ChatGPT Sites conservé dans les archives
historiques du projet.

Si votre site est destiné à un domaine personnalisé, configurez ce domaine dans
Cloudflare et veillez à ce que `ALTARYS_SITE_ORIGIN` corresponde exactement à
l’adresse réellement ouverte. Après une modification de cette variable,
recompilez et redéployez. Ne changez le DNS du site principal qu’après vos essais.

## 5. Reconnecter Gmail et vérifier le site

Ouvrez `/admin` avec **Accès principal** et le mot de passe de production, puis
créez vos comptes e-mail. Pour Gmail, configurez un client OAuth Google et son
URI de retour **https://votre-domaine/api/admin/gmail/callback**, puis effectuez
une nouvelle connexion dans l’administration. Le compte expéditeur attendu
dans cette version reste `social@altarys-groupimmo.com`.

Les jetons Gmail ne sont pas fournis. Un changement d’origine ou de secret de
session invalide leur chiffrement : reconnectez Gmail après avoir fixé le domaine.

Vérifiez la page d’accueil, les deux projets, les 266 unités Targa, les maquettes,
les scènes 360, les uploads d’administration, la création de comptes, les
formulaires et les e-mails avec vos propres données de test. Faites aussi un
essai sur votre téléphone. Les vérifications locales ne garantissent pas les
quotas, permissions, performances réseau ou configuration de votre futur compte.

## Sauvegarde

Conservez séparément le code, une sauvegarde D1, les objets R2, les secrets et
l’accès au domaine. Déployer une nouvelle compilation ne doit pas effacer vos
données : ne relancez pas le fichier de catalogue initial sur votre base active.

Documentation officielle :

- https://developers.cloudflare.com/workers/wrangler/commands/d1/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/workers/vite-plugin/reference/api/
- https://developers.cloudflare.com/workers/configuration/secrets/
