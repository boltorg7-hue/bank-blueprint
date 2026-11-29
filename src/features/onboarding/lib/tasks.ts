/**
 * Onboarding task model (§63).
 * Progression is derived from trusted server state, never from component
 * conditions or browser storage.
 */
import type { CustomerContext } from "@/features/onboarding/types/customer-context";
import type { AppPath } from "@/lib/routing";

export type OnboardingTaskStatus = "done" | "current" | "todo" | "blocked";

export type OnboardingTask = {
  id: string;
  title: string;
  description: string;
  status: OnboardingTaskStatus;
  required: boolean;
  route: AppPath;
};

export const ONBOARDING_FLOW: { id: string; label: string; route: AppPath }[] = [
  { id: "phone", label: "Téléphone", route: "/verify-contact" },
  { id: "profile", label: "Informations", route: "/app/profile/personal" },
  { id: "address", label: "Adresse", route: "/onboarding/address" },
  { id: "documents", label: "Identité", route: "/onboarding/documents" },
  { id: "review", label: "Vérification", route: "/onboarding/review" },
];

export function isProfileComplete(context: CustomerContext): boolean {
  const profile = context.profile;
  return Boolean(
    profile.first_name &&
    profile.last_name &&
    profile.date_of_birth &&
    profile.nationality &&
    profile.country_of_residence &&
    profile.occupation,
  );
}

const REVIEWABLE_DOCUMENT_STATUSES = ["UPLOADED", "UNDER_REVIEW", "ACCEPTED"];

export function hasIdentityDocument(context: CustomerContext): boolean {
  return context.documents.some(
    (document) =>
      ["IDENTITY_CARD", "PASSPORT", "RESIDENCE_PERMIT"].includes(document.document_type) &&
      REVIEWABLE_DOCUMENT_STATUSES.includes(document.status),
  );
}

export function hasProofOfAddress(context: CustomerContext): boolean {
  return context.documents.some(
    (document) =>
      document.document_type === "PROOF_OF_ADDRESS" &&
      REVIEWABLE_DOCUMENT_STATUSES.includes(document.status),
  );
}

export function hasDeferredDocuments(context: CustomerContext): boolean {
  return (
    context.profile.lifecycle_state === "IDENTITY_REQUIRED" &&
    context.profile.onboarding_step === "COMPLETED" &&
    context.verification.status === "NOT_STARTED"
  );
}

export function isSubmitted(context: CustomerContext): boolean {
  return ["SUBMITTED", "UNDER_REVIEW", "VERIFIED"].includes(context.verification.status);
}

export function buildOnboardingTasks(context: CustomerContext): OnboardingTask[] {
  const emailDone = Boolean(context.email && context.emailVerified);
  const phoneDone = Boolean(context.profile.phone && context.profile.phone_verified_at);
  const profileDone = isProfileComplete(context);
  const addressDone = Boolean(context.address);
  const documentsDone = hasIdentityDocument(context) && hasProofOfAddress(context);
  const documentsDeferred = hasDeferredDocuments(context);
  const submitted = isSubmitted(context);

  const tasks: OnboardingTask[] = [
    {
      id: "email",
      title: "Adresse e-mail confirmée",
      description: emailDone
        ? "Votre adresse e-mail est confirmée."
        : "Confirmez votre adresse e-mail pour sécuriser votre compte.",
      status: emailDone ? "done" : "current",
      required: true,
      route: "/verify-email",
    },
    {
      id: "phone",
      title: "Téléphone vérifié",
      description: phoneDone
        ? "Votre numéro de téléphone est confirmé."
        : "Confirmez votre numéro de téléphone pour sécuriser votre compte.",
      status: phoneDone ? "done" : emailDone ? "current" : "todo",
      required: true,
      route: "/verify-contact",
    },
    {
      id: "profile",
      title: "Informations personnelles",
      description: "Nom, date de naissance, nationalité, pays de résidence et profession.",
      status: profileDone ? "done" : emailDone && phoneDone ? "current" : "todo",
      required: true,
      route: "/app/profile/personal",
    },
    {
      id: "address",
      title: "Adresse de résidence",
      description: "Adresse complète, adaptée au format de votre pays.",
      status: addressDone ? "done" : profileDone && phoneDone ? "current" : "todo",
      required: true,
      route: "/onboarding/address",
    },
    {
      id: "documents",
      title: "Vérification d'identité",
      description: documentsDeferred
        ? "Vous pourrez transmettre vos justificatifs plus tard. La vérification d'identité reste en attente."
        : "Une pièce d'identité et un justificatif de domicile à transmettre maintenant ou ultérieurement.",
      status: documentsDone
        ? "done"
        : documentsDeferred
          ? "blocked"
          : addressDone && phoneDone
            ? "current"
            : "todo",
      required: false,
      route: "/onboarding/documents",
    },
    {
      id: "review",
      title: "Envoi du dossier",
      description: documentsDeferred
        ? "Votre inscription est enregistrée. Les justificatifs restent à transmettre pour démarrer le KYC."
        : "Relisez vos informations, puis envoyez votre dossier pour vérification.",
      status: submitted || documentsDeferred ? "done" : documentsDone ? "current" : "todo",
      required: true,
      route: "/onboarding/review",
    },
    {
      id: "activation",
      title: "Ouverture du compte",
      description:
        "Après la vérification d'identité, l'ouverture du compte fait l'objet d'un examen distinct.",
      status:
        context.profile.lifecycle_state === "ACTIVE" ? "done" : submitted ? "current" : "todo",
      required: true,
      route: "/onboarding/status",
    },
  ];

  return tasks;
}

/** Next incomplete step, used to resume onboarding where the customer left off (§29). */
export function nextOnboardingRoute(context: CustomerContext): AppPath {
  if (isSubmitted(context) || hasDeferredDocuments(context)) return "/onboarding/status";
  if (!context.emailVerified) return "/verify-email";
  if (!context.profile.phone || !context.profile.phone_verified_at) return "/verify-contact";
  if (!isProfileComplete(context)) return "/app/profile/personal";
  if (!context.address) return "/onboarding/address";
  if (!hasIdentityDocument(context) || !hasProofOfAddress(context)) return "/onboarding/documents";
  return "/onboarding/review";
}
