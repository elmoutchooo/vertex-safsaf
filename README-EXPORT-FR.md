# Export ALTARYS V235

Lire **README-LOCAL-FR.md** pour démarrer dans VS Code et
**DEPLOY-CLOUDFLARE-FR.md** pour préparer son propre hébergement.

Le code est basé sur le commit public V235
`61a1d2a378a1f11070167e4b8223e1de1e7e0147`.
L’export ajoute des scripts portables, une configuration locale indépendante,
un catalogue public récent et une origine configurable. Il ne modifie pas le site
déjà publié dans ChatGPT Sites.

L’archive comprend les sources graphiques historiques ; les fichiers réellement
servis par le site sont dans `public/` et les médias R2 fournis dans `data/r2/`.
Les versions passées ne doivent pas être copiées par-dessus les médias actuels.

Les fichiers de production privés et les secrets ne font pas partie de cette
archive. Pour migrer aussi les prospects et rendez-vous historiques, une
sauvegarde privée distincte et une procédure de migration sont nécessaires.

`EXPORT-MANIFEST.json`, lorsqu’il accompagne l’archive finale, identifie ses
fichiers et leurs empreintes SHA-256. Il permet de vérifier qu’un téléchargement
ou une extraction n’est pas incomplet.
