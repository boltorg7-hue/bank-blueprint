import { createFileRoute } from "@tanstack/react-router";
import { useLanguage } from "@/components/providers/LanguageProvider";


import { BankingContentContainer } from "@/components/layout/BankingAppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { PermissionDeniedState } from "@/components/feedback";
import { PageSection } from "@/components/ui/page-section";
import { useCustomerSummary } from "@/features/customer-shell/hooks/useCustomerSummary";
import {
  isAllowed,
  transactionalBlockedReason,
} from "@/features/customer-shell/lib/route-access";
import { TransferWizard } from "@/features/transfers/components/TransferWizard";
import { BENEFICIARY_REFERENCE_PATTERN } from "@/features/beneficiaries/types/beneficiary";

type TransferSearch = { beneficiary?: string };

export const Route = createFileRoute("/app/transfers/new")({
  validateSearch: (search: Record<string, unknown>): TransferSearch => {
    const beneficiary = typeof search["beneficiary"] === "string" ? search["beneficiary"] : "";
    return BENEFICIARY_REFERENCE_PATTERN.test(beneficiary) ? { beneficiary } : {};
  },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Nouveau virement — RFC Royal FINANCE Bank" },
      {
        name: "description",
        content: "Initiez un virement vers un de vos bénéficiaires enregistrés.",
      },
    ],
  }),
  component: AppTransfersNewRoute,
});

function AppTransfersNewRoute() {
  const { language } = useLanguage();
  const en = language === "en";
  const { beneficiary } = Route.useSearch();
  const { summary } = useCustomerSummary();
  const allowed = summary ? isAllowed(summary.lifecycleState, "transactional") : false;
  const blockedReason = summary
    ? transactionalBlockedReason(summary.lifecycleState)
    : en
      ? "Account status could not be verified. Retry before initiating a transfer."
      : "Le statut du compte n’a pas pu être vérifié. Réessayez avant d’effectuer un virement.";

  return (
    <BankingContentContainer width="narrow">
      <PageHeader
        title={en ? "New transfer" : "Nouveau virement"}
        description={en ? "Review each step: funds are debited only after you confirm." : "Vérifiez chaque étape : le montant est débité uniquement après votre confirmation."}
        backTo="/app/transfers"
      />
      {allowed ? (
        <PageSection>
        <TransferWizard initialBeneficiary={beneficiary} />
        </PageSection>
      ) : (
        <PermissionDeniedState description={blockedReason ?? undefined} />
      )}
    </BankingContentContainer>
  );
}
