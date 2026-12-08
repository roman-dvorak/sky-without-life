# Oblohu nedáme – web iniciativy za tmavou oblohu

Web iniciativy za jasná pravidla pro satelitní megakonstelace (pracovní název „Oblohu nedáme“, anglicky „Sky Without Lines“).

Web je **statický**: generátor [Astro](https://astro.build) z Markdownu a šablon vyrobí obyčejné HTML do složky `dist/`, které se nahraje na jakýkoli webhosting. Na serveru neběží žádná aplikace ani databáze.

## Spuštění

Potřebujete Node.js 22.23.4 nebo novější (s nvm stačí `nvm use`).

```bash
npm install      # jednou po stažení repozitáře
npm run dev      # vývojový server na http://localhost:4321
npm run build    # vygeneruje web do dist/
npm run preview  # prohlédnutí vygenerovaného webu
npm run check    # typová kontrola šablon a obsahu
```

## Kde se co upravuje

Texty jsou oddělené od šablon. Kdo píše obsah, nemusí sahat do kódu.

| Co | Kde |
| --- | --- |
| Stálé stránky (Co se děje, Zapojte se, Podepište, O nás) | `src/content/pages/<jazyk>/<klíč>.md` (nebo `.mdx`, když stránka vkládá graf či jinou komponentu) |
| Aktuality | `src/content/news/<jazyk>/<RRRR-MM-DD>-<slug>.md` |
| Texty úvodní stránky | `src/content/home/<jazyk>.yaml` |
| Krátké texty rozhraní (menu, tlačítka) | `src/i18n/ui.ts` |
| Adresy stránek a položky menu | `src/i18n/routes.ts` |
| Název, popis, hashtag, kontakt, sítě, partneři | `src/config/site.ts` |
| Čísla se zdroji (počítadlo, llms.txt) | `src/data/facts.ts` |
| Data grafu vývoje počtu satelitů a výhledu do 2040 | `src/data/satellites-by-year.ts`, milníky a odhad studie v `src/data/facts.ts` |
| Data koláčových grafů (účel družic) | `src/data/satellite-purposes.json`, generuje `node scripts/update-satellite-purposes.mjs` |
| Ilustrace (jeden styl, pravidla v záhlaví souboru) | `src/components/Illustration.astro` |
| Barvy a písma | `src/styles/global.css` |

### Stránka v Markdownu

Každý soubor začíná hlavičkou a pokračuje běžným Markdownem:

```markdown
---
title: Nadpis stránky (sdělení, ne téma)
description: Jedna až dvě věty. Zobrazí se pod nadpisem a ve vyhledávačích.
updated: 2026-12-07
sources:
  - title: Název zdroje
    publisher: Kdo ho vydal
    url: https://…
    date: 2026-11-25
---

## Nadpis oddílu

Odstavec nejvýše o třech větách.
```

Užitečné prvky, které jdou vložit přímo do Markdownu:

- Rozbalovací detail: `<details><summary>Krátká věta</summary><p>Detail.</p></details>`
- Velké číslo: `<span class="stat">1 000 000</span>`
- Časová osa: `<ul class="timeline"><li><span class="when">Datum</span> Co se stalo.</li></ul>`
- Tlačítko: `<a class="btn btn-primary" href="…">Text</a>` (v souboru `.mdx` použijte `<Button href="/cs/…">Text</Button>`, interní odkazy pak fungují i v podsložce na GitHub Pages)

Grafické bloky pro soubory `.mdx`. Komponentu nahoře v souboru importujte (`import BeforeAfter from '../../../components/BeforeAfter.astro';`). Kolem Markdownu uvnitř komponenty nechte prázdné řádky.

- **Před/po s posuvníkem:** `<BeforeAfter before="/images/a.webp" after="/images/b.webp" beforeLabel="Dnes" afterLabel="Potom" alt="Co je na obrázku" caption="Popisek" credit="Autor, licence" />`. Obrázky dejte do `public/images/`, oba se stejným záběrem a rozměry. U fotografií vždy uveďte autora a licenci.
- **Fotka s autorem:** `<Photo src="/images/foto.webp" alt="…" caption="…">Foto: [Autor](https://zdroj), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)</Photo>`. Autor a licence se píšou mezi značky; stejně to jde i u `<BeforeAfter>`.
- **Karty s ilustrací:** `<CardGrid>` obsahující několik `<IconCard icon="sign">…Markdown…</IconCard>`. Ilustrace jsou v `src/components/Illustration.astro`. Atribut `highlight` kartu zvýrazní přes celou šířku.
- **Číslované karty:** `<Cards>` kolem číslovaného seznamu (tučný začátek položky je nadpis karty).
- **Výzva k podpisu:** `<SignNow lang="cs" />` nahoře a `<SignBox>…Markdown…</SignBox>` jako závěrečný rámeček.
- **Interaktivní obloha:** `<SkyCompare lang="cs" />`. Čísla bere z `src/data/`, texty ze `src/i18n/ui.ts`.
- **Grafy:** `<SatelliteGrowthChart lang="cs" />`, `<SatelliteOutlookChart lang="cs" />`, `<SatellitePurposeDonuts lang="cs" />`.

Fotky na webu jsou pod licencí CC BY 4.0 (ESO, NOIRLab, Nature Astronomy); autor a odkaz na zdroj musí zůstat viditelně u fotky. Ilustrační dvojici oblohy „před/po“ lze vygenerovat příkazem `node scripts/make-sky-illustrations.mjs`.

### Nová aktualita

Vytvořte soubor `src/content/news/cs/2027-01-15-nazev-zpravy.md`. Adresa bude `/cs/aktuality/nazev-zpravy/`. Pole `translationKey` se stejnou hodnotou v českém i anglickém souboru propojí překlady.

### Nová stálá stránka

1. Přidejte řádek do `routes` v `src/i18n/routes.ts` (klíč a adresa v každém jazyce).
2. Přidejte popisek do `nav` v `src/i18n/ui.ts`.
3. Vytvořte `src/content/pages/cs/<klíč>.md` a `src/content/pages/en/<klíč>.md`.
4. Má-li být v menu, přidejte klíč do `mainNav` nebo `footerNav` v `routes.ts`.

### Nový jazyk

Přidejte kód jazyka do `locales` v `src/config/site.ts` a do `astro.config.mjs`, doplňte překlady v `ui.ts`, adresy v `routes.ts` a obsah do `src/content/*/<jazyk>/`. Build ohlásí, co chybí.

## Pravidla pro obsah

- Nadpis je sdělení, ne téma.
- Jedno číslo na sdělení, vždy se zdrojem a datem.
- Odstavec má nejvýše tři věty, detaily patří do rozbalovacích bloků.
- Každé tvrzení musí být dohledatelné v seznamu zdrojů pod stránkou.
- Překlady píše člověk, ne stroj bez kontroly.

## Nasazení

Adresa webu se předává při buildu. Používá se pro canonical, hreflang, sitemapu, `robots.txt` a `llms.txt`.

```bash
SITE_URL=https://vase-domena.cz npm run build
```

Obsah složky `dist/` pak nahrajte na hosting (FTP nebo rsync).

Na GitHubu se web při každém pushi do větve `master` sám zkontroluje, sestaví a nasadí na GitHub Pages (`.github/workflows/build.yml`), adresa je https://roman-dvorak.github.io/sky-without-life/. U pull requestů se jen kontroluje a sestavuje. Doménu a podsložku si build zjistí z nastavení Pages, takže po přidání vlastní domény v Settings → Pages není potřeba nic měnit.

Interní odkazy v Markdownu pište od kořene webu (`/cs/co-se-deje/`). Podsložku `/sky-without-life` k nim při buildu přidá plugin `src/lib/markdown-base-links.mjs`, v šablonách to dělají funkce `pathFor()` a `withBase()`.

## Co web generuje sám

- `sitemap-index.xml` s jazykovými verzemi
- `robots.txt` (AI crawlery jsou záměrně povolené) a `llms.txt`
- náhledové obrázky pro sdílení `/og/<jazyk>/<stránka>.png`
- canonical, hreflang, Open Graph a strukturovaná data (Organization, WebSite, WebPage, NewsArticle)

## Struktura

```
src/
  config/site.ts        název, popis, kontakty
  data/facts.ts         čísla se zdroji
  i18n/                 adresy stránek, texty rozhraní, formát čísel a dat
  content/              obsah: pages/, news/, home/
  layouts/Base.astro    společná kostra stránky
  components/           hlavička, patička, SEO, sekce úvodní stránky
  components/islands/   interaktivní prvky v Reactu (živá obloha)
  views/                šablony typů stránek
  pages/                směrování, robots.txt, llms.txt, náhledové obrázky
```

Interaktivní prvky jsou „ostrůvky“ načítané líně (`client:visible`). Stránka musí zůstat čitelná i bez JavaScriptu.

## Před spuštěním je potřeba doplnit

- doménu (`SITE_URL`) a konečný název iniciativy v češtině i angličtině
- kontakt, sociální sítě a partnery v `src/config/site.ts`
- stránku O nás: kdo za iniciativou stojí
- formulář pro dobrovolníky na stránce Zapojte se
- vlastní fotografie a citace (sekce na úvodní stránce se přidají, až budou podklady)
- redakční kontrolu textů a ověření čísel v `src/data/facts.ts`
