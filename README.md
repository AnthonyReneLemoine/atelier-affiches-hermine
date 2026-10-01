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
