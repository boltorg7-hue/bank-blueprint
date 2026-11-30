import { createFileRoute } from "@tanstack/react-router";
import { useLanguage } from "@/components/providers/LanguageProvider";


import { FeatureShellPage } from "@/features/customer-shell/components/FeatureShellPage";
import { StatementGenerator } from "@/features/statements/components/StatementGenerator";
import { StatementList } from "@/features/statements/components/StatementList";

export const Route = createFileRoute("/app/statements/")({
  head: () => ({
    meta: [
      { property: "og:title", content: "Relevés mensuels — RFC FINANCE Bank" },
      { property: "og:description", content: "Consultez vos relevés mensuels, soldes de clôture et documents officiels RFC." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
      { title: "Relevés mensuels — RFC FINANCE Bank" },
      { name: "description", content: "Vos relevés de compte périodiques, prêts à télécharger." },
    ],
  }),
  component: AppStatementsRoute,
});

function AppStatementsRoute() {
  const { language } = useLanguage();
  const en = language === "en";
  return (
    <FeatureShellPage
      title={en ? "Statements" : "Relevés"}
      description={en ? "Your official account statements, finalized when issued and ready to download." : "Vos relevés de compte officiels, figés à l'émission et prêts à télécharger."}
      access="banking-read"
      width="default"
    >
      <div className="space-y-5">
        <StatementGenerator />
        <StatementList />
      </div>
    </FeatureShellPage>
  );
}
