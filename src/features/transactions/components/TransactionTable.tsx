import { Link } from "@tanstack/react-router";

import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { PRIVACY_PLACEHOLDER } from "@/lib/format/mask";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/format/date";
import type { CustomerTransactionDto } from "@/features/transactions/types/transaction";
import {
  formatTransactionAmount,
  transactionAmountAriaLabel,
  transactionStatusLabel,
  transactionStatusTone,
  transactionTypeLabel,
} from "@/features/transactions/utils/transaction-display";

/**
 * Desktop history table (§85). Internal accounting identifiers are never
 * displayed; the reference shown is the customer-safe public reference.
 */
export function TransactionTable({ items }: { items: CustomerTransactionDto[] }) {
  const { privacyMode } = usePrivacyMode();
  const { language } = useLanguage();
  const en = language === "en";

  return (
    <div className="overflow-x-auto native-surface rounded-2xl border border-border bg-surface">
      <Table className="min-w-[760px]">
        <caption className="sr-only">{en ? "Your transaction history, newest first" : "Historique de vos opérations, du plus récent au plus ancien"}</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{en ? "Date" : "Date"}</TableHead>
            <TableHead scope="col">{en ? "Description" : "Libellé"}</TableHead>
            <TableHead scope="col" className="whitespace-nowrap">{en ? "Type" : "Type"}</TableHead>
            <TableHead scope="col" className="text-right whitespace-nowrap">
              {en ? "Amount" : "Montant"}
            </TableHead>
            <TableHead scope="col" className="whitespace-nowrap">{en ? "Status" : "Statut"}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={`${item.reference}-${item.direction}`}>
              <TableCell className="money-value whitespace-nowrap font-mono text-xs tabular-nums text-muted-foreground">
                {formatDateTime(item.occurredAt)}
              </TableCell>
              <TableCell className="max-w-[22ch] truncate">
                <Link
                  to="/app/transactions/$transactionRef"
                  params={{ transactionRef: item.reference }}
                  className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.displayTitle}
                </Link>
                {item.counterpartyDisplay || item.displayDescription ? (
                  <span className="text-caption block truncate text-muted-foreground">
                    {item.counterpartyDisplay ?? item.displayDescription}
                  </span>
                ) : null}
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {transactionTypeLabel(item.type, item.direction, en ? "en" : "fr")}
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <span
                  className={`money-value text-numeric font-mono font-semibold tabular-nums ${item.direction === "INCOMING" ? "text-success" : "text-foreground"}`}
                  aria-label={transactionAmountAriaLabel(
                    item.amountMinor,
                    item.currency,
                    item.minorUnit,
                    item.direction,
                    en ? "en" : "fr",
                  )}
                >
                  {privacyMode
                    ? PRIVACY_PLACEHOLDER
                    : formatTransactionAmount(
                        item.amountMinor,
                        item.currency,
                        item.minorUnit,
                        item.direction,
                      )}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <StatusBadge
                  label={transactionStatusLabel(item.status, en ? "en" : "fr")}
                  tone={transactionStatusTone(item.status)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
