---
nom: "La poignée de main TCP"
description: "Lancez l'animation, avancez segment par segment et modifiez les valeurs : les numéros de séquence et d'acquittement se recalculent en direct."
theme: reseau
draft: true
---

Avant d'échanger des données, TCP synchronise les numéros de séquence des deux extrémités :
c'est la poignée de main en trois temps (SYN, SYN-ACK, ACK). L'atelier la rejoue, puis ajoute
un envoi de données et son accusé de réception, pour montrer comment `seq` et `ack` avancent.

Sources : [RFC 9293](https://www.rfc-editor.org/rfc/rfc9293.html) (§3.1, §3.4, §3.5) pour les
règles, et la [page de manuel de tcpdump](https://www.tcpdump.org/manpages/tcpdump.1.html) pour
le format des lignes.
