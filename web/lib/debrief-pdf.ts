'use client';

import { jsPDF } from 'jspdf';
import { getCopilotContext } from '@/lib/copilot';
import { debriefSync } from '@/lib/debrief-store';

/**
 * Le document transmis aux autres équipes.
 *
 * Il est **indépendant de la dictée**. Il se fabrique avec ce qui est dans le
 * débrief, que le texte ait été transcrit ou tapé, que Whisper ait répondu ou
 * pas. Si la transcription est en panne, le commercial écrit et le document
 * sort pareil ; si le document échoue, le débrief reste intact.
 *
 * Ce que la R&D veut lire n'est pas un verbatim mais **ce qui a été obtenu et
 * ce qui ne l'a pas été**. Le document sépare donc franchement les deux, et
 * mentionne quand une réponse vient d'une transcription automatique — pour
 * que personne ne prenne une approximation de machine pour une parole de
 * client.
 */

const MARGE = 18;
const LARGEUR = 210 - MARGE * 2;

export function telechargerDebrief(preparationId: string) {
  const contexte = getCopilotContext(preparationId);
  const debrief = debriefSync(preparationId);
  if (!contexte || !debrief) return;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGE;

  /** Avance d'une ligne, et passe à la page suivante quand le bas approche. */
  const ligne = (hauteur: number) => {
    y += hauteur;
    if (y > 270) {
      doc.addPage();
      y = MARGE;
    }
  };

  const texte = (
    contenu: string,
    taille: number,
    style: 'normal' | 'bold' = 'normal',
    gris = 0,
  ) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(taille);
    doc.setTextColor(gris, gris, gris);

    for (const morceau of doc.splitTextToSize(contenu, LARGEUR) as string[]) {
      if (y > 270) {
        doc.addPage();
        y = MARGE;
      }
      doc.text(morceau, MARGE, y);
      y += taille * 0.45;
    }
  };

  // --- en-tête ------------------------------------------------------------
  texte('Compte rendu de rendez-vous', 16, 'bold');
  ligne(2);
  texte(contexte.client.name, 12, 'bold');
  ligne(1);
  texte(
    [
      contexte.client.sector,
      contexte.opportunity.title,
      contexte.plannedMeeting
        ? `Rendez-vous du ${contexte.plannedMeeting.date}`
        : null,
    ]
      .filter(Boolean)
      .join(' · '),
    9,
    'normal',
    120,
  );
  ligne(6);

  // --- ce qu'on cherchait -------------------------------------------------
  texte('Objectif de l’échange', 11, 'bold');
  ligne(1.5);
  texte(contexte.objective, 10);
  ligne(6);

  // --- les réponses obtenues ----------------------------------------------
  const obtenues = contexte.questions
    .map((question, index) => ({
      question,
      reponse: debrief.reponses[`q${index}`],
    }))
    .filter((entree) => entree.reponse);

  texte('Ce que le client a répondu', 11, 'bold');
  ligne(2);

  if (obtenues.length === 0) {
    texte('Aucune réponse enregistrée.', 10, 'normal', 120);
    ligne(4);
  }

  for (const { question, reponse } of obtenues) {
    texte(question.question, 10, 'bold');
    ligne(1);
    texte(reponse!.texte, 10);
    ligne(1);
    texte(
      question.info_sought
        ? `Information recherchée : ${question.info_sought}${
            reponse!.provenance === 'vocal'
              ? ' — réponse transcrite automatiquement'
              : ''
          }`
        : reponse!.provenance === 'vocal'
          ? 'Réponse transcrite automatiquement'
          : '',
      8,
      'normal',
      140,
    );
    ligne(5);
  }

  // --- ce qui manque ------------------------------------------------------
  // La partie la plus utile du document, et la plus facile à oublier : une
  // question non posée doit se voir, sinon le lecteur croit qu'elle a eu une
  // réponse.
  const manquantes = contexte.questions.filter(
    (_, index) =>
      debrief.nonAbordees.includes(`q${index}`) ||
      !debrief.reponses[`q${index}`],
  );

  if (manquantes.length > 0) {
    texte('Ce qui reste à obtenir', 11, 'bold');
    ligne(2);
    for (const question of manquantes) {
      texte(`• ${question.question}`, 10);
      ligne(1.5);
    }
    ligne(4);
  }

  // --- l'impression du commercial -----------------------------------------
  if (debrief.impression?.texte) {
    texte('Impression du commercial', 11, 'bold');
    ligne(1.5);
    texte(debrief.impression.texte, 10);
    ligne(6);
  }

  // --- garde-fou ----------------------------------------------------------
  texte(
    'Document produit par Givaudan Opportunity Radar à partir du débrief du ' +
      'commercial. Les réponses transcrites automatiquement peuvent comporter ' +
      'des approximations. Aucune information absente de ce document ne doit ' +
      'être considérée comme confirmée.',
    8,
    'normal',
    150,
  );

  doc.save(`debrief-${slug(contexte.client.name)}.pdf`);
}

const slug = (valeur: string) =>
  valeur
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
