# Wickwise PRD

Dec 11, 2026 · @Maxim Dragisic

## 1. Vision und Zielgruppe

Wickwise ist eine Web-App, in der Trader einen Chart-Screenshot hochladen und eine KI-Analyse mit Richtung (Buy, Sell oder No Trade), Levels und Begründung erhalten. Dazu gibt es ein Journal mit Stats und einen Risikorechner.

- **Zielgruppe:** Trader aller Märkte und Handelsstile, von Anfängern bis Fortgeschrittenen.
- **Plattform:** Web-App, kein App Store, kein iOS-Start.
- **Geschäftsmodell:** Abo ab Tag 1, kein Gratis-Tier.
- **Umfang:** Alles gehört in Phase 1, es gibt keine Phase 2. Ein Konto hat genau ein Journal.
- **Positionierung:** Der Markt für Chart-KI und Trading-Journale ist besetzt. Wickwise differenziert sich über Analysequalität, UX und Marke.
- **Name:** Der Name ist Wickwise (final).

## 2. Chart-Analyse (Kernfunktion)

Der User lädt einen Chart-Screenshot hoch und bekommt eine Ergebnis-Karte mit Richtung, Levels und Begründung.

**Upload**

- Die KI erkennt Pair und Timeframe aus dem Screenshot.
- Ein optionales Textfeld nimmt Kontext auf, zum Beispiel Handelsstil oder Instrument.

**Ergebnis-Karte**

1. **BUY / SELL / NO TRADE**, gross und fett oben. NO TRADE ist die dritte Option, damit die KI bei unklaren Charts nicht zu einer Richtung gezwungen wird.
2. **Confidence** in Prozent.
3. **Levels:** Entry, Stop Loss, ein Take Profit, ein Break-even-Level (der Preis, ab dem der Stop auf den Einstieg gezogen werden kann) und das resultierende Risk-Reward. Ein Setup wird nur angezeigt, wenn das Risk-Reward mindestens 1 : 1.5 beträgt, sonst lautet das Ergebnis NO TRADE (Entscheidung vom 2026-12-14).
4. **Wichtige Zonen:** Support, Resistance und weitere relevante Bereiche.
5. **Begründung** in 3 bis 5 kurzen Punkten.
6. **Ungültig, wenn …** mit der Bedingung, bei der das Setup nicht mehr gilt.
7. Hinweis "Keine Anlageberatung" und der Button **In Journal übernehmen**.

**Regeln**

- Jede Analyse wird im Analyse-Verlauf gespeichert.
- Der Button "In Journal übernehmen" legt aus der Analyse einen Journal-Eintrag mit Richtung und Levels an.
- Bilder, die keine Charts sind, werden abgelehnt.

## 3. Journal und Stats

Jeder User hat genau ein Journal. Die Einträge trägt der User selbst ein, Wins und Losses inklusive. Es gibt kein automatisches Tracking der KI-Treffer und keinen öffentlichen Track Record.

**Journal-Eintrag**

- Pair, Richtung, Entry, Stop Loss, Take Profit, Ergebnis (Win, Loss oder Breakeven), Notizen.
- Ein Eintrag kann aus einer Analyse übernommen oder von Hand angelegt werden.
- Einträge lassen sich bearbeiten, löschen und filtern.

**Stats aus dem eigenen Journal**

- Winrate, durchschnittliches Risk-Reward und PnL.
- Alle Werte stammen ausschliesslich aus den Einträgen des Users.

**Export:** Das Journal lässt sich als CSV exportieren.

## 4. Risikorechner

Der Risikorechner berechnet aus Kontogrösse, Risiko in Prozent und Stop-Loss-Abstand die Positionsgrösse.

- Eingaben: Kontogrösse, Risiko in Prozent, Entry, Stop Loss und Instrument.
- Kontogrösse und Standard-Risiko sind aus den Settings vorbelegt.
- Unterstützt werden zum Start Forex (Pip-Wert, Lots) und Futures (Tickwert).
- Die Eingaben lassen sich aus einer Analyse übernehmen.

Weitere Instrumentarten wie Aktien und Crypto sind nicht Teil des Starts.

## 5. Konto, Abo, Nutzung, Settings und Profil

**Konto**

- Registrierung, Login, E-Mail-Bestätigung, Passwort zurücksetzen.
- Ein Konto hat genau ein Journal.
- Konto löschen, inklusive aller Daten.

**Abo (Stripe)**

|  | Pro | Ultra |
| --- | --- | --- |
| Preis pro Monat | 29 USD | 49 USD |
| Analysen pro Monat | 100 | 200 |
| KI-Modell | Sonnet | Sonnet |
| Analyse-Modus | Standard | Tiefere Analyse mit optimiertem Prompt |
| Journal, Stats, Risikorechner | enthalten | enthalten |

- Zahlung ab Tag 1, es gibt kein Gratis-Tier und keine Geld-zurück-Garantie.
- Stripe-Kundenportal für Plan, Rechnungen, Planwechsel und Kündigung.

**Nutzung**

- Das Monatslimit gilt pro Abrechnungsmonat: Standard 15, Pro 100, Ultra 200 Analysen.
- Zusätzlich gilt eine Abkühlzeit von einer Analyse pro Minute pro Nutzer. Ein Tageslimit gibt es nicht, weil das Monatslimit die Kosten bereits deckelt (Entscheidung vom 2026-12-13).
- Die Anzeige "X von Y Analysen diesen Monat" steht im Dashboard und im Profil.

**Dashboard**

- Letzte Analysen, Kurzstats aus dem Journal und der aktuelle Verbrauch.

**Analyse-Verlauf**

- Alle bisherigen Analysen, filterbar, mit Öffnen der vollen Ergebnis-Karte.

**Settings**

- Kontogrösse, Standard-Risiko in Prozent, Zeitzone, Währung, Sprache.

**Profil**

- Name, E-Mail, Passwort ändern, Abo-Status, Nutzungsanzeige.

**Offen:** Die echten KI-Kosten pro Analyse werden im Prototyp gemessen und mit der Preisrechnung abgeglichen.

## 6. Admin-Bereich und Kostenkontrolle

Ein Admin-Bereich nur für den Betreiber zeigt, was die KI-Analysen kosten. Jede Analyse verursacht API-Kosten, also muss der Verbrauch pro User sichtbar und begrenzbar sein.

- User-Liste mit Abo-Status und Anmeldedatum.
- Nutzung pro User: Anzahl Analysen pro Monat.
- KI-Kosten pro User und insgesamt, dazu Einnahmen aus Abos.
- Ein User lässt sich sperren.
- Zugriff nur für Admin-Konten.

## 7. Rechtliches, Sicherheit und Missbrauchsschutz

**Rechtliches**

- AGB, Datenschutzerklärung, Risikohinweis und Impressum (Schweiz).
- Auf jeder Ergebnis-Karte steht der Hinweis "Keine Anlageberatung".
- Eine rechtliche Vorabklärung zur BUY/SELL-Formulierung ist nicht geplant.

**Datenschutz**

- Konto löschen und Journal-Export (CSV) sind Pflicht.
- Hochgeladene Charts und Journal-Daten gehören dem User.

**Missbrauchsschutz**

- Rate-Limit pro User und Monatslimit an Analysen.
- Nur Chart-Bilder werden akzeptiert, andere Bilder werden abgelehnt.
- Kostenlimit pro User, damit ein einzelner User das Abo nicht aufzehrt.

## 8. Tech-Stack

- **Frontend und Backend:** Next.js mit TypeScript.
- **Login, Datenbank, Bild-Speicher:** Supabase (Auth, Postgres, Storage). Row-Level-Security sorgt dafür, dass jeder User nur seine eigenen Daten sieht.
- **Zahlung:** Stripe (Abos, Kundenportal, Webhooks).
- **KI:** Anthropic API mit Sonnet für beide Tiers, Prompt Caching für den langen Regel-Prompt.
- **Hosting:** Vercel, Deployment per Git-Push.
- **Sicherheit:** Der KI-API-Key liegt nur auf dem Server. Jede Analyse läuft über eine Server-Route, die vorher Abo-Status, Monatslimit und die Abkühlzeit von einer Analyse pro Minute prüft.

## 9. Nicht-Ziele und offene Punkte

**Nicht-Ziele**

- Kein Gratis-Tier und keine Geld-zurück-Garantie.
- Keine mehrfachen Konten oder Journale pro User.
- Kein automatisches Tracking der KI-Treffer, kein öffentlicher Track Record.
- Keine native iOS- oder Android-App.
- Keine weiteren Tiers neben Pro und Ultra, kein Opus-Modell.
- Keine Phase 2: Der gesamte Umfang dieses Dokuments ist Phase 1.

**Offene Punkte**

- [ ] KI-Kosten pro Analyse im Prototyp messen und mit der Preisrechnung abgleichen.
- [ ] Design System und Branding (Dark und Pro).
