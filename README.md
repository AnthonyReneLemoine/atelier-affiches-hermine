# Atelier affiches Hermine

Application statique privée. Ouvrir index.html via un serveur HTTP. Aucun service de traitement externe : la photo est décodée en sRGB par Canvas, convertie en CMJN par Little CMS 2.16 (WASM), puis intégrée à un PDF 1.3. Les lettres sont dessinées à partir des tracés du fichier OTF fourni. Les entrées ne sont pas conservées après fermeture.

## Paramètres

Format fini 400 × 600 mm ; BleedBox 408 × 608 mm ; MediaBox 430 × 630 mm ; traits de coupe 0,25 pt, décalage 5 mm ; repères de fond perdu. Profil Coated FOGRA39 extrait du PDF de référence de l’utilisateur, intention relative avec compensation du point noir. Textes en noir 100 % K ; bandeau 100 % J. Les aplats et les textes restent vectoriels. Logo Hermine raster aplati sur la photo ; logo Sarzeau récupéré en tracés du PDF fourni.

PDF préparé avec les entrées PDF/X-1a:2001 requises, output intent ICC intégré et identifiant FOGRA39 ; aucune certification par un validateur PDF/X commercial n’a été effectuée. Faire valider un premier PDF par l’imprimeur.

## Vérifications réalisées

Syntaxe JavaScript, références des contrôles HTML, génération réelle via le moteur utilisé dans le Worker, rendu visuel de Labès, ouverture, titre avec sous-titre et hors-les-murs ; vérification avec PyMuPDF et pypdf des trois rectangles de page, des tracés, de l’absence de ressources de polices et de l’espace DeviceCMYK ; lecture Ghostscript sans erreur. Pas de test de l’interface dans un navigateur disponible pour cette application statique. Validation WebMCP indisponible dans ce contexte.

## Sources

Affiches, logos, police et plaquette fournis par l’utilisateur. Tarifs de la page 56 de la plaquette 2026–2027. Crédit ouverture et compagnie MAPS vérifiés dans la plaquette. Les photos d’exemple proviennent des PDF et leur résolution peut être insuffisante : remplacer par les originaux pour l’impression. Les logos PNG Hermine fournis sont de définition limitée. Le premier tirage nécessite une vérification de leur netteté.

Little CMS WASM : https://github.com/mattdesl/lcms-wasm (version de source 1.0.4, Little CMS 2.16). Licence MIT dans dist/LCMS-LICENSE.md.

Correction du cartouche hors les murs : 140 × 50 mm, marge gauche 10 mm, bas du cartouche 32 mm au-dessus du bandeau. Trois lignes à 24 / 36 / 24 points environ, avec réduction des textes longs. Commune proposée : Sarzeau, modifiable. Proportions comparées aux captures fournies le 1er octobre 2026.

Cadrage direct : glisser-déposer tactile ou souris sur la photo, capture du pointeur sur le conteneur de l’aperçu, et flèches du clavier. Même état panX/panY que les curseurs et l’export. Tests numériques des déplacements, du bornage et du cas sans débordement.

Disposition bureau à trois colonnes : spectacle, photographie avec export, aperçu. Les curseurs fins du cadrage sont regroupés dans un volet repliable ; adaptation sur deux puis une colonne pour les écrans étroits. Aucune hauteur de page bloquée ni contenu masqué pour éviter le défilement.

## Exhibition module — 1 October 2026

`expositions.html` adds the supplied five exhibition examples with a 200 × 600 mm finished size. It retains the existing compact form/photo/preview columns and shared font outline, ICC conversion and PDF writer. The orange background uses the reference PDF recipe C0 M45 Y100 K0. Editable title, multiline presentation, period, venue, address, phone, image height, image crop, Hermine logo and optional partner mark are included. The reference images were extracted from the supplied exhibition PDFs and converted through the existing FOGRA39 ICC profile to RGB for browser editing. The existing Hermine PNG is used at 60 mm wide; the Sarzeau logo remains vector. The Prigent partner mark was extracted from its supplied PDF footer.

Verification: generated all five example PDFs through the actual LittleCMS/WASM and PDF engine; inspected rendered output; checked 200 × 600 mm TrimBox, 4 mm BleedBox, CMYK-only image XObjects, embedded 4-channel OutputIntent and absence of font resources (outlined text). A shared-writer regression PDF retains 400 × 600 mm for spectacles. Browser interaction is not independently QA-tested in the static managed environment. PDF/X metadata is present, but no independent certification/preflight is claimed. First production file remains subject to printer validation.

## Logos, fonts and exhibition calendars — 1 October 2026

The `Logos et polices` page replaces the two Hermine variants, the Sarzeau mark and the shared poster font. Monochrome SVGs containing filled paths/simple shapes are parsed into geometry (including nested transforms and arc/quadratic conversion); unsupported text, strokes, masks, images and paint effects are explicitly refused with export guidance. SVG geometry stays vector in the PDF. PNGs remain raster: Hermine is composited at 300 ppi when customized, while Sarzeau uses an independent CMYK image flattened onto the exact CMYK footer color. This cannot restore missing source resolution. Both preview and export preserve uploaded logo proportions.

Static OTF/TTF files are read using vendored OpenType.js 1.3.4 (MIT, opentypejs/opentype.js tag 1.3.4); character outlines and kerning become the same path format as the existing writer. SVG paths use the vendored fontello/svgpath implementation (MIT); license files accompany both dependencies. Imported fonts must include French characters. The previous default assets remain available using each reset button.

The original static sources now live under `web/`. `node scripts/build.mjs` produces public assets in `dist/client/` and a Worker entrypoint in `dist/server/index.js`. The owner-private Site keeps its audience and project ID. R2 binding `BUCKET` stores the four validated asset records, allowing reuse across browsers/computers. API writes have size/shape validation and same-origin checks. Storage failures are explicit; editors refuse export if the saved asset set cannot be loaded. No test assets were uploaded to the user's live storage.

Exhibitions use required native start/end date pickers. The display period is derived from validated calendar dates, with explicit years on cross-year ranges. End-before-start and impossible dates are rejected in the shared export layout, and export stays disabled while invalid.

Verification: parsed the supplied CFF/OTF VAG font and an installed quadratic-outline TTF; tested SVG transformed paths/arcs and rejection of unsupported elements; tested R2 read/write/reset/validation with a binding double; generated and rendered a 20 × 60 cm PDF with imported font/vector marks, and checked a 40 × 60 cm PDF with an independent CMYK logo image. Both retain bleed/trim geometry, CMYK images, the ICC intent and no font resources. Native browser interactions and production storage were not independently tested in this environment.

## Form persistence — 2 October 2026

Both editors now autosave their current draft to R2 after a 1.2-second pause, restore it at startup, show confirmed save status, and offer named copies that can be reopened or explicitly deleted. Each module has its own draft and named-copy list. Fields, source image, zoom/pan, layout settings and the optional exhibition partner image are preserved, including incomplete form inputs. Shared branding remains the current Logos et polices configuration.

Uploaded images are stored separately under SHA-256 keys; records reference those durable paths rather than browser blob URLs. Draft writes are conditional on the previously read ETag, preventing a stale tab/device from silently replacing newer content. Conflicts suspend autosave and allow creating an independent named copy. Named copies are immutable snapshots; opening one restores it into the working draft. Deleting a copy leaves the current draft and potentially shared image objects intact. Pending changes trigger a browser close warning; module navigation awaits a successful save. Image decode/font/PDF behavior is unchanged.

Validation: exercised upload/read, complete field/crop round-trip, separate modules, incomplete dates, immutable copies, deletion, missing/invalid media, create/update conflicts and stale writes using the Worker with a conditional R2 binding double. Exercised the save controller for startup restore, saving, named-copy creation and reopening. Checked syntax and unique form IDs. Browser-native interaction and live R2 behavior remain unverified in this environment; no test records were written to production storage.

## Separate saved-posters tab — 2 October 2026

The editors now have one Enregistrer button and a compact status message. The former save details block was removed. `sauvegardes.html` combines spectacle/exhibition saved posters and the two current automatic drafts, newest first; Ouvrir links to the correct form with its saved ID. Deletion of named posters remains available in this tab.

Enregistrer creates a record for a new poster or conditionally updates the opened record, avoiding duplicates during edits. Selecting a reference example starts a new record. Automatic drafts retain their source ID/ETag so a newer working draft can be resumed when reopening the same saved poster. Named updates now use the same stale-write protection as drafts. Old records without source metadata remain readable. Build routing includes the new page.

Checks: Worker/controller tests cover create, update with the same ID, no duplicate entry, stale update rejection, latest matching draft restoration, separate new poster and the new page route. No production saved data was changed during testing. Native browser behavior remains unverified in this environment.

## Premier du mois — 2 octobre 2026

Les dates des spectacles et les bornes des périodes d’exposition affichent automatiquement 1ᵉʳ. Le moteur commun mesure et dessine le suffixe avec les tracés ordinaires e/r à 60 % et une ligne de base surélevée ; aucun glyphe Unicode exposant n’est requis dans les polices importées. L’aperçu et le PDF utilisent ces mêmes tracés vectoriels. Les dates enregistrées restent au format ISO.

Vérifications : douze mois, jours 2/11/21/31 inchangés, journée unique, plages du même mois et plages traversant mois/année ; export et rendu Poppler des deux formats avec une police sans glyphes exposants.

## Import CMJN sans passage par le RVB — 7 octobre 2026

Les photos JPEG à quatre composantes sont identifiées par leur en-tête, décodées avec PDF.js 5.6.205 (licence Apache-2.0 incluse) et leur profil ICC est reconstitué à partir des segments JPEG. Les pixels CMJN restent en quatre canaux jusqu’au PDF. Un profil identique à la sortie préserve les valeurs décodées ; un autre profil CMJN est converti directement vers FOGRA39 avec Little CMS. Un fichier CMJN sans profil est refusé explicitement, sans remplacement silencieux par le décodage RVB du navigateur.

L’aperçu seul est converti vers sRGB avec compensation du point noir ; il est limité à 1 600 pixels et distinct de l’original conservé dans les sauvegardes. L’export repart du JPEG original, respecte l’orientation EXIF et le cadrage, rééchantillonne les quatre canaux, puis compose les logos raster en CMJN avec leur alpha. Les autres images utilisent le traitement RVB précédent. Les importations sont verrouillées pendant la lecture du profil. Aucun réglage arbitraire de contraste n’est appliqué.

Vérifications : décodage JPEG CMJN et JPEG progressif YCCK comparé à Pillow ; conservation exacte des valeurs après décodage pour profil identique ; profils différents et rejet du profil manquant ; huit orientations EXIF ; véritables exports du Worker Spectacle/Exposition comparés pixel par pixel aux canaux CMJN attendus, avec composition opaque/transparente ; chemin RVB inchangé ; rendu des PDF avec les noirs de la photo récupérée dans le PDF InDesign fourni. Les PDF conservent dimensions, fonds perdus, repères, profil et textes en tracés. Pas de test d’interaction dans un navigateur ni d’écriture de données de production durant la validation.

## Réglages de formation InDesign — 7 octobre 2026

Réglages repris des quatre captures : PDF 1.6 préparé pour PDF/X-4:2010, métadonnées XMP PDF/X-4 (identification, titre, dates, identifiants, trapping), profil de sortie incorporé, pages individuelles, fonds perdus 4 mm, traits 0,25 pt et décalage 2,117 mm, traits de coupe et repères de fond perdu. Le décalage des traits de coupe se mesure depuis le format fini. Le nom tronqué du profil dans la capture n’a pas été deviné : Coated FOGRA39, déjà utilisé et identique au profil du PDF InDesign fourni, est conservé.

À la demande explicite de l’utilisateur, la conversion automatique des images RVB vers CMJN est conservée (contrairement à « Aucune conversion » de la capture). Les JPEG CMJN au profil identique ne subissent aucune nouvelle conversion couleur ; un profil différent est converti directement de CMJN à CMJN. L’aperçu et les originaux des sauvegardes restent distincts.

Le nouveau traitement bicubique séparable réduit les images couleur/gris à 300 ppp seulement au-delà de 450 ppp effectifs. Les images strictement noir/blanc opaques sont exportées sur 1 bit, à 1 200 ppp seulement au-delà de 1 800 ppp, avec encodage CCITT Groupe 4 (mode horizontal T.6, tables de codes dérivées de PDF.js sous Apache-2.0). Aucun suréchantillonnage de la photo pour accueillir un logo. Les pixels couleur/gris sont stockés sans compression ; les tracés et le profil ICC utilisent Flate sans perte.

Photos et logos raster sont maintenant des objets PDF distincts. Les logos sont ajustés dans leurs blocs à leur propre résolution ; leurs transparences sont conservées dans des masques alpha et composées dans un groupe CMJN. Le rééchantillonnage des logos utilise une alpha prémultipliée pour éviter les franges. Les logos SVG et les textes restent en tracés. Le recadrage exporte uniquement les pixels utiles de la photographie.

Contrôles : seuils exacts 450/1 800 ppp, conservation de pixels à taille native, filtrage d’un damier sans aliasing, véritables exports Worker en RVB et CMJN pour spectacle et exposition ; comparaison exacte des canaux CMJN au résultat attendu ; décodage indépendant MuPDF de tous les codes de terminaison CCITT, des grandes plages et d’une ligne alternée ; ICC inchangé, absence de polices et chiffrement, boîtes de coupe/fond perdu, positions et épaisseur des repères, filtres des objets images et tracés, XMP et version PDF ; rendus MuPDF et Poppler inspectés. Aucun enregistrement de production modifié. Pas de contrôle interactif natif dans un navigateur ni de validateur spécialisé PDF/X-4 disponible : la conformité n’est pas certifiée par ces tests et le texte d’aide le précise.


## Spectacles / ateliers A3 — 18 novembre 2026

Nouvel onglet `spectacles-ateliers-a3.html`, clone du formulaire Spectacles utilisant le même contrôleur et le même export. Le type `spectacle-a3` dispose de son propre brouillon et de ses propres sauvegardes, accessibles dans Sauvegardes. Les médias et la charte restent partagés.

Sortie photocopieuse : page exacte 297 × 420 mm, sans fonds perdus ni traits de coupe. MediaBox, TrimBox et BleedBox correspondent à la page A3. Les formats Spectacles 40 × 60 et Expositions gardent leurs réglages de prépresse. Textes et logos sont réduits uniformément à 74,25 % du format 40 × 60 ; la différence de hauteur est retirée de la zone photographique. Les photos sont recadrées sans déformation. Le cadrage, les logos, le cartouche hors les murs, la résolution effective et les boîtes PDF utilisent les dimensions A3.

Validation : `node scripts/check-a3.mjs` contrôle les trois formats, les titres une/deux lignes et sous-titres, les positions des logos, les limites de recadrage, les boîtes PDF, les couleurs CMJN et l’absence de ressources de police. Le gestionnaire de sauvegardes est testé avec un stockage en mémoire pour le nouveau type, la séparation des brouillons, les mises à jour conditionnelles et le rejet des mauvais types. Deux exports A3 sont générés par le véritable Worker et rendus avec Poppler pour contrôle visuel. Le service d’aperçu local ne prend pas en charge la configuration de ce projet sans script dev ; le contrôle navigateur se fait après publication.
